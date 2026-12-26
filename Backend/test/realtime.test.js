const { EventEmitter } = require('node:events');
const { after, before, beforeEach, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { attachRoomSignaling } = require('../realtime');

class FakeSocket {
  constructor(id, token) {
    this.id = id;
    this.handshake = {
      auth: {},
      headers: { cookie: token ? `hiremind_session=${token}` : '' },
    };
    this.data = {};
    this.handlers = new Map();
    this.outgoing = [];
    this.joinedRooms = new Set();
  }

  on(event, handler) {
    const handlers = this.handlers.get(event) || [];
    handlers.push(handler);
    this.handlers.set(event, handlers);
  }

  emit(event, payload) {
    this.outgoing.push({ event, payload });
  }

  clientEmit(event, ...args) {
    return this.handlers.get(event)?.[0](...args);
  }

  async join(roomId) {
    this.joinedRooms.add(roomId);
  }

  leave(roomId) {
    this.joinedRooms.delete(roomId);
  }

  to(roomId) {
    return { emit: (event, payload) => this.io.emitToRoom(roomId, event, payload, this.id) };
  }
}

class FakeIo {
  constructor() {
    this.sockets = new Map();
  }

  use(handler) {
    this.middleware = handler;
  }

  on(event, handler) {
    if (event === 'connection') this.connectionHandler = handler;
  }

  to(target) {
    return {
      emit: (event, payload) => {
        const socket = this.sockets.get(target);
        if (socket) socket.emit(event, payload);
        else this.emitToRoom(target, event, payload, null);
      },
    };
  }

  emitToRoom(roomId, event, payload, excludedSocketId) {
    this.sockets.forEach((socket) => {
      if (socket.id !== excludedSocketId && socket.joinedRooms.has(roomId)) {
        socket.emit(event, payload);
      }
    });
  }

  async connect(socket) {
    socket.io = this;
    await new Promise((resolve, reject) => {
      this.middleware(socket, (error) => error ? reject(error) : resolve());
    });
    this.sockets.set(socket.id, socket);
    this.connectionHandler(socket);
  }
}

describe('room signaling', () => {
  const previousSecret = process.env.JWT_SECRET;
  const secret = 'test-secret-for-realtime';
  let io;
  let authorizeRoom;

  before(() => {
    process.env.JWT_SECRET = secret;
  });

  after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  beforeEach(() => {
    io = new FakeIo();
    authorizeRoom = async (roomId, userId) => (
      roomId === 'allowed-room' && userId !== 'blocked' ? { name: userId, isHost: userId === 'host' } : null
    );
    attachRoomSignaling(io, { authorizeRoom });
  });

  const makeSocket = (id, userId) => new FakeSocket(
    id,
    jwt.sign({ id: userId }, secret)
  );

  it('authenticates sockets from the HTTP-only session cookie', async () => {
    await assert.rejects(() => io.connect(new FakeSocket('unauthenticated', null)), /Authentication required/);
  });

  it('authorizes room joins and relays offers only to members', async () => {
    const host = makeSocket('host-socket', 'host');
    const candidate = makeSocket('candidate-socket', 'candidate');
    const blocked = makeSocket('blocked-socket', 'blocked');
    await Promise.all([io.connect(host), io.connect(candidate), io.connect(blocked)]);

    let hostJoin;
    await host.clientEmit('join-room', { roomId: 'allowed-room' }, (result) => { hostJoin = result; });
    let candidateJoin;
    await candidate.clientEmit('join-room', { roomId: 'allowed-room' }, (result) => { candidateJoin = result; });
    let deniedJoin;
    await blocked.clientEmit('join-room', { roomId: 'allowed-room' }, (result) => { deniedJoin = result; });

    assert.equal(hostJoin.success, true);
    assert.equal(candidateJoin.users[0].userId, 'host');
    assert.equal(deniedJoin.success, false);

    let relayAck;
    host.clientEmit('offer', {
      roomId: 'allowed-room',
      targetSocketId: candidate.id,
      sdp: { type: 'offer', sdp: 'test-sdp' },
    }, (result) => { relayAck = result; });

    assert.equal(relayAck.success, true);
    assert.equal(candidate.outgoing.at(-1).event, 'offer');
    assert.equal(candidate.outgoing.at(-1).payload.socketId, host.id);

    let blockedAck;
    host.clientEmit('offer', {
      targetSocketId: blocked.id,
      sdp: { type: 'offer', sdp: 'test-sdp' },
    }, (result) => { blockedAck = result; });
    assert.equal(blockedAck.success, false);
  });

  it('only allows the authorized host to end a room', async () => {
    const host = makeSocket('end-host', 'host');
    const candidate = makeSocket('end-candidate', 'candidate');
    await Promise.all([io.connect(host), io.connect(candidate)]);
    await host.clientEmit('join-room', { roomId: 'allowed-room' }, () => {});
    await candidate.clientEmit('join-room', { roomId: 'allowed-room' }, () => {});

    let candidateAck;
    candidate.clientEmit('end-room', (result) => { candidateAck = result; });
    assert.equal(candidateAck.success, false);

    let hostAck;
    host.clientEmit('end-room', (result) => { hostAck = result; });
    assert.equal(hostAck.success, true);
    assert.equal(candidate.outgoing.some((event) => event.event === 'meeting-ended'), true);

    let chatAck;
    candidate.clientEmit('chat-message', { message: 'after end' }, (result) => { chatAck = result; });
    assert.equal(candidate.outgoing.filter((event) => event.event === 'chat-message').length, 0);

    let rejoinAck;
    await candidate.clientEmit('leave-room');
    await candidate.clientEmit('join-room', { roomId: 'allowed-room' }, (result) => { rejoinAck = result; });
    assert.equal(rejoinAck.success, false);
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createPeerConnection } from './webrtc.js';

class FakePeerConnection {
  constructor(configuration) {
    this.configuration = configuration;
    this.tracks = [];
    this.senders = [];
  }

  addTrack(track, stream) {
    this.tracks.push({ track, stream });
    const sender = { track, replaceTrack: async (nextTrack) => { sender.track = nextTrack; } };
    this.senders.push(sender);
    return sender;
  }

  getSenders() {
    return this.senders;
  }
}

describe('createPeerConnection', () => {
  it('adds local tracks and forwards ICE candidates to the intended peer', () => {
    const events = [];
    const track = { kind: 'audio' };
    const stream = { getTracks: () => [track] };
    let peer;
    const socket = { emit: (...args) => events.push(args) };

    peer = createPeerConnection({
      socket,
      roomId: 'room-1',
      targetSocketId: 'peer-2',
      localStream: stream,
      createConnection: (configuration) => {
        peer = new FakePeerConnection(configuration);
        return peer;
      },
    });

    assert.equal(peer.tracks.length, 1);
    assert.equal(peer.tracks[0].track, track);

    peer.onicecandidate({ candidate: { toJSON: () => ({ candidate: 'candidate:1' }) } });
    assert.deepEqual(events[0], ['ice-candidate', {
      roomId: 'room-1',
      targetSocketId: 'peer-2',
      candidate: { candidate: 'candidate:1' },
    }]);
  });

  it('forwards remote tracks and connection state changes', () => {
    let peer;
    const streamEvent = { streams: [{}] };
    const tracks = [];
    const states = [];
    peer = createPeerConnection({
      socket: { emit: () => {} },
      roomId: 'room-1',
      targetSocketId: 'peer-2',
      onTrack: (event) => tracks.push(event),
      onStateChange: (state) => states.push(state),
      createConnection: (configuration) => {
        peer = new FakePeerConnection(configuration);
        return peer;
      },
    });

    peer.connectionState = 'connected';
    peer.ontrack(streamEvent);
    peer.onconnectionstatechange();

    assert.deepEqual(tracks, [streamEvent]);
    assert.deepEqual(states, ['connected']);
  });

  it('uses the active screen track for peers joining during screen sharing', () => {
    const cameraTrack = { kind: 'video', id: 'camera' };
    const screenTrack = { kind: 'video', id: 'screen' };
    let peer;
    createPeerConnection({
      socket: { emit: () => {} },
      roomId: 'room-1',
      targetSocketId: 'peer-2',
      localStream: { getTracks: () => [cameraTrack] },
      videoTrack: screenTrack,
      createConnection: (configuration) => {
        peer = new FakePeerConnection(configuration);
        return peer;
      },
    });

    assert.equal(peer.tracks[0].track, screenTrack);
  });

  it('passes provider-issued ICE servers to the peer connection', () => {
    const iceServers = [{ urls: 'turn:relay.example', username: 'temporary', credential: 'secret' }];
    let peer;

    createPeerConnection({
      socket: { emit: () => {} },
      roomId: 'room-1',
      targetSocketId: 'peer-2',
      iceServers,
      createConnection: (configuration) => {
        peer = new FakePeerConnection(configuration);
        return peer;
      },
    });

    assert.equal(peer.configuration.iceServers, iceServers);
  });
});

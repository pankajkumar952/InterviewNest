const jwt = require('jsonwebtoken');
const { getSessionToken } = require('./middleware/sessionCookie');

const MAX_ROOM_ID_LENGTH = 128;
const MAX_CHAT_MESSAGE_LENGTH = 2000;

function attachRoomSignaling(io, { authorizeRoom }) {
  if (typeof authorizeRoom !== 'function') {
    throw new TypeError('authorizeRoom must be a function');
  }

  io.use((socket, next) => {
    const token = getSessionToken(socket.handshake.headers.cookie || '');
    if (typeof token !== 'string' || !process.env.JWT_SECRET) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded.id) return next(new Error('Invalid authentication token'));
      socket.data.userId = decoded.id.toString();
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  const rooms = new Map();
  const endedRooms = new Set();

  const removeMember = (socket) => {
    const roomId = socket.data.roomId;
    if (!roomId) return;

    const members = rooms.get(roomId);
    const member = members?.get(socket.id);
    members?.delete(socket.id);
    socket.to(roomId).emit('user-left', {
      socketId: socket.id,
      userId: socket.data.userId,
    });

    if (members?.size === 0) {
      rooms.delete(roomId);
      endedRooms.delete(roomId);
    }
    delete socket.data.roomId;
    return member;
  };

  io.on('connection', (socket) => {
    socket.on('join-room', async (payload = {}, acknowledge) => {
      const ack = typeof acknowledge === 'function' ? acknowledge : () => {};
      const roomId = payload.roomId;

      if (typeof roomId !== 'string' || !roomId.trim() || roomId.length > MAX_ROOM_ID_LENGTH) {
        return ack({ success: false, message: 'A valid room ID is required' });
      }
      if (endedRooms.has(roomId)) {
        return ack({ success: false, message: 'This room has ended' });
      }
      if (socket.data.roomId) {
        return ack({
          success: false,
          message: socket.data.roomId === roomId
            ? 'Already joined this room'
            : 'Leave the current room before joining another',
        });
      }

      try {
        const identity = await authorizeRoom(roomId, socket.data.userId);
        if (!identity) return ack({ success: false, message: 'Room access denied' });

        const members = rooms.get(roomId) || new Map();
        const existingUsers = Array.from(members.values());
        const user = {
          socketId: socket.id,
          userId: socket.data.userId,
          userName: identity.name || 'User',
        };

        await socket.join(roomId);
        members.set(socket.id, user);
        rooms.set(roomId, members);
        socket.data.roomId = roomId;
        socket.data.userName = user.userName;
        socket.data.isHost = Boolean(identity.isHost);

        socket.emit('room-users', existingUsers);
        socket.to(roomId).emit('user-joined', user);
        ack({ success: true, users: existingUsers, isHost: socket.data.isHost });
      } catch (error) {
        console.error('Socket room authorization failed:', error.message);
        ack({ success: false, message: 'Could not join this room' });
      }
    });

    const relaySignal = (eventName, property) => (payload = {}, acknowledge) => {
      const ack = typeof acknowledge === 'function' ? acknowledge : () => {};
      const roomId = socket.data.roomId;
      const targetSocketId = payload.targetSocketId;
      const members = roomId && rooms.get(roomId);

      if (
        !members ||
        endedRooms.has(roomId) ||
        typeof targetSocketId !== 'string' ||
        targetSocketId === socket.id ||
        !members.has(targetSocketId) ||
        !payload[property]
      ) {
        return ack({ success: false, message: 'Invalid signaling target or payload' });
      }

      io.to(targetSocketId).emit(eventName, {
        [property]: payload[property],
        socketId: socket.id,
        userId: socket.data.userId,
        userName: socket.data.userName,
      });
      ack({ success: true });
    };

    socket.on('offer', relaySignal('offer', 'sdp'));
    socket.on('answer', relaySignal('answer', 'sdp'));
    socket.on('ice-candidate', relaySignal('ice-candidate', 'candidate'));

    socket.on('chat-message', (payload = {}) => {
      const roomId = socket.data.roomId;
      const message = typeof payload.message === 'string' ? payload.message.trim() : '';
      if (!roomId || endedRooms.has(roomId) || !message || message.length > MAX_CHAT_MESSAGE_LENGTH) return;

      io.to(roomId).emit('chat-message', {
        message,
        userId: socket.data.userId,
        userName: socket.data.userName,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('end-room', (acknowledge) => {
      const ack = typeof acknowledge === 'function' ? acknowledge : () => {};
      if (!socket.data.roomId || !socket.data.isHost) {
        return ack({ success: false, message: 'Only the meeting host can end the room' });
      }
      endedRooms.add(socket.data.roomId);
      io.to(socket.data.roomId).emit('meeting-ended');
      ack({ success: true });
    });

    socket.on('leave-room', () => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      removeMember(socket);
      socket.leave(roomId);
    });

    socket.on('disconnect', () => removeMember(socket));
  });

  return io;
}

module.exports = { attachRoomSignaling };

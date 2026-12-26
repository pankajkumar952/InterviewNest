export const FALLBACK_ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

export function createPeerConnection({
  socket,
  roomId,
  targetSocketId,
  localStream,
  videoTrack,
  iceServers = FALLBACK_ICE_SERVERS,
  onTrack,
  onStateChange,
  createConnection = (configuration) => new RTCPeerConnection(configuration),
}) {
  const peer = createConnection({ iceServers });

  localStream?.getTracks().forEach((track) => {
    peer.addTrack(track.kind === 'video' && videoTrack ? videoTrack : track, localStream);
  });

  peer.ontrack = (event) => onTrack?.(event);
  peer.onicecandidate = (event) => {
    if (!event.candidate) return;
    socket.emit('ice-candidate', {
      roomId,
      targetSocketId,
      candidate: event.candidate.toJSON?.() || event.candidate,
    });
  };
  peer.onconnectionstatechange = () => onStateChange?.(peer.connectionState);

  return peer;
}

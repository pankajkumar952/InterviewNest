import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  BrainCircuit,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  MonitorUp,
  MessageCircle,
  PhoneOff,
  ScanFace,
  Send,
  Users,
  X,
} from 'lucide-react';
import { BACKEND_URL, endMeeting as endMeetingRequest, getIceServers, joinMeeting } from '../api/api';
import { createPeerConnection, FALLBACK_ICE_SERVERS } from '../webrtc';
import './VideoCall.css';

const FaceAnalyzer = lazy(() => import('../components/FaceAnalyzer'));
const FaceReport = lazy(() => import('../components/FaceReport'));
const HeyGenAvatar = lazy(() => import('../components/HeyGenAvatar'));

function readCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
}

function VideoCall() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const user = useMemo(readCurrentUser, []);

  const [remoteStreams, setRemoteStreams] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [roomUsers, setRoomUsers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [error, setError] = useState('');
  const [faceAnalysisOn, setFaceAnalysisOn] = useState(false);
  const [faceAnalyzerMounted, setFaceAnalyzerMounted] = useState(false);
  const [faceReport, setFaceReport] = useState(null);
  const [showFaceReport, setShowFaceReport] = useState(false);
  const [networkNotice, setNetworkNotice] = useState('');

  const localVideoRef = useRef(null);
  const socketRef = useRef(null);
  const socketListenersRef = useRef([]);
  const localStreamRef = useRef(null);
  const iceServersRef = useRef(FALLBACK_ICE_SERVERS);
  const screenStreamRef = useRef(null);
  const currentVideoTrackRef = useRef(null);
  const peersRef = useRef(new Map());
  const pendingIceRef = useRef(new Map());
  const leavingRef = useRef(false);
  const leaveCallRef = useRef(null);
  const pendingExitRef = useRef(false);

  const addChatMessage = useCallback((message, type = 'user') => {
    setChatMessages((current) => [...current, {
      message,
      type,
      time: new Date(),
    }].slice(-100));
  }, []);

  const createPeer = useCallback((targetSocketId, shouldOffer, userId, userName) => {
    const existing = peersRef.current.get(targetSocketId);
    if (existing) return existing;

    const socket = socketRef.current;
    const stream = localStreamRef.current;
    if (!socket || !stream) return null;

    const peer = createPeerConnection({
      socket,
      roomId,
      targetSocketId,
      localStream: stream,
      videoTrack: currentVideoTrackRef.current,
      iceServers: iceServersRef.current,
      onTrack: (event) => {
        const remoteStream = event.streams?.[0] || new MediaStream([event.track]);
        setRemoteStreams((current) => {
          const item = { socketId: targetSocketId, userId, userName, stream: remoteStream };
          return current.some((entry) => entry.socketId === targetSocketId)
            ? current.map((entry) => entry.socketId === targetSocketId ? item : entry)
            : [...current, item];
        });
      },
      onStateChange: (state) => {
        if (state === 'failed') {
          addChatMessage(`Connection to ${userName || 'a participant'} failed. Check network connectivity.`, 'system');
        }
      },
    });

    peersRef.current.set(targetSocketId, { peer, userId, userName });

    if (shouldOffer) {
      peer.createOffer()
        .then((offer) => peer.setLocalDescription(offer))
        .then(() => socket.emit('offer', {
          roomId,
          targetSocketId,
          sdp: peer.localDescription,
        }))
        .catch((offerError) => {
          console.error('Could not create WebRTC offer:', offerError);
          setError('Could not establish a peer connection. Please retry the call.');
        });
    }

    return peer;
  }, [addChatMessage, roomId]);

  const applyPendingIce = useCallback(async (socketId, peer) => {
    const candidates = pendingIceRef.current.get(socketId) || [];
    pendingIceRef.current.delete(socketId);
    for (const candidate of candidates) {
      await peer.addIceCandidate(candidate);
    }
  }, []);

  const removePeer = useCallback((socketId) => {
    const connection = peersRef.current.get(socketId)?.peer;
    connection?.close();
    peersRef.current.delete(socketId);
    pendingIceRef.current.delete(socketId);
    setRemoteStreams((current) => current.filter((entry) => entry.socketId !== socketId));
  }, []);

  const cleanupMedia = useCallback(() => {
    const socket = socketRef.current;
    socket?.emit('leave-room');
    socketListenersRef.current.forEach(({ registeredSocket, event, handler }) => {
      registeredSocket.off(event, handler);
    });
    socketListenersRef.current = [];
    socketRef.current?.disconnect();
    socketRef.current = null;
    peersRef.current.forEach(({ peer }) => peer.close());
    peersRef.current.clear();
    pendingIceRef.current.clear();
    screenStreamRef.current?.getVideoTracks().forEach((track) => { track.onended = null; });
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current?.getTracks().forEach((track) => { track.onended = null; track.stop(); });
    localStreamRef.current = null;
    screenStreamRef.current = null;
    currentVideoTrackRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    setRemoteStreams([]);
  }, []);

  const leaveCall = useCallback(async ({ endMeeting = isHost } = {}) => {
    if (leavingRef.current) return;
    leavingRef.current = true;

    if (endMeeting) {
      try {
        await endMeetingRequest(roomId);
        socketRef.current?.emit('end-room');
      } catch (leaveError) {
        console.error('Could not end meeting:', leaveError);
        setError('The meeting could not be ended on the server.');
        leavingRef.current = false;
        return;
      }
    }

    if (faceAnalysisOn) {
      pendingExitRef.current = true;
      setFaceAnalysisOn(false);
      return;
    }

    setFaceAnalysisOn(false);
    cleanupMedia();
    if (faceReport) setShowFaceReport(true);
    else navigate('/dashboard');
  }, [cleanupMedia, faceAnalysisOn, faceReport, isHost, navigate, roomId]);
  leaveCallRef.current = leaveCall;

  useEffect(() => {
    let cancelled = false;
    let socket;

    const initialize = async () => {
      if (!user.id) {
        navigate('/login');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        localStreamRef.current = stream;
        currentVideoTrackRef.current = stream.getVideoTracks()[0] || null;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const joinResponse = await joinMeeting(roomId);
        if (cancelled) return;
        setIsHost(Boolean(joinResponse.data.meeting.isHost));

        try {
          const iceResponse = await getIceServers();
          if (!iceResponse.data.success || !Array.isArray(iceResponse.data.iceServers)) {
            throw new Error('The server returned an invalid ICE server configuration');
          }
          iceServersRef.current = iceResponse.data.iceServers;
          if (!iceResponse.data.turnConfigured) {
            setNetworkNotice('Using STUN-only connectivity. Some restrictive networks may not connect.');
          }
        } catch (turnError) {
          console.error('Could not load TURN credentials:', turnError);
          iceServersRef.current = FALLBACK_ICE_SERVERS;
          setNetworkNotice('TURN credentials are unavailable; trying STUN-only connectivity.');
        }
        if (cancelled) return;

        const { default: io } = await import('socket.io-client');
        if (cancelled) return;
        socket = io(BACKEND_URL, {
          autoConnect: false,
          withCredentials: true,
        });
        socketRef.current = socket;
        const listen = (event, handler) => {
          socket.on(event, handler);
          socketListenersRef.current.push({ registeredSocket: socket, event, handler });
        };

        listen('connect', () => {
          socket.emit('join-room', { roomId }, (result) => {
            if (!result?.success) {
              setError(result?.message || 'You cannot join this meeting.');
              return;
            }
            setIsHost(Boolean(result.isHost));
            setRoomUsers([
              ...result.users,
              { socketId: socket.id, userId: user.id, userName: user.name },
            ]);
          });
        });
        listen('connect_error', (connectError) => {
          console.error('Socket connection failed:', connectError.message);
          setError('Real-time connection failed. Check the server and your network.');
        });
        listen('room-users', (users) => {
          const self = { socketId: socket.id, userId: user.id, userName: user.name };
          users.forEach((roomUser) => {
            createPeer(roomUser.socketId, false, roomUser.userId, roomUser.userName);
          });
          setRoomUsers([...users, self]);
        });
        listen('user-joined', (roomUser) => {
          setRoomUsers((current) => [...current.filter((item) => item.socketId !== roomUser.socketId), roomUser]);
          addChatMessage(`${roomUser.userName} joined the call`, 'system');
          createPeer(roomUser.socketId, true, roomUser.userId, roomUser.userName);
        });
        listen('user-left', ({ socketId, userName }) => {
          removePeer(socketId);
          setRoomUsers((current) => current.filter((item) => item.socketId !== socketId));
          addChatMessage(`${userName || 'A participant'} left the call`, 'system');
        });
        listen('offer', async ({ sdp, socketId, userId, userName }) => {
          try {
            const peer = createPeer(socketId, false, userId, userName);
            if (!peer) throw new Error('Peer connection is unavailable');
            await peer.setRemoteDescription(sdp);
            await applyPendingIce(socketId, peer);
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            socket.emit('answer', { roomId, targetSocketId: socketId, sdp: peer.localDescription });
          } catch (signalError) {
            console.error('Could not handle WebRTC offer:', signalError);
            setError('Could not negotiate a peer connection.');
          }
        });
        listen('answer', async ({ sdp, socketId }) => {
          try {
            const peer = peersRef.current.get(socketId)?.peer;
            if (!peer) return;
            await peer.setRemoteDescription(sdp);
            await applyPendingIce(socketId, peer);
          } catch (signalError) {
            console.error('Could not handle WebRTC answer:', signalError);
            setError('Could not finish negotiating the peer connection.');
          }
        });
        listen('ice-candidate', async ({ candidate, socketId }) => {
          const peer = peersRef.current.get(socketId)?.peer;
          if (!peer || !peer.remoteDescription) {
            const pending = pendingIceRef.current.get(socketId) || [];
            if (pending.length >= 256) {
              console.warn('Dropping excess pending ICE candidates for peer:', socketId);
              return;
            }
            pending.push(candidate);
            pendingIceRef.current.set(socketId, pending);
            return;
          }
          try {
            await peer.addIceCandidate(candidate);
          } catch (signalError) {
            console.error('Could not add ICE candidate:', signalError);
          }
        });
        listen('chat-message', ({ message, userName }) => {
          addChatMessage(`${userName}: ${message}`, 'user');
        });
        listen('meeting-ended', () => {
          addChatMessage('The host ended this meeting.', 'system');
          leaveCallRef.current?.({ endMeeting: false });
        });
        listen('disconnect', () => {
          peersRef.current.forEach(({ peer }) => peer.close());
          peersRef.current.clear();
          pendingIceRef.current.clear();
          setRemoteStreams([]);
          setRoomUsers([]);
        });

        socket.connect();
      } catch (mediaError) {
        console.error('Could not initialize the call:', mediaError);
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((track) => track.stop());
          localStreamRef.current = null;
        }
        setError(
          mediaError.response?.data?.message ||
          'Could not access the meeting or camera/microphone. Check permissions and try again.'
        );
      }
    };

    initialize();
    return () => {
      cancelled = true;
      socket?.emit('leave-room');
      cleanupMedia();
    };
  }, [
    addChatMessage,
    applyPendingIce,
    cleanupMedia,
    createPeer,
    navigate,
    removePeer,
    roomId,
    user,
  ]);

  const toggleAudio = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
  };

  const toggleVideo = () => {
    const track = currentVideoTrackRef.current;
    if (!track) return;
    track.enabled = !track.enabled;
    setIsVideoOff(!track.enabled);
  };

  const stopScreenShare = useCallback(async () => {
    const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
    if (!cameraTrack) return;

    const replacements = [];
    peersRef.current.forEach(({ peer }) => {
      const sender = peer.getSenders().find((item) => item.track?.kind === 'video');
      if (sender) replacements.push(sender.replaceTrack(cameraTrack));
    });
    await Promise.all(replacements);

    screenStreamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    screenStreamRef.current = null;
    currentVideoTrackRef.current = cameraTrack;
    cameraTrack.enabled = !isVideoOff;
    if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
    setIsScreenSharing(false);
  }, [isVideoOff]);

  const shareScreen = async () => {
    if (isScreenSharing) {
      try {
        await stopScreenShare();
      } catch (shareError) {
        console.error('Could not restore camera video:', shareError);
        setError('Could not restore your camera stream.');
      }
      return;
    }

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getVideoTracks()[0];
      if (!screenTrack) return;

      const replacements = [];
      peersRef.current.forEach(({ peer }) => {
        const sender = peer.getSenders().find((item) => item.track?.kind === 'video');
        if (sender) replacements.push(sender.replaceTrack(screenTrack));
      });
      await Promise.all(replacements);

      screenStreamRef.current = screenStream;
      currentVideoTrackRef.current = screenTrack;
      if (localVideoRef.current) localVideoRef.current.srcObject = screenStream;
      setIsScreenSharing(true);
      screenTrack.onended = () => {
        stopScreenShare().catch((shareError) => {
          console.error('Could not restore camera video:', shareError);
        });
      };
    } catch (shareError) {
      if (shareError.name !== 'NotAllowedError') {
        console.error('Could not share screen:', shareError);
        setError('Screen sharing failed. Check browser permissions and try again.');
      }
    }
  };

  const sendMessage = () => {
    const message = chatInput.trim();
    if (!message || !socketRef.current?.connected) return;
    socketRef.current.emit('chat-message', { message });
    setChatInput('');
  };

  const handleFaceReport = useCallback((report) => {
    if (report) setFaceReport(report);
    if (!pendingExitRef.current) return;
    pendingExitRef.current = false;
    cleanupMedia();
    if (report) setShowFaceReport(true);
    else navigate('/dashboard');
  }, [cleanupMedia, navigate]);

  return (
    <div className="video-call-container">
      {error && <div className="call-error" role="alert">{error}</div>}
      {networkNotice && <div className="call-notice" role="status">{networkNotice}</div>}
      <div className="video-main">
        <div className="video-grid">
          <div className="video-wrapper local-video" style={{ position: 'relative' }}>
            <video ref={localVideoRef} autoPlay muted playsInline className="video-element" />
            {faceAnalyzerMounted && (
              <Suspense fallback={null}>
                <FaceAnalyzer
                  videoRef={localVideoRef}
                  isActive={faceAnalysisOn}
                  onReport={handleFaceReport}
                />
              </Suspense>
            )}
            <div className="video-label">You {isScreenSharing && '(Screen)'}</div>
          </div>

          {remoteStreams.map((item) => (
            <div key={item.socketId} className="video-wrapper remote-video">
              <video
                autoPlay
                playsInline
                className="video-element"
                ref={(element) => {
                  if (element && element.srcObject !== item.stream) element.srcObject = item.stream;
                }}
              />
              <div className="video-label">{item.userName || 'Participant'}</div>
            </div>
          ))}

          {[...Array(Math.max(0, 3 - remoteStreams.length))].map((_, index) => (
            <div key={`empty-${index}`} className="video-wrapper empty-slot">
              <div className="empty-label">Waiting for participant...</div>
            </div>
          ))}
        </div>
      </div>

      <div className="video-controls">
        <div className="controls-left">
          <span className="room-info">Room: {roomId?.substring(0, 8)}...</span>
        </div>
        <div className="controls-center">
          <button type="button" onClick={toggleAudio} className={`control-btn ${isMuted ? 'btn-danger' : 'btn-active'}`}
            title={isMuted ? 'Unmute' : 'Mute'} aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}>
            {isMuted ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
          </button>
          <button type="button" onClick={toggleVideo} className={`control-btn ${isVideoOff ? 'btn-danger' : 'btn-active'}`}
            title={isVideoOff ? 'Turn on camera' : 'Turn off camera'} aria-label={isVideoOff ? 'Turn on camera' : 'Turn off camera'}>
            {isVideoOff ? <CameraOff aria-hidden="true" /> : <Camera aria-hidden="true" />}
          </button>
          <button type="button" onClick={shareScreen} className={`control-btn ${isScreenSharing ? 'btn-active' : ''}`}
            title="Share screen" aria-label="Share screen"><MonitorUp aria-hidden="true" /></button>
          <button onClick={() => {
            if (!faceAnalysisOn) setFaceAnalyzerMounted(true);
            setFaceAnalysisOn((active) => !active);
          }}
            className={`control-btn ${faceAnalysisOn ? 'btn-active' : ''}`}
            title={faceAnalysisOn ? 'Stop face analysis' : 'Start face analysis'}
            aria-label={faceAnalysisOn ? 'Stop face analysis' : 'Start face analysis'}><ScanFace aria-hidden="true" /></button>
          <button type="button" onClick={() => setShowChat((visible) => !visible)}
            className="control-btn" title="Toggle chat" aria-label="Toggle chat"><MessageCircle aria-hidden="true" /></button>
          <button type="button" onClick={() => setShowAI((visible) => !visible)}
            className="control-btn btn-ai" title="AI Interview Assistant" aria-label="AI Interview Assistant">
            <BrainCircuit aria-hidden="true" />
          </button>
          <button type="button" onClick={() => leaveCall()} className="control-btn btn-danger leave-btn"
            title={isHost ? 'End call' : 'Leave call'}><PhoneOff aria-hidden="true" /> {isHost ? 'End Call' : 'Leave Call'}</button>
        </div>
        <div className="controls-right">
          <span className="participants-count"><Users aria-hidden="true" /> {roomUsers.length}</span>
          {faceReport && !faceAnalysisOn && (
            <button onClick={() => setShowFaceReport(true)} className="face-report-button">
              Behaviour Report
            </button>
          )}
        </div>
      </div>

      {showChat && (
        <div className="chat-sidebar">
          <div className="chat-header">
            <h3>Chat</h3>
            <button type="button" onClick={() => setShowChat(false)} className="close-chat" aria-label="Close chat">
              <X aria-hidden="true" />
            </button>
          </div>
          <div className="chat-messages">
            {chatMessages.map((message, index) => (
              <div key={`${message.time.getTime()}-${index}`} className={`chat-message ${message.type}`}>
                <span className="message-text">{message.message}</span>
                <span className="message-time">
                  {message.time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
          <div className="chat-input-area">
            <input type="text" placeholder="Type a message..." aria-label="Type a message" value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && sendMessage()} className="chat-input" />
            <button type="button" onClick={sendMessage} className="send-btn" aria-label="Send message">
              <Send aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {showAI && (
        <Suspense fallback={<div role="status" aria-live="polite">Loading AI assistant…</div>}>
          <HeyGenAvatar onClose={() => setShowAI(false)} />
        </Suspense>
      )}
      {showFaceReport && faceReport && (
        <Suspense fallback={null}>
          <FaceReport report={faceReport} onClose={() => {
            setShowFaceReport(false);
            navigate('/dashboard');
          }} />
        </Suspense>
      )}
    </div>
  );
}

export default VideoCall;

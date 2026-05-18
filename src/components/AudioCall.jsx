import { useState, useEffect, useRef } from "react";
import { socket } from "../socket";

export default function AudioCall({ playerData }) {
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");

  // STUN servers for ICE candidate discovery
  const servers = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ],
  };

  // Initialize audio-only stream
  const initAudio = async () => {
    try {
      console.log("[AudioCall] Requesting microphone permission...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: true,
      });

      localStreamRef.current = stream;
      console.log("[AudioCall] ✅ Microphone initialized");
    } catch (error) {
      console.error("[AudioCall] Error accessing microphone:", error);
      setConnectionStatus("Mic unavailable");
    }
  };

  // Toggle mute
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
      console.log(`[AudioCall] ${!isMuted ? "Muted" : "Unmuted"}`);
    }
  };

  // Create RTCPeerConnection (audio-only)
  const createPeerConnection = () => {
    if (peerConnectionRef.current) return peerConnectionRef.current;

    console.log("[AudioCall] Creating peer connection...");
    const pc = new RTCPeerConnection(servers);

    // Add local audio tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // Connection state monitoring
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log(`[AudioCall] Connection state: ${state}`);
      if (state === "connected") {
        setIsConnected(true);
        setConnectionStatus("Connected");
      } else if (state === "failed" || state === "disconnected") {
        setIsConnected(false);
        setConnectionStatus("Disconnected");
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log(`[AudioCall] ICE state: ${pc.iceConnectionState}`);
      if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
        setIsConnected(true);
        setConnectionStatus("Connected");
      }
    };

    // Handle incoming remote audio
    pc.ontrack = (event) => {
      console.log("[AudioCall] ✅ Remote audio received!");
      if (remoteAudioRef.current && event.streams[0]) {
        remoteAudioRef.current.srcObject = event.streams[0];
      }
    };

    // Send ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", {
          candidate: event.candidate,
          roomId: playerData.roomId,
        });
      }
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  // Create and send offer
  const createOffer = async () => {
    try {
      const pc = createPeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("offer", { offer, roomId: playerData.roomId });
      console.log("[AudioCall] ✅ Offer sent");
    } catch (error) {
      console.error("[AudioCall] Error creating offer:", error);
    }
  };

  // Create and send answer
  const createAnswer = async (offer) => {
    try {
      const pc = createPeerConnection();
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("answer", { answer, roomId: playerData.roomId });
      console.log("[AudioCall] ✅ Answer sent");
    } catch (error) {
      console.error("[AudioCall] Error creating answer:", error);
    }
  };

  useEffect(() => {
    initAudio();

    socket.on("gameStart", () => {
      console.log("[AudioCall] Game started - initiating audio call");
      setTimeout(() => {
        if (playerData.color === "white") {
          createOffer();
        }
      }, 500);
    });

    socket.on("offer", async ({ offer }) => {
      await createAnswer(offer);
    });

    socket.on("answer", async ({ answer }) => {
      try {
        const pc = peerConnectionRef.current;
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (error) {
        console.error("[AudioCall] Error setting remote description:", error);
      }
    });

    socket.on("ice-candidate", async ({ candidate }) => {
      try {
        const pc = peerConnectionRef.current;
        if (pc && candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (error) {
        console.error("[AudioCall] Error adding ICE candidate:", error);
      }
    });

    return () => {
      socket.off("gameStart");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, [playerData]);

  return (
    <>
      {/* Hidden audio element for remote playback */}
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {/* Compact floating audio bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          padding: "10px 20px",
          background: "rgba(26, 26, 26, 0.95)",
          borderRadius: "40px",
          border: `1px solid ${isConnected ? "rgba(74, 158, 255, 0.3)" : "#333"}`,
          backdropFilter: "blur(10px)",
          boxShadow: isConnected
            ? "0 4px 20px rgba(74, 158, 255, 0.15)"
            : "0 4px 12px rgba(0, 0, 0, 0.3)",
          transition: "all 0.4s ease",
        }}
      >
        {/* Connection status indicator */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          {/* Pulsing dot */}
          <div
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: isConnected ? "#4ade80" : "#fbbf24",
              boxShadow: isConnected
                ? "0 0 8px rgba(74, 222, 128, 0.6)"
                : "0 0 8px rgba(251, 191, 36, 0.4)",
              animation: isConnected ? "none" : "pulse 1.5s ease-in-out infinite",
            }}
          />
          <span
            style={{
              fontSize: "12px",
              color: isConnected ? "#4ade80" : "#fbbf24",
              fontWeight: "500",
              letterSpacing: "0.3px",
            }}
          >
            {connectionStatus}
          </span>
        </div>

        {/* Divider */}
        <div
          style={{
            width: "1px",
            height: "20px",
            background: "#333",
          }}
        />

        {/* Mute toggle button */}
        <button
          id="mobile-mute-btn"
          onClick={toggleMute}
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            border: `2px solid ${isMuted ? "#ff4444" : "#555"}`,
            background: isMuted ? "rgba(255, 68, 68, 0.15)" : "transparent",
            color: isMuted ? "#ff4444" : "#aaa",
            fontSize: "16px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "all 0.3s ease",
            padding: 0,
          }}
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? "🔇" : "🎙️"}
        </button>
      </div>

      {/* Pulse animation keyframes */}
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(0.85); }
          }
        `}
      </style>
    </>
  );
}

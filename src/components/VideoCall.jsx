import { useState, useEffect, useRef } from "react";
import { socket } from "../socket";

export default function VideoCall({ playerData }) {
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  // STUN servers for ICE candidate discovery
  const servers = {
    iceServers: [
      {
        urls: "stun:stun.l.google.com:19302",
      },
      {
        urls: "stun:stun1.l.google.com:19302",
      },
    ],
  };

  // Initialize media streams (camera + microphone)
  const initMedia = async () => {
    try {
      console.log("[WebRTC] Requesting camera/microphone permissions...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      });

      localStreamRef.current = stream;
      const localVideoElement = document.getElementById("localVideo");
      if (localVideoElement) {
        localVideoElement.srcObject = stream;
        console.log("[WebRTC] ✅ Local video stream attached");
      }

      console.log("[WebRTC] ✅ Local media initialized");
      console.log("[WebRTC] Tracks:", stream.getTracks().map(t => t.kind));
    } catch (error) {
      console.error("[WebRTC] Error accessing media devices:", error);
      alert(
        "Unable to access camera/microphone. Check permissions and try again."
      );
    }
  };

  // Toggle microphone mute/unmute
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
      console.log(`[WebRTC] Microphone ${!isMuted ? "muted" : "unmuted"}`);
    }
  };

  // Toggle camera on/off
  const toggleCamera = () => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      videoTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsCameraOff(!isCameraOff);
      console.log(`[WebRTC] Camera ${!isCameraOff ? "off" : "on"}`);
    }
  };

  // Create RTCPeerConnection
  const createPeerConnection = () => {
    if (peerConnectionRef.current) return peerConnectionRef.current;

    console.log("[WebRTC] Creating peer connection...");
    const peerConnection = new RTCPeerConnection(servers);

    // Add local stream tracks
    if (localStreamRef.current) {
      console.log("[WebRTC] Adding local tracks to peer connection...");
      localStreamRef.current.getTracks().forEach((track) => {
        console.log(`[WebRTC] Adding track:`, track.kind, track.enabled);
        peerConnection.addTrack(track, localStreamRef.current);
      });
    } else {
      console.warn("[WebRTC] No local stream available!");
    }

    // Monitor connection state
    peerConnection.onconnectionstatechange = () => {
      console.log(
        `[WebRTC] Connection state changed: ${peerConnection.connectionState}`
      );
      if (peerConnection.connectionState === "failed") {
        console.error("[WebRTC] Connection failed!");
      }
    };

    // Monitor ICE connection state
    peerConnection.oniceconnectionstatechange = () => {
      console.log(
        `[WebRTC] ICE connection state: ${peerConnection.iceConnectionState}`
      );
    };

    // Monitor signaling state
    peerConnection.onsignalingstatechange = () => {
      console.log(
        `[WebRTC] Signaling state changed: ${peerConnection.signalingState}`
      );
    };

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      console.log("[WebRTC] ✅ REMOTE STREAM RECEIVED!", event);
      console.log("[WebRTC] Remote streams:", event.streams);
      console.log("[WebRTC] Track kind:", event.track.kind);

      const remoteVideoElement = document.getElementById("remoteVideo");
      const placeholder = document.getElementById("remoteVideoPlaceholder");

      if (remoteVideoElement && event.streams[0]) {
        remoteVideoElement.srcObject = event.streams[0];
        console.log("[WebRTC] Remote video stream attached");

        // Show video, hide placeholder
        remoteVideoElement.style.display = "block";
        if (placeholder) {
          placeholder.style.display = "none";
        }
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log("[WebRTC] Emitting ICE candidate");
        socket.emit("ice-candidate", {
          candidate: event.candidate,
          roomId: playerData.roomId,
        });
      } else {
        console.log("[WebRTC] ICE candidate gathering complete");
      }
    };

    peerConnectionRef.current = peerConnection;
    return peerConnection;
  };

  // Create and send offer (usually white player)
  const createOffer = async () => {
    try {
      console.log("[WebRTC] Creating offer...");
      const peerConnection = createPeerConnection();
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      socket.emit("offer", {
        offer,
        roomId: playerData.roomId,
      });

      console.log("[WebRTC] ✅ Offer sent");
    } catch (error) {
      console.error("[WebRTC] ❌ Error creating offer:", error);
    }
  };

  // Create and send answer (usually black player)
  const createAnswer = async (offer) => {
    try {
      console.log("[WebRTC] Creating answer...");
      const peerConnection = createPeerConnection();
      console.log("[WebRTC] Setting remote description from offer...");
      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      socket.emit("answer", {
        answer,
        roomId: playerData.roomId,
      });

      console.log("[WebRTC] ✅ Answer sent");
    } catch (error) {
      console.error("[WebRTC] ❌ Error creating answer:", error);
    }
  };

  useEffect(() => {
    // Initialize media on component mount
    initMedia();

    // Game start - initiate WebRTC offer/answer
    socket.on("gameStart", () => {
      console.log("[WebRTC] Game started - initiating video call");
      setTimeout(() => {
        // White initiates offer, black will respond
        if (playerData.color === "white") {
          console.log("[WebRTC] White player - creating offer");
          createOffer();
        } else {
          console.log("[WebRTC] Black player - waiting for offer...");
        }
      }, 500);
    });

    // WebRTC signaling - receive offer
    socket.on("offer", async ({ offer }) => {
      console.log("[WebRTC] ✅ Received offer from caller");
      await createAnswer(offer);
    });

    // WebRTC signaling - receive answer
    socket.on("answer", async ({ answer }) => {
      console.log("[WebRTC] ✅ Received answer from callee");
      try {
        const peerConnection = peerConnectionRef.current;
        if (peerConnection) {
          await peerConnection.setRemoteDescription(
            new RTCSessionDescription(answer)
          );
          console.log("[WebRTC] Remote description set");
        } else {
          console.warn("[WebRTC] No peer connection available");
        }
      } catch (error) {
        console.error("[WebRTC] Error setting remote description:", error);
      }
    });

    // WebRTC signaling - receive ICE candidates
    socket.on("ice-candidate", async ({ candidate }) => {
      console.log("[WebRTC] Received ICE candidate");
      try {
        const peerConnection = peerConnectionRef.current;
        if (peerConnection && candidate) {
          await peerConnection.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
          console.log("[WebRTC] ICE candidate added");
        }
      } catch (error) {
        console.error("[WebRTC] Error adding ICE candidate:", error);
      }
    });

    return () => {
      socket.off("gameStart");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");

      // Cleanup media and peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, [playerData]);

  // Shared button style
  const controlBtnStyle = (isActive, activeColor) => ({
    width: "48px",
    height: "48px",
    borderRadius: "50%",
    border: `2px solid ${isActive ? activeColor : "#555"}`,
    background: isActive ? `${activeColor}22` : "transparent",
    color: isActive ? activeColor : "#aaa",
    fontSize: "20px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.3s ease",
    position: "relative",
  });

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        padding: "40px",
        background: "#0a0a0a",
        overflow: "hidden",
      }}
    >
      {/* Remote Video Container */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "#000",
          borderRadius: "12px",
          border: "2px solid #333",
          overflow: "hidden",
          position: "relative",
          minHeight: "300px",
        }}
      >
        <video
          id="remoteVideo"
          autoPlay
          playsInline
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "none",
          }}
        />
        <div
          id="remoteVideoPlaceholder"
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            height: "100%",
            background: "linear-gradient(135deg, #1a1a1a, #0f0f0f)",
          }}
        >
          <div
            style={{
              fontSize: "48px",
              marginBottom: "12px",
            }}
          >
            👤
          </div>
          <div
            style={{
              fontSize: "16px",
              color: "#888",
            }}
          >
            Waiting for opponent...
          </div>
        </div>
      </div>

      {/* Local Video Container */}
      <div
        style={{
          flex: 0.8,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "#1a1a1a",
          borderRadius: "12px",
          border: `2px solid ${isCameraOff ? "#ff4444" : "#444"}`,
          overflow: "hidden",
          position: "relative",
          minHeight: "200px",
          transition: "border-color 0.3s ease",
        }}
      >
        <video
          id="localVideo"
          autoPlay
          muted
          playsInline
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: "scaleX(-1)",
            display: isCameraOff ? "none" : "block",
          }}
        />

        {/* Camera Off Overlay */}
        {isCameraOff && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              width: "100%",
              height: "100%",
              background: "linear-gradient(135deg, #1a1a1a, #111)",
              position: "absolute",
              top: 0,
              left: 0,
            }}
          >
            <div style={{ fontSize: "40px", marginBottom: "8px", opacity: 0.5 }}>
              🚫
            </div>
            <div style={{ fontSize: "13px", color: "#666" }}>
              Camera Off
            </div>
          </div>
        )}

        {/* Mute indicator badge */}
        {isMuted && (
          <div
            style={{
              position: "absolute",
              top: "10px",
              left: "10px",
              background: "rgba(255, 68, 68, 0.85)",
              color: "#fff",
              fontSize: "11px",
              fontWeight: "600",
              padding: "4px 10px",
              borderRadius: "20px",
              letterSpacing: "0.5px",
              backdropFilter: "blur(4px)",
            }}
          >
            🔇 Muted
          </div>
        )}
      </div>

      {/* Media Control Buttons */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "16px",
          paddingTop: "4px",
        }}
      >
        {/* Mute Toggle Button */}
        <button
          id="mute-toggle-btn"
          onClick={toggleMute}
          style={controlBtnStyle(isMuted, "#ff4444")}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = "scale(1.1)";
            e.currentTarget.style.boxShadow = isMuted
              ? "0 0 16px rgba(255, 68, 68, 0.3)"
              : "0 0 16px rgba(255, 255, 255, 0.1)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = "scale(1)";
            e.currentTarget.style.boxShadow = "none";
          }}
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? "🔇" : "🎙️"}
        </button>

        {/* Camera Toggle Button */}
        <button
          id="camera-toggle-btn"
          onClick={toggleCamera}
          style={controlBtnStyle(isCameraOff, "#ff4444")}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = "scale(1.1)";
            e.currentTarget.style.boxShadow = isCameraOff
              ? "0 0 16px rgba(255, 68, 68, 0.3)"
              : "0 0 16px rgba(255, 255, 255, 0.1)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = "scale(1)";
            e.currentTarget.style.boxShadow = "none";
          }}
          title={isCameraOff ? "Turn Camera On" : "Turn Camera Off"}
        >
          {isCameraOff ? "📷" : "📹"}
        </button>
      </div>
    </div>
  );
}

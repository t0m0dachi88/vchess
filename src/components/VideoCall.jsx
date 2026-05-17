import { useState, useEffect, useRef } from "react";
import { socket } from "../socket";

export default function VideoCall({ playerData }) {
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);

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
          border: "2px solid #444",
          overflow: "hidden",
          position: "relative",
          minHeight: "200px",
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
          }}
        />
      </div>
    </div>
  );
}

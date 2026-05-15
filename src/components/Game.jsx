import { useState, useEffect, useRef } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { socket } from "../socket";

export default function Game({ playerData }) {
  const [game, setGame] = useState(new Chess());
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

  function onDrop(sourceSquare, targetSquare) {
    const move = {
      from: sourceSquare,
      to: targetSquare,
      promotion: "q",
    };

    // Send move to server WITHOUT making it locally
    socket.emit("move", {
      roomId: playerData.roomId,
      move,
    });

    // Return true for optimistic UI feedback
    return true;
  }

  useEffect(() => {
    // Initialize media on component mount
    initMedia();

    // Chess move handler
    socket.on("move", ({ fen }) => {
      setGame(new Chess(fen));
    });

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

    socket.on("gameOver", (data) => {
      alert(`Game Over: ${data.reason}`);
    });

    socket.on("playerDisconnected", (msg) => {
      alert(msg);
    });

    return () => {
      socket.off("move");
      socket.off("gameStart");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
      socket.off("gameOver");
      socket.off("playerDisconnected");

      // Cleanup media and peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, [playerData]);

  const getGameStatus = () => {
    if (game.isCheckmate()) return "Checkmate!";
    if (game.isCheck()) return "Check!";
    if (game.isDraw()) return "Draw";
    if (game.isStalemate()) return "Stalemate";
    return `Turn: ${game.turn() === "w" ? "White" : "Black"}`;
  };

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        background: "#111",
        color: "white",
        fontFamily: "system-ui, -apple-system, sans-serif",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* App Title - Top Left */}
      <div
        style={{
          position: "absolute",
          top: "20px",
          left: "40px",
          zIndex: 10,
          fontSize: "24px",
          fontWeight: "700",
          letterSpacing: "2px",
          color: "#4a9eff",
          textShadow: "0 0 10px rgba(74, 158, 255, 0.2)",
        }}
      >
        ♟ VCHESS
      </div>

      {/* LEFT PANEL - Chess Game */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          alignItems: "center",
          padding: "20px 40px",
          paddingTop: "40px",
          borderRight: "2px solid #333",
          overflowY: "auto",
        }}
      >
        {/* Game Info */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "15px",
          }}
        >
          <div
            style={{
              fontSize: "14px",
              color: "#888",
              marginBottom: "8px",
            }}
          >
            Room: <span style={{ color: "#4a9eff" }}>{playerData.roomId}</span>
          </div>
          <div
            style={{
              fontSize: "14px",
              color: "#888",
              marginBottom: "0px",
            }}
          >
            You are:{" "}
            <span style={{ color: "#4a9eff", textTransform: "uppercase" }}>
              {playerData.color}
            </span>
          </div>
        </div>

        {/* Game Status */}
        <div
          style={{
            fontSize: "18px",
            fontWeight: "600",
            marginBottom: "15px",
            padding: "12px 24px",
            background: "#222",
            borderRadius: "6px",
            border: "1px solid #444",
          }}
        >
          {getGameStatus()}
        </div>

        {/* Chessboard Container */}
        <div
          style={{
            width: "min(70vh, 600px)",
            aspectRatio: "1",
            maxWidth: "600px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.5)",
            borderRadius: "4px",
            overflow: "hidden",
          }}
        >
          <Chessboard
            position={game.fen()}
            onPieceDrop={onDrop}
            boardOrientation={
              playerData.color === "white" ? "white" : "black"
            }
          />
        </div>
      </div>

      {/* RIGHT PANEL - Video Call Area */}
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
      {/* END RIGHT PANEL */}
    </div>
  );
}

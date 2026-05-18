import { useState, useEffect } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { socket } from "../socket";
import VideoCall from "./VideoCall";
import AudioCall from "./AudioCall";

export default function Game({ playerData, onQuitGame }) {
  const [game, setGame] = useState(new Chess());
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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

  const handleQuitGame = () => {
    socket.emit("quitGame", { roomId: playerData.roomId });
    onQuitGame();
  };

  useEffect(() => {
    // Chess move handler
    socket.on("move", ({ fen }) => {
      setGame(new Chess(fen));
    });

    socket.on("gameOver", (data) => {
      alert(`Game Over: ${data.reason}`);
    });

    socket.on("playerDisconnected", (msg) => {
      alert(msg);
    });

    socket.on("opponentQuit", (msg) => {
      alert(msg);
      onQuitGame();
    });

    return () => {
      socket.off("move");
      socket.off("gameOver");
      socket.off("playerDisconnected");
      socket.off("opponentQuit");
    };
  }, []);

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
        flexDirection: isMobile ? "column" : "row",
        height: isMobile ? "auto" : "100vh",
        width: "100vw",
        background: "#111",
        color: "white",
        fontFamily: "system-ui, -apple-system, sans-serif",
        overflow: isMobile ? "auto" : "hidden",
        position: "relative",
      }}
    >
      {/* App Title - Top Left */}
      <div
        style={{
          position: isMobile ? "relative" : "absolute",
          top: isMobile ? "0" : "20px",
          left: isMobile ? "0" : "40px",
          zIndex: 10,
          fontSize: isMobile ? "20px" : "24px",
          fontWeight: "700",
          letterSpacing: "2px",
          color: "#4a9eff",
          textShadow: "0 0 10px rgba(74, 158, 255, 0.2)",
          padding: isMobile ? "16px" : "0",
          textAlign: isMobile ? "center" : "left",
          width: isMobile ? "100%" : "auto",
          backgroundColor: isMobile ? "#1a1a1a" : "transparent",
          borderBottom: isMobile ? "1px solid #333" : "none",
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
          padding: isMobile ? "16px" : "20px 40px",
          paddingTop: isMobile ? "16px" : "40px",
          borderRight: isMobile ? "none" : "2px solid #333",
          borderBottom: isMobile ? "2px solid #333" : "none",
          overflowY: "auto",
          minHeight: isMobile ? "auto" : "100vh",
        }}
      >
        {/* Game Info */}
        <div
          style={{
            textAlign: "center",
            marginBottom: isMobile ? "12px" : "15px",
            width: "100%",
          }}
        >
          <div
            style={{
              fontSize: isMobile ? "12px" : "14px",
              color: "#888",
              marginBottom: "8px",
            }}
          >
            Room: <span style={{ color: "#4a9eff" }}>{playerData.roomId}</span>
          </div>
          <div
            style={{
              fontSize: isMobile ? "12px" : "14px",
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
            fontSize: isMobile ? "14px" : "18px",
            fontWeight: "600",
            marginBottom: isMobile ? "12px" : "15px",
            padding: isMobile ? "8px 16px" : "12px 24px",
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
            width: isMobile ? "min(90vw, 100%)" : "min(70vh, 600px)",
            aspectRatio: "1",
            maxWidth: isMobile ? "400px" : "600px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.5)",
            borderRadius: "4px",
            overflow: "hidden",
            marginBottom: isMobile ? "20px" : "20px",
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

        {/* Mobile Audio Call */}
        {isMobile && (
          <div style={{ marginBottom: "16px", width: "100%", display: "flex", justifyContent: "center" }}>
            <AudioCall playerData={playerData} />
          </div>
        )}

        {/* Quit Game Button */}
        <div style={{ position: "relative", marginTop: "8px" }}>
          {!showQuitConfirm ? (
            <button
              id="quit-game-btn"
              onClick={() => setShowQuitConfirm(true)}
              style={{
                padding: "10px 28px",
                borderRadius: "8px",
                border: "2px solid #ff4444",
                background: "transparent",
                color: "#ff4444",
                fontWeight: "600",
                fontSize: isMobile ? "13px" : "14px",
                cursor: "pointer",
                transition: "all 0.3s ease",
                letterSpacing: "0.5px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = "#ff4444";
                e.currentTarget.style.color = "#fff";
                e.currentTarget.style.boxShadow = "0 0 20px rgba(255, 68, 68, 0.3)";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "#ff4444";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <span style={{ fontSize: "16px" }}>⏻</span>
              Quit Game
            </button>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 16px",
                background: "rgba(255, 68, 68, 0.1)",
                borderRadius: "8px",
                border: "1px solid rgba(255, 68, 68, 0.3)",
              }}
            >
              <span style={{ fontSize: isMobile ? "12px" : "13px", color: "#ccc" }}>
                Are you sure?
              </span>
              <button
                id="quit-confirm-btn"
                onClick={handleQuitGame}
                style={{
                  padding: "6px 16px",
                  borderRadius: "6px",
                  border: "none",
                  background: "#ff4444",
                  color: "#fff",
                  fontWeight: "600",
                  fontSize: "13px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = "#ff2222";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = "#ff4444";
                }}
              >
                Yes
              </button>
              <button
                id="quit-cancel-btn"
                onClick={() => setShowQuitConfirm(false)}
                style={{
                  padding: "6px 16px",
                  borderRadius: "6px",
                  border: "1px solid #555",
                  background: "transparent",
                  color: "#aaa",
                  fontWeight: "600",
                  fontSize: "13px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = "#888";
                  e.currentTarget.style.color = "#fff";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = "#555";
                  e.currentTarget.style.color = "#aaa";
                }}
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL - Video Call Component (Desktop Only) */}
      {!isMobile && <VideoCall playerData={playerData} />}
    </div>
  );
}

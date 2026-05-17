import { useState, useEffect } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { socket } from "../socket";
import VideoCall from "./VideoCall";

export default function Game({ playerData, setPlayerData }) {
  const [game, setGame] = useState(new Chess());

  function handleQuit() {
    // Disconnect from the room
    socket.emit("leaveRoom", { roomId: playerData.roomId });
    socket.disconnect();
    // Navigate back to home
    setPlayerData(null);
  }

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

    return () => {
      socket.off("move");
      socket.off("gameOver");
      socket.off("playerDisconnected");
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

        {/* Quit Button */}
        <button
          onClick={handleQuit}
          style={{
            marginTop: "30px",
            padding: "12px 32px",
            borderRadius: "6px",
            border: "2px solid #ff4444",
            background: "transparent",
            color: "#ff4444",
            fontWeight: "600",
            fontSize: "16px",
            cursor: "pointer",
            transition: "all 0.3s ease",
          }}
          onMouseOver={(e) => {
            e.target.style.background = "#ff4444";
            e.target.style.color = "#111";
          }}
          onMouseOut={(e) => {
            e.target.style.background = "transparent";
            e.target.style.color = "#ff4444";
          }}
        >
          Quit
        </button>
      </div>

      {/* RIGHT PANEL - Video Call Component */}
      <VideoCall playerData={playerData} />
    </div>
  );
}

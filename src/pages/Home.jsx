import { useState, useEffect } from "react";
import { socket } from "../socket";

export default function Home({ setPlayerData }) {
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");

  function createRoom() {
    socket.emit("createRoom", { roomId, username });
  }

  function joinRoom() {
    socket.emit("joinRoom", { roomId, username });
  }

  useEffect(() => {
    socket.on("roomCreated", (data) => {
      setPlayerData({
        username,
        roomId: data.roomId,
        color: "white",
      });
    });

    socket.on("roomJoined", (data) => {
      setPlayerData({
        username,
        roomId: data.roomId,
        color: "black",
      });
    });

    socket.on("errorMessage", (msg) => {
      alert(msg);
    });

    return () => {
      socket.off("roomCreated");
      socket.off("roomJoined");
      socket.off("errorMessage");
    };
  }, [username]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        width: "100vw",
        background: "#111",
        color: "white",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* App Title */}
      <h1
        style={{
          fontSize: "48px",
          fontWeight: "700",
          marginBottom: "20px",
          letterSpacing: "3px",
          color: "#4a9eff",
          textShadow: "0 0 20px rgba(74, 158, 255, 0.3)",
        }}
      >
        ♟ VCHESS ♟
      </h1>

      <h2
        style={{
          fontSize: "18px",
          fontWeight: "400",
          marginBottom: "40px",
          color: "#888",
        }}
      >
        Multiplayer Chess
      </h2>

      <input
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        style={{
          padding: "12px 16px",
          marginBottom: "12px",
          borderRadius: "6px",
          border: "2px solid #333",
          background: "#1a1a1a",
          color: "white",
          fontSize: "16px",
          width: "300px",
        }}
      />

      <input
        placeholder="Room Code"
        value={roomId}
        onChange={(e) => setRoomId(e.target.value)}
        style={{
          padding: "12px 16px",
          marginBottom: "24px",
          borderRadius: "6px",
          border: "2px solid #333",
          background: "#1a1a1a",
          color: "white",
          fontSize: "16px",
          width: "300px",
        }}
      />

      <div
        style={{
          display: "flex",
          gap: "12px",
        }}
      >
        <button
          onClick={createRoom}
          style={{
            padding: "12px 32px",
            borderRadius: "6px",
            border: "none",
            background: "#4a9eff",
            color: "#111",
            fontWeight: "600",
            fontSize: "16px",
            cursor: "pointer",
            transition: "all 0.3s ease",
          }}
          onMouseOver={(e) => (e.target.style.background = "#3a8eef")}
          onMouseOut={(e) => (e.target.style.background = "#4a9eff")}
        >
          Create Room
        </button>

        <button
          onClick={joinRoom}
          style={{
            padding: "12px 32px",
            borderRadius: "6px",
            border: "2px solid #4a9eff",
            background: "transparent",
            color: "#4a9eff",
            fontWeight: "600",
            fontSize: "16px",
            cursor: "pointer",
            transition: "all 0.3s ease",
          }}
          onMouseOver={(e) => {
            e.target.style.background = "#4a9eff";
            e.target.style.color = "#111";
          }}
          onMouseOut={(e) => {
            e.target.style.background = "transparent";
            e.target.style.color = "#4a9eff";
          }}
        >
          Join Room
        </button>
      </div>
    </div>
  );
}

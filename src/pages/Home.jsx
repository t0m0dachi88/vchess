import { useState, useEffect } from "react";
import { socket } from "../socket";

export default function Home({ setPlayerData }) {
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");
  const [errors, setErrors] = useState({ username: "", roomId: "" });

  function validateForm() {
    const newErrors = { username: "", roomId: "" };
    let isValid = true;

    if (!username.trim()) {
      newErrors.username = "Username is required";
      isValid = false;
    }

    if (!roomId.trim()) {
      newErrors.roomId = "Room code is required";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  }

  function createRoom() {
    if (validateForm()) {
      socket.emit("createRoom", { roomId: roomId.trim(), username: username.trim() });
    }
  }

  function joinRoom() {
    if (validateForm()) {
      socket.emit("joinRoom", { roomId: roomId.trim(), username: username.trim() });
    }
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
          marginBottom: "4px",
          borderRadius: "6px",
          border: `2px solid ${errors.username ? "#ff4444" : "#333"}`,
          background: "#1a1a1a",
          color: "white",
          fontSize: "16px",
          width: "300px",
          transition: "border-color 0.2s ease",
        }}
      />
      {errors.username && (
        <div style={{ color: "#ff4444", fontSize: "12px", marginBottom: "12px" }}>
          {errors.username}
        </div>
      )}

      <input
        placeholder="Room Code"
        value={roomId}
        onChange={(e) => setRoomId(e.target.value)}
        style={{
          padding: "12px 16px",
          marginBottom: "4px",
          borderRadius: "6px",
          border: `2px solid ${errors.roomId ? "#ff4444" : "#333"}`,
          background: "#1a1a1a",
          color: "white",
          fontSize: "16px",
          width: "300px",
          transition: "border-color 0.2s ease",
        }}
      />
      {errors.roomId && (
        <div style={{ color: "#ff4444", fontSize: "12px", marginBottom: "24px" }}>
          {errors.roomId}
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: "12px",
        }}
      >
        <button
          onClick={createRoom}
          disabled={!username.trim() || !roomId.trim()}
          style={{
            padding: "12px 32px",
            borderRadius: "6px",
            border: "none",
            background: username.trim() && roomId.trim() ? "#4a9eff" : "#666",
            color: "#111",
            fontWeight: "600",
            fontSize: "16px",
            cursor: username.trim() && roomId.trim() ? "pointer" : "not-allowed",
            transition: "all 0.3s ease",
            opacity: username.trim() && roomId.trim() ? 1 : 0.6,
          }}
          onMouseOver={(e) => {
            if (username.trim() && roomId.trim()) {
              e.target.style.background = "#3a8eef";
            }
          }}
          onMouseOut={(e) => {
            if (username.trim() && roomId.trim()) {
              e.target.style.background = "#4a9eff";
            }
          }}
        >
          Create Room
        </button>

        <button
          onClick={joinRoom}
          disabled={!username.trim() || !roomId.trim()}
          style={{
            padding: "12px 32px",
            borderRadius: "6px",
            border: `2px solid ${username.trim() && roomId.trim() ? "#4a9eff" : "#666"}`,
            background: "transparent",
            color: username.trim() && roomId.trim() ? "#4a9eff" : "#666",
            fontWeight: "600",
            fontSize: "16px",
            cursor: username.trim() && roomId.trim() ? "pointer" : "not-allowed",
            transition: "all 0.3s ease",
            opacity: username.trim() && roomId.trim() ? 1 : 0.6,
          }}
          onMouseOver={(e) => {
            if (username.trim() && roomId.trim()) {
              e.target.style.background = "#4a9eff";
              e.target.style.color = "#111";
            }
          }}
          onMouseOut={(e) => {
            if (username.trim() && roomId.trim()) {
              e.target.style.background = "transparent";
              e.target.style.color = "#4a9eff";
            }
          }}
        >
          Join Room
        </button>
      </div>
    </div>
  );
}

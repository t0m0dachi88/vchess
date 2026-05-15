import { useState } from "react";

export default function Home({ setPlayerData }) {
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");

  function createRoom() {
    setPlayerData({
      username,
      roomId,
      color: "white",
    });
  }

  function joinRoom() {
    setPlayerData({
      username,
      roomId,
      color: "black",
    });
  }

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          width: "300px",
        }}
      >
        <h1>Multiplayer Chess</h1>

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          type="text"
          placeholder="Room Code"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
        />

        <button onClick={createRoom}>
          Create Room
        </button>

        <button onClick={joinRoom}>
          Join Room
        </button>
      </div>
    </div>
  );
}
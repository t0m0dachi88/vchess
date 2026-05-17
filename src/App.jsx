import { useState } from "react";
import Home from "./pages/Home";
import Game from "./components/Game";

export default function App() {
  const [playerData, setPlayerData] = useState(null);

  return (
    <>
      {!playerData ? (
        <Home setPlayerData={setPlayerData} />
      ) : (
        <Game playerData={playerData} setPlayerData={setPlayerData} />
      )}
    </>
  );
}
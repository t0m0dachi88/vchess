import { useState } from "react";
import Home from "./pages/Home";
import Game from "./components/Game";

export default function App() {
  const [playerData, setPlayerData] = useState(null);

  const handleQuitGame = () => {
    setPlayerData(null);
  };

  return (
    <>
      {!playerData ? (
        <Home setPlayerData={setPlayerData} />
      ) : (
        <Game playerData={playerData} onQuitGame={handleQuitGame} />
      )}
    </>
  );
}
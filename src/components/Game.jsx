// src/components/Game.jsx

import { useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

export default function Game() {
  const [game, setGame] = useState(new Chess());

  function makeMove(move) {
    const gameCopy = new Chess(game.fen());

    const result = gameCopy.move(move);

    if (result === null) return false;

    setGame(gameCopy);
    return true;
  }

  function onDrop(sourceSquare, targetSquare) {
    return makeMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: "q",
    });
  }

  function getGameStatus() {
    if (game.isCheckmate()) {
      return `CHECKMATE! ${
        game.turn() === "w" ? "Black" : "White"
      } wins`;
    }

    if (game.isStalemate()) return "Draw by stalemate";

    if (game.isDraw()) return "Draw";

    if (game.isCheck()) {
      return `${game.turn() === "w" ? "White" : "Black"} is in check`;
    }

    return `${game.turn() === "w" ? "White" : "Black"} to move`;
  }

  function resetGame() {
    setGame(new Chess());
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        gap: "20px",
      }}
    >
      <h2>{getGameStatus()}</h2>

      <div style={{ width: "500px" }}>
        <Chessboard
          position={game.fen()}
          onPieceDrop={onDrop}
        />
      </div>

      <button onClick={resetGame}>
        Restart Game
      </button>
    </div>
  );
}
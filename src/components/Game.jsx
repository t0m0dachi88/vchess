import { useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

export default function Game({ playerData }) {
  const [game, setGame] = useState(new Chess());

  function makeMove(move) {
    const gameCopy = new Chess(game.fen());

    const result = gameCopy.move(move);

    if (result === null) return false;

    setGame(gameCopy);

    return true;
  }
   function getGameStatus() {
  if (game.isCheckmate()) {
    return `CHECKMATE! ${
      game.turn() === "w" ? "Black" : "White"
    } wins`;
  }

  if (game.isStalemate()) {
    return "Draw by stalemate";
  }

  if (game.isDraw()) {
    return "Draw";
  }

  if (game.isCheck()) {
    return `${
      game.turn() === "w" ? "White" : "Black"
    } is in check`;
  }

  return `${
    game.turn() === "w" ? "White" : "Black"
  } to move`;
}
  function onDrop(sourceSquare, targetSquare) {
    return makeMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: "q",
    });
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap: "20px",
      }}
    >
      <h2>{getGameStatus()}</h2>
      <h2>Room: {playerData.roomId}</h2>

      <h3>
        {playerData.username} playing as{" "}
        {playerData.color}
      </h3>

      <div style={{ width: "500px" }}>
        <Chessboard
          position={game.fen()}
          onPieceDrop={onDrop}
          boardOrientation={
            playerData.color === "white"
              ? "white"
              : "black"
          }
        />
      </div>
    </div>
  );
}
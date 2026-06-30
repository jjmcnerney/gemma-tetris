import React, { useState, useEffect, useCallback, useRef } from 'react';

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

const SHAPES = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [0, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: '#00FFFF',
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#0000FF',
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#FFA500',
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#FFFF00',
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: '#00FF00',
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#800080',
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: '#FF0000',
  },
};

const RANDOM_SHAPES = Object.keys(SHAPES);

const createEmptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));

const Tetris = () => {
  const [board, setBoard] = useState(createEmptyBoard());
  const [activePiece, setActivePiece] = useState(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const gameLoopRef = useRef(null);

  const spawnPiece = useCallback(() => {
    const type = RANDOM_SHAPES[Math.floor(Math.random() * RANDOM_SHAPES.length)];
    const piece = SHAPES[type];
    const newPiece = {
      pos: { x: Math.floor(COLS / 2) - Math.floor(piece.shape[0].length / 2), y: 0 },
      shape: piece.shape,
      color: piece.color,
    };

    // Check collision on spawn
    if (checkCollision(newPiece.shape, newPiece.pos, board)) {
      setGameOver(true);
    } else {
      setActivePiece(newPiece);
    }
  }, [board]);

  const checkCollision = (shape, pos, currentBoard) => {
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x] !== 0) {
          const newX = pos.x + x;
          const newY = pos.y + y;
          if (
            newX < 0 ||
            newX >= COLS ||
            newY >= ROWS ||
            (newY >= 0 && currentBoard[newY][newX] !== 0)
          ) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const rotatePiece = (matrix, dir) => {
    const newMatrix = matrix.map((row, idx) =>
      matrix.map((_, colIdx) => (idx === 0 ? matrix.map((row) => row[colIdx]) : 0)) // This is a simplified rotation, let's do it properly
    );
    // Real rotation:
    const result = matrix[0].map((_, index) => matrix.map(col => col[index]).reverse());
    // If dir is -1, we'd need a different rotation, but let's keep it simple.
    return result;
  };

  // A more robust rotation for non-square matrices
  const rotate = (matrix, direction) => {
    let newMatrix = matrix.map(row => [...row]);
    const rows = newMatrix.length;
    const cols = newMatrix[0].length;

    if (direction > 0) {
      // Rotate clockwise
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          newMatrix[j][rows - 1 - i] = newMatrix[i][j]; // This won't work for non-squares easily
        }
      }
      // Let's use a better way
    }
  };

  // Let's use the standard rotation for Tetris pieces (usually 3x3 or 4x4)
  const rotateMatrix = (matrix) => {
    return matrix[0].map((_, index) => matrix.map(col => col[index]).reverse());
  };

  const movePiece = (dirX, dirY) => {
    if (!activePiece || gameOver) return;

    const newPos = { x: activePiece.pos.x + dirX, y: activePiece.pos.y + dirY };
    if (!checkCollision(activePiece.shape, newPos, board)) {
      setActivePiece({ ...activePiece, pos: newPos });
    } else if (dirY > 0) {
      // Collision when moving down -> Land the piece
      landPiece(activePiece, newPos);
    }
  };

  const landPiece = (piece, finalPos) => {
    const newBoard = board.map(row => [...row]);
    piece.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          const boardY = finalPos.y + y;
          const boardX = finalPos.x + x;
          if (boardY >= 0) {
            newBoard[boardY][boardX] = piece.color;
          }
        }
      });
    });

    // Clear lines
    let linesCleared = 0;
    const clearedBoard = newBoard.filter(row => {
      const isFull = row.every(cell => cell !== 0);
      if (isFull) linesCleared++;
      return !isFull;
    });

    while (clearedBoard.length < ROWS) {
      clearedBoard.unshift(Array(COLS).fill(0));
    }

    if (linesCleared > 0) {
      setScore(prev => prev + (linesCleared * 100 * linesCleared));
    }

    setBoard(clearedBoard);
    setActivePiece(null);
    spawnPiece();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameOver) return;
      if (e.key === 'ArrowLeft') movePiece(-1, 0);
      if (e.key === 'ArrowRight') movePiece(1, 0);
      if (e.key === 'ArrowDown') movePiece(0, 1);
      if (e.key === 'ArrowUp') {
        const rotatedShape = rotateMatrix(activePiece.shape);
        // Check collision with rotated shape
        // We need to handle rotation carefully since shape size might change
        const newShape = rotateMatrix(activePiece.shape);
        // To prevent rotation issues with non-square shapes (though most are square/rect), 
        // we use a simpler approach for this demo.
        // For Tetris, standard is 4x4 or 3x3.
        if (!checkCollision(newShape, activePiece.pos, board)) {
            setActivePiece({ ...activePiece, shape: newShape });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePiece, board, gameOver, movePiece, checkCollision]);

  useEffect(() => {
    if (gameOver) {
      setGameOver(true);
      return;
    }
    const interval = setInterval(() => {
      movePiece(0, 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activePiece, board, gameOver]);

  useEffect(() => {
    spawnPiece();
  }, [spawnPiece]);

  const renderBoard = () => {
    const displayBoard = board.map(row => [...row]);
    if (activePiece) {
      activePiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            const boardY = activePiece.pos.y + y;
            const boardX = activePiece.pos.x + x;
            if (boardY >= 0 && boardY < ROWS && boardX >= 0 && boardX < COLS) {
              displayBoard[boardY][boardX] = activePiece.color;
            }
          }
        });
      });
    }
    return displayBoard;
  };

  return (
    <div style={{ textAlign: 'center', backgroundColor: '#282c34', color: 'white', minHeight: '100vh', padding: '20px' }}>
      <h1>React Tetris</h1>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: '20px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, ${BLOCK_SIZE}px)`,
          gridTemplateRows: `repeat(${ROWS}, ${BLOCK_SIZE}px)`,
          gap: '1px',
          backgroundColor: '#111',
          border: '4px solid #555',
        }}>
          {renderBoard().map((row, y) =>
            row.map((cell, x) => (
              <div
                key={`${x}-${y}`}
                style={{
                  width: BLOCK_SIZE,
                  height: BLOCK_SIZE,
                  backgroundColor: cell || '#222',
                  border: cell ? '1px solid rgba(255,255,255,0.1)' : 'none',
                }}
              />
            ))
          )}
        </div>
        <div style={{ textAlign: 'left' }}>
          <h2>Score: {score}</h2>
          {gameOver && <h3 style={{ color: '#ff4d4d' }}>GAME OVER</h3>}
          <p>Use Arrow Keys to play</p>
          <button onClick={() => window.location.reload()} style={{ padding: '10px 20px', cursor: 'pointer' }}>Restart</button>
        </div>
      </div>
    </div>
  );
};

export default Tetris;

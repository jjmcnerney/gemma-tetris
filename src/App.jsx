import React, { useState, useEffect, useCallback, useRef } from 'react';

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

const SHAPES = {
  I: {
    shape: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    color: '#00FFFF',
  },
  J: {
    shape: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    color: '#0000FF',
  },
  L: {
    shape: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    color: '#FFA500',
  },
  O: {
    shape: [[1, 1], [1, 1]],
    color: '#FFFF00',
  },
  S: {
    shape: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    color: '#00FF00',
  },
  T: {
    shape: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    color: '#800080',
  },
  Z: {
    shape: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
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
  const [particles, setParticles] = useState([]);
  const [isFlashing, setIsFlashing] = useState(false);
  
  const boardRef = useRef(board);
  const activePieceRef = useRef(null);

  useEffect(() => { boardRef.current = board; }, [board]);
  useEffect(() => { activePieceRef.current = activePiece; }, [activePiece]);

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

  const rotateMatrix = (matrix) => {
    return matrix[0].map((_, index) => matrix.map(col => col[index]).reverse());
  };

  const spawnPiece = useCallback(() => {
    const type = RANDOM_SHAPES[Math.floor(Math.random() * RANDOM_SHAPES.length)];
    const piece = SHAPES[type];
    const newPiece = {
      pos: { x: Math.floor(COLS / 2) - Math.floor(piece.shape[0].length / 2), y: 0 },
      shape: piece.shape,
      color: piece.color,
    };

    if (checkCollision(newPiece.shape, newPiece.pos, boardRef.current)) {
      setGameOver(true);
    } else {
      setActivePiece(newPiece);
    }
  }, []);

  const landPiece = (piece, finalPos) => {
    const newBoard = boardRef.current.map(row => [...row]);
    piece.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          const boardY = finalPos.y + y;
          const boardX = finalPos.x + x;
          if (boardY >= 0 && boardY < ROWS) {
            newBoard[boardY][boardX] = piece.color;
          }
        }
      });
    });

    const rowsToClear = [];
    for (let y = 0; y < ROWS; y++) {
      if (newBoard[y].every(cell => cell !== 0)) {
        rowsToClear.push(y);
      }
    }

    if (rowsToClear.length > 0) {
      setScore(prev => prev + (rowsToClear.length * 100 * rowsToClear.length));
      
      // Visual Juice: Flash
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 100);

      // Visual Juice: Particles
      const newParticles = [];
      rowsToClear.forEach(y => {
        newBoard[y].forEach((color, x) => {
          newParticles.push({
            id: `${Date.now()}-${y}-${x}-${Math.random()}`,
            x: x * BLOCK_SIZE + BLOCK_SIZE / 2,
            y: y * BLOCK_SIZE + BLOCK_SIZE / 2,
            color: color,
            dx: (Math.random() - 0.5) * 200,
            dy: (Math.random() - 0.5) * 200,
          });
        });
      });
      setParticles(prev => [...prev, ...newParticles]);
    }

    const filteredBoard = newBoard.filter((_, idx) => !rowsToClear.includes(idx));
    while (filteredBoard.length < ROWS) {
      filteredBoard.unshift(Array(COLS).fill(0));
    }

    setBoard(filteredBoard);
    setActivePiece(null);
    spawnPiece();
  };

  const movePiece = useCallback((dirX, dirY) => {
    if (!activePieceRef.current || gameOver) return;
    const currentPos = activePieceRef.current.pos;
    const newPos = { x: currentPos.x + dirX, y: currentPos.y + dirY };
    
    if (!checkCollision(activePieceRef.current.shape, newPos, boardRef.current)) {
      setActivePiece({ ...activePieceRef.current, pos: newPos });
    } else if (dirY > 0) {
      landPiece(activePieceRef.current, currentPos);
    }
  }, [gameOver]);

  const rotatePiece = useCallback(() => {
    if (!activePieceRef.current || gameOver) return;
    const newShape = rotateMatrix(activePieceRef.current.shape);
    if (!checkCollision(newShape, activePieceRef.current.pos, boardRef.current)) {
      setActivePiece({ ...activePieceRef.current, shape: newShape });
    }
  }, [gameOver]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameOver) return;
      if (e.key === 'ArrowLeft') movePiece(-1, 0);
      if (e.key === 'ArrowRight') movePiece(1, 0);
      if (e.key === 'ArrowUp') rotatePiece();
      if (e.key === 'ArrowDown') movePiece(0, 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movePiece, rotatePiece, gameOver]);

  useEffect(() => {
    if (gameOver) return;
    const interval = setInterval(() => {
      movePiece(0, 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [gameOver, movePiece]);

  useEffect(() => {
    spawnPiece();
  }, [spawnPiece, gameOver]);

  // Cleanup old particles
  useEffect(() => {
    if (particles.length > 0) {
      const timer = setTimeout(() => {
        setParticles(prev => prev.slice(prev.length - 10)); // Keep only the newest 10
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [particles]);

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
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      minHeight: '100vh', 
      backgroundColor: '#1a1a1a', 
      color: 'white',
      fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
      overflow: 'hidden'
    }}>
      <style>{`
        @keyframes particle-fly {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0); opacity: 0; }
        }
        .particle {
          position: absolute;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          pointer-events: none;
          animation: particle-fly 0.8s cubic-bezier(0, 0.5, 0.5, 1) forwards;
          z-index: 10;
        }
        .grid-flash {
          animation: flash 0.15s ease-out;
        }
        @keyframes flash {
          0% { filter: brightness(3); }
          100% { filter: brightness(1); }
        }
      `}</style>

      <h1 style={{ margin: '0 0 20px 0', fontSize: '3rem', textShadow: '0 0 10px rgba(255,255,255,0.5)' }}>
        TETRIS
      </h1>
      
      <div style={{ display: 'flex', gap: '40px', alignItems: 'flex-start', position: 'relative' }}>
        <div style={{ position: 'relative' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${COLS}, ${BLOCK_SIZE}px)`,
            gridTemplateRows: `repeat(${ROWS}, ${BLOCK_SIZE}px)`,
            gap: '1px',
            backgroundColor: '#333',
            border: '6px solid #444',
            boxShadow: '0 0 20px rgba(0,0,0,0.5)',
            className: isFlashing ? 'grid-flash' : ''
          }}
            className={isFlashing ? 'grid-flash' : ''}
          >
            {renderBoard().map((row, y) =>
              row.map((cell, x) => (
                <div
                  key={`${x}-${y}`}
                  style={{
                    width: BLOCK_SIZE,
                    height: BLOCK_SIZE,
                    backgroundColor: cell || '#222',
                    border: cell ? '1px solid rgba(255,255,255,0.3)' : 'none',
                  }}
                />
              ))
            )}
          </div>

          {/* Particles Layer */}
          {particles.map(p => (
            <div
              key={p.id}
              className="particle"
              style={{
                left: p.x,
                top: p.y,
                backgroundColor: p.color,
                '--dx': `${p.dx}px`,
                '--dy': `${p.dy}px`,
              }}
            />
          ))}
        </div>

        <div style={{ textAlign: 'left', minWidth: '160px' }}>
          <div style={{ 
            background: '#333', 
            padding: '15px', 
            borderRadius: '8px',
            boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)'
          }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '1.2rem', color: '#aaa' }}>SCORE</h2>
            <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: 0 }}>{score}</p>
          </div>
          
          {gameOver && (
            <div style={{ 
              marginTop: '20px', 
              padding: '10px', 
              backgroundColor: '#ff4d4d', 
              borderRadius: '4px', 
              textAlign: 'center',
              fontWeight: 'bold',
              animation: 'pulse 1s infinite alternate'
            }}>
              GAME OVER
            </div>
          )}

          <div style={{ marginTop: '30px' }}>
            <p style={{ fontSize: '0.9rem', color: '#888' }}>Controls:</p>
            <ul style={{ paddingLeft: '20px', color: '#ccc', fontSize: '0.85rem' }}>
              <li>Arrows to Move</li>
              <li>Up to Rotate</li>
              <li>Down to Drop</li>
            </ul>
          </div>

          <button 
            onClick={() => window.location.reload()} 
            style={{ 
              marginTop: '30px', 
              width: '100%', 
              padding: '12px', 
              fontSize: '1rem', 
              cursor: 'pointer',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 'bold'
            }}
          >
            RESTART
          </button>
        </div>
      </div>
    </div>
  );
};

export default Tetris;

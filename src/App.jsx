import { useState, useEffect, useRef, useCallback } from "react";
import "./App.css";

const COLS = 90;
const ROWS = 60;
const CELL = 7;

const idx = (x, y) => y * COLS + x;

const PATTERNS = {
  planador: [
    [1, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ],
  piscador: [
    [0, 1],
    [1, 1],
    [2, 1],
  ],
  pulsar: (() => {
    const cells = [];
    const arms = [
      [2, 0],
      [3, 0],
      [4, 0],
      [0, 2],
      [0, 3],
      [0, 4],
      [2, 5],
      [3, 5],
      [4, 5],
      [5, 2],
      [5, 3],
      [5, 4],
    ];
    for (const [ax, ay] of arms)
      for (const [sx, sy] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ])
        cells.push([ax * sx + 6, ay * sy + 6]);
    return cells;
  })(),
  "nave leve": [
    [1, 0],
    [4, 0],
    [0, 1],
    [0, 2],
    [4, 2],
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
  ],
  "canhão gosper": [
    [24, 0],
    [22, 1],
    [24, 1],
    [12, 2],
    [13, 2],
    [20, 2],
    [21, 2],
    [34, 2],
    [35, 2],
    [11, 3],
    [15, 3],
    [20, 3],
    [21, 3],
    [34, 3],
    [35, 3],
    [0, 4],
    [1, 4],
    [10, 4],
    [16, 4],
    [20, 4],
    [21, 4],
    [0, 5],
    [1, 5],
    [10, 5],
    [14, 5],
    [16, 5],
    [17, 5],
    [22, 5],
    [24, 5],
    [10, 6],
    [16, 6],
    [24, 6],
    [11, 7],
    [15, 7],
    [12, 8],
    [13, 8],
  ],
  "r-pentomino": [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ],
};

function makeGrid() {
  return new Uint8Array(COLS * ROWS);
}

export default function App() {
  const canvasRef = useRef(null);
  const gridRef = useRef(makeGrid());
  const nextRef = useRef(makeGrid());
  const runningRef = useRef(false);
  const speedRef = useRef(10);
  const rafRef = useRef(null);
  const lastStepRef = useRef(0);
  const drawModeRef = useRef(1);
  const isDrawingRef = useRef(false);

  const [running, setRunning] = useState(false);
  const [gen, setGen] = useState(0);
  const [alive, setAlive] = useState(0);
  const [speed, setSpeed] = useState(10);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const g = gridRef.current;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const deadColor = dark ? "#0f0f0f" : "#f0f0f0";
    const gridColor = dark ? "#1a1a1a" : "#e0e0e0";
    const aliveColor = dark ? "#00ff88" : "#008844";

    ctx.fillStyle = deadColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = gridColor;
    for (let x = 0; x <= COLS; x++) ctx.fillRect(x * CELL, 0, 1, canvas.height);
    for (let y = 0; y <= ROWS; y++) ctx.fillRect(0, y * CELL, canvas.width, 1);

    ctx.fillStyle = aliveColor;
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++)
        if (g[idx(x, y)])
          ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 1, CELL - 1);
  }, []);

  const stepGrid = useCallback(() => {
    const g = gridRef.current;
    const nxt = nextRef.current;
    let aliveCount = 0;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            n += g[idx((x + dx + COLS) % COLS, (y + dy + ROWS) % ROWS)];
          }
        const cur = g[idx(x, y)];
        const v = (cur && (n === 2 || n === 3)) || (!cur && n === 3) ? 1 : 0;
        nxt[idx(x, y)] = v;
        aliveCount += v;
      }
    }
    gridRef.current = nxt;
    nextRef.current = g;
    setGen((prev) => prev + 1);
    setAlive(aliveCount);
  }, []);

  useEffect(() => {
    function loop(ts) {
      rafRef.current = requestAnimationFrame(loop);
      if (
        runningRef.current &&
        ts - lastStepRef.current >= 1000 / speedRef.current
      ) {
        lastStepRef.current = ts;
        stepGrid();
      }
      drawCanvas();
    }
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [drawCanvas, stepGrid]);

  const togglePlay = () => {
    const next = !runningRef.current;
    runningRef.current = next;
    setRunning(next);
  };

  const handleStep = () => {
    stepGrid();
    drawCanvas();
  };

  const handleClear = () => {
    gridRef.current.fill(0);
    setGen(0);
    setAlive(0);
  };

  const handleRandom = () => {
    const g = gridRef.current;
    let a = 0;
    for (let i = 0; i < g.length; i++) {
      g[i] = Math.random() < 0.28 ? 1 : 0;
      a += g[i];
    }
    setGen(0);
    setAlive(a);
  };

  useEffect(() => {
    handleRandom();
  }, []);

  const handleSpeed = (e) => {
    const v = +e.target.value;
    speedRef.current = v;
    setSpeed(v);
  };

  const placePattern = (name) => {
    const p = PATTERNS[name];
    if (!p) return;
    const xs = p.map(([x]) => x),
      ys = p.map(([, y]) => y);
    const minX = Math.min(...xs),
      minY = Math.min(...ys);
    const maxX = Math.max(...xs),
      maxY = Math.max(...ys);
    const ox = Math.floor((COLS - (maxX - minX)) / 2) - minX;
    const oy = Math.floor((ROWS - (maxY - minY)) / 2) - minY;
    const g = gridRef.current;
    for (const [x, y] of p) {
      const nx = (x + ox + COLS) % COLS;
      const ny = (y + oy + ROWS) % ROWS;
      g[idx(nx, ny)] = 1;
    }
    let a = 0;
    for (let i = 0; i < g.length; i++) a += g[i];
    setAlive(a);
  };

  const cellFromEvent = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = (COLS * CELL) / rect.width;
    const scaleY = (ROWS * CELL) / rect.height;
    const cx = e.clientX ?? e.touches?.[0]?.clientX;
    const cy = e.clientY ?? e.touches?.[0]?.clientY;
    return [
      Math.floor(((cx - rect.left) * scaleX) / CELL),
      Math.floor(((cy - rect.top) * scaleY) / CELL),
    ];
  };

  const paintCell = (x, y) => {
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS)
      gridRef.current[idx(x, y)] = drawModeRef.current;
  };

  const onMouseDown = (e) => {
    isDrawingRef.current = true;
    drawModeRef.current = e.shiftKey ? 0 : 1;
    const [x, y] = cellFromEvent(e);
    paintCell(x, y);
  };
  const onMouseMove = (e) => {
    if (!isDrawingRef.current) return;
    const [x, y] = cellFromEvent(e);
    paintCell(x, y);
  };
  const onMouseUp = () => {
    isDrawingRef.current = false;
  };

  const onTouchStart = (e) => {
    e.preventDefault();
    isDrawingRef.current = true;
    drawModeRef.current = 1;
    const [x, y] = cellFromEvent(e);
    paintCell(x, y);
  };
  const onTouchMove = (e) => {
    e.preventDefault();
    if (!isDrawingRef.current) return;
    const [x, y] = cellFromEvent(e);
    paintCell(x, y);
  };
  const onTouchEnd = () => {
    isDrawingRef.current = false;
  };

  const mainButtons = [
    {
      label: running ? "⏸ pausar" : "▶ iniciar",
      action: togglePlay,
      active: running,
    },
    { label: "⏭ passo", action: handleStep },
    { label: "✕ limpar", action: handleClear },
    { label: "⊞ aleatório", action: handleRandom },
  ];

  return (
    <div className="gol-root">
      <h2 className="sr-only">Jogo da Vida de Conway</h2>

      <div className="gol-stats">
        <span>
          gen <strong>{gen}</strong>
        </span>
        <span>
          vivas <strong>{alive}</strong>
        </span>
      </div>

      <div className="gol-controls">
        {mainButtons.map(({ label, action, active }) => (
          <button
            key={label}
            onClick={action}
            className={`gol-btn${active ? " gol-btn--active" : ""}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="gol-speed-row">
        <span>velocidade</span>
        <input
          type="range"
          min="1"
          max="30"
          step="1"
          value={speed}
          onChange={handleSpeed}
          className="gol-slider"
        />
        <span className="gol-speed-val">{speed}/s</span>
      </div>

      <div className="gol-patterns-wrap">
        <span className="gol-section-label">padrões clássicos</span>
        <div className="gol-patterns">
          {Object.keys(PATTERNS).map((name) => (
            <button
              key={name}
              onClick={() => placePattern(name)}
              className="gol-pattern-btn"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="gol-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={COLS * CELL}
          height={ROWS * CELL}
          className="gol-canvas"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        />
      </div>

      <p className="gol-hint">
        clique ou arraste para desenhar / shift+clique para apagar
      </p>
    </div>
  );
}

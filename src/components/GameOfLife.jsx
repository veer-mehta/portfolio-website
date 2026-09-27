import { useRef, useEffect } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

const CELL_SIZE = 10;
const BG = '#0a0e0c';
const CELL_RGB = '34, 197, 94';
const CELL_ALPHA = 0.58;

const FULL = 4;
const DOOM_DECAY = 2;

const STEP_INTERVAL = 260;

const RISE = 0.14;
const FALL = 0.05;
const DOOM_FALL = 0.24;

const SEED_DENSITY = 0.25;

const BRUSH = 2;
const DOOM_PAD = 10;

function idx(x, y, cols) {
  return y * cols + x;
}

function stepLife(life, doom, cols, rows) {
  const next = new Float32Array(cols * rows);

  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      let count = 0;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          if (dx === 0 && dy === 0) continue;
          const nx = (x + dx + cols) % cols;
          const ny = (y + dy + rows) % rows;
          if (life[idx(nx, ny, cols)] > 0) count++;
        }
      }

      const i = idx(x, y, cols);
      const self = life[i];
      const doomed = doom[i] === 1;
      let value = 0;

      if (self > 0) {
        if (count === 2 || count === 3) value = doomed ? self - DOOM_DECAY : FULL;
      } else if (count === 3 && !doomed) {
        value = FULL;
      }

      if (value > 0) next[i] = value;
    }
  }

  return next;
}

export default function GameOfLife({ clearSelector = '[data-life-clear]' }) {
  const canvasRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let cols = 0;
    let rows = 0;
    let life = null;
    let display = null;
    let doom = null;
    let animId = 0;
    let lastStep = 0;
    let lastCell = null;

    let onScreen = false;
    const observer = new IntersectionObserver(
      ([entry]) => { onScreen = entry.isIntersecting; },
      { threshold: 0 }
    );
    observer.observe(canvas);

    const seedRandom = (grid) => {
      for (let i = 0; i < grid.length; i++) {
        grid[i] = Math.random() < SEED_DENSITY ? FULL : 0;
      }
    };

    const resize = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      const newCols = Math.max(1, Math.floor(w / CELL_SIZE));
      const newRows = Math.max(1, Math.floor(h / CELL_SIZE));
      canvas.width = w;
      canvas.height = h;
      if (newCols === cols && newRows === rows) return;

      const nextLife = new Float32Array(newCols * newRows);
      const nextDisplay = new Float32Array(newCols * newRows);
      seedRandom(nextLife);
      if (life) {
        for (let x = 0; x < Math.min(cols, newCols); x++) {
          for (let y = 0; y < Math.min(rows, newRows); y++) {
            nextLife[y * newCols + x] = life[y * cols + x];
            nextDisplay[y * newCols + x] = display[y * cols + x];
          }
        }
      }
      cols = newCols;
      rows = newRows;
      life = nextLife;
      display = nextDisplay;
      doom = new Uint8Array(newCols * newRows);
      lastCell = null;
    };

    const measureDoom = () => {
      if (!doom) return;
      doom.fill(0);
      const host = canvas.parentElement;
      if (!host) return;
      const base = canvas.getBoundingClientRect();
      if (!base.width) return;

      for (const el of host.querySelectorAll(clearSelector)) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const x0 = Math.max(0, Math.floor((r.left - base.left - DOOM_PAD) / CELL_SIZE));
        const y0 = Math.max(0, Math.floor((r.top - base.top - DOOM_PAD) / CELL_SIZE));
        const x1 = Math.min(cols - 1, Math.ceil((r.right - base.left + DOOM_PAD) / CELL_SIZE));
        const y1 = Math.min(rows - 1, Math.ceil((r.bottom - base.top + DOOM_PAD) / CELL_SIZE));
        for (let x = x0; x <= x1; x++) {
          for (let y = y0; y <= y1; y++) doom[idx(x, y, cols)] = 1;
        }
      }

      for (let i = 0; i < life.length; i++) {
        if (doom[i] === 1 && life[i] > FULL - DOOM_DECAY) life[i] = FULL - DOOM_DECAY;
      }
    };

    const remeasure = () => {
      resize();
      measureDoom();
    };

    const seedAt = (gx, gy) => {
      for (let dx = -BRUSH; dx <= BRUSH; dx++) {
        for (let dy = -BRUSH; dy <= BRUSH; dy++) {
          const dist = Math.hypot(dx, dy);
          if (dist > BRUSH) continue;
          if (Math.random() > 1 - dist / (BRUSH + 1)) continue;
          const nx = (gx + dx + cols) % cols;
          const ny = (gy + dy + rows) % rows;
          life[idx(nx, ny, cols)] = FULL;
        }
      }
    };

    const seedSegment = (gx, gy) => {
      if (lastCell) {
        const steps = Math.max(Math.abs(gx - lastCell.x), Math.abs(gy - lastCell.y));
        if (steps > 1 && steps < 120) {
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            seedAt(
              Math.round(lastCell.x + (gx - lastCell.x) * t),
              Math.round(lastCell.y + (gy - lastCell.y) * t)
            );
          }
        }
      }
      seedAt(gx, gy);
      lastCell = { x: gx, y: gy };
    };

    const handlePointerMove = (e) => {
      if (!life) return;
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || x > rect.width || y < 0 || y > rect.height) {
        lastCell = null;
        return;
      }
      seedSegment(Math.floor(x / CELL_SIZE), Math.floor(y / CELL_SIZE));
    };

    const paint = () => {
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let x = 0; x < cols; x++) {
        for (let y = 0; y < rows; y++) {
          const v = display[idx(x, y, cols)];
          if (v > 0.015) {
            ctx.fillStyle = `rgba(${CELL_RGB}, ${Math.min(v / FULL, 1) * CELL_ALPHA})`;
            ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE - 1, CELL_SIZE - 1);
          }
        }
      }
    };

    resize();
    seedRandom(life);
    measureDoom();
    display.set(life);

    window.addEventListener('resize', remeasure);
    const settle1 = setTimeout(measureDoom, 700);
    const settle2 = setTimeout(measureDoom, 1800);
    if (document.fonts?.ready) document.fonts.ready.then(measureDoom);

    const host = canvas.parentElement;
    const contentObserver = host ? new ResizeObserver(measureDoom) : null;
    if (host && contentObserver) {
      for (const el of host.querySelectorAll(clearSelector)) contentObserver.observe(el);
    }

    const handleReseed = () => {
      if (!life) return;
      seedRandom(life);
      measureDoom();
    };
    window.addEventListener('vm:life-reseed', handleReseed);

    if (reducedMotion) {
      paint();
      const onResizeStill = () => { remeasure(); display.set(life); paint(); };
      window.addEventListener('resize', onResizeStill);
      return () => {
        observer.disconnect();
        contentObserver?.disconnect();
        clearTimeout(settle1);
        clearTimeout(settle2);
        window.removeEventListener('resize', remeasure);
        window.removeEventListener('resize', onResizeStill);
        window.removeEventListener('vm:life-reseed', handleReseed);
      };
    }

    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handlePointerMove, { passive: true });

    const render = (timestamp) => {
      animId = requestAnimationFrame(render);
      if (!onScreen) return;

      if (timestamp - lastStep > STEP_INTERVAL) {
        lastStep = timestamp;
        life = stepLife(life, doom, cols, rows);
      }

      for (let i = 0; i < display.length; i++) {
        const diff = life[i] - display[i];
        if (diff > 0) display[i] += diff * RISE;
        else display[i] += diff * (doom[i] === 1 ? DOOM_FALL : FALL);
      }

      paint();
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      contentObserver?.disconnect();
      clearTimeout(settle1);
      clearTimeout(settle2);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('vm:life-reseed', handleReseed);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('touchmove', handlePointerMove);
    };
  }, [reducedMotion, clearSelector]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
// Keyboard and mouse: which plot is under the cursor, which buttons were
// clicked, and the keyboard shortcuts. The canvas is scaled to fit the
// window, so coordinates are converted back to the game's 1280x800 space.
import {
  CANVAS_H, CANVAS_W, GARDEN_X, GARDEN_Y, PLOT_COLS, PLOT_GAP_X, PLOT_GAP_Y,
  PLOT_H, PLOT_ROWS, PLOT_W, SEED_KEYS,
} from './config.js';
import { plotAt } from './state.js';

export function toGameCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

export function plotUnderPoint(x, y) {
  const col = Math.floor((x - GARDEN_X) / (PLOT_W + PLOT_GAP_X));
  const row = Math.floor((y - GARDEN_Y) / (PLOT_H + PLOT_GAP_Y));
  if (col < 0 || col >= PLOT_COLS || row < 0 || row >= PLOT_ROWS) return -1;
  const px = x - (GARDEN_X + col * (PLOT_W + PLOT_GAP_X));
  const py = y - (GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y));
  if (px < 0 || px > PLOT_W || py < 0 || py > PLOT_H) return -1;
  return plotAt(null, row, col) === -1 ? -1 : row * PLOT_COLS + col;
}

export function plotRect(index) {
  const row = Math.floor(index / PLOT_COLS);
  const col = index % PLOT_COLS;
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// Buttons drawn on the canvas report their rectangles here so clicks land.
export const buttons = {
  sleep: { x: 1130, y: 14, w: 126, h: 40 },
  restart: { x: 996, y: 14, w: 126, h: 40 },
};

export function seedKeyIndex(key) {
  return SEED_KEYS.indexOf(key);
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(canvas, e.clientX, e.clientY);
    handlers.onMove(p.x, p.y);
  });
  canvas.addEventListener('click', (e) => {
    const p = toGameCoords(canvas, e.clientX, e.clientY);
    handlers.onClick(p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    handlers.onKey(e.key.toLowerCase());
  });
}

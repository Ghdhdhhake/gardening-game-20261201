// Entry point: wires the canvas, the input and the simulation together.
// ?shot=start|play|end&seed=N renders one frozen, deterministic scene for
// screenshots; without it the game plays live.
import { CANVAS_H, CANVAS_W, CROPS, SEED_KEYS } from './config.js';
import { newGame } from './state.js';
import { actOnPlot, buySeed, endDay } from './sim.js';
import { render } from './render.js';
import { SHOT_SCENES } from './shots.js';
import { attachInput, buttons, inside, plotUnderPoint, seedKeyIndex } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let state;
let shotMode = false;
if (shot && SHOT_SCENES[shot]) {
  state = SHOT_SCENES[shot](seed);
  shotMode = true;
} else {
  state = newGame(seed);
}

function announce() {
  if (!statusEl) return;
  statusEl.textContent = state.over
    ? `Game over. Final score ${state.score}.`
    : `Day ${state.day}, ${state.coins} coins, energy ${state.energy}, score ${state.score}.`;
}

function draw() {
  render(ctx, state);
  announce();
  // The screenshot tool waits for this flag before capturing.
  window.__shotReady = true;
}

function startIfNeeded() {
  if (!state.started) {
    state.started = true;
    draw();
  }
}

attachInput(canvas, {
  onMove(x, y) {
    const idx = plotUnderPoint(x, y);
    state.hover = idx;
    if (idx >= 0) state.gardenerPlot = idx;
    if (!shotMode) draw();
  },
  onClick(x, y) {
    if (shotMode) return;
    startIfNeeded();
    if (state.over) return;
    if (inside(x, y, buttons.sleep)) {
      endDay(state);
      draw();
      return;
    }
    if (inside(x, y, buttons.restart)) {
      state = newGame(seed);
      state.started = true;
      draw();
      return;
    }
    const idx = plotUnderPoint(x, y);
    if (idx >= 0) {
      state.gardenerPlot = idx;
      actOnPlot(state, idx);
      draw();
      return;
    }
    // Sidebar seed rows: clicking one selects it (and buys with a second click).
    const row = Math.floor((y - 132) / 36);
    if (x >= 840 && x <= 1244 && row >= 0 && row < CROPS.length) {
      const crop = CROPS[row];
      if (state.selectedSeed === crop.id) buySeed(state, crop.id);
      else state.selectedSeed = crop.id;
      draw();
    }
  },
  onKey(key) {
    if (shotMode) return;
    const seedIdx = seedKeyIndex(key);
    if (seedIdx >= 0) {
      state.selectedSeed = CROPS[seedIdx].id;
      startIfNeeded();
      draw();
      return;
    }
    if (key === ' ' || key === 'n') {
      startIfNeeded();
      if (!state.over) endDay(state);
      draw();
      return;
    }
    if (key === 'r') {
      state = newGame(seed);
      state.started = true;
      draw();
      return;
    }
    if (key === 'b') {
      startIfNeeded();
      buySeed(state, state.selectedSeed);
      draw();
      return;
    }
    if (key.startsWith('arrow')) {
      startIfNeeded();
      const d = { arrowup: -4, arrowdown: 4, arrowleft: -1, arrowright: 1 }[key];
      const next = state.gardenerPlot + d;
      if (next >= 0 && next < 16) state.gardenerPlot = next;
      draw();
    }
  },
});

// Resize the canvas element to the window while keeping the game's aspect.
function fit() {
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H);
  canvas.style.width = `${Math.floor(CANVAS_W * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
draw();

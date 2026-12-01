// Game state: one plain object holding the whole garden, plus the helpers
// that build a fresh one. Nothing here touches the canvas.
import {
  CROPS, MAX_ENERGY, PLOT_COLS, PLOT_ROWS, START_COINS, START_SEEDS, TOTAL_DAYS,
} from './config.js';
import { makeRng } from './random.js';

export function emptyPlot() {
  return { crop: null, stage: 0, watered: false, weed: false, plantedDay: 0 };
}

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) plots.push(emptyPlot());
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    energy: MAX_ENERGY,
    score: 0,
    earned: 0,
    harvested: 0,
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    selectedSeed: 'tomato',
    tool: 'plant',
    hover: -1,
    gardenerPlot: 5,
    weather: 'sun',
    over: false,
    won: false,
    started: false,
    log: ['Welcome to Sunny Plot! Plant seeds, water them, harvest before winter ends.'],
    stats: { planted: 0, watered: 0, harvested: 0, weeded: 0, daysSlept: 0 },
  };
}

export function plotAt(state, row, col) {
  if (row < 0 || row >= PLOT_ROWS || col < 0 || col >= PLOT_COLS) return -1;
  return row * PLOT_COLS + col;
}

export function plotRowCol(index) {
  return { row: Math.floor(index / PLOT_COLS), col: index % PLOT_COLS };
}

export function isMature(plot) {
  return plot.crop !== null && plot.stage >= 3;
}

export function seasonDayCount(state) {
  return TOTAL_DAYS;
}

export function pushLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 4) state.log.length = 4;
}

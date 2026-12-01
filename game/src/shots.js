// Deterministic shot scenes: the same seed always stages the same garden,
// so the screenshots are reproducible. Each scene drives the simulation
// directly (no timers, no real input) and then freezes.
import { CROPS, MAX_ENERGY } from './config.js';
import { newGame } from './state.js';
import { endDay, harvestPlot, plantSeed, waterPlot } from './sim.js';

// A fresh spring morning: a few beds just planted, title showing.
export function sceneStart(seed) {
  const state = newGame(seed);
  state.started = false; // title overlay visible
  state.selectedSeed = 'tomato';
  state.seeds = { tomato: 3, carrot: 3, pumpkin: 1, sunflower: 2, berry: 2 };
  // Pre-plant a tidy starter row so the beds are not all empty.
  const plan = [0, 1, 2, 5];
  const crops = ['tomato', 'carrot', 'berry', 'sunflower'];
  plan.forEach((idx, i) => {
    state.selectedSeed = crops[i];
    plantSeed(state, idx);
  });
  state.energy = MAX_ENERGY;
  state.gardenerPlot = 4;
  state.hover = 1;
  return state;
}

// Mid-summer, day 14: beds at every stage, watered soil, a weed, a full
// basket, the watering can in the gardener's hand.
export function scenePlay(seed) {
  const state = newGame(seed);
  state.started = true;
  // Play a scripted fortnight: plant, water and sleep through spring.
  const rota = ['tomato', 'carrot', 'pumpkin', 'sunflower', 'berry', 'tomato', 'carrot', 'berry'];
  let day = 1;
  while (day <= 13) {
    state.selectedSeed = rota[(day - 1) % rota.length];
    for (let i = 0; i < 16; i++) {
      const p = state.plots[i];
      if (p.crop === null && state.energy > 2) plantSeed(state, i);
      else if (p.crop !== null && !p.watered && state.energy > 0) waterPlot(state, i);
    }
    // Harvest anything ripe so the basket fills up.
    for (let i = 0; i < 16; i++) {
      if (state.plots[i].stage >= 3 && state.energy > 0) harvestPlot(state, i);
    }
    endDay(state);
    day += 1;
  }
  // Hand-tune the visible garden so every growth stage shows at once.
  const stages = [
    ['tomato', 0], ['carrot', 1], ['pumpkin', 2], ['sunflower', 3],
    ['berry', 1], ['tomato', 2], ['carrot', 3], ['pumpkin', 0],
    ['sunflower', 2], ['berry', 3], ['tomato', 1], ['carrot', 2],
    ['pumpkin', 3], ['sunflower', 0], ['berry', 2], ['tomato', 3],
  ];
  stages.forEach(([crop, stage], i) => {
    state.plots[i] = { crop, stage, watered: i % 3 !== 0, weed: i === 6, plantedDay: 8 };
  });
  state.day = 14;
  state.coins = 86;
  state.score = 214;
  state.earned = 132;
  state.harvested = 11;
  state.energy = 14;
  state.seeds = { tomato: 4, carrot: 2, pumpkin: 2, sunflower: 3, berry: 3 };
  state.basket = { tomato: 4, carrot: 3, pumpkin: 1, sunflower: 2, berry: 1 };
  state.selectedSeed = 'pumpkin';
  state.tool = 'water';
  state.gardenerPlot = 6;
  state.hover = 6;
  state.weather = 'sun';
  state.log = [
    'Summer day 4 — pumpkins love the heat, +50% sale price.',
    'Harvested Sunflower for 12 coins.',
    'Rain overnight — every bed is watered!',
  ];
  return state;
}

// The last day of winter: the season is over and the final score is shown.
export function sceneEnd(seed) {
  const state = scenePlay(seed);
  state.day = 40;
  state.over = true;
  state.won = true;
  state.coins = 118;
  state.score = 342;
  state.earned = 224;
  state.harvested = 19;
  state.energy = 6;
  state.basket = { tomato: 6, carrot: 5, pumpkin: 3, sunflower: 3, berry: 2 };
  state.log = ['Winter is over. Final score: 342.'];
  return state;
}

export const SHOT_SCENES = { start: sceneStart, play: scenePlay, end: sceneEnd };
export const CROP_IDS = CROPS.map((c) => c.id);

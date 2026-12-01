// The simulation: planting, watering, harvesting, weeding, sleeping and the
// day/season advance. Pure state transitions, no drawing.
import {
  CROPS, ENERGY_PER_ACTION, MAX_ENERGY, RAIN_CHANCE, SEASONS, TOTAL_DAYS,
  WEED_CHANCE, cropById, seasonForDay, sellPrice,
} from './config.js';
import { chance, pick } from './random.js';
import { emptyPlot, isMature, pushLog } from './state.js';

export function canAfford(state, cost) {
  return state.coins >= cost;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop || state.over) return false;
  if (!canAfford(state, crop.seedCost)) {
    pushLog(state, `Not enough coins for ${crop.name} seeds.`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.selectedSeed = cropId;
  pushLog(state, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (!plot || state.over || state.energy < ENERGY_PER_ACTION) return false;
  if (plot.crop !== null) return false;
  if ((state.seeds[state.selectedSeed] || 0) <= 0) {
    pushLog(state, `No ${cropById(state.selectedSeed).name} seeds left — buy more in the shop.`);
    return false;
  }
  plot.crop = state.selectedSeed;
  plot.stage = 0;
  plot.watered = false;
  plot.weed = false;
  plot.plantedDay = state.day;
  state.seeds[state.selectedSeed] -= 1;
  state.energy -= ENERGY_PER_ACTION;
  state.stats.planted += 1;
  pushLog(state, `Planted ${cropById(state.selectedSeed).name}. Water it!`);
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || state.over || state.energy < ENERGY_PER_ACTION) return false;
  if (plot.crop === null || plot.watered) return false;
  plot.watered = true;
  state.energy -= ENERGY_PER_ACTION;
  state.stats.watered += 1;
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || state.over || state.energy < ENERGY_PER_ACTION) return false;
  if (!isMature(plot)) return false;
  const crop = cropById(plot.crop);
  const price = sellPrice(crop, state.day);
  state.coins += price;
  state.earned += price;
  state.score += price + 5;
  state.harvested += 1;
  state.basket[crop.id] += 1;
  state.energy -= ENERGY_PER_ACTION;
  state.stats.harvested += 1;
  const season = seasonForDay(state.day);
  pushLog(state, `Harvested ${crop.name} for ${price} coins${crop.season === season.id ? ' (in-season bonus!)' : ''}.`);
  state.plots[index] = emptyPlot();
  return true;
}

export function weedPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || state.over || state.energy < ENERGY_PER_ACTION) return false;
  if (!plot.weed) return false;
  plot.weed = false;
  state.energy -= ENERGY_PER_ACTION;
  state.stats.weeded += 1;
  pushLog(state, 'Pulled a weed. The bed can breathe again.');
  return true;
}

// One click on a plot does the sensible thing for that plot.
export function actOnPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || state.over) return false;
  if (plot.weed) return weedPlot(state, index);
  if (isMature(plot)) return harvestPlot(state, index);
  if (plot.crop === null) return plantSeed(state, index);
  if (!plot.watered) return waterPlot(state, index);
  pushLog(state, 'Already watered today — it will grow overnight.');
  return false;
}

export function endDay(state) {
  if (state.over) return;
  const season = seasonForDay(state.day);
  // Rain waters every bed for free.
  const rainy = chance(state.rng, RAIN_CHANCE);
  state.weather = rainy ? 'rain' : pick(state.rng, ['sun', 'sun', 'cloud']);
  for (const plot of state.plots) {
    if (plot.crop === null) {
      if (chance(state.rng, WEED_CHANCE * 0.5)) plot.weed = true;
      continue;
    }
    if (plot.weed) continue; // weeds choke the crop: no growth today
    if (plot.watered || rainy) {
      // Winter is harsh: crops only creep forward.
      const step = season.id === 'winter' ? 0.5 : 1;
      plot.stage = Math.min(3, plot.stage + step);
      if (plot.stage >= 3) plot.stage = 3;
    }
    plot.watered = rainy;
    if (chance(state.rng, WEED_CHANCE)) plot.weed = true;
  }
  state.day += 1;
  state.energy = MAX_ENERGY;
  state.stats.daysSlept += 1;
  if (rainy) pushLog(state, 'Rain overnight — every bed is watered!');
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.score >= 200;
    state.score += state.coins; // leftover coins count toward the final score
    pushLog(state, `Winter is over. Final score: ${state.score}.`);
  } else {
    const next = seasonForDay(state.day);
    if (next.index !== season.index) {
      pushLog(state, `${SEASONS[next.index].name} has arrived — ${next.name} crops pay a bonus now.`);
    }
  }
}

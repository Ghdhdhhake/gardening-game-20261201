// Tuning for Sunny Plot: crops, seasons, costs and rewards.
// Every number here is the game's own balance, not copied from anywhere.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const DAYS_PER_SEASON = 10;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fd694', sky: '#bfe8c9' },
  { id: 'summer', name: 'Summer', color: '#ffd94d', sky: '#fde9a8' },
  { id: 'autumn', name: 'Autumn', color: '#f0a35e', sky: '#f6d3a8' },
  { id: 'winter', name: 'Winter', color: '#a8c8e8', sky: '#dfeefc' },
];

export const CROPS = [
  { id: 'tomato', name: 'Tomato', seedCost: 3, sell: 9, growDays: 3, season: 'summer', fruit: '#e63946', leaf: '#2a9d4a' },
  { id: 'carrot', name: 'Carrot', seedCost: 2, sell: 6, growDays: 2, season: 'spring', fruit: '#f4842b', leaf: '#3aa655' },
  { id: 'pumpkin', name: 'Pumpkin', seedCost: 5, sell: 18, growDays: 5, season: 'autumn', fruit: '#ef7d1a', leaf: '#2f7d32' },
  { id: 'sunflower', name: 'Sunflower', seedCost: 4, sell: 12, growDays: 4, season: 'summer', fruit: '#ffcf3f', leaf: '#3d8b40' },
  { id: 'berry', name: 'Strawberry', seedCost: 4, sell: 14, growDays: 3, season: 'spring', fruit: '#e62e5d', leaf: '#2a9d4a' },
];

export const START_COINS = 30;
export const START_SEEDS = { tomato: 3, carrot: 3, pumpkin: 1, sunflower: 2, berry: 2 };
export const MAX_ENERGY = 20;
export const ENERGY_PER_ACTION = 1;
export const TOTAL_DAYS = 40;
export const SEASON_BONUS = 1.5; // sell price multiplier in the crop's favourite season
export const WEED_CHANCE = 0.12; // per plot, per new day
export const RAIN_CHANCE = 0.25; // a rainy day waters every bed for free

export const PLOT_COLS = 4;
export const PLOT_ROWS = 4;
export const PLOT_W = 182;
export const PLOT_H = 148;
export const PLOT_GAP_X = 14;
export const PLOT_GAP_Y = 12;
export const GARDEN_X = 24;
export const GARDEN_Y = 96;

export const SEED_KEYS = ['1', '2', '3', '4', '5'];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonForDay(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { ...SEASONS[idx], index: idx, dayInSeason: day - idx * DAYS_PER_SEASON };
}

export function sellPrice(crop, day) {
  const season = seasonForDay(day);
  const bonus = crop.season === season.id ? SEASON_BONUS : 1;
  return Math.round(crop.sell * bonus);
}

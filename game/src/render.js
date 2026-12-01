// All drawing: beds, crops at every growth stage, the gardener with the
// watering can, the HUD, the seed shop, the harvest basket, the season
// calendar and the overlays. Canvas 2D only, no images.
import {
  CANVAS_H, CANVAS_W, CROPS, DAYS_PER_SEASON, MAX_ENERGY, SEASONS, TOTAL_DAYS,
  cropById, seasonForDay, sellPrice,
} from './config.js';
import { isMature, plotRowCol } from './state.js';
import { buttons, plotRect } from './input.js';

const INK = '#243020';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c9a3';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size = 15, color = INK, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#7a5c2e';
    rr(ctx, x, y, w, 30, 12);
    ctx.fill();
    ctx.fillRect(x, y + 18, w, 12);
    text(ctx, title, x + 14, y + 21, 14, '#fff8e7', '800');
  }
}

// ---- crops ----

function drawLeaves(ctx, cx, cy, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.45, cy - s * 0.2, s * 0.55, s * 0.28, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + s * 0.45, cy - s * 0.2, s * 0.55, s * 0.28, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawFruit(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrop(ctx, crop, stage, cx, cy) {
  const s = Math.floor(stage);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (s === 0) {
    // Seeds just sown: three dots in the soil.
    ctx.fillStyle = '#6b4a2f';
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (s === 1) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14);
    ctx.lineTo(cx, cy - 8);
    ctx.stroke();
    drawLeaves(ctx, cx, cy - 6, 16, crop.leaf);
    return;
  }
  if (s === 2) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx, cy - 16);
    ctx.stroke();
    drawLeaves(ctx, cx, cy - 12, 24, crop.leaf);
    drawLeaves(ctx, cx, cy + 2, 20, crop.leaf);
    return;
  }
  // Stage 3: mature plant, fruit showing.
  if (crop.id === 'sunflower') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 18);
    ctx.lineTo(cx, cy - 34);
    ctx.stroke();
    drawLeaves(ctx, cx, cy + 4, 18, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 20, cy - 40 + Math.sin(a) * 20, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFruit(ctx, cx, cy - 40, 13, '#8a5a1d');
    return;
  }
  if (crop.id === 'pumpkin') {
    drawLeaves(ctx, cx, cy - 8, 26, crop.leaf);
    drawFruit(ctx, cx - 14, cy + 8, 15, crop.fruit);
    drawFruit(ctx, cx + 16, cy + 10, 12, crop.fruit);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.lineTo(cx, cy - 20);
  ctx.stroke();
  drawLeaves(ctx, cx, cy - 14, 26, crop.leaf);
  drawLeaves(ctx, cx, cy + 2, 20, crop.leaf);
  const spots = [[-18, -2], [0, -12], [18, 0], [-8, 10], [12, 12]];
  for (const [dx, dy] of spots) drawFruit(ctx, cx + dx, cy + dy, crop.id === 'carrot' ? 7 : 9, crop.fruit);
}

function drawWeed(ctx, cx, cy) {
  ctx.strokeStyle = '#4c7a2e';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const dx of [-12, -4, 4, 12]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 12);
    ctx.quadraticCurveTo(cx + dx * 1.4, cy - 2, cx + dx * 1.6, cy - 14);
    ctx.stroke();
  }
}

// ---- the gardener, watering can in hand ----

function drawGardener(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body: overalls and shirt.
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, -13, -34, 26, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#e2574c';
  rr(ctx, -13, -34, 26, 12, 8);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -44, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -52, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9, -62, 18, 10);
  // Arm + watering can, held out in front.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -28);
  ctx.lineTo(26, -18);
  ctx.stroke();
  ctx.fillStyle = '#2f7fc1';
  rr(ctx, 22, -26, 26, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#2f7fc1';
  ctx.beginPath();
  ctx.moveTo(48, -22);
  ctx.lineTo(60, -14);
  ctx.lineTo(60, -10);
  ctx.lineTo(48, -16);
  ctx.closePath();
  ctx.fill();
  // Water drops from the spout.
  ctx.fillStyle = '#7cc4f0';
  for (const [dx, dy] of [[62, -4], [66, 4], [60, 12]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- panels ----

function drawHud(ctx, state) {
  const season = seasonForDay(state.day);
  ctx.fillStyle = '#1d3320';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  text(ctx, '☀ Sunny Plot', 24, 40, 26, '#ffe9a8', '800');
  text(ctx, `Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 250, 40, 18, '#ffffff');
  text(ctx, `${season.name} · day ${season.dayInSeason}`, 380, 40, 18, season.color, '700');
  text(ctx, `🪙 ${state.coins} coins`, 560, 40, 18, '#ffd94d', '800');
  text(ctx, `★ Score ${state.score}`, 700, 40, 18, '#ffffff', '800');
  // Energy as a bar plus hearts.
  text(ctx, 'Energy', 830, 40, 15, '#cfe8c9');
  ctx.fillStyle = '#00000088';
  rr(ctx, 900, 24, 90, 18, 9);
  ctx.fill();
  ctx.fillStyle = state.energy > 5 ? '#7ed957' : '#e2574c';
  const w = Math.max(0, (state.energy / MAX_ENERGY) * 86);
  if (w > 0) {
    rr(ctx, 902, 26, w, 14, 7);
    ctx.fill();
  }
  text(ctx, `${state.energy}/${MAX_ENERGY}`, 900, 58, 12, '#cfe8c9', '700');
  for (const [key, rect] of Object.entries(buttons)) {
    ctx.fillStyle = '#ffd94d';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    text(ctx, key === 'sleep' ? '💤 Sleep' : '↻ Restart', rect.x + rect.w / 2, rect.y + 26, 15, '#243020', '800', 'center');
  }
}

function drawGarden(ctx, state) {
  const season = seasonForDay(state.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 64, CANVAS_W, CANVAS_H - 64);
  // Grass.
  ctx.fillStyle = '#79b264';
  ctx.fillRect(0, 64, 816, CANVAS_H - 64);
  text(ctx, 'The Garden — click a bed to plant, water or harvest', 24, 88, 15, '#2c4a26', '700');
  state.plots.forEach((plot, i) => {
    const r = plotRect(i);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 8;
    ctx.fillStyle = plot.watered ? '#5a3a22' : '#7a5233';
    ctx.strokeStyle = '#4a2f1c';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (const fy of [r.y + 42, r.y + 82, r.y + 122]) {
      ctx.beginPath();
      ctx.moveTo(r.x + 12, fy);
      ctx.lineTo(r.x + r.w - 12, fy);
      ctx.stroke();
    }
    if (plot.watered) {
      ctx.fillStyle = '#7cc4f0';
      text(ctx, '💧', r.x + r.w - 26, r.y + 24, 16, '#7cc4f0');
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      drawCrop(ctx, crop, plot.stage, cx, cy);
      if (isMature(plot)) text(ctx, 'READY!', cx, r.y + 22, 13, '#fff3b0', '800', 'center');
      else text(ctx, `${crop.name} · stage ${Math.floor(plot.stage) + 1}/4`, cx, r.y + 22, 12, '#ffe9c9', '700', 'center');
    } else {
      text(ctx, 'empty bed', cx, r.y + 24, 12, '#e8d3b0', '700', 'center');
    }
    if (plot.weed) drawWeed(ctx, r.x + r.w - 34, r.y + r.h - 16);
    if (state.hover === i) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 4;
      rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 16);
      ctx.stroke();
    }
  });
  // The gardener stands at the chosen bed, watering can in hand.
  const g = plotRect(state.gardenerPlot);
  drawGardener(ctx, g.x + 26, g.y + g.h - 6, 1.05);
  text(ctx, 'You — watering can in hand', g.x + 60, g.y + g.h - 6, 12, '#ffffff', '700');
}

function drawSidebar(ctx, state) {
  const x = 828;
  const w = 428;
  // Seed shop + tools.
  panel(ctx, x, 84, w, 252, 'Seed shop & tools');
  text(ctx, 'Click a seed, then a bed. Click a picked seed again to buy one.', x + 14, 124, 12, '#6b5a3a');
  let y = 132;
  for (const crop of CROPS) {
    const owned = state.seeds[crop.id] || 0;
    const sel = state.selectedSeed === crop.id;
    ctx.fillStyle = sel ? '#ffe9a8' : '#ffffff';
    ctx.strokeStyle = sel ? '#e8a91c' : PANEL_EDGE;
    ctx.lineWidth = sel ? 3 : 1.5;
    rr(ctx, x + 12, y, w - 24, 32, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 32, y + 16, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name}`, x + 50, y + 21, 14, INK, '800');
    text(ctx, `${crop.growDays}d · sells ${sellPrice(crop, state.day)}c${crop.season === seasonForDay(state.day).id ? ' ★in season' : ''}`, x + 150, y + 21, 12, '#6b5a3a');
    text(ctx, `own ${owned} · ${crop.seedCost}c [${CROPS.indexOf(crop) + 1}]`, x + w - 16, y + 21, 12, owned ? INK : '#c0392b', '700', 'right');
    y += 36;
  }
  text(ctx, '💧 Watering can: click a planted bed to water it (1 energy).', x + 14, y + 4, 12, '#2f6fb5', '700');
  text(ctx, 'Keys: 1–5 pick seed · Space sleep · R restart', x + 14, y + 22, 12, '#6b5a3a');
  // Harvest basket.
  panel(ctx, x, 348, w, 132, 'Harvest basket');
  const basketY = [392, 418];
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = x + 16 + col * 140;
    const by = basketY[row];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(bx + 9, by, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name} ×${state.basket[crop.id] || 0}`, bx + 24, by + 5, 13, INK, '700');
  });
  text(ctx, `Harvested ${state.harvested} crops · earned ${state.earned} coins`, x + 14, 450, 13, '#6b5a3a');
  text(ctx, `Planted ${state.stats.planted} · watered ${state.stats.watered} · weeded ${state.stats.weeded}`, x + 14, 470, 13, '#6b5a3a');
  // Season calendar.
  panel(ctx, x, 492, w, 168, 'Season calendar — 10 days a season');
  SEASONS.forEach((s, si) => {
    const rowY = 528 + si * 30;
    text(ctx, s.name, x + 14, rowY + 16, 13, INK, '800');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dayNum = si * DAYS_PER_SEASON + d + 1;
      const cx = x + 96 + d * 31;
      const current = dayNum === Math.min(state.day, TOTAL_DAYS) && !state.over;
      const past = dayNum < state.day;
      ctx.fillStyle = current ? '#e8a91c' : past ? '#d8cbb0' : '#ffffff';
      ctx.strokeStyle = current ? '#8a5a00' : PANEL_EDGE;
      ctx.lineWidth = current ? 2.5 : 1;
      rr(ctx, cx, rowY, 28, 22, 5);
      ctx.fill();
      ctx.stroke();
      text(ctx, String(d + 1), cx + 14, rowY + 16, 11, current ? '#ffffff' : INK, '700', 'center');
    }
  });
  // Log.
  panel(ctx, x, 672, w, 116, 'Garden notes');
  state.log.slice(0, 3).forEach((line, i) => {
    text(ctx, line, x + 14, 712 + i * 20, 12, '#5a4a2e');
  });
  text(ctx, state.weather === 'rain' ? '🌧 Rainy day — beds stay watered' : state.weather === 'cloud' ? '☁ Cloudy — a good day to plant' : '☀ Sunny — crops are thirsty, water them!', x + 14, 772, 12, '#2f6fb5', '700');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,22,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = '#e8a91c';
  ctx.lineWidth = 4;
  rr(ctx, 340, 180, 600, 380, 20);
  ctx.fill();
  ctx.stroke();
  text(ctx, '☀ Sunny Plot', 640, 260, 54, '#2a7a2e', '800', 'center');
  text(ctx, 'A season of growing', 640, 300, 22, '#7a5c2e', '700', 'center');
  text(ctx, 'Plant seeds, water them, harvest the crop —', 640, 350, 16, INK, '600', 'center');
  text(ctx, 'and make it through all four seasons before winter ends.', 640, 376, 16, INK, '600', 'center');
  text(ctx, 'Tomatoes love summer · pumpkins love autumn ·', 640, 412, 14, '#6b5a3a', '600', 'center');
  text(ctx, 'carrots and strawberries love spring.', 640, 434, 14, '#6b5a3a', '600', 'center');
  ctx.fillStyle = '#ffd94d';
  rr(ctx, 490, 470, 300, 52, 12);
  ctx.fill();
  text(ctx, 'Click to start planting', 640, 503, 18, '#243020', '800', 'center');
  text(ctx, 'Mouse + keyboard · 1–5 seeds · Space sleep · R restart', 640, 544, 12, '#6b5a3a', '600', 'center');
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,22,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = '#e8a91c';
  ctx.lineWidth = 4;
  rr(ctx, 340, 170, 600, 400, 20);
  ctx.fill();
  ctx.stroke();
  text(ctx, state.won ? '🏆 A fine harvest!' : '🌱 Season over', 640, 240, 40, '#2a7a2e', '800', 'center');
  text(ctx, 'Winter has ended the gardening year.', 640, 284, 17, INK, '600', 'center');
  text(ctx, `FINAL SCORE  ${state.score}`, 640, 350, 34, '#b3541e', '800', 'center');
  text(ctx, `Coins earned ${state.earned} · crops harvested ${state.harvested}`, 640, 396, 16, INK, '700', 'center');
  text(ctx, `Days slept ${state.stats.daysSlept} · planted ${state.stats.planted} · watered ${state.stats.watered}`, 640, 424, 16, INK, '700', 'center');
  const best = Object.entries(state.basket).sort((a, b) => b[1] - a[1])[0];
  const bestCrop = best && best[1] > 0 ? cropById(best[0]) : null;
  text(ctx, bestCrop ? `Best crop: ${bestCrop.name} ×${best[1]}` : 'No harvest this year — try again!', 640, 452, 16, '#6b5a3a', '700', 'center');
  ctx.fillStyle = '#ffd94d';
  rr(ctx, 490, 486, 300, 52, 12);
  ctx.fill();
  text(ctx, 'Press R to play again', 640, 519, 18, '#243020', '800', 'center');
}

export function render(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawHud(ctx, state);
  drawGarden(ctx, state);
  drawSidebar(ctx, state);
  if (!state.started) drawTitle(ctx, state);
  if (state.over) drawGameOver(ctx, state);
}

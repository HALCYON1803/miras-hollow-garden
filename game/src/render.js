// Mira's Hollow — render.js: every pixel on the 1280x720 canvas.
// The beds are the hero: big, warm, and readable at a glance. The calendar,
// the seed pouch, the harvest basket and the ledger frame them on the right,
// and Mira stands at the foot of the beds with her watering can in hand.

import { CANVAS_HEIGHT, CANVAS_WIDTH, DAY_SECONDS, GARDEN, MARKET_DAY, PANEL, PLOT_COLS, PLOT_ROWS, SEASON_DAYS, TOOLBAR, TOOL_CLEAR, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER, WEATHER } from './config.js';
import { CROPS, CROP_IDS, growthStage, sellPrice, stageName } from './crops.js';
import { basketValue, fairNote } from './market.js';
import { isMarketDay } from './seasons.js';
import { soilLabel } from './water.js';
import { plantedCount, ripeCount } from './world.js';

const INK = '#2e2118';
const CREAM = '#f7ead0';
const PANEL_BG = '#fff6df';
const GREEN_DARK = '#2f6b2a';

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotIndexAt(x, y) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * PLOT_COLS + col;
    }
  }
  return -1;
}

/** Every clickable rectangle, so input.js and render.js agree. */
export function layout(world) {
  const zones = { plots: [], seeds: [], harvest: [], tools: [], endDay: null, sellAll: null };
  for (let i = 0; i < world.plots.length; i += 1) {
    zones.plots.push(plotRect(i % PLOT_COLS, Math.floor(i / PLOT_COLS)));
  }
  // Seed stall rows inside the right panel (button at the row's right end).
  const seedY = PANEL.y + 152;
  CROP_IDS.forEach((id, i) => {
    zones.seeds.push({ id, x: PANEL.x + 310, y: seedY + i * 28, w: 60, h: 24 });
  });
  // Harvest basket rows.
  const harvY = PANEL.y + 348;
  CROP_IDS.forEach((id, i) => {
    zones.harvest.push({ id, x: PANEL.x + 310, y: harvY + i * 20, w: 60, h: 18 });
  });
  // Tool belt at the bottom.
  const tools = [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_CLEAR];
  tools.forEach((tool, i) => {
    zones.tools.push({ tool, x: 24 + i * 150, y: TOOLBAR.y + 6, w: 140, h: 46 });
  });
  zones.endDay = { x: 640, y: TOOLBAR.y + 6, w: 150, h: 46 };
  zones.sellAll = { x: PANEL.x + 250, y: PANEL.y + 318, w: 120, h: 24 };
  return zones;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function soilColor(moisture) {
  // Dry tan -> damp brown -> soaked dark.
  const t = moisture / 100;
  const r = Math.round(168 - 90 * t);
  const g = Math.round(128 - 62 * t);
  const b = Math.round(79 - 38 * t);
  return `rgb(${r},${g},${b})`;
}

function drawCrop(ctx, plot, rect) {
  if (!plot.crop) return;
  const crop = CROPS[plot.crop];
  const stage = growthStage(plot.progress);
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 26;
  if (plot.soil.wilted) {
    // Wilted: brown, drooping stem, no fruit.
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 14, base - 14, cx - 22, base - 6);
    ctx.stroke();
    ctx.fillStyle = '#8a6b3f';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WILTED', cx, rect.y + 16);
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#e8d9a8';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const height = stage === 1 ? 18 : stage === 2 ? 34 : 46;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.lineTo(cx, base - height);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy, s] of [[-10, -height * 0.45, 1], [10, -height * 0.6, -1]]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx, base + dy, 11, 5, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    ctx.fillStyle = crop.fruit;
    const fruits = stage === 2 ? [[-8, -height + 6], [8, -height + 2]] : [[-11, -height + 8], [0, -height - 2], [11, -height + 4]];
    for (const [fx, fy] of fruits) {
      ctx.beginPath();
      ctx.arc(cx + fx, base + fy, stage === 2 ? 5 : 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 3) {
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ RIPE ★', cx, rect.y + 16);
  }
}

function drawPlot(ctx, world, plot, index, rect) {
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 10);
  ctx.fill();
  ctx.fillStyle = soilColor(plot.soil.moisture);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  // Moisture bar along the bottom of the bed.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(rect.x + 8, rect.y + rect.h - 12, rect.w - 16, 5);
  ctx.fillStyle = '#5db7e8';
  ctx.fillRect(rect.x + 8, rect.y + rect.h - 12, (rect.w - 16) * (plot.soil.moisture / 100), 5);
  drawCrop(ctx, plot, rect);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`#${index + 1}`, rect.x + 6, rect.y + 14);
  if (plot.crop) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${CROPS[plot.crop].name} · ${stageName(growthStage(plot.progress))}`, rect.x + rect.w - 6, rect.y + rect.h - 16);
  }
}

/** Mira, keeper of the Hollow, standing on the grass strip at the foot of the beds. */
function drawMira(ctx, world, time) {
  const x = 84;
  const base = 628;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, base - 4, 42, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dress.
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.moveTo(x - 16, base - 52);
  ctx.lineTo(x + 16, base - 52);
  ctx.lineTo(x + 24, base - 6);
  ctx.lineTo(x - 24, base - 6);
  ctx.closePath();
  ctx.fill();
  // Apron.
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(x - 11, base - 50);
  ctx.lineTo(x + 11, base - 50);
  ctx.lineTo(x + 15, base - 14);
  ctx.lineTo(x - 15, base - 14);
  ctx.closePath();
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, base - 66, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(x, base - 74, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 12, base - 86, 24, 12);
  // Arm holding the watering can out toward the beds.
  const bob = Math.sin(time * 2) * 2;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 10, base - 46);
  ctx.lineTo(x + 34, base - 40 + bob);
  ctx.stroke();
  // The watering can — always in Mira's hand.
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, x + 30, base - 52 + bob, 30, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#4a7349';
  ctx.fillRect(x + 56, base - 50 + bob, 16, 5);
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.arc(x + 74, base - 46 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Mira — keeper of the Hollow', x + 96, base - 30);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#4a3a28';
  const toolNote = world.tool === TOOL_WATER ? 'Watering can in hand — click a bed to water it.'
    : world.tool === TOOL_PLANT ? `Planting ${CROPS[world.selectedSeed].name} — click an empty bed.`
    : world.tool === TOOL_HARVEST ? 'Harvest hands ready — click a RIPE crop.'
    : 'Clearing — click a wilted or unwanted crop.';
  ctx.fillText(toolNote, x + 96, base - 14);
  // Droplets when the can is the active tool.
  if (world.tool === TOOL_WATER) {
    ctx.fillStyle = '#5db7e8';
    for (let i = 0; i < 3; i += 1) {
      const dy = ((time * 60 + i * 14) % 34);
      ctx.beginPath();
      ctx.arc(x + 66 + i * 6, base - 40 + bob + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTopBar(ctx, world) {
  const s = world.season;
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 80);
  ctx.fillStyle = '#f2c230';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 MIRA\u2019S HOLLOW', 24, 34);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '14px sans-serif';
  ctx.fillText('The last garden in Hollow Vale — one season, one fair, no second chances.', 24, 58);
  // Day + clock.
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(isMarketDay(s) ? '🌾 MARKET FAIR — DAY 21' : `Day ${s.day} of ${SEASON_DAYS}`, 900, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(640, 44, 260, 10);
  ctx.fillStyle = '#7ed957';
  ctx.fillRect(640, 44, 260 * (s.dayTime / DAY_SECONDS), 10);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '12px sans-serif';
  ctx.fillText(`${Math.ceil(DAY_SECONDS - s.dayTime)}s to dawn · ${s.day === SEASON_DAYS ? 'last day!' : `${SEASON_DAYS - s.day} days left`}`, 900, 68);
  // Coins + weather.
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`🪙 ${world.coins}`, 1240, 34);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '14px sans-serif';
  ctx.fillText(`${WEATHER[s.weather].label} ${s.weather === 'rain' ? '🌧' : s.weather === 'sunny' ? '☀️' : '☁️'}`, 1240, 58);
}

function drawCalendar(ctx, world) {
  const x0 = PANEL.x + 14;
  const y0 = PANEL.y + 26;
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📅 SEASON CALENDAR — 21 DAYS', x0, PANEL.y + 18);
  const cw = 50;
  const ch = 24;
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const x = x0 + col * (cw + 3);
    const y = y0 + row * (ch + 4);
    const past = d < world.season.day;
    const today = d === world.season.day && !world.season.over;
    ctx.fillStyle = today ? '#f2c230' : d === MARKET_DAY ? '#c96f4a' : past ? '#d8c9a8' : '#efe3c2';
    roundRect(ctx, x, y, cw, ch, 5);
    ctx.fill();
    ctx.fillStyle = today ? '#2e2118' : '#5a4632';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d === MARKET_DAY ? `${d} ★` : `${d}`, x + cw / 2, y + 17);
  }
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★ Day 21 = Market Fair (sell x1.5) · gold = today', x0, y0 + 3 * 28 + 10);
}

function drawSeeds(ctx, world, zones) {
  const x0 = PANEL.x + 14;
  const y0 = PANEL.y + 140;
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 SEED POUCH — click a seed to plant it', x0, y0);
  ctx.font = '12px sans-serif';
  CROP_IDS.forEach((id, i) => {
    const crop = CROPS[id];
    const y = y0 + 12 + i * 28;
    const selected = world.selectedSeed === id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3e7c8';
    roundRect(ctx, x0, y, 356, 24, 6);
    ctx.fill();
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(x0 + 14, y + 13, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} — ${crop.days}d · sells ${crop.sell}c`, x0 + 28, y + 17);
    ctx.textAlign = 'right';
    ctx.fillText(`x${world.seeds[id] || 0}`, x0 + 250, y + 17);
    const zone = zones.seeds[i];
    ctx.fillStyle = world.coins >= crop.seedCost ? '#2f6b2a' : '#9a8a72';
    roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Buy ${crop.seedCost}c`, zone.x + zone.w / 2, zone.y + 16);
    ctx.font = '12px sans-serif';
  });
}

function drawHarvest(ctx, world, zones) {
  const x0 = PANEL.x + 14;
  const y0 = PANEL.y + 336;
  const market = isMarketDay(world.season);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🧺 HARVEST — worth ${basketValue(world, market)}c`, x0, y0);
  ctx.font = '12px sans-serif';
  CROP_IDS.forEach((id, i) => {
    const crop = CROPS[id];
    const y = y0 + 12 + i * 20;
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}`, x0, y + 12);
    ctx.textAlign = 'right';
    ctx.fillText(`x${world.harvest[id] || 0} · ${sellPrice(crop, market)}c each`, x0 + 250, y + 12);
    if ((world.harvest[id] || 0) > 0) {
      const zone = zones.harvest[i];
      ctx.fillStyle = '#c96f4a';
      roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sell', zone.x + zone.w / 2, zone.y + 13);
      ctx.font = '12px sans-serif';
    }
  });
  // Ledger line.
  const l = world.ledger;
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Ledger — planted ${l.planted} · watered ${l.watered} · harvested ${l.harvested} · sold ${l.sold}`, x0, PANEL.y + 478);
  ctx.fillText(`Spent ${l.spent}c · earned ${l.earned}c · fair bonus +${l.fairBonus}c`, x0, PANEL.y + 496);
  ctx.fillStyle = market ? '#b3261e' : '#5a4632';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(fairNote(market), x0, PANEL.y + 514);
  const za = zones.sellAll;
  ctx.fillStyle = '#2f6b2a';
  roundRect(ctx, za.x, za.y, za.w, za.h, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL ALL', za.x + za.w / 2, za.y + 18);
}

function drawToolbar(ctx, world, zones) {
  const tools = [
    { tool: TOOL_PLANT, label: '🌱 Plant (1)', key: '1' },
    { tool: TOOL_WATER, label: '💧 Water can (2)', key: '2' },
    { tool: TOOL_HARVEST, label: '🧺 Harvest (3)', key: '3' },
    { tool: TOOL_CLEAR, label: '🪓 Clear (4)', key: '4' },
  ];
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(0, TOOLBAR.y, CANVAS_WIDTH, TOOLBAR.h);
  tools.forEach((t, i) => {
    const z = zones.tools[i];
    const active = world.tool === t.tool;
    ctx.fillStyle = active ? '#f2c230' : '#5a4632';
    roundRect(ctx, z.x, z.y, z.w, z.h, 8);
    ctx.fill();
    ctx.fillStyle = active ? INK : '#f7ead0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.label, z.x + z.w / 2, z.y + 29);
  });
  const za = zones.endDay;
  ctx.fillStyle = '#c96f4a';
  roundRect(ctx, za.x, za.y, za.w, za.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day (N)', za.x + za.w / 2, za.y + 29);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Keys: 1-6 pick seed · 2 water · 3 harvest · N end day · R new season', 820, TOOLBAR.y + 30);
  ctx.fillText('Water carries between days — a soaked bed grows tomorrow too.', 820, TOOLBAR.y + 50);
}

function drawSeasonOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, 340, 150, 600, 420, 16);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 The Season Is Over', 640, 205);
  ctx.font = '16px sans-serif';
  ctx.fillText('The fair has closed and the frost is on its way.', 640, 238);
  const l = world.ledger;
  const lines = [
    `Coins in the purse: ${world.coins}`,
    `Planted ${l.planted} · watered ${l.watered} · harvested ${l.harvested} · sold ${l.sold}`,
    `Spent ${l.spent}c on seed · earned ${l.earned}c at the stall (fair bonus +${l.fairBonus}c)`,
    `Wilted and composted: ${l.wiltedLost}`,
    `Harvest left unsold: ${Object.values(world.harvest).reduce((a, b) => a + b, 0)} (worth 0 now — sell before the fair closes!)`,
  ];
  ctx.font = '15px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 290 + i * 32));
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Press R — a new season, a new chance.', 640, 520);
}

/** Draw the whole game. `time` is seconds since the page loaded (for bobbing). */
export function drawGame(ctx, world, time) {
  // Meadow backdrop.
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, '#bfe3a0');
  grad.addColorStop(1, '#8fc47a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawTopBar(ctx, world);
  // Message line on the grass strip at the foot of the beds, right of Mira.
  if (world.messageTime < 6) {
    ctx.fillStyle = '#2e2118';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(world.message, 320, 548);
  }
  const zones = layout(world);
  world.plots.forEach((plot, i) => drawPlot(ctx, world, plot, i, zones.plots[i]));
  // Right panel.
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.stroke();
  drawCalendar(ctx, world);
  drawSeeds(ctx, world, zones);
  drawHarvest(ctx, world, zones);
  drawMira(ctx, world, time);
  drawToolbar(ctx, world, zones);
  if (world.season.over) drawSeasonOver(ctx, world);
}

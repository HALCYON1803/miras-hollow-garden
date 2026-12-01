// Mira's Hollow — input.js: mouse and keyboard.
// Click a bed with the tool in hand; click the stall to buy a seed, the basket
// to sell one, the belt to change tools. Keys mirror every click.

import { CROP_IDS } from './crops.js';
import { TOOL_CLEAR, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './config.js';
import { layout, plotIndexAt } from './render.js';
import { buySeedFor, clearAt, endDayNow, harvestAt, plantAt, resetWorld, sellAllFor, sellOneFor, useToolAt, waterAt } from './world.js';

function inRect(x, y, r) {
  return r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function handleClick(world, x, y) {
  const zones = layout(world);
  // Seed stall: buying also selects that seed.
  for (const z of zones.seeds) {
    if (inRect(x, y, z)) {
      world.selectedSeed = z.id;
      world.tool = TOOL_PLANT;
      buySeedFor(world, z.id);
      return true;
    }
  }
  // Harvest basket: sell one.
  for (const z of zones.harvest) {
    if (inRect(x, y, z)) {
      sellOneFor(world, z.id);
      return true;
    }
  }
  // Sell-all button.
  if (inRect(x, y, zones.sellAll)) {
    sellAllFor(world);
    return true;
  }
  // Tool belt.
  for (const z of zones.tools) {
    if (inRect(x, y, z)) {
      world.tool = z.tool;
      return true;
    }
  }
  // End day.
  if (inRect(x, y, zones.endDay)) {
    endDayNow(world);
    return true;
  }
  // A bed.
  const plot = plotIndexAt(x, y);
  if (plot >= 0) {
    useToolAt(world, plot);
    return true;
  }
  return false;
}

export function handleKey(world, key) {
  const k = key.toLowerCase();
  if (k === 'r') {
    resetWorld(world, (world.seed + 7) % 100000);
    return true;
  }
  if (world.season.over) return false;
  if (k >= '1' && k <= '6') {
    world.selectedSeed = CROP_IDS[Number(k) - 1];
    world.tool = TOOL_PLANT;
    return true;
  }
  if (k === '2') { world.tool = TOOL_WATER; return true; }
  if (k === '3') { world.tool = TOOL_HARVEST; return true; }
  if (k === '4') { world.tool = TOOL_CLEAR; return true; }
  if (k === 'n') { endDayNow(world); return true; }
  return false;
}

// Direct verbs, for the screenshot autopilot and for tests.
export { plantAt, waterAt, harvestAt, clearAt };

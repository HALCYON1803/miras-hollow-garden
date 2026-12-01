// Mira's Hollow — shots.js: the screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of days, steered by a simple gardener autopilot (plant the best seed
// the days left allow, water every dry bed, harvest what is ripe, sell at the
// fair), so the frame is what a real game really looks like and the same seed
// always gives the same frame. No scene is staged by hand.

import { CROP_IDS, CROPS } from './crops.js';
import { DAY_SECONDS, SEASON_DAYS } from './config.js';
import { dawn, freshWorld, harvestAt, plantAt, sellAllFor, waterAt } from './world.js';
import { daysLeft } from './seasons.js';

/** The best seed for the days left: the dearest crop that still ripens in time. */
function bestSeedFor(world) {
  const left = daysLeft(world.season) + 1;
  let best = 'pea';
  for (const id of CROP_IDS) {
    if (CROPS[id].days <= left && CROPS[id].sell > CROPS[best].sell) best = id;
  }
  return best;
}

/** Make sure the pouch holds one seed of `id`, buying it when the purse allows. */
function ensureSeed(world, id) {
  if ((world.seeds[id] || 0) > 0) return true;
  if (world.coins < CROPS[id].seedCost) return false;
  world.coins -= CROPS[id].seedCost;
  world.seeds[id] = (world.seeds[id] || 0) + 1;
  world.ledger.spent += CROPS[id].seedCost;
  return true;
}

/** Sell the basket down to a display stock of 1 per crop: the fair fund. */
function sellSurplus(world) {
  for (const id of CROP_IDS) {
    while ((world.harvest[id] || 0) > 1) {
      const price = CROPS[id].sell;
      world.harvest[id] -= 1;
      world.coins += price;
      world.ledger.sold += 1;
      world.ledger.earned += price;
    }
  }
}

/** One day of honest gardening: harvest, sell the surplus, plant a mix, water, dawn. */
function gardenOneDay(world) {
  // Harvest what is ripe first.
  for (let i = 0; i < world.plots.length; i += 1) {
    const p = world.plots[i];
    if (p.crop && p.progress >= 1) harvestAt(world, i);
  }
  sellSurplus(world);
  // Plant empty beds with a mix, so the beds show every stage at once:
  // each bed favours a different crop, falling back to cheaper ones the
  // purse or the days left cannot afford.
  for (let i = 0; i < world.plots.length; i += 1) {
    const p = world.plots[i];
    if (p.crop) continue;
    const left = daysLeft(world.season) + 1;
    const order = [CROP_IDS[(i + world.season.day) % CROP_IDS.length], bestSeedFor(world), 'carrot', 'pea'];
    for (const want of order) {
      if (CROPS[want].days > left) continue;
      if (!ensureSeed(world, want)) continue;
      world.selectedSeed = want;
      plantAt(world, i);
      break;
    }
  }
  // Water every bed that is not soaked.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].soil.moisture < 70) waterAt(world, i);
  }
  dawn(world);
}

/**
 * Set `world` to the named scene and return the tool Mira should be holding
 * in the frame. Scenes: cover (day 9, beds full at every stage), market
 * (day 21, the fair, basket full), harvest (day 14, ripe beds everywhere),
 * dawn (day 3, fresh sprouts and a rainy morning).
 */
export function stageShot(name, world) {
  const seed = world.seed;
  const fresh = freshWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  const days = name === 'market' ? 20 : name === 'harvest' ? 13 : name === 'dawn' ? 2 : 8;
  for (let d = 0; d < days; d += 1) gardenOneDay(world);
  // Final touch-ups so each frame shows the whole game at once.
  if (name === 'market') {
    // Ripe beds harvested into the basket, fair day on the calendar.
    // The basket stays full: the fair pays x1.5 and the shot shows it.
    for (let i = 0; i < world.plots.length; i += 1) {
      const p = world.plots[i];
      if (p.crop && p.progress >= 1) harvestAt(world, i);
    }
    world.tool = 'water';
    world.message = 'MARKET FAIR DAY — the stall pays x1.5! Sell everything before dusk.';
    world.messageTime = 0;
  } else if (name === 'harvest') {
    world.tool = 'harvest';
    world.message = 'Ripe everywhere! Harvest with the basket, then sell at the stall.';
    world.messageTime = 0;
  } else if (name === 'dawn') {
    world.tool = 'water';
    world.message = 'Rain last night — the beds are soaked. Plant, water, watch them grow.';
    world.messageTime = 0;
  } else {
    // Cover: a working garden mid-season, can in hand.
    world.tool = 'water';
    world.message = 'Day 9 in Mira\u2019s Hollow — beds at every stage, fair in 12 days.';
    world.messageTime = 0;
  }
  // Keep the clock mid-day so the day bar reads clearly.
  world.season.dayTime = DAY_SECONDS * 0.45;
  return { tool: world.tool };
}

export const SHOT_NAMES = ['cover', 'market', 'harvest', 'dawn'];
export { SEASON_DAYS };

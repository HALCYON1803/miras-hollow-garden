// Mira's Hollow — world.js: the garden's state and its rules.
// Plots hold a crop (or nothing) and soil. A day's dawn dries the soil, grows
// what is watered, and wilts what has been dry too long. Planting, watering,
// harvesting and clearing are the only verbs, and each one answers at once.

import { CROPS, growthStage } from './crops.js';
import { PLOT_COUNT, START_COINS, START_SEEDS, TOOL_CLEAR, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './config.js';
import { dryPlot, freshSoil, growthRate, waterPlot } from './water.js';
import { endDay, freshSeason, isMarketDay, tickSeason, weatherForDay } from './seasons.js';
import { buySeed, freshLedger, sellAll, sellOne } from './market.js';

export function freshWorld(seed) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: null, progress: 0, soil: freshSoil() });
  }
  return {
    seed,
    season: freshSeason(seed),
    plots,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { pea: 0, carrot: 0, sunpetal: 0, pepper: 0, melon: 0, berry: 0 },
    tool: TOOL_PLANT,
    selectedSeed: 'pea',
    ledger: freshLedger(),
    message: 'Welcome to Mira\u2019s Hollow! Plant a seed, water it, harvest it, sell it at the fair.',
    messageTime: 0,
    lastRain: null,
  };
}

export function resetWorld(world, seed) {
  const fresh = freshWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

export function marketDayNow(world) {
  return isMarketDay(world.season);
}

function say(world, text) {
  world.message = text;
  world.messageTime = 0;
}

/** Plant the selected seed in an empty plot. */
export function plantAt(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.crop) return false;
  const id = world.selectedSeed;
  if ((world.seeds[id] || 0) <= 0) {
    say(world, `No ${CROPS[id].name} seeds left — buy more at the stall.`);
    return false;
  }
  world.seeds[id] -= 1;
  plot.crop = id;
  plot.progress = 0;
  plot.soil.wilted = false;
  world.ledger.planted += 1;
  say(world, `Planted ${CROPS[id].name}. Water it so it can grow.`);
  return true;
}

/** Pour the can on a plot. */
export function waterAt(world, index) {
  const plot = world.plots[index];
  if (!plot) return false;
  waterPlot(plot);
  world.ledger.watered += 1;
  say(world, `Watered plot ${index + 1} — soil soaked to ${Math.round(plot.soil.moisture)}%.`);
  return true;
}

/** Pick a ripe crop into the basket. */
export function harvestAt(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop) return false;
  if (plot.progress < 1) {
    say(world, `${CROPS[plot.crop].name} is not ripe yet (${growthStage(plot.progress) === 0 ? 'seed' : growthStage(plot.progress) === 1 ? 'sprout' : 'growing'}).`);
    return false;
  }
  const id = plot.crop;
  world.harvest[id] = (world.harvest[id] || 0) + 1;
  plot.crop = null;
  plot.progress = 0;
  world.ledger.harvested += 1;
  say(world, `Harvested ${CROPS[id].name}! Sell it at the stall — the fair pays more.`);
  return true;
}

/** Clear a plot: wilted crops and mistakes go to the compost. */
export function clearAt(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop) return false;
  if (plot.soil.wilted) world.ledger.wiltedLost += 1;
  say(world, plot.soil.wilted ? `Composted a wilted ${CROPS[plot.crop].name}.` : `Cleared ${CROPS[plot.crop].name} to compost.`);
  plot.crop = null;
  plot.progress = 0;
  plot.soil.wilted = false;
  return true;
}

/** One click or tap on a plot, with the tool in hand. */
export function useToolAt(world, index) {
  if (world.season.over) return false;
  if (world.tool === TOOL_PLANT) return plantAt(world, index);
  if (world.tool === TOOL_WATER) return waterAt(world, index);
  if (world.tool === TOOL_HARVEST) return harvestAt(world, index);
  if (world.tool === TOOL_CLEAR) return clearAt(world, index);
  return false;
}

/** One dawn: dry the soil, grow the watered, count the wilted. */
export function dawn(world) {
  const weather = weatherForDay(world.season, world.season.day);
  world.season.weather = weather;
  if (weather === 'rain') world.lastRain = world.season.day;
  for (const plot of world.plots) {
    dryPlot(plot, weather);
    if (plot.crop && !plot.soil.wilted) {
      const rate = growthRate(plot, weather);
      plot.progress = Math.min(1, plot.progress + rate / CROPS[plot.crop].days);
    }
  }
  const over = endDay(world.season);
  if (over) {
    say(world, `The fair has closed. Season over — ${world.coins} coins in the purse.`);
  } else {
    say(world, `Day ${world.season.day} dawns — ${weather}. ${world.season.day === 21 ? 'MARKET FAIR TODAY!' : ''}`);
  }
}

/** Advance the world by dt seconds of real play. */
export function stepWorld(world, dt) {
  if (world.season.over) return;
  world.messageTime += dt;
  if (tickSeason(world.season, dt)) dawn(world);
}

export function endDayNow(world) {
  if (world.season.over) return;
  world.season.dayTime = 0;
  dawn(world);
}

export function buySeedFor(world, cropId) {
  return buySeed(world, cropId);
}

export function sellOneFor(world, cropId) {
  const price = sellOne(world, cropId, marketDayNow(world));
  if (price > 0) say(world, `Sold ${CROPS[cropId].name} for ${price} coins.`);
  return price;
}

export function sellAllFor(world) {
  const result = sellAll(world, marketDayNow(world));
  if (result.count > 0) say(world, `Sold ${result.count} harvests for ${result.total} coins!`);
  return result;
}

/** How many plots hold a ripe crop right now. */
export function ripeCount(world) {
  return world.plots.filter((p) => p.crop && p.progress >= 1).length;
}

export function plantedCount(world) {
  return world.plots.filter((p) => p.crop).length;
}

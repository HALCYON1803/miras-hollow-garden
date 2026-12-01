// Mira's Hollow — market.js: the seed stall and the harvest ledger.
// Seeds cost coin; harvests sell for coin. The fair on day 21 pays 1.5x, so
// the last day is for selling, not planting. Every coin is written down in the
// ledger, so the season's story can be audited to the last copper.

import { CROPS, sellPrice } from './crops.js';
import { MARKET_BONUS } from './config.js';

export function freshLedger() {
  return {
    planted: 0, watered: 0, harvested: 0, sold: 0,
    spent: 0, earned: 0, wiltedLost: 0, fairBonus: 0,
  };
}

/** Buy one seed of a crop: coins leave, a seed joins the pouch. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop || state.coins < crop.seedCost) return false;
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.ledger.spent += crop.seedCost;
  return true;
}

/** Sell one harvested crop from the basket. Fair day pays the bonus. */
export function sellOne(state, cropId, isMarketDay) {
  const crop = CROPS[cropId];
  if (!crop || (state.harvest[cropId] || 0) <= 0) return 0;
  const price = sellPrice(crop, isMarketDay);
  state.harvest[cropId] -= 1;
  state.coins += price;
  state.ledger.sold += 1;
  state.ledger.earned += price;
  if (isMarketDay) state.ledger.fairBonus += price - crop.sell;
  return price;
}

/** Sell the whole basket at once: the fair-day button. */
export function sellAll(state, isMarketDay) {
  let total = 0;
  let count = 0;
  for (const id of Object.keys(state.harvest)) {
    while ((state.harvest[id] || 0) > 0) {
      total += sellOne(state, id, isMarketDay);
      count += 1;
    }
  }
  return { total, count };
}

/** What the basket is worth right now, at today's prices. */
export function basketValue(state, isMarketDay) {
  let total = 0;
  for (const id of Object.keys(state.harvest)) {
    total += (state.harvest[id] || 0) * sellPrice(CROPS[id], isMarketDay);
  }
  return total;
}

export function fairNote(isMarketDay) {
  return isMarketDay
    ? `MARKET FAIR TODAY — all harvests sell at x${MARKET_BONUS}!`
    : 'Fair on Day 21 pays x1.5 — hold your best harvest for it.';
}

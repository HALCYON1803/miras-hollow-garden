// Mira's Hollow — seasons.js: the ticking clock.
// One season is 21 days. Each day lasts DAY_SECONDS of real time and ends with
// a dawn: weather rolls, soil dries, crops grow. Day 21 is the market fair —
// sell prices pay 1.5x, and when the fair closes the season is over.

import { DAY_SECONDS, MARKET_DAY, SEASON_DAYS, WEATHER_ORDER } from './config.js';

export function freshSeason(seed) {
  return {
    day: 1,
    dayTime: 0, // seconds into the current day
    weather: 'sunny',
    weatherByDay: rollWeather(seed),
    over: false,
  };
}

/** Deterministic weather for the whole season, from the run's seed. */
export function rollWeather(seed) {
  const days = [];
  let s = (seed * 2654435761) >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const r = next();
    days.push(r < 0.45 ? 'sunny' : r < 0.7 ? 'cloudy' : r < 0.88 ? 'rain' : 'wind');
  }
  return days;
}

export function weatherForDay(season, day) {
  return season.weatherByDay[day - 1] || 'sunny';
}

/** Advance the clock by dt seconds; returns true when a dawn just broke. */
export function tickSeason(season, dt) {
  if (season.over) return false;
  season.dayTime += dt;
  if (season.dayTime < DAY_SECONDS) return false;
  season.dayTime = 0;
  return true;
}

export function isMarketDay(season) {
  return season.day === MARKET_DAY;
}

export function daysLeft(season) {
  return SEASON_DAYS - season.day;
}

/** End-of-season check: after the fair day's dawn the season is over. */
export function endDay(season) {
  if (season.day >= SEASON_DAYS) {
    season.over = true;
    return true;
  }
  season.day += 1;
  season.weather = weatherForDay(season, season.day);
  return false;
}

export function seasonTitle(season) {
  return season.over ? 'Season Over' : `Day ${season.day} of ${SEASON_DAYS}`;
}

export function weatherLabel(id) {
  return WEATHER_ORDER.includes(id) ? id : 'sunny';
}

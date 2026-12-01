# Mira's Hollow — a gardening game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/HALCYON1803/miras-hollow-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/HALCYON1803/miras-hollow-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Mira keeps the last garden in Hollow Vale. One season is 21 days, each day
about 75 real seconds, and the market fair closes at the end of day 21 — sell
before it does, or the frost takes everything.

## How to play

- **Plant** (1): pick a seed from the pouch, click an empty bed. Six crops,
  from 2-day Sprout Peas to 7-day Moonmelons: fast and cheap pays this week,
  slow and dear pays at the fair.
- **Water** (2): Mira's watering can is always in her hand. Soil moisture
  carries between days — a soaked bed still grows tomorrow. Dry beds stall,
  then wilt.
- **Harvest** (3): pick ripe crops into the basket.
- **Sell**: at the seed stall and the basket in the right panel. The fair on
  day 21 pays 1.5x — hold your best harvest for it.
- **N**: end the day early. Rain waters every bed for free.

The season calendar, seed pouch, harvest basket and a full ledger (planted /
watered / harvested / sold / spent / earned) are always on screen, and every
day dawns with new weather.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network, no library: plain static files under `game/`
(`index.html` + ES modules in `game/src/`).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/src/config.js` — every number the garden runs on.
- `game/src/crops.js` — the six crops and their schedules.
- `game/src/water.js` — soil moisture that carries between days.
- `game/src/seasons.js` — the 21-day ticking clock, weather and the fair.
- `game/src/market.js` — the seed stall, selling and the ledger.
- `game/src/world.js` — the garden's state and its rules.
- `game/src/render.js` — every pixel on the 1280×720 canvas.
- `game/src/input.js` — mouse and keyboard.
- `game/src/shots.js` — the four screenshot scenes (`?shot=cover|market|harvest|dawn`).
- `game/src/main.js` — the page's entry point and game loop.
- `screenshots/` — four real renders of the game's own code.

Entry for the make.fun bounty
[best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200)
("Make the best gardening game", $100). MIT licensed.

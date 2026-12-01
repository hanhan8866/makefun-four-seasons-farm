// The game's rules and state, with no drawing and no browser in it: the beds, the crops,
// the water, the weeds, the seasons and the score. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  BEDS, CROPS, DAY_SECONDS, DAYS_PER_SEASON, DRY_GROWTH, SEASON_DELIVERY,
  SEASON_GROWTH, SEED_CARDS, START_COINS, START_SEEDS, WATER_SECONDS,
  WEED_INTERVAL, WEED_MAX, WET_GROWTH, WILT_SECONDS, WINTER_SLEEPER,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WEED = 8;
export const EVENT_SEASON = 16;
export const EVENT_OVER = 32;

export const STAGE_EMPTY = -1;
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_READY = 3;
export const STAGE_WILTED = 4;

function bedRect(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX),
    y: BEDS.y + row * (BEDS.h + BEDS.gapY),
    w: BEDS.w,
    h: BEDS.h,
  };
}

export function createWorld(random) {
  const beds = [];
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) {
    beds.push({ crop: -1, age: 0, water: 0, dry: 0, weed: false, wilted: false });
  }
  const state = {
    beds,
    seeds: [0, 0, 0],
    harvested: [0, 0, 0],
    coins: START_COINS,
    earned: 0,
    spent: 0,
    selected: 0,
    season: 0,
    day: 1,
    dayT: 0,
    weedTimer: WEED_INTERVAL,
    yearOver: false,
    /** Title-backdrop staging only: planting costs nothing while set. */
    freePlant: false,
    can: { x: 640, y: 300 },
    drops: 0,
  };

  function reset() {
    for (const bed of beds) {
      bed.crop = -1;
      bed.age = 0;
      bed.water = 0;
      bed.dry = 0;
      bed.weed = false;
      bed.wilted = false;
    }
    state.seeds = START_SEEDS.slice();
    state.harvested = [0, 0, 0];
    state.coins = START_COINS;
    state.earned = 0;
    state.spent = 0;
    state.selected = 0;
    state.season = 0;
    state.day = 1;
    state.dayT = 0;
    state.weedTimer = WEED_INTERVAL;
    state.yearOver = false;
    state.freePlant = false;
    state.can = { x: 640, y: 300 };
    state.drops = 0;
  }

  /** Growth stage of a bed: -1 empty, 0 seed, 1 sprout, 2 growing, 3 ready, 4 wilted. */
  function stageOf(bed) {
    if (bed.crop < 0) return STAGE_EMPTY;
    if (bed.wilted) return STAGE_WILTED;
    const f = bed.age / CROPS[bed.crop].grow;
    if (f < 0.25) return STAGE_SEED;
    if (f < 0.55) return STAGE_SPROUT;
    if (f < 1) return STAGE_GROWING;
    return STAGE_READY;
  }

  function bedAt(x, y) {
    for (let index = 0; index < beds.length; index += 1) {
      const r = bedRect(index);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return index;
    }
    return -1;
  }

  function cardAt(x, y) {
    for (let index = 0; index < CROPS.length; index += 1) {
      const r = {
        x: SEED_CARDS.x,
        y: SEED_CARDS.y + index * (SEED_CARDS.h + SEED_CARDS.gap),
        w: SEED_CARDS.w,
        h: SEED_CARDS.h,
      };
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return index;
    }
    return -1;
  }

  function selectSeed(index) {
    if (index >= 0 && index < CROPS.length) state.selected = index;
  }

  /** The one context action on a bed: pull a weed, clear a wilt, harvest, water, plant. */
  function bedAction(index) {
    const bed = beds[index];
    if (!bed) return 0;
    const r = bedRect(index);
    state.can = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    if (bed.weed) {
      bed.weed = false;
      return EVENT_WEED;
    }
    if (bed.wilted) {
      bed.crop = -1;
      bed.age = 0;
      bed.water = 0;
      bed.dry = 0;
      bed.wilted = false;
      return EVENT_WEED;
    }
    if (bed.crop >= 0 && stageOf(bed) === STAGE_READY) {
      const crop = CROPS[bed.crop];
      state.coins += crop.value;
      state.earned += crop.value;
      state.harvested[bed.crop] += 1;
      bed.crop = -1;
      bed.age = 0;
      bed.water = 0;
      bed.dry = 0;
      return EVENT_HARVEST;
    }
    if (bed.crop >= 0) {
      bed.water = WATER_SECONDS;
      bed.dry = 0;
      state.drops = 0.6;
      return EVENT_WATER;
    }
    const seed = state.selected;
    if ((!state.freePlant && state.seeds[seed] <= 0) || (!state.freePlant && state.coins < CROPS[seed].price)) return 0;
    if (!state.freePlant) {
      state.seeds[seed] -= 1;
      state.coins -= CROPS[seed].price;
      state.spent += CROPS[seed].price;
    }
    bed.crop = seed;
    bed.age = 0;
    bed.water = 0;
    bed.dry = 0;
    return EVENT_PLANT;
  }

  /** Buy one seed of a crop with coins (clicking its card while selected). */
  function buySeed(index) {
    if (index < 0 || index >= CROPS.length) return 0;
    if (state.coins < CROPS[index].price) return 0;
    state.coins -= CROPS[index].price;
    state.spent += CROPS[index].price;
    state.seeds[index] += 1;
    return EVENT_PLANT;
  }

  /** A click at field position (x, y): a seed card selects (again: buys), a bed acts. */
  function click(x, y) {
    const card = cardAt(x, y);
    if (card >= 0) {
      if (state.selected === card) return buySeed(card);
      selectSeed(card);
      return 0;
    }
    const bed = bedAt(x, y);
    if (bed >= 0) return bedAction(bed);
    return 0;
  }

  function waterAt(x, y) {
    const bed = bedAt(x, y);
    if (bed < 0) return 0;
    const target = beds[bed];
    if (target.crop < 0 || target.wilted || stageOf(target) === STAGE_READY) return 0;
    target.water = WATER_SECONDS;
    target.dry = 0;
    state.drops = 0.6;
    const r = bedRect(bed);
    state.can = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    return EVENT_WATER;
  }

  function step(dt, harmless) {
    let events = 0;
    if (state.yearOver) return events;
    if (state.drops > 0) state.drops -= dt;

    // Days and seasons.
    state.dayT += dt;
    if (state.dayT >= DAY_SECONDS) {
      state.dayT -= DAY_SECONDS;
      state.day += 1;
      if (state.day > DAYS_PER_SEASON) {
        state.day = 1;
        state.season += 1;
        if (state.season >= 4) {
          state.yearOver = true;
          return events | EVENT_OVER;
        }
        for (let index = 0; index < CROPS.length; index += 1) state.seeds[index] += SEASON_DELIVERY[index];
        events |= EVENT_SEASON;
      }
    }

    // Weeds.
    state.weedTimer -= dt;
    if (state.weedTimer <= 0) {
      state.weedTimer += WEED_INTERVAL;
      let weeds = 0;
      for (const bed of beds) if (bed.weed) weeds += 1;
      if (weeds < WEED_MAX) {
        const pick = Math.floor(random() * beds.length);
        if (!beds[pick].weed) beds[pick].weed = true;
      }
    }

    // Growth.
    for (const bed of beds) {
      if (bed.crop < 0 || bed.wilted) continue;
      if (bed.weed) continue;
      if (bed.crop === WINTER_SLEEPER && state.season === 3) continue;
      if (stageOf(bed) === STAGE_READY) continue;
      const wet = bed.water > 0;
      const rate = SEASON_GROWTH[state.season] * (wet ? WET_GROWTH : DRY_GROWTH);
      bed.age += rate * dt;
      if (wet) bed.water -= dt;
      else {
        bed.dry += dt;
        if (!harmless && bed.dry > WILT_SECONDS) bed.wilted = true;
      }
      if (bed.dry > WILT_SECONDS && harmless) bed.dry = WILT_SECONDS;
    }
    return events;
  }

  reset();
  return { state, reset, step, click, bedAction, waterAt, selectSeed, buySeed, stageOf, bedAt, cardAt, bedRect };
}

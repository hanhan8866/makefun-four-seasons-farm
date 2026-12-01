// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, steered by an autopilot that plants, waters, harvests and weeds, so
// the frame is what a real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, STAGE_READY } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** One autopilot action, by priority: harvest, pull weeds, water dry beds, plant, buy. */
function autopilotAction(world, care, noHarvest, noBuy) {
  const state = world.state;
  // 1. Harvest anything ready (skipped while staging the title garden).
  if (!noHarvest) {
    for (let index = 0; index < state.beds.length; index += 1) {
      const bed = state.beds[index];
      if (bed.crop >= 0 && !bed.wilted && world.stageOf(bed) === STAGE_READY) {
        world.bedAction(index);
        return;
      }
    }
  }
  // 2. Pull weeds and clear wilts.
  for (let index = 0; index < state.beds.length; index += 1) {
    const bed = state.beds[index];
    if (bed.weed || bed.wilted) {
      world.bedAction(index);
      return;
    }
  }
  // 3. Water dry planted beds (the sloppy pilot waits until they are nearly wilting).
  const dryLimit = care === 'good' ? 0 : 15;
  for (let index = 0; index < state.beds.length; index += 1) {
    const bed = state.beds[index];
    if (bed.crop >= 0 && !bed.wilted && world.stageOf(bed) !== STAGE_READY && bed.water <= 0 && bed.dry > dryLimit) {
      world.bedAction(index);
      return;
    }
  }
  // 4. Plant an empty bed: the good pilot plants the best crop it can afford, the sloppy
  // pilot only ever plants Sunpetal; while staging the title garden it cycles the crops
  // so the beds show all three at once.
  for (let index = 0; index < state.beds.length; index += 1) {
    const bed = state.beds[index];
    if (bed.crop < 0 && !bed.weed) {
      const order = state.freePlant ? [index % 3] : care === 'good' ? [2, 1, 0] : [0];
      for (const seed of order) {
        if (state.seeds[seed] > 0 || state.freePlant) {
          world.selectSeed(seed);
          world.bedAction(index);
          return;
        }
      }
    }
  }
  // 5. Out of seeds: buy the best affordable one (the good pilot) or a Sunpetal (sloppy),
  // never stockpiling more than six of one seed.
  if (!noBuy) {
    const buyOrder = care === 'good' ? [2, 1, 0] : [0];
    for (const seed of buyOrder) {
      if (state.seeds[seed] < 6 && world.buySeed(seed)) return;
    }
  }
}

/** Drive the world for `seconds` of game time, one autopilot action every `every` seconds. */
function drive(world, seconds, every, care, harmless, noHarvest, noBuy) {
  const steps = Math.floor(seconds / STEP);
  const actEvery = Math.max(1, Math.floor(every / STEP));
  for (let index = 0; index < steps; index += 1) {
    if (index % actEvery === 0) autopilotAction(world, care, noHarvest, noBuy);
    if (world.step(STEP, harmless) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    drive(world, 45, 0.25, 'good', false, false);
    return { screen: SCREEN_PLAY, best: world.state.earned };
  }
  if (name === 'end') {
    drive(world, 320, 0.5, 'sloppy', false, false);
    const over = world.state.yearOver;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.earned };
  }
  // Title backdrop: free planting, no harvesting, no buying, so the garden shows all
  // three crops at several stages behind the panel — the same staging the kit's starter
  // does with its autopilot.
  world.state.freePlant = true;
  drive(world, 12, 0.25, 'good', true, true, true);
  world.state.freePlant = false;
  return { screen: SCREEN_TITLE, best: 0 };
}

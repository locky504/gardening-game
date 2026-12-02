// Garden rules for Seasons in Bloom: pure state and day logic, no drawing.
// The browser game and the Node smoke test both drive the garden through here,
// so what the test proves is what the player plays.

import {
  CROPS, CROP_IDS, DAYS_PER_YEAR, SEASONS,
  dayInSeason, seasonIndexOfDay, seasonOfDay, stageOfGrowth,
  starsForMissedDays, unitPrice,
} from './crops.js';

export const PLOT_COUNT = 24;
export const CAN_MAX = 8;
export const COMPOST_COST = 3;
export const WILT_AFTER_MATURE_DAYS = 4;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyPlot() {
  return {
    crop: null, growth: 0, moisture: 0.55, fertility: 82,
    missedWater: 0, matureDays: 0, wilted: false, plantedDay: 0,
  };
}

function emptyBasket() {
  const basket = {};
  for (const id of CROP_IDS) basket[id] = { qty: 0, value: 0 };
  return basket;
}

export function basketTotalValue(state) {
  return CROP_IDS.reduce((sum, id) => sum + state.basket[id].value, 0);
}

export function basketTotalQty(state) {
  return CROP_IDS.reduce((sum, id) => sum + state.basket[id].qty, 0);
}

// A market order asks for the crop the current or next season rewards,
// so planning a planting around it is the game's central decision.
export function makeOrder(state) {
  const seasonIdx = seasonIndexOfDay(state.day);
  const wanted = [SEASONS[seasonIdx].id, SEASONS[(seasonIdx + 1) % 4].id];
  const pool = CROP_IDS.filter((id) => wanted.includes(CROPS[id].bestSeason));
  const cropId = pool[Math.floor(state.rng() * pool.length)] ?? 'radish';
  const crop = CROPS[cropId];
  const qty = 2 + Math.floor(state.rng() * 3);
  const reward = Math.round(qty * crop.basePrice * 2 / 2) * 2;
  return { crop: cropId, qty, reward };
}

export function rollWeather(state) {
  const season = seasonOfDay(state.day);
  const r = state.rng();
  if (r < season.rainChance) return season.id === 'winter' ? 'snow' : 'rain';
  if (r < season.rainChance + 0.3) return 'cloudy';
  return 'sunny';
}

export function createGarden(seed = 7) {
  const state = {
    day: 1, year: 1, coins: 60, score: 0, yearScore: 0, harvests: 0, ordersDone: 0,
    weather: 'sunny',
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    seeds: { radish: 4, lettuce: 3, snowpea: 2, tomato: 2, sunflower: 1, pumpkin: 1 },
    basket: emptyBasket(),
    selectedCrop: 'radish', tool: 'plant',
    can: CAN_MAX, canMax: CAN_MAX,
    gardener: { x: 450, y: 340, tx: 450, ty: 340, facing: 1, walkPhase: 0, pending: null },
    order: null,
    message: 'Pick a seed, then click a bed to plant. Water every day!',
    messageT: 0, hoverPlot: -1, selectedPlot: -1,
    floaters: [], particles: [], anim: null,
    report: null, reportT: 0, festival: false, help: false, muted: false,
    time: 0, rng: mulberry32(seed),
  };
  state.order = makeOrder(state);
  // A starter row already sprouting, so the first screen is a living garden.
  seedStarterRow(state);
  return state;
}

function seedStarterRow(state) {
  const starters = [
    { plot: 1, crop: 'radish', growth: 0.35 },
    { plot: 2, crop: 'lettuce', growth: 0.25 },
    { plot: 7, crop: 'snowpea', growth: 0.3 },
  ];
  for (const s of starters) {
    const p = state.plots[s.plot];
    p.crop = s.crop; p.growth = s.growth; p.plantedDay = 1; p.moisture = 0.7;
  }
}

export function currentSeason(state) {
  return seasonOfDay(state.day);
}

export function say(state, text) {
  state.message = text;
  state.messageT = 0;
}

export function plantSeed(state, plotIdx) {
  const plot = state.plots[plotIdx];
  const crop = CROPS[state.selectedCrop];
  if (plot.crop) { say(state, 'That plot is taken. Pick an empty mound.'); return false; }
  if (state.seeds[crop.id] <= 0) {
    say(state, `No ${crop.name} seeds left — click + to buy one for ${crop.seedCost}c.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0.02;
  plot.missedWater = 0;
  plot.matureDays = 0;
  plot.wilted = false;
  plot.plantedDay = state.day;
  say(state, plot.moisture >= 0.25
    ? `Planted ${crop.name}. It will sprout by tomorrow.`
    : `Planted ${crop.name} in dry soil — water it today!`);
  return true;
}

export function waterPlot(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (state.can <= 0) { say(state, 'The watering can is empty — click the rain barrel to refill.'); return false; }
  state.can -= 1;
  plot.moisture = 1;
  say(state, plot.crop
    ? `Watered the ${CROPS[plot.crop].name}. Soil is dark and happy.`
    : 'Watered the empty mound. Ready for a seed.');
  return true;
}

export function harvestPlot(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot.crop) { say(state, 'Nothing to harvest here yet. Plant a seed first.'); return null; }
  const crop = CROPS[plot.crop];
  if (plot.wilted) {
    clearPlot(plot);
    say(state, `Cleared the wilted ${crop.name}. Harvest sooner next time!`);
    return { crop: crop.id, qty: 0, value: 0, stars: 0, wilted: true };
  }
  if (stageOfGrowth(plot.growth) < 3) {
    const left = Math.max(1, Math.ceil((1 - plot.growth) * crop.growDays));
    say(state, `The ${crop.name} is still growing — about ${left} more day${left === 1 ? '' : 's'}.`);
    return null;
  }
  const stars = starsForMissedDays(plot.missedWater);
  const value = unitPrice(crop, currentSeason(state).id, stars) * crop.yieldQty;
  state.basket[crop.id].qty += crop.yieldQty;
  state.basket[crop.id].value += value;
  state.harvests += 1;
  state.score += crop.yieldQty * 5;
  state.yearScore += crop.yieldQty * 5;
  plot.fertility = Math.max(5, plot.fertility - 18);
  const result = { crop: crop.id, qty: crop.yieldQty, value, stars, wilted: false };
  clearPlot(plot);
  say(state, `Harvested ${crop.yieldQty}× ${crop.name} ${'★'.repeat(stars)} — worth ${value}c in the basket.`);
  return result;
}

function clearPlot(plot) {
  plot.crop = null;
  plot.growth = 0;
  plot.missedWater = 0;
  plot.matureDays = 0;
  plot.wilted = false;
  plot.moisture *= 0.7;
}

export function applyCompost(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (state.coins < COMPOST_COST) { say(state, `Compost costs ${COMPOST_COST}c — sell some harvest first.`); return false; }
  state.coins -= COMPOST_COST;
  if (plot.wilted) clearPlot(plot);
  plot.fertility = 100;
  plot.moisture = Math.min(1, plot.moisture + 0.3);
  say(state, 'Compost worked in. This soil is rich again.');
  return true;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) { say(state, `A ${crop.name} seed costs ${crop.seedCost}c — not enough coins.`); return false; }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  say(state, `Bought a ${crop.name} seed for ${crop.seedCost}c.`);
  return true;
}

export function sellAll(state) {
  const total = basketTotalValue(state);
  if (total <= 0) { say(state, 'The basket is empty — harvest something first.'); return 0; }
  state.coins += total;
  state.score += total;
  state.yearScore += total;
  state.basket = emptyBasket();
  say(state, `Sold the whole basket for ${total}c. The market loves you.`);
  return total;
}

export function deliverOrder(state) {
  const order = state.order;
  const crop = CROPS[order.crop];
  if (state.basket[order.crop].qty < order.qty) {
    say(state, `The order needs ${order.qty}× ${crop.name}; the basket holds ${state.basket[order.crop].qty}.`);
    return false;
  }
  const held = state.basket[order.crop];
  const unitValue = held.qty > 0 ? held.value / held.qty : 0;
  held.qty -= order.qty;
  held.value = Math.max(0, Math.round(held.value - unitValue * order.qty));
  state.coins += order.reward;
  state.score += order.reward + 20;
  state.yearScore += order.reward + 20;
  state.ordersDone += 1;
  say(state, `Order delivered: ${order.qty}× ${crop.name} for ${order.reward}c. A new order is posted!`);
  state.order = makeOrder(state);
  return true;
}

export function refillCan(state) {
  state.can = state.canMax;
  say(state, 'Watering can refilled at the rain barrel.');
}

// Ends the day: rain soaks the beds, watered crops grow by their season's rate,
// dry soil stalls growth, mature crops left too long wilt, then tomorrow's
// weather is rolled. Returns a report the HUD shows as the day-end summary.
export function endDay(state) {
  const season = currentSeason(state);
  const report = { grew: 0, matured: [], wilted: [], rained: false, seasonChanged: false, day: state.day };
  if (state.weather === 'rain') {
    report.rained = true;
    for (const p of state.plots) p.moisture = 1;
    state.can = state.canMax;
  }
  for (const plot of state.plots) {
    if (!plot.crop) {
      plot.fertility = Math.min(100, plot.fertility + 6);
      plot.moisture = Math.max(0, plot.moisture - season.dryRate * 0.6);
      continue;
    }
    const crop = CROPS[plot.crop];
    if (plot.wilted) { plot.moisture = Math.max(0, plot.moisture - season.dryRate); continue; }
    const wasStage = stageOfGrowth(plot.growth);
    if (plot.growth >= 1) {
      plot.matureDays += 1;
      if (plot.matureDays >= WILT_AFTER_MATURE_DAYS) {
        plot.wilted = true;
        report.wilted.push(crop.name);
      }
    } else if (plot.moisture >= 0.25) {
      const rate = (1 / crop.growDays) * crop.affinity[season.id] * (0.6 + 0.4 * plot.fertility / 100);
      plot.growth = Math.min(1, plot.growth + rate);
      report.grew += 1;
      if (wasStage < 3 && stageOfGrowth(plot.growth) === 3) report.matured.push(crop.name);
    } else {
      plot.missedWater += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - season.dryRate);
  }
  const oldSeasonIdx = seasonIndexOfDay(state.day);
  state.day += 1;
  if (state.day > DAYS_PER_YEAR) {
    state.festival = true;
    state.day = DAYS_PER_YEAR;
    return report;
  }
  if (seasonIndexOfDay(state.day) !== oldSeasonIdx) {
    report.seasonChanged = true;
    state.order = makeOrder(state);
  }
  state.weather = rollWeather(state);
  report.nextWeather = state.weather;
  report.nextSeason = currentSeason(state).name;
  report.dayInSeason = dayInSeason(state.day);
  return report;
}

export function startNextYear(state) {
  state.year += 1;
  state.day = 1;
  state.yearScore = 0;
  state.festival = false;
  state.weather = rollWeather(state);
  state.order = makeOrder(state);
  say(state, `Year ${state.year} begins. Spring soil, fresh orders — plant boldly!`);
}

export function festivalRating(yearScore) {
  if (yearScore >= 900) return 'Master Gardener';
  if (yearScore >= 600) return 'Seasoned Grower';
  if (yearScore >= 350) return 'Green Thumb';
  if (yearScore >= 150) return 'Budding Gardener';
  return 'Seedling Keeper';
}

export function plotInfoLine(state, plotIdx) {
  const plot = state.plots[plotIdx];
  const bed = Math.floor(plotIdx / 6) + 1;
  if (!plot.crop) {
    return `Bed ${bed} · empty mound · soil ${Math.round(plot.fertility)}% rich · ${plot.moisture >= 0.25 ? 'moist' : 'dry'}`;
  }
  const crop = CROPS[plot.crop];
  const stage = plot.wilted ? 'Wilted' : ['Seed', 'Sprout', 'Young', 'Mature'][stageOfGrowth(plot.growth)];
  return `Bed ${bed} · ${crop.name} · ${stage} · water ${Math.round(plot.moisture * 100)}% · soil ${Math.round(plot.fertility)}%`;
}

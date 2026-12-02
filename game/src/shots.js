// Screenshot scenes for Seasons in Bloom. Each scene arranges a real garden
// state — the same state the rules produce — so the screenshots are honest
// renders of the game at four moments of a year: a spring cover with every
// growth stage on show, planting, a summer harvest, and winter peas.

import { say } from './garden.js';
import { plotCenter, plotStandPoint } from './layout.js';

function setPlot(state, idx, crop, growth, moisture = 0.85, fertility = 84) {
  const p = state.plots[idx];
  p.crop = crop;
  p.growth = growth;
  p.moisture = moisture;
  p.fertility = fertility;
  p.missedWater = 0;
  p.matureDays = 0;
  p.wilted = false;
  p.plantedDay = Math.max(1, state.day - 3);
}

function clearAll(state) {
  for (const p of state.plots) {
    p.crop = null; p.growth = 0; p.moisture = 0.5; p.fertility = 84;
    p.missedWater = 0; p.matureDays = 0; p.wilted = false;
  }
}

function standAt(state, plotIdx, tool) {
  const stand = plotStandPoint(plotIdx);
  state.gardener.x = stand.x;
  state.gardener.y = stand.y;
  state.gardener.tx = stand.x;
  state.gardener.ty = stand.y;
  state.gardener.facing = 1;
  state.gardener.pending = null;
  state.tool = tool;
  state.selectedPlot = plotIdx;
}

function addFloater(state, plotIdx, text, color = '#ffd166', dx = 0, dy = -58) {
  const c = plotCenter(plotIdx);
  state.floaters.push({ x: c.x + dx, y: c.y + dy, text, color, t: 0.25, life: 2.4 });
}

function addSparkles(state, plotIdx, n = 7) {
  const c = plotCenter(plotIdx);
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: c.x + (i - n / 2) * 11, y: c.y - 18 - (i % 3) * 9,
      vx: (i - n / 2) * 6, vy: -14, life: 0.9, maxLife: 1.1, kind: 'spark',
    });
  }
}

function coverScene(state) {
  state.day = 4;
  state.weather = 'sunny';
  state.coins = 84;
  state.score = 235;
  state.yearScore = 235;
  state.harvests = 3;
  state.can = 5;
  clearAll(state);
  // Every growth stage on show, in every bed.
  setPlot(state, 0, 'radish', 1); setPlot(state, 1, 'radish', 0.35);
  setPlot(state, 2, 'lettuce', 0.7); setPlot(state, 3, 'lettuce', 1);
  setPlot(state, 4, 'snowpea', 0.3); setPlot(state, 5, 'tomato', 0.08);
  setPlot(state, 6, 'tomato', 0.72); setPlot(state, 7, 'tomato', 0.4);
  setPlot(state, 8, 'sunflower', 0.65); setPlot(state, 9, 'radish', 0.12, 0.18);
  setPlot(state, 10, 'pumpkin', 0.6); setPlot(state, 11, 'lettuce', 0.45);
  setPlot(state, 12, 'snowpea', 0.8); setPlot(state, 13, 'radish', 1);
  setPlot(state, 14, 'tomato', 0.25); setPlot(state, 15, 'sunflower', 0.3);
  setPlot(state, 16, 'lettuce', 0.15); setPlot(state, 17, 'pumpkin', 0.22);
  setPlot(state, 18, 'radish', 0.6); setPlot(state, 19, 'snowpea', 0.55);
  setPlot(state, 21, 'tomato', 0.9); setPlot(state, 22, 'sunflower', 0.1);
  state.seeds = { radish: 3, lettuce: 2, snowpea: 4, tomato: 3, sunflower: 2, pumpkin: 1 };
  state.basket.radish = { qty: 3, value: 24 };
  state.basket.lettuce = { qty: 2, value: 19 };
  state.order = { crop: 'radish', qty: 3, reward: 30 };
  state.selectedCrop = 'tomato';
  standAt(state, 6, 'water');
  state.anim = { type: 'water', plot: 6, t: 0.35 };
  state.plots[6].moisture = 1;
  say(state, 'Watering the Tomato — moist soil grows, dry soil stalls.');
}

function plantingScene(state) {
  state.day = 2;
  state.weather = 'cloudy';
  state.coins = 52;
  state.score = 40;
  state.yearScore = 40;
  state.can = 7;
  clearAll(state);
  setPlot(state, 0, 'radish', 0.3); setPlot(state, 1, 'lettuce', 0.22);
  setPlot(state, 2, 'snowpea', 0.4); setPlot(state, 6, 'radish', 0.08);
  setPlot(state, 7, 'tomato', 0.05); setPlot(state, 12, 'lettuce', 0.55);
  setPlot(state, 13, 'radish', 0.5); setPlot(state, 18, 'snowpea', 0.15);
  state.seeds = { radish: 2, lettuce: 3, snowpea: 2, tomato: 2, sunflower: 1, pumpkin: 1 };
  state.selectedCrop = 'sunflower';
  standAt(state, 8, 'plant');
  state.anim = { type: 'plant', plot: 8, t: 0.4 };
  setPlot(state, 8, 'sunflower', 0.02, 0.6);
  addFloater(state, 8, 'Sunflower planted', '#fff7e6', 8, -24);
  say(state, 'Planted Sunflower — plant summer crops early, they pay off in season.');
}

function harvestScene(state) {
  state.day = 11;
  state.weather = 'sunny';
  state.coins = 156;
  state.score = 640;
  state.yearScore = 640;
  state.harvests = 14;
  state.ordersDone = 2;
  state.can = 6;
  clearAll(state);
  setPlot(state, 0, 'tomato', 1); setPlot(state, 1, 'tomato', 0.85);
  setPlot(state, 2, 'sunflower', 1); setPlot(state, 3, 'tomato', 0.5);
  setPlot(state, 4, 'pumpkin', 0.8); setPlot(state, 5, 'radish', 1);
  setPlot(state, 6, 'sunflower', 0.7); setPlot(state, 7, 'tomato', 1);
  setPlot(state, 8, 'lettuce', 0.6); setPlot(state, 9, 'pumpkin', 0.55);
  setPlot(state, 10, 'tomato', 0.3); setPlot(state, 11, 'sunflower', 0.35);
  setPlot(state, 12, 'radish', 0.65); setPlot(state, 13, 'tomato', 0.95);
  setPlot(state, 14, 'pumpkin', 1); setPlot(state, 15, 'lettuce', 1);
  setPlot(state, 16, 'sunflower', 0.9); setPlot(state, 17, 'tomato', 0.2);
  setPlot(state, 18, 'radish', 0.4); setPlot(state, 19, 'pumpkin', 0.3);
  setPlot(state, 20, 'tomato', 0.6); setPlot(state, 22, 'lettuce', 0.25);
  state.seeds = { radish: 5, lettuce: 2, snowpea: 1, tomato: 4, sunflower: 2, pumpkin: 2 };
  state.basket.tomato = { qty: 6, value: 99 };
  state.basket.sunflower = { qty: 2, value: 39 };
  state.basket.radish = { qty: 3, value: 18 };
  state.order = { crop: 'tomato', qty: 4, reward: 88 };
  state.selectedCrop = 'tomato';
  standAt(state, 0, 'harvest');
  state.anim = { type: 'harvest', plot: 0, t: 0.4 };
  addSparkles(state, 0, 8);
  addFloater(state, 0, '+49c ★★★', '#ffd166', 52, -26);
  addFloater(state, 14, 'Mature!', '#fff7e6');
  say(state, 'Harvested Tomato ★★★ — summer demand pays +50% at the market.');
}

function winterScene(state) {
  state.day = 24;
  state.weather = 'snow';
  state.coins = 203;
  state.score = 1180;
  state.yearScore = 1180;
  state.harvests = 31;
  state.ordersDone = 5;
  state.can = 3;
  clearAll(state);
  setPlot(state, 0, 'snowpea', 1); setPlot(state, 1, 'snowpea', 0.75);
  setPlot(state, 2, 'snowpea', 0.4); setPlot(state, 3, 'radish', 0.3, 0.4);
  setPlot(state, 6, 'snowpea', 0.9); setPlot(state, 7, 'snowpea', 0.2);
  setPlot(state, 8, 'lettuce', 0.35, 0.5); setPlot(state, 12, 'snowpea', 1);
  setPlot(state, 13, 'snowpea', 0.6); setPlot(state, 14, 'pumpkin', 1, 0.6);
  setPlot(state, 18, 'snowpea', 0.5); setPlot(state, 19, 'radish', 0.55, 0.45);
  setPlot(state, 20, 'snowpea', 0.85); setPlot(state, 21, 'snowpea', 0.12);
  state.seeds = { radish: 2, lettuce: 1, snowpea: 6, tomato: 0, sunflower: 0, pumpkin: 1 };
  state.basket.snowpea = { qty: 8, value: 96 };
  state.basket.pumpkin = { qty: 1, value: 33 };
  state.order = { crop: 'snowpea', qty: 4, reward: 64 };
  state.selectedCrop = 'snowpea';
  standAt(state, 6, 'water');
  state.anim = { type: 'water', plot: 6, t: 0.3 };
  say(state, 'Winter Day 3 — Snow Peas thrive in the cold while other crops rest.');
}

const SCENES = {
  cover: coverScene,
  planting: plantingScene,
  harvest: harvestScene,
  winter: winterScene,
};

export function applyShot(state, name) {
  const scene = SCENES[name];
  if (!scene) return false;
  state.time = 2.35;
  scene(state);
  return true;
}

export const SHOT_NAMES = Object.keys(SCENES);

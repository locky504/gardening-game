// Seasons in Bloom — boot, game loop and action wiring.
// The gardener walks to whatever you click and works it on arrival;
// keyboard walking and Space work the plot under your boots.

import { playSound } from './audio.js';
import { CROP_IDS } from './crops.js';
import {
  applyCompost, buySeed, createGarden, deliverOrder, endDay, harvestPlot,
  plantSeed, refillCan, say, sellAll, startNextYear, waterPlot,
} from './garden.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { BARREL_STAND, VIEW_H, VIEW_W, nearestPlot, plotCenter, plotStandPoint } from './layout.js';
import { drawGarden } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const state = createGarden(seed);
const shotName = params.get('shot');
const shotMode = shotName ? applyShot(state, shotName) : false;

const statusLine = document.getElementById('status');
function announce() {
  if (statusLine) statusLine.textContent = state.message;
}

function addFloater(x, y, text, color = '#ffd166') {
  state.floaters.push({ x, y, text, color, t: 0, life: 2.2 });
}

function burst(plotIdx, kind, n, vy = -30) {
  const c = plotCenter(plotIdx);
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: c.x + (Math.random() - 0.5) * 50,
      y: c.y - 10 + (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 40,
      vy: vy + (Math.random() - 0.5) * 20,
      life: 0.9, maxLife: 0.9, kind,
    });
  }
}

function startAnim(type, plotIdx) {
  state.anim = { type, plot: plotIdx, t: 0 };
}

function useToolOnPlot(plotIdx) {
  state.selectedPlot = plotIdx;
  const c = plotCenter(plotIdx);
  if (state.tool === 'plant') {
    if (plantSeed(state, plotIdx)) { startAnim('plant', plotIdx); burst(plotIdx, 'seed', 6, -8); playSound(state, 'plant'); }
    else playSound(state, 'error');
  } else if (state.tool === 'water') {
    if (waterPlot(state, plotIdx)) { startAnim('water', plotIdx); burst(plotIdx, 'drop', 8, 26); playSound(state, 'water'); }
    else playSound(state, 'error');
  } else if (state.tool === 'harvest') {
    const result = harvestPlot(state, plotIdx);
    if (result && !result.wilted) {
      startAnim('harvest', plotIdx);
      burst(plotIdx, 'spark', 9);
      addFloater(c.x, c.y - 56, `+${result.value}c ${'★'.repeat(result.stars)}`);
      playSound(state, 'harvest');
    } else if (result?.wilted) {
      burst(plotIdx, 'puff', 5, -12);
      playSound(state, 'compost');
    } else playSound(state, 'error');
  } else if (state.tool === 'compost') {
    if (applyCompost(state, plotIdx)) { burst(plotIdx, 'puff', 6, -14); playSound(state, 'compost'); }
    else playSound(state, 'error');
  }
  announce();
}

function walkGardenerTo(x, y, pending = null) {
  const g = state.gardener;
  g.tx = Math.max(30, Math.min(880, x));
  g.ty = Math.max(170, Math.min(600, y));
  g.pending = pending;
  if (Math.abs(g.tx - g.x) > 6) g.facing = g.tx > g.x ? 1 : -1;
}

const actions = {
  setTool(tool) {
    state.tool = tool;
    const names = { plant: 'Seed pouch in hand — click a mound to plant.', water: 'Watering can in hand — click a plot to water it.', harvest: 'Basket in hand — click a mature crop to harvest.', compost: 'Compost bucket in hand — click a plot to enrich it (3c).' };
    say(state, names[tool]);
    announce();
  },
  selectCrop(cropId) {
    state.selectedCrop = cropId;
    state.tool = 'plant';
    say(state, `${cropId[0].toUpperCase() + cropId.slice(1)} seeds selected — click a mound to plant.`);
    announce();
  },
  cycleCrop() {
    const i = CROP_IDS.indexOf(state.selectedCrop);
    actions.selectCrop(CROP_IDS[(i + 1) % CROP_IDS.length]);
  },
  buy(cropId) {
    if (buySeed(state, cropId)) playSound(state, 'coin'); else playSound(state, 'error');
    announce();
  },
  goUseTool(plotIdx) {
    const stand = plotStandPoint(plotIdx);
    state.selectedPlot = plotIdx;
    const g = state.gardener;
    if (Math.hypot(g.x - stand.x, g.y - stand.y) < 26) useToolOnPlot(plotIdx);
    else walkGardenerTo(stand.x, stand.y, { type: 'tool', plot: plotIdx });
  },
  useToolHere() {
    const plot = nearestPlot(state.gardener.x, state.gardener.y);
    if (plot >= 0) useToolOnPlot(plot);
    else { say(state, 'No plot in reach — walk closer to a bed.'); announce(); }
  },
  walkTo(x, y) {
    walkGardenerTo(x, y, null);
  },
  goRefill() {
    const g = state.gardener;
    if (Math.hypot(g.x - BARREL_STAND.x, g.y - BARREL_STAND.y) < 30) {
      refillCan(state);
      playSound(state, 'refill');
      announce();
    } else {
      walkGardenerTo(BARREL_STAND.x, BARREL_STAND.y, { type: 'refill' });
      say(state, 'Heading to the rain barrel…');
      announce();
    }
  },
  sell() {
    const total = sellAll(state);
    if (total > 0) { playSound(state, 'coin'); addFloater(1075, 560, `+${total}c`); }
    else playSound(state, 'error');
    announce();
  },
  deliver() {
    if (deliverOrder(state)) { playSound(state, 'coin'); addFloater(700, 600, 'Order delivered!'); }
    else playSound(state, 'error');
    announce();
  },
  endDay() {
    const report = endDay(state);
    state.report = report;
    state.reportT = 0;
    if (state.festival) {
      playSound(state, 'festival');
      say(state, 'The year is complete — the Harvest Festival begins!');
    } else {
      playSound(state, 'day');
      if (report.matured.length) say(state, `${report.matured.join(', ')} matured overnight — harvest with tool 3!`);
      else if (report.seasonChanged) say(state, `${report.nextSeason} is here. Check the calendar for its star crops.`);
      else say(state, `Day ${state.day} begins. Water anything dry, then plant for the season.`);
    }
    announce();
  },
  nextYear() {
    startNextYear(state);
    playSound(state, 'day');
    announce();
  },
  toggleHelp() { state.help = !state.help; },
  toggleMute() {
    state.muted = !state.muted;
    say(state, state.muted ? 'Sound off.' : 'Sound on.');
    announce();
  },
};

const input = attachInput(canvas, state, actions);

function updateGardener(dt) {
  const g = state.gardener;
  const move = input.moveVector();
  const speed = 265;
  if (move.dx !== 0 || move.dy !== 0) {
    g.pending = null;
    const len = Math.hypot(move.dx, move.dy) || 1;
    g.x += (move.dx / len) * speed * dt;
    g.y += (move.dy / len) * speed * dt;
    g.tx = g.x; g.ty = g.y;
    if (move.dx !== 0) g.facing = move.dx > 0 ? 1 : -1;
    g.walkPhase += dt * 11;
  } else {
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 3) {
      const step = Math.min(dist, speed * dt);
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
      if (Math.abs(dx) > 4) g.facing = dx > 0 ? 1 : -1;
      g.walkPhase += dt * 11;
    } else if (g.pending) {
      const pending = g.pending;
      g.pending = null;
      if (pending.type === 'tool') { g.facing = 1; useToolOnPlot(pending.plot); }
      else if (pending.type === 'refill') { refillCan(state); playSound(state, 'refill'); announce(); }
    }
  }
  g.x = Math.max(26, Math.min(884, g.x));
  g.y = Math.max(166, Math.min(604, g.y));
}

function updateFx(dt) {
  if (state.anim) {
    state.anim.t += dt / 0.7;
    if (state.anim.t >= 1) state.anim = null;
  }
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'drop') p.vy += 130 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const fl of state.floaters) {
    fl.t += dt;
    fl.y -= 22 * dt;
  }
  state.floaters = state.floaters.filter((fl) => fl.t < fl.life);
  if (state.report) state.reportT += dt;
  state.messageT += dt;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (!shotMode) {
    state.time += dt;
    updateGardener(dt);
    updateFx(dt);
  }
  drawGarden(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}

let last = performance.now();
announce();
requestAnimationFrame(frame);

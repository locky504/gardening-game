// Garden rendering for Seasons in Bloom: beds, crops at every growth stage,
// the gardener with a tool in hand, weather and particles. All shapes are
// drawn in code — the game ships no image assets.

import { CROPS, SEASONS, STAGE_NAMES, seasonIndexOfDay, stageOfGrowth } from './crops.js';
import { BARREL, BEDS, GARDEN_AREA, plotRect } from './layout.js';

const INK = '#2f2418';
const CREAM = '#fff7e6';

function lerp(a, b, t) { return a + (b - a) * t; }

function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const [r1, g1, b1] = p(c1);
  const [r2, g2, b2] = p(c2);
  return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fill();
  ctx.restore();
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function droplet(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 0.1, x + s * 0.62, y + s * 0.7, x, y + s * 0.85);
  ctx.bezierCurveTo(x - s * 0.62, y + s * 0.7, x - s * 0.8, y - s * 0.1, x, y - s);
  ctx.fill();
}

// ---- crops, drawn per stage so growth reads at a glance ----

function drawSeedStage(ctx, crop, cx, baseY, s) {
  ellipse(ctx, cx, baseY + 2 * s, 20 * s, 6 * s, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = '#f3e3b3';
  for (const dx of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx * s, baseY - 2 * s, 3.2 * s, 2.2 * s, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // A little wooden sign with the crop's initial.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(cx + 16 * s, baseY - 16 * s, 3 * s, 16 * s);
  ctx.fillStyle = '#c98d4e';
  roundRect(ctx, cx + 9 * s, baseY - 27 * s, 17 * s, 13 * s, 2 * s);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `700 ${10 * s}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(crop.name[0], cx + 17.5 * s, baseY - 17 * s);
}

function drawSprout(ctx, crop, cx, baseY, s, sway) {
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway * s, baseY - 10 * s, cx + sway * 1.6 * s, baseY - 17 * s);
  ctx.stroke();
  leaf(ctx, cx + sway * 1.6 * s, baseY - 17 * s, 13 * s, -2.6, crop.leaf);
  leaf(ctx, cx + sway * 1.6 * s, baseY - 17 * s, 13 * s, -0.55, crop.leaf);
}

function drawYoung(ctx, crop, cx, baseY, s, sway) {
  const topY = baseY - 30 * s;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3 * s;
  if (crop.id === 'sunflower') {
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx + sway * s, baseY - 36 * s); ctx.stroke();
    leaf(ctx, cx, baseY - 14 * s, 17 * s, -2.9, crop.leaf);
    leaf(ctx, cx, baseY - 22 * s, 17 * s, -0.25, crop.leaf);
    ellipse(ctx, cx + sway * s, baseY - 40 * s, 6.5 * s, 7.5 * s, '#6a9a3f');
    return;
  }
  if (crop.id === 'snowpea') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - 36 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10 * s, baseY - 28 * s); ctx.lineTo(cx + 10 * s, baseY - 28 * s); ctx.stroke();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.bezierCurveTo(cx + 10 * s, baseY - 12 * s, cx - 10 * s, baseY - 22 * s, cx + 4 * s, baseY - 34 * s);
    ctx.stroke();
    leaf(ctx, cx - 6 * s, baseY - 13 * s, 12 * s, -2.8, crop.leaf);
    leaf(ctx, cx + 6 * s, baseY - 23 * s, 12 * s, -0.3, crop.leaf);
    leaf(ctx, cx - 3 * s, baseY - 30 * s, 10 * s, -2.2, crop.leaf);
    return;
  }
  if (crop.id === 'lettuce') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      leaf(ctx, cx, baseY - 4 * s, 17 * s, a - Math.PI / 2 + 0.5, i % 2 ? crop.leaf : crop.fruit);
    }
    ellipse(ctx, cx, baseY - 6 * s, 8 * s, 5 * s, crop.fruit);
    return;
  }
  if (crop.id === 'pumpkin') {
    leaf(ctx, cx - 4 * s, baseY - 2 * s, 26 * s, -2.95, crop.leaf);
    leaf(ctx, cx + 4 * s, baseY - 2 * s, 26 * s, -0.2, crop.leaf);
    leaf(ctx, cx, baseY - 6 * s, 20 * s, -1.55, '#5cb85c');
    ellipse(ctx, cx + 14 * s, baseY - 4 * s, 5 * s, 4 * s, '#f5c04e');
    return;
  }
  // radish and tomato: a leafy tuft / small bush
  ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx + sway * s, topY + 8 * s); ctx.stroke();
  leaf(ctx, cx, baseY - 10 * s, 16 * s, -2.85, crop.leaf);
  leaf(ctx, cx, baseY - 14 * s, 16 * s, -0.3, crop.leaf);
  leaf(ctx, cx + sway * s, topY + 6 * s, 14 * s, -1.6, crop.leaf);
  if (crop.id === 'tomato') ellipse(ctx, cx + 9 * s, baseY - 16 * s, 4.5 * s, 4.5 * s, '#8fce62');
}

function drawMature(ctx, crop, cx, baseY, s, sway, time) {
  if (crop.id === 'radish') {
    for (const dx of [-16, 0, 16]) {
      ellipse(ctx, cx + dx * s, baseY - 5 * s, 8.5 * s, 7 * s, crop.fruit);
      ellipse(ctx, cx + dx * s - 2.5 * s, baseY - 8 * s, 2.6 * s, 1.8 * s, 'rgba(255,255,255,0.55)');
      leaf(ctx, cx + dx * s, baseY - 11 * s, 13 * s, -1.9, crop.leaf);
      leaf(ctx, cx + dx * s, baseY - 11 * s, 13 * s, -1.25, crop.leaf);
    }
    return;
  }
  if (crop.id === 'lettuce') {
    for (let ring = 0; ring < 3; ring++) {
      const n = 7 - ring;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.4;
        leaf(ctx, cx, baseY - 4 * s, (24 - ring * 5) * s, a - Math.PI / 2 + 0.5, ring % 2 ? crop.leaf : crop.fruit);
      }
    }
    ellipse(ctx, cx, baseY - 7 * s, 9 * s, 6 * s, '#c9f29b');
    return;
  }
  if (crop.id === 'snowpea') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - 44 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 13 * s, baseY - 34 * s); ctx.lineTo(cx + 13 * s, baseY - 34 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10 * s, baseY - 20 * s); ctx.lineTo(cx + 10 * s, baseY - 20 * s); ctx.stroke();
    leaf(ctx, cx - 8 * s, baseY - 16 * s, 15 * s, -2.8, crop.leaf);
    leaf(ctx, cx + 8 * s, baseY - 25 * s, 15 * s, -0.35, crop.leaf);
    leaf(ctx, cx - 5 * s, baseY - 33 * s, 13 * s, -2.3, crop.leaf);
    leaf(ctx, cx + 5 * s, baseY - 9 * s, 12 * s, -0.5, crop.leaf);
    for (const [dx, dy] of [[-12, -26], [0, -32], [12, -24], [-6, -14], [7, -15]]) {
      ctx.save();
      ctx.translate(cx + dx * s, baseY + dy * s);
      ctx.rotate(0.25);
      ellipse(ctx, 0, 0, 4.6 * s, 10.5 * s, crop.fruit);
      ellipse(ctx, -1.4 * s, -3 * s, 1.5 * s, 4 * s, 'rgba(255,255,255,0.45)');
      ctx.restore();
    }
    ellipse(ctx, cx + 7 * s, baseY - 40 * s, 3.4 * s, 3.4 * s, '#ffffff');
    ellipse(ctx, cx - 8 * s, baseY - 38 * s, 3 * s, 3 * s, '#ffffff');
    return;
  }
  if (crop.id === 'tomato') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - 42 * s); ctx.stroke();
    ellipse(ctx, cx - 13 * s, baseY - 18 * s, 15 * s, 11 * s, crop.leaf);
    ellipse(ctx, cx + 13 * s, baseY - 21 * s, 15 * s, 11 * s, crop.leaf);
    ellipse(ctx, cx, baseY - 31 * s, 16 * s, 11 * s, '#35963f');
    for (const [dx, dy] of [[-14, -15], [10, -11], [-2, -25], [15, -27], [-17, -29]]) {
      ellipse(ctx, cx + dx * s, baseY + dy * s, 6 * s, 6 * s, crop.fruit);
      ellipse(ctx, cx + dx * s - 2 * s, baseY + dy * s - 2 * s, 1.8 * s, 1.8 * s, 'rgba(255,255,255,0.6)');
    }
    return;
  }
  if (crop.id === 'sunflower') {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.4 * s;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + sway * s, baseY - 28 * s, cx + sway * 1.5 * s, baseY - 44 * s); ctx.stroke();
    leaf(ctx, cx, baseY - 17 * s, 19 * s, -2.9, crop.leaf);
    leaf(ctx, cx, baseY - 27 * s, 19 * s, -0.25, crop.leaf);
    const hx = cx + sway * 1.5 * s;
    const hy = baseY - 50 * s;
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.sin(time * 0.8) * 0.03;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(8 * s, 0);
      ctx.lineTo(16.5 * s, -3 * s);
      ctx.lineTo(16.5 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ellipse(ctx, hx, hy, 9.5 * s, 9.5 * s, '#7a4a21');
    ellipse(ctx, hx, hy, 6 * s, 6 * s, '#5d3717');
    return;
  }
  // pumpkin
  leaf(ctx, cx - 16 * s, baseY - 2 * s, 26 * s, -2.95, crop.leaf);
  leaf(ctx, cx + 18 * s, baseY - 2 * s, 24 * s, -0.2, crop.leaf);
  ellipse(ctx, cx, baseY - 13 * s, 23 * s, 16 * s, crop.fruit);
  ctx.strokeStyle = '#d97a12';
  ctx.lineWidth = 2 * s;
  for (const k of [-0.55, -0.25, 0.25, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 13 * s, Math.abs(k) * 34 * s + 4 * s, 15.5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ellipse(ctx, cx - 7 * s, baseY - 19 * s, 5 * s, 3 * s, 'rgba(255,255,255,0.4)');
  ctx.fillStyle = '#4a7c2f';
  ctx.fillRect(cx - 2.5 * s, baseY - 33 * s, 5 * s, 7 * s);
}

function drawWilted(ctx, crop, cx, baseY, s) {
  ctx.strokeStyle = '#9a7b4f';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 6 * s, baseY - 14 * s, cx + 14 * s, baseY - 10 * s);
  ctx.stroke();
  leaf(ctx, cx + 14 * s, baseY - 10 * s, 12 * s, 0.5, '#b08d57');
  leaf(ctx, cx + 4 * s, baseY - 8 * s, 11 * s, 2.6, '#a37f4d');
  ellipse(ctx, cx - 6 * s, baseY - 3 * s, 6 * s, 4 * s, '#8f6f42');
}

export function drawCrop(ctx, cropId, stage, cx, baseY, s, time = 0, wilted = false) {
  const crop = CROPS[cropId];
  const sway = Math.sin(time * 1.7 + cx * 0.05) * 1.6;
  if (wilted) { drawWilted(ctx, crop, cx, baseY, s); return; }
  if (stage === 0) drawSeedStage(ctx, crop, cx, baseY, s);
  else if (stage === 1) drawSprout(ctx, crop, cx, baseY, s, sway);
  else if (stage === 2) drawYoung(ctx, crop, cx, baseY, s, sway);
  else drawMature(ctx, crop, cx, baseY, s, sway, time);
}

export function drawCropIcon(ctx, cropId, cx, baseY, s = 0.5) {
  drawCrop(ctx, cropId, 3, cx, baseY, s, 0.6, false);
}

// ---- the gardener, with the selected tool in hand ----

function drawWateringCan(ctx, x, y, facing, pouring, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (pouring) ctx.rotate(0.5);
  // body
  ctx.fillStyle = '#1f8a9e';
  roundRect(ctx, -13, -11, 26, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#27a3ba';
  roundRect(ctx, -13, -11, 26, 7, 4);
  ctx.fill();
  // spout and rose head
  ctx.fillStyle = '#1f8a9e';
  ctx.beginPath();
  ctx.moveTo(11, -4);
  ctx.lineTo(30, -13);
  ctx.lineTo(33, -7);
  ctx.lineTo(13, 3);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 32, -10, 5, 6.5, '#14616f');
  // handle
  ctx.strokeStyle = '#14616f';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(-6, -12, 9, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -2);
  ctx.lineTo(-20, 4);
  ctx.stroke();
  ctx.restore();
  if (pouring) {
    const spoutX = x + facing * 36;
    const spoutY = y - 6;
    for (let i = 0; i < 9; i++) {
      const t = ((time * 2.2 + i / 9) % 1);
      const dx = spoutX + facing * (2 + t * 16);
      const dy = spoutY + 6 + t * t * 22;
      droplet(ctx, dx, dy, 3.4 - t * 0.8, 'rgba(59,159,216,0.9)');
    }
  }
}

function drawSeedPouch(ctx, x, y, shaking, time) {
  const jx = shaking ? Math.sin(time * 26) * 2 : 0;
  ctx.fillStyle = '#a9743f';
  roundRect(ctx, x - 11 + jx, y - 9, 22, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, x - 11 + jx, y - 9, 22, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#f3e3b3';
  for (const [dx, dy] of [[-5, 2], [2, 5], [6, 0], [-1, -1]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx + jx, y + dy, 2.4, 1.7, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (shaking) {
    for (let i = 0; i < 5; i++) {
      const t = ((time * 2.6 + i / 5) % 1);
      ellipse(ctx, x + (i - 2) * 5, y + 14 + t * 26, 2.2, 1.6, '#f3e3b3');
    }
  }
}

function drawBasket(ctx, x, y, bounce) {
  const by = y + bounce;
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath();
  ctx.moveTo(x - 15, by - 4);
  ctx.lineTo(x + 15, by - 4);
  ctx.lineTo(x + 11, by + 13);
  ctx.lineTo(x - 11, by + 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a9743f';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 13, by + 3); ctx.lineTo(x + 13, by + 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 12, by + 8); ctx.lineTo(x + 12, by + 8); ctx.stroke();
  ellipse(ctx, x - 6, by - 6, 5, 5, '#e5484d');
  ellipse(ctx, x + 4, by - 7, 5.5, 5.5, '#f08c1e');
  leaf(ctx, x + 2, by - 9, 10, -1.8, '#3e9e4f');
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x, by - 4, 12, Math.PI, Math.PI * 2);
  ctx.stroke();
}

function drawCompostBucket(ctx, x, y) {
  ctx.fillStyle = '#7d8590';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 8);
  ctx.lineTo(x + 12, y - 8);
  ctx.lineTo(x + 9, y + 12);
  ctx.lineTo(x - 9, y + 12);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, x, y - 8, 12, 4, '#4c3421');
  ellipse(ctx, x - 4, y - 10, 4, 2.6, '#5d4030');
}

function drawGardener(ctx, state) {
  const g = state.gardener;
  const walking = Math.hypot(g.tx - g.x, g.ty - g.y) > 4;
  const bob = walking ? Math.abs(Math.sin(g.walkPhase)) * 3 : Math.sin(state.time * 2) * 0.8;
  const x = g.x;
  const feetY = g.y;
  const f = g.facing;
  ellipse(ctx, x, feetY + 3, 20, 6, 'rgba(0,0,0,0.22)');
  // boots and legs
  const step = walking ? Math.sin(g.walkPhase) * 7 : 0;
  ctx.fillStyle = '#5d4030';
  roundRect(ctx, x - 11 + step * 0.6, feetY - 6, 10, 6, 2); ctx.fill();
  roundRect(ctx, x + 2 - step * 0.6, feetY - 6, 10, 6, 2); ctx.fill();
  ctx.fillStyle = '#2f6f8f';
  ctx.fillRect(x - 10 + step * 0.5, feetY - 26, 8, 21);
  ctx.fillRect(x + 3 - step * 0.5, feetY - 26, 8, 21);
  // torso: overalls over a cream shirt
  ctx.fillStyle = '#f6ead2';
  roundRect(ctx, x - 14, feetY - 52 - bob, 28, 30, 8); ctx.fill();
  ctx.fillStyle = '#2f6f8f';
  roundRect(ctx, x - 12, feetY - 40 - bob, 24, 18, 5); ctx.fill();
  ctx.fillRect(x - 12, feetY - 52 - bob, 5, 14);
  ctx.fillRect(x + 7, feetY - 52 - bob, 5, 14);
  // head and straw hat
  ellipse(ctx, x, feetY - 62 - bob, 11, 11, '#f2c79b');
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(x, feetY - 70 - bob, 19, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, feetY - 74 - bob, 10.5, 6.5, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK;
  ellipse(ctx, x + f * 5, feetY - 62 - bob, 1.6, 1.9, INK);
  // arm reaching to the held tool
  const handX = x + f * 24;
  const handY = feetY - 34 - bob;
  ctx.strokeStyle = '#f2c79b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + f * 11, feetY - 47 - bob);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#e0aa7e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - f * 11, feetY - 47 - bob);
  ctx.lineTo(x - f * 17, feetY - 32 - bob + (walking ? -step * 0.5 : 0));
  ctx.stroke();
  // the tool in hand — the watering can is big and unmistakable
  const anim = state.anim;
  if (state.tool === 'water') {
    drawWateringCan(ctx, handX + f * 6, handY + 2, f, anim?.type === 'water', state.time);
  } else if (state.tool === 'plant') {
    drawSeedPouch(ctx, handX + f * 4, handY + 4, anim?.type === 'plant', state.time);
  } else if (state.tool === 'harvest') {
    const bounce = anim?.type === 'harvest' ? -Math.abs(Math.sin(state.time * 10)) * 5 : 0;
    drawBasket(ctx, handX + f * 4, handY + 6, bounce);
  } else {
    drawCompostBucket(ctx, handX + f * 4, handY + 4);
  }
}

// ---- beds, barrel, weather ----

function drawBackground(ctx, state) {
  const season = SEASONS[seasonIndexOfDay(state.day)];
  ctx.fillStyle = season.grass;
  ctx.fillRect(GARDEN_AREA.x, GARDEN_AREA.y, GARDEN_AREA.w, GARDEN_AREA.h);
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 9; i++) {
    if (i % 2 === 0) ctx.fillRect(GARDEN_AREA.x + i * 100, GARDEN_AREA.y, 50, GARDEN_AREA.h);
  }
  // sandy paths between the beds
  ctx.fillStyle = '#e6d3a3';
  ctx.fillRect(420, 158, 32, 436);
  ctx.fillRect(24, 366, 826, 22);
  ctx.fillRect(24, 584, 826, 14);
  // picket fence along the top
  ctx.fillStyle = '#f3ead8';
  for (let x = 26; x < 866; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 158);
    ctx.lineTo(x, 138);
    ctx.lineTo(x + 7, 132);
    ctx.lineTo(x + 14, 138);
    ctx.lineTo(x + 14, 158);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(22, 146, 850, 5);
  // flower dots along the fence
  const flowerColors = ['#e5484d', '#f7b731', '#ffffff', '#e88ac0'];
  for (let i = 0; i < 26; i++) {
    const fx = 40 + i * 32 + Math.sin(i * 7.3) * 6;
    ellipse(ctx, fx, 163, 3, 3, flowerColors[i % 4]);
  }
  if (season.id === 'autumn') {
    for (let i = 0; i < 30; i++) {
      const lx = 40 + ((i * 173) % 800);
      const ly = 180 + ((i * 211) % 400);
      leaf(ctx, lx, ly, 9, i * 1.7, i % 2 ? '#d97a12' : '#c96f2e');
    }
  }
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 14; i++) {
      const sx = 50 + ((i * 197) % 780);
      const sy = 180 + ((i * 149) % 400);
      ctx.beginPath(); ctx.ellipse(sx, sy, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBarrel(ctx, state) {
  const { x, y } = BARREL;
  ellipse(ctx, x, y + 26, 26, 7, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 18);
  ctx.lineTo(x + 24, y - 18);
  ctx.lineTo(x + 20, y + 24);
  ctx.lineTo(x - 20, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(x - 23, y - 6, 46, 5);
  ctx.fillRect(x - 21, y + 12, 42, 5);
  ellipse(ctx, x, y - 18, 24, 7, '#3b9fd8');
  ellipse(ctx, x - 6, y - 19, 8, 2.6, 'rgba(255,255,255,0.5)');
  ctx.fillStyle = 'rgba(47,36,24,0.78)';
  roundRect(ctx, x - 38, y + 30, 76, 30, 7); ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Rain Barrel', x, y + 43);
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText(`can ${state.can}/${state.canMax}`, x, y + 56);
}

function drawPlot(ctx, state, idx) {
  const plot = state.plots[idx];
  const r = plotRect(idx);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 32;
  // soil, darker the wetter it is — moisture you can see
  ctx.fillStyle = mixColor('#9c6b3f', '#5a3820', plot.moisture);
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 3) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * i);
    ctx.stroke();
  }
  ellipse(ctx, cx, baseY + 4, 34, 8, 'rgba(0,0,0,0.16)');
  if (idx === state.hoverPlot || idx === state.selectedPlot) {
    ctx.strokeStyle = idx === state.selectedPlot ? '#f7b731' : 'rgba(255,247,230,0.85)';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
  }
  if (!plot.crop) return;
  const stage = stageOfGrowth(plot.growth);
  drawCrop(ctx, plot.crop, stage, cx, baseY, 1, state.time, plot.wilted);
  if (stage === 3 && !plot.wilted) {
    const tw = 0.5 + 0.5 * Math.sin(state.time * 3 + idx * 1.7);
    if (tw > 0.55) star(ctx, cx + 26, baseY - 40, 6, 'rgba(247,183,49,0.9)');
  }
  // dry-soil warning droplet
  if (!plot.wilted && stage < 3 && plot.moisture < 0.25) {
    const pulse = 1 + Math.sin(state.time * 4 + idx) * 0.15;
    droplet(ctx, r.x + r.w - 13, r.y + 14, 8 * pulse, '#3b9fd8');
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', r.x + r.w - 13, r.y + 19);
  }
  // growth bar and stage label along the plot's bottom edge, clear of tall crops
  const barW = 72;
  ctx.fillStyle = 'rgba(47,36,24,0.35)';
  roundRect(ctx, cx - barW / 2, r.y + r.h - 26, barW, 5, 2.5); ctx.fill();
  ctx.fillStyle = plot.wilted ? '#b08d57' : '#57b24a';
  if (plot.growth > 0) { roundRect(ctx, cx - barW / 2, r.y + r.h - 26, barW * Math.min(1, plot.growth), 5, 2.5); ctx.fill(); }
  const label = `${CROPS[plot.crop].name} · ${plot.wilted ? 'Wilted' : STAGE_NAMES[stage]}`;
  ctx.font = '700 10.5px system-ui, sans-serif';
  const tw2 = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(255,247,230,0.92)';
  roundRect(ctx, cx - tw2 / 2, r.y + r.h - 17, tw2, 15, 7); ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, r.y + r.h - 5.5);
}

function drawBed(ctx, bed, seasonId) {
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, bed.x - 8, bed.y - 8, bed.w + 16, bed.h + 16, 14);
  ctx.fill();
  ctx.fillStyle = '#744a29';
  roundRect(ctx, bed.x - 8, bed.y - 8, bed.w + 16, 10, 5); ctx.fill();
  roundRect(ctx, bed.x - 8, bed.y + bed.h - 2, bed.w + 16, 10, 5); ctx.fill();
  ctx.fillStyle = '#6e4a2a';
  roundRect(ctx, bed.x, bed.y, bed.w, bed.h, 8);
  ctx.fill();
  if (seasonId === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(ctx, bed.x - 8, bed.y - 11, bed.w + 16, 7, 3); ctx.fill();
  }
}

function drawWeather(ctx, state) {
  const t = state.time;
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(90,160,220,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const rx = 30 + ((i * 137 + t * 260) % 840);
      const ry = 140 + ((i * 89 + t * 420) % 450);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 13); ctx.stroke();
    }
  } else if (state.weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 60; i++) {
      const sx = 30 + ((i * 149 + t * 30 + Math.sin(t + i) * 8) % 840);
      const sy = 140 + ((i * 97 + t * 55) % 450);
      ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (state.weather === 'cloudy') {
    ctx.fillStyle = 'rgba(120,130,140,0.16)';
    for (let i = 0; i < 3; i++) {
      const cx = 120 + i * 280 + Math.sin(t * 0.22 + i * 2) * 26;
      ctx.beginPath(); ctx.ellipse(cx, 300 + i * 90, 120, 40, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // sunny: a warm wash over the beds (the top bar carries the sun icon)
    ctx.fillStyle = 'rgba(247,183,49,0.06)';
    ctx.fillRect(16, 128, 862, 478);
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'drop') droplet(ctx, p.x, p.y, 3.4, `rgba(59,159,216,${0.9 * a})`);
    else if (p.kind === 'spark') star(ctx, p.x, p.y, 5.5, `rgba(247,183,49,${a})`);
    else if (p.kind === 'seed') ellipse(ctx, p.x, p.y, 2.4, 1.7, `rgba(243,227,179,${a})`);
    else if (p.kind === 'puff') ellipse(ctx, p.x, p.y, 6 + (1 - a) * 8, 4 + (1 - a) * 5, `rgba(120,90,60,${0.35 * a})`);
  }
}

function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  for (const fl of state.floaters) {
    const a = Math.max(0, 1 - fl.t / fl.life);
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillStyle = `rgba(47,36,24,${0.35 * a})`;
    ctx.fillText(fl.text, fl.x + 1.5, fl.y + 1.5);
    ctx.fillStyle = fl.color;
    ctx.globalAlpha = a;
    ctx.fillText(fl.text, fl.x, fl.y);
    ctx.globalAlpha = 1;
  }
}

export function drawGarden(ctx, state) {
  const season = SEASONS[seasonIndexOfDay(state.day)];
  drawBackground(ctx, state);
  for (const bed of BEDS) drawBed(ctx, bed, season.id);
  for (let i = 0; i < 24; i++) drawPlot(ctx, state, i);
  drawBarrel(ctx, state);
  drawGardener(ctx, state);
  drawWeather(ctx, state);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
}

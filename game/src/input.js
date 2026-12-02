// Keyboard and mouse input for Seasons in Bloom. Input only translates
// events into named actions; main.js decides what each action does.

import { CROP_IDS } from './crops.js';
import {
  BARREL, DELIVER_BTN, END_DAY_BTN, HELP_BTN, MUTE_BTN, SELL_BTN, TOOLS,
  inside, plotAt, seedBuyRect, seedRowRect, toolRect,
} from './layout.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

export function attachInput(canvas, state, actions) {
  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(canvas, event);
    state.hoverPlot = plotAt(p.x, p.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(canvas, event);
    if (state.help) { actions.toggleHelp(); return; }
    if (state.festival) { actions.nextYear(); return; }
    if (inside(END_DAY_BTN, p.x, p.y)) { actions.endDay(); return; }
    if (inside(SELL_BTN, p.x, p.y)) { actions.sell(); return; }
    if (inside(DELIVER_BTN, p.x, p.y)) { actions.deliver(); return; }
    if (inside(HELP_BTN, p.x, p.y)) { actions.toggleHelp(); return; }
    if (inside(MUTE_BTN, p.x, p.y)) { actions.toggleMute(); return; }
    for (let i = 0; i < TOOLS.length; i++) {
      if (inside(toolRect(i), p.x, p.y)) { actions.setTool(TOOLS[i].id); return; }
    }
    for (let i = 0; i < CROP_IDS.length; i++) {
      if (inside(seedBuyRect(i), p.x, p.y)) { actions.buy(CROP_IDS[i]); return; }
      if (inside(seedRowRect(i), p.x, p.y)) { actions.selectCrop(CROP_IDS[i]); return; }
    }
    if (Math.hypot(p.x - BARREL.x, p.y - BARREL.y) <= BARREL.r + 12) { actions.goRefill(); return; }
    const plot = plotAt(p.x, p.y);
    if (plot >= 0) { actions.goUseTool(plot); return; }
    actions.walkTo(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (state.festival && (key === 'enter' || key === ' ')) { actions.nextYear(); event.preventDefault(); return; }
    if (key === 'h') { actions.toggleHelp(); return; }
    if (state.help) return;
    if (key === '1') actions.setTool('plant');
    else if (key === '2') actions.setTool('water');
    else if (key === '3') actions.setTool('harvest');
    else if (key === '4') actions.setTool('compost');
    else if (key === 'tab') { actions.cycleCrop(); event.preventDefault(); }
    else if (key === ' ') { actions.useToolHere(); event.preventDefault(); }
    else if (key === 'n') actions.endDay();
    else if (key === 'e') actions.sell();
    else if (key === 'b') actions.buy(state.selectedCrop);
    else if (key === 'f') actions.goRefill();
    else if (key === 'm') actions.toggleMute();
    else if (key === 'enter' && state.festival) actions.nextYear();
  });

  const held = new Set();
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (k.startsWith('arrow') || k === ' ') event.preventDefault();
    held.add(k);
  });
  window.addEventListener('keyup', (event) => held.delete(event.key.toLowerCase()));
  return {
    moveVector() {
      let dx = 0;
      let dy = 0;
      if (held.has('a') || held.has('arrowleft')) dx -= 1;
      if (held.has('d') || held.has('arrowright')) dx += 1;
      if (held.has('w') || held.has('arrowup')) dy -= 1;
      if (held.has('s') || held.has('arrowdown')) dy += 1;
      return { dx, dy };
    },
  };
}

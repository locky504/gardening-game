// Heads-up display for Seasons in Bloom: the top bar, the season calendar,
// the seed and harvest inventory panel, the tool bar, the market order card,
// and the day-end, festival and help overlays.

import { CROPS, CROP_IDS, SEASONS, dayInSeason, seasonIndexOfDay } from './crops.js';
import { basketTotalQty, basketTotalValue, currentSeason, festivalRating, plotInfoLine } from './garden.js';
import {
  BASKET_ROW_H, BASKET_TOP, CALENDAR, DELIVER_BTN, END_DAY_BTN, HELP_BTN, MESSAGE_BOX,
  MUTE_BTN, ORDER_CARD, PANEL, SELL_BTN, TOOLS, VIEW_H, VIEW_W,
  seedBuyRect, seedRowRect, seasonBlockRect, toolRect,
} from './layout.js';
import { drawCropIcon } from './render.js';

const INK = '#2f2418';
const CREAM = '#fff7e6';
const TEAL = '#1f7a6d';
const GOLD = '#e9a13b';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, r, fill = CREAM) {
  ctx.fillStyle = 'rgba(47,36,24,0.18)';
  roundRect(ctx, r.x + 2, r.y + 3, r.w, r.h, 12); ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(47,36,24,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
}

function text(ctx, str, x, y, size, weight = 600, color = INK, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, lineH, size, weight, color, maxLines = 2) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const trial = line ? `${line} ${w}` : w;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = w; } else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => text(ctx, l, x, y + i * lineH, size, weight, color));
  return Math.min(lines.length, maxLines);
}

function coinIcon(ctx, x, y, r = 9) {
  ctx.fillStyle = '#f7b731';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c47f12';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', x, y + 4, 11, 800, '#8a5a00', 'center');
}

function weatherIcon(ctx, kind, x, y) {
  if (kind === 'sunny') {
    ctx.strokeStyle = '#e9a13b'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10);
      ctx.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15);
      ctx.stroke();
    }
    ctx.fillStyle = '#f7b731';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  ctx.fillStyle = kind === 'cloudy' ? '#b9c4cc' : '#8fa5b5';
  ctx.beginPath(); ctx.ellipse(x, y, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x - 7, y + 2, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 8, y + 2, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (kind === 'rain') {
    ctx.strokeStyle = '#3b9fd8'; ctx.lineWidth = 2.2;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + 9); ctx.lineTo(x + dx - 2, y + 16); ctx.stroke();
    }
  }
  if (kind === 'snow') {
    ctx.fillStyle = '#ffffff';
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.arc(x + dx, y + 13, 2.2, 0, Math.PI * 2); ctx.fill(); }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, VIEW_W, 62);
  ctx.fillStyle = 'rgba(47,36,24,0.2)';
  ctx.fillRect(0, 61, VIEW_W, 2);
  text(ctx, 'Seasons in Bloom', 20, 30, 23, 800, TEAL);
  text(ctx, 'a four-season garden', 21, 50, 12, 600, '#7a6a55');
  const season = currentSeason(state);
  coinIcon(ctx, 300, 26);
  text(ctx, `${state.coins}c`, 316, 32, 19, 800);
  text(ctx, 'coins', 316, 50, 11, 600, '#7a6a55');
  text(ctx, `Score ${state.score}`, 410, 32, 19, 800);
  text(ctx, `Year ${state.year} · ${state.harvests} harvests`, 410, 50, 11, 600, '#7a6a55');
  text(ctx, `Day ${state.day} · ${season.name} ${dayInSeason(state.day)}/7`, 610, 32, 19, 800, season.accent);
  const daysLeft = 7 - dayInSeason(state.day);
  const next = SEASONS[(seasonIndexOfDay(state.day) + 1) % 4].name;
  text(ctx, daysLeft === 0 ? `${next} starts tomorrow` : `${daysLeft} day${daysLeft === 1 ? '' : 's'} to ${next}`, 610, 50, 11, 600, '#7a6a55');
  weatherIcon(ctx, state.weather, 830, 24);
  const weatherWord = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain — beds soak free', snow: 'Snowfall' }[state.weather];
  text(ctx, weatherWord, 852, 31, 15, 700);
  text(ctx, state.weather === 'rain' ? 'no watering needed today' : 'water crops daily', 852, 50, 11, 600, '#7a6a55');
  // End Day button
  ctx.fillStyle = TEAL;
  roundRect(ctx, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 9); ctx.fill();
  text(ctx, 'End Day  (N)', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 26, 16, 800, '#ffffff', 'center');
}

function drawCalendar(ctx, state) {
  const current = seasonIndexOfDay(state.day);
  const today = dayInSeason(state.day);
  ctx.fillStyle = INK;
  roundRect(ctx, CALENDAR.x + 2, CALENDAR.y - 6, 148, 14, 6); ctx.fill();
  text(ctx, 'SEASON CALENDAR', CALENDAR.x + 12, CALENDAR.y + 4.5, 9.5, 800, CREAM);
  for (let i = 0; i < 4; i++) {
    const r = seasonBlockRect(i);
    const season = SEASONS[i];
    const isCurrent = i === current;
    ctx.fillStyle = isCurrent ? season.sky : '#f3ead8';
    roundRect(ctx, r.x, r.y + 4, r.w, r.h - 4, 8); ctx.fill();
    ctx.strokeStyle = isCurrent ? season.accent : 'rgba(47,36,24,0.18)';
    ctx.lineWidth = isCurrent ? 2.6 : 1.2;
    roundRect(ctx, r.x, r.y + 4, r.w, r.h - 4, 8); ctx.stroke();
    text(ctx, season.name, r.x + 10, r.y + 21, 14, 800, isCurrent ? season.accent : '#7a6a55');
    if (isCurrent) text(ctx, `Day ${today} of 7`, r.x + r.w - 10, r.y + 21, 11, 700, season.accent, 'right');
    // seven day pips
    for (let d = 1; d <= 7; d++) {
      const px = r.x + 14 + (d - 1) * 17;
      const py = r.y + 33;
      ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      if (i < current || (isCurrent && d < today)) { ctx.fillStyle = season.accent; ctx.fill(); }
      else if (isCurrent && d === today) {
        ctx.fillStyle = GOLD; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
      } else { ctx.strokeStyle = 'rgba(47,36,24,0.35)'; ctx.lineWidth = 1.4; ctx.stroke(); }
    }
    text(ctx, `best: ${season.stars}`, r.x + 140, r.y + 37, 10, 600, '#7a6a55');
  }
}

function drawSeedPanel(ctx, state) {
  panel(ctx, PANEL);
  text(ctx, 'SEED INVENTORY', PANEL.x + 12, PANEL.y + 24, 15, 800, TEAL);
  text(ctx, 'click a row to select · + buys a seed', PANEL.x + PANEL.w - 12, PANEL.y + 24, 10.5, 600, '#7a6a55', 'right');
  CROP_IDS.forEach((id, i) => {
    const crop = CROPS[id];
    const r = seedRowRect(i);
    const selected = state.selectedCrop === id;
    ctx.fillStyle = selected ? '#fdeec9' : '#fdf6e3';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(47,36,24,0.14)';
    ctx.lineWidth = selected ? 2.4 : 1.2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    drawCropIcon(ctx, id, r.x + 24, r.y + 31, 0.42);
    text(ctx, crop.name, r.x + 48, r.y + 17, 14.5, 800);
    text(ctx, `${crop.growDays} days · best ${SEASONS.find((s) => s.id === crop.bestSeason).name} · sells ${crop.basePrice}c+`, r.x + 48, r.y + 31, 10.5, 600, '#7a6a55');
    const count = state.seeds[id];
    text(ctx, `×${count}`, r.x + r.w - 58, r.y + 24, 17, 800, count === 0 ? '#c0392b' : INK, 'right');
    const buy = seedBuyRect(i);
    ctx.fillStyle = state.coins >= crop.seedCost ? TEAL : '#b9b0a0';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6); ctx.fill();
    text(ctx, `+${crop.seedCost}c`, buy.x + buy.w / 2, buy.y + 18, 11.5, 800, '#ffffff', 'center');
  });
  // Harvest basket
  const basketValue = basketTotalValue(state);
  text(ctx, 'HARVEST BASKET', PANEL.x + 12, BASKET_TOP - 8, 15, 800, TEAL);
  text(ctx, `${basketTotalQty(state)} items · ${basketValue}c`, PANEL.x + PANEL.w - 12, BASKET_TOP - 8, 11, 700, '#7a6a55', 'right');
  const held = CROP_IDS.filter((id) => state.basket[id].qty > 0);
  if (held.length === 0) {
    text(ctx, 'Empty — harvest a mature crop to fill it.', PANEL.x + 12, BASKET_TOP + 16, 12, 600, '#7a6a55');
  } else {
    held.forEach((id, i) => {
      const y = BASKET_TOP + 14 + i * BASKET_ROW_H;
      drawCropIcon(ctx, id, PANEL.x + 22, y + 3, 0.3);
      text(ctx, `${CROPS[id].name} ×${state.basket[id].qty}`, PANEL.x + 42, y, 12.5, 700);
      text(ctx, `${state.basket[id].value}c`, PANEL.x + PANEL.w - 14, y, 12.5, 800, '#8a5a00', 'right');
    });
  }
  ctx.fillStyle = basketValue > 0 ? GOLD : '#d8cfba';
  roundRect(ctx, SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 9); ctx.fill();
  text(ctx, basketValue > 0 ? `Sell All for ${basketValue}c  (E)` : 'Sell All  (E)', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 25, 15, 800, basketValue > 0 ? INK : '#7a6a55', 'center');
}

function drawToolIcon(ctx, toolId, cx, cy) {
  if (toolId === 'water') {
    ctx.fillStyle = '#1f8a9e';
    roundRect(ctx, cx - 11, cy - 8, 22, 17, 4); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 9, cy - 3); ctx.lineTo(cx + 24, cy - 10); ctx.lineTo(cx + 26, cy - 5); ctx.lineTo(cx + 11, cy + 3);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 26, cy - 8, 4, 5, 0, 0, Math.PI * 2); ctx.fillStyle = '#14616f'; ctx.fill();
    ctx.strokeStyle = '#14616f'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx - 4, cy - 9, 7, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3b9fd8';
    for (const [dx, dy] of [[24, 2], [29, 7], [20, 8]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (toolId === 'plant') {
    ctx.fillStyle = '#a9743f';
    roundRect(ctx, cx - 10, cy - 7, 20, 17, 5); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    roundRect(ctx, cx - 10, cy - 7, 20, 5, 2); ctx.fill();
    ctx.fillStyle = '#f3e3b3';
    for (const [dx, dy] of [[-4, 2], [3, 4], [5, -1]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 2.2, 1.6, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#3e9e4f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 14, cy + 9); ctx.quadraticCurveTo(cx - 16, cy + 2, cx - 19, cy + 1); ctx.stroke();
  } else if (toolId === 'harvest') {
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 3); ctx.lineTo(cx + 13, cy - 3); ctx.lineTo(cx + 9, cy + 11); ctx.lineTo(cx - 9, cy + 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath(); ctx.arc(cx - 5, cy - 5, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f08c1e';
    ctx.beginPath(); ctx.arc(cx + 4, cy - 6, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(cx, cy - 3, 10, Math.PI, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = '#7d8590';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 6); ctx.lineTo(cx + 10, cy - 6); ctx.lineTo(cx + 7, cy + 11); ctx.lineTo(cx - 7, cy + 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4c3421';
    ctx.beginPath(); ctx.ellipse(cx, cy - 6, 10, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBottomBar(ctx, state) {
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#dff3ec' : CREAM;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = selected ? TEAL : 'rgba(47,36,24,0.22)';
    ctx.lineWidth = selected ? 3 : 1.4;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    drawToolIcon(ctx, tool.id, r.x + 26, r.y + 24);
    text(ctx, tool.name, r.x + 52, r.y + 24, 14.5, 800, selected ? TEAL : INK);
    const sub = tool.id === 'water' ? `can ${state.can}/${state.canMax}`
      : tool.id === 'plant' ? CROPS[state.selectedCrop].name
        : tool.hint;
    text(ctx, sub, r.x + 52, r.y + 42, 10.5, 600, '#7a6a55');
    ctx.fillStyle = INK;
    roundRect(ctx, r.x + r.w - 20, r.y + r.h - 20, 15, 15, 4); ctx.fill();
    text(ctx, tool.key, r.x + r.w - 12.5, r.y + r.h - 8.5, 10.5, 800, CREAM, 'center');
    if (selected) text(ctx, 'IN HAND', r.x + 10, r.y + 60, 9, 800, TEAL);
  });
  // Market order card
  panel(ctx, ORDER_CARD, '#fdf0d5');
  const order = state.order;
  const crop = CROPS[order.crop];
  text(ctx, 'MARKET ORDER', ORDER_CARD.x + 12, ORDER_CARD.y + 20, 12, 800, '#8a5a00');
  drawCropIcon(ctx, order.crop, ORDER_CARD.x + 24, ORDER_CARD.y + 58, 0.45);
  text(ctx, `Deliver ${order.qty}× ${crop.name}`, ORDER_CARD.x + 46, ORDER_CARD.y + 40, 15, 800);
  const heldQty = state.basket[order.crop].qty;
  text(ctx, `basket ${Math.min(heldQty, order.qty)}/${order.qty} · pays ${order.reward}c`, ORDER_CARD.x + 46, ORDER_CARD.y + 58, 11.5, 600, '#7a6a55');
  const ready = heldQty >= order.qty;
  ctx.fillStyle = ready ? GOLD : '#d8cfba';
  roundRect(ctx, DELIVER_BTN.x, DELIVER_BTN.y, DELIVER_BTN.w, DELIVER_BTN.h, 8); ctx.fill();
  text(ctx, 'Deliver', DELIVER_BTN.x + DELIVER_BTN.w / 2, DELIVER_BTN.y + 20, 13, 800, ready ? INK : '#7a6a55', 'center');
  // Message column
  panel(ctx, MESSAGE_BOX);
  wrapText(ctx, state.message, MESSAGE_BOX.x + 12, MESSAGE_BOX.y + 20, MESSAGE_BOX.w - 24, 16, 13.5, 700, INK, 2);
  const focusPlot = state.hoverPlot >= 0 ? state.hoverPlot : state.selectedPlot;
  const info = focusPlot >= 0 ? plotInfoLine(state, focusPlot) : 'Click a bed to work it · WASD walks · Space = use tool';
  text(ctx, info, MESSAGE_BOX.x + 12, MESSAGE_BOX.y + 56, 11, 600, '#7a6a55');
  ctx.fillStyle = '#efe3c8';
  roundRect(ctx, HELP_BTN.x, HELP_BTN.y, HELP_BTN.w, HELP_BTN.h, 6); ctx.fill();
  text(ctx, '?', HELP_BTN.x + HELP_BTN.w / 2, HELP_BTN.y + 17, 13, 800, INK, 'center');
  ctx.fillStyle = '#efe3c8';
  roundRect(ctx, MUTE_BTN.x, MUTE_BTN.y, MUTE_BTN.w, MUTE_BTN.h, 6); ctx.fill();
  text(ctx, state.muted ? 'Muted' : 'Sound', MUTE_BTN.x + MUTE_BTN.w / 2, MUTE_BTN.y + 16, 9.5, 800, INK, 'center');
}

function drawDayReport(ctx, state) {
  if (!state.report || state.reportT > 5) return;
  const r = state.report;
  const alpha = state.reportT < 0.3 ? state.reportT / 0.3 : Math.max(0, Math.min(1, (5 - state.reportT) / 0.8));
  const lines = [];
  if (r.rained) lines.push('Rain soaked every bed — no watering needed.');
  if (r.grew > 0) lines.push(`${r.grew} crop${r.grew === 1 ? '' : 's'} grew overnight.`);
  if (r.matured.length) lines.push(`Now mature: ${r.matured.join(', ')} — harvest them!`);
  if (r.wilted.length) lines.push(`Wilted from waiting: ${r.wilted.join(', ')}.`);
  if (r.seasonChanged) lines.push(`${r.nextSeason} has arrived — check the calendar stars.`);
  if (!lines.length) lines.push('A quiet night in the garden.');
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = 560;
  const h = 44 + lines.length * 19;
  const x = 450 - w / 2;
  const y = 140;
  ctx.fillStyle = 'rgba(47,36,24,0.88)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  text(ctx, `Day ${state.day} begins`, x + w / 2, y + 26, 17, 800, '#ffd166', 'center');
  lines.forEach((l, i) => text(ctx, l, x + w / 2, y + 48 + i * 19, 13, 600, CREAM, 'center'));
  ctx.restore();
}

function drawFestival(ctx, state) {
  ctx.fillStyle = 'rgba(47,36,24,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const r = { x: VIEW_W / 2 - 320, y: VIEW_H / 2 - 190, w: 640, h: 380 };
  panel(ctx, r);
  text(ctx, `Year ${state.year} Harvest Festival`, VIEW_W / 2, r.y + 56, 28, 800, TEAL, 'center');
  text(ctx, 'Four seasons of planting, watering and harvesting', VIEW_W / 2, r.y + 82, 14, 600, '#7a6a55', 'center');
  const rows = [
    ['Year score', `${state.yearScore}`],
    ['Total score', `${state.score}`],
    ['Harvests gathered', `${state.harvests}`],
    ['Market orders delivered', `${state.ordersDone}`],
    ['Coins in purse', `${state.coins}c`],
  ];
  rows.forEach(([label, value], i) => {
    const y = r.y + 126 + i * 30;
    text(ctx, label, r.x + 90, y, 15, 600, '#7a6a55');
    text(ctx, value, r.x + r.w - 90, y, 16, 800, INK, 'right');
  });
  text(ctx, festivalRating(state.yearScore), VIEW_W / 2, r.y + 306, 26, 800, GOLD, 'center');
  ctx.fillStyle = TEAL;
  roundRect(ctx, VIEW_W / 2 - 150, r.y + 322, 300, 42, 10); ctx.fill();
  text(ctx, `Begin Year ${state.year + 1}  (Enter)`, VIEW_W / 2, r.y + 349, 16, 800, '#ffffff', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(47,36,24,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const r = { x: VIEW_W / 2 - 330, y: VIEW_H / 2 - 230, w: 660, h: 460 };
  panel(ctx, r);
  text(ctx, 'How to garden', VIEW_W / 2, r.y + 44, 24, 800, TEAL, 'center');
  const lines = [
    'Click a bed plot: the gardener walks there and uses the tool in hand.',
    'WASD / arrows walk · Space uses the tool on the nearest plot.',
    '1 Plant · 2 Water · 3 Harvest · 4 Compost (3c, restores soil).',
    'Tab cycles the selected seed · B buys one · F refills the can.',
    'N ends the day · E sells the basket · M mutes · H closes this help.',
    '',
    'Watered crops grow overnight; dry soil stalls them and costs stars.',
    'Each crop loves one season — it grows fastest and sells for +50% then.',
    'Soil tires after each harvest and recovers while a plot rests,',
    'or instantly with compost. Mature crops wilt if left 4 days.',
    'Fill the market order for a premium, then chase the festival rating!',
  ];
  lines.forEach((l, i) => text(ctx, l, r.x + 44, r.y + 84 + i * 26, 14, 600, INK));
  text(ctx, 'Click anywhere or press H to return to the garden.', VIEW_W / 2, r.y + r.h - 26, 12.5, 700, '#7a6a55', 'center');
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawSeedPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawDayReport(ctx, state);
  if (state.festival) drawFestival(ctx, state);
  if (state.help) drawHelp(ctx);
}

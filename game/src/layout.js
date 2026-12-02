// Screen geometry for Seasons in Bloom: every rectangle the renderer draws
// and the input handler hit-tests lives here, so the two can never disagree.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const TOP_BAR = { x: 0, y: 0, w: VIEW_W, h: 62 };
export const CALENDAR = { x: 16, y: 68, w: VIEW_W - 32, h: 52 };
export const GARDEN_AREA = { x: 16, y: 128, w: 862, h: 478 };
export const PANEL = { x: 890, y: 128, w: 374, h: 478 };
export const BOTTOM_BAR = { x: 16, y: 614, w: VIEW_W - 32, h: 92 };

// Four beds in a two-by-two layout, six plots each (3 across, 2 down).
export const BEDS = [
  { x: 34, y: 168, w: 386, h: 196 },
  { x: 452, y: 168, w: 386, h: 196 },
  { x: 34, y: 388, w: 386, h: 196 },
  { x: 452, y: 388, w: 386, h: 196 },
];

export const PLOTS_PER_BED = 6;

export function plotRect(plotIdx) {
  const bed = BEDS[Math.floor(plotIdx / PLOTS_PER_BED)];
  const within = plotIdx % PLOTS_PER_BED;
  const col = within % 3;
  const row = Math.floor(within / 3);
  const cellW = bed.w / 3;
  const cellH = bed.h / 2;
  return {
    x: bed.x + col * cellW + 7,
    y: bed.y + row * cellH + 7,
    w: cellW - 14,
    h: cellH - 14,
  };
}

export function plotCenter(plotIdx) {
  const r = plotRect(plotIdx);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// Where the gardener stands to work a plot: just left of its mound,
// facing right so the tool in hand reaches over the crop.
export function plotStandPoint(plotIdx) {
  const c = plotCenter(plotIdx);
  return { x: c.x - 58, y: c.y + 44 };
}

export const BARREL = { x: 848, y: 205, r: 26 };
export const BARREL_STAND = { x: 820, y: 248 };

export const END_DAY_BTN = { x: 1072, y: 11, w: 192, h: 40 };

export function seasonBlockRect(index) {
  const w = CALENDAR.w / 4;
  return { x: CALENDAR.x + index * w + 3, y: CALENDAR.y + 3, w: w - 6, h: CALENDAR.h - 6 };
}

// Right panel rows.
export const SEED_ROWS_TOP = PANEL.y + 34;
export const SEED_ROW_H = 40;
export function seedRowRect(index) {
  return { x: PANEL.x + 10, y: SEED_ROWS_TOP + index * SEED_ROW_H, w: PANEL.w - 20, h: SEED_ROW_H - 5 };
}
export function seedBuyRect(index) {
  const r = seedRowRect(index);
  return { x: r.x + r.w - 38, y: r.y + 4, w: 34, h: 27 };
}
export const BASKET_TOP = SEED_ROWS_TOP + 6 * SEED_ROW_H + 30;
export const BASKET_ROW_H = 21;
export const SELL_BTN = { x: PANEL.x + 10, y: PANEL.y + PANEL.h - 48, w: PANEL.w - 20, h: 38 };

// Bottom bar: four tools, the market order card, then the message column.
export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1', hint: 'seed pouch' },
  { id: 'water', name: 'Water', key: '2', hint: 'watering can' },
  { id: 'harvest', name: 'Harvest', key: '3', hint: 'basket' },
  { id: 'compost', name: 'Compost', key: '4', hint: '3c a plot' },
];
export function toolRect(index) {
  return { x: 24 + index * 126, y: 626, w: 118, h: 68 };
}
export const ORDER_CARD = { x: 536, y: 622, w: 336, h: 76 };
export const DELIVER_BTN = { x: ORDER_CARD.x + ORDER_CARD.w - 104, y: ORDER_CARD.y + 38, w: 94, h: 30 };
export const MESSAGE_BOX = { x: 886, y: 622, w: 378, h: 76 };
export const HELP_BTN = { x: MESSAGE_BOX.x + MESSAGE_BOX.w - 86, y: MESSAGE_BOX.y + 46, w: 38, h: 24 };
export const MUTE_BTN = { x: MESSAGE_BOX.x + MESSAGE_BOX.w - 42, y: MESSAGE_BOX.y + 46, w: 38, h: 24 };

export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function plotAt(x, y) {
  for (let i = 0; i < 24; i++) {
    if (inside(plotRect(i), x, y)) return i;
  }
  return -1;
}

export function nearestPlot(x, y, maxDist = 110) {
  let best = -1;
  let bestDist = maxDist;
  for (let i = 0; i < 24; i++) {
    const c = plotCenter(i);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

// Crop catalogue and season data for Seasons in Bloom.
// Every crop pays off on a different schedule and loves a different season,
// so what to plant now is always a real choice against what the season rewards.

export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * 4;

export const SEASONS = [
  {
    id: 'spring', name: 'Spring', accent: '#5da85f', sky: '#dff3d8',
    grass: '#8fce7a', grassDark: '#7cc168', dryRate: 0.3, rainChance: 0.35,
    stars: 'Radish · Lettuce · Snow Pea',
  },
  {
    id: 'summer', name: 'Summer', accent: '#e9a13b', sky: '#fff3cf',
    grass: '#79bd5e', grassDark: '#67a94f', dryRate: 0.45, rainChance: 0.15,
    stars: 'Tomato · Sunflower',
  },
  {
    id: 'autumn', name: 'Autumn', accent: '#c96f2e', sky: '#fdeeda',
    grass: '#a9b45e', grassDark: '#97a24e', dryRate: 0.3, rainChance: 0.3,
    stars: 'Pumpkin · Radish',
  },
  {
    id: 'winter', name: 'Winter', accent: '#5b8fc4', sky: '#e8f1fb',
    grass: '#cfe0d8', grassDark: '#bcd2c6', dryRate: 0.2, rainChance: 0.2,
    stars: 'Snow Pea',
  },
];

// affinity: growth multiplier per season id. bestSeason sells at a 50% demand bonus.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', seedCost: 3, basePrice: 5, growDays: 2, yieldQty: 3,
    bestSeason: 'spring', leaf: '#3e9e4f', fruit: '#e5484d',
    affinity: { spring: 1.4, summer: 0.9, autumn: 1.2, winter: 0.4 },
    blurb: 'Fast and cheerful. Ready in 2 days.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', seedCost: 4, basePrice: 7, growDays: 3, yieldQty: 2,
    bestSeason: 'spring', leaf: '#57b24a', fruit: '#a8e063',
    affinity: { spring: 1.4, summer: 0.8, autumn: 1.0, winter: 0.5 },
    blurb: 'Crisp spring rosettes in 3 days.',
  },
  snowpea: {
    id: 'snowpea', name: 'Snow Pea', seedCost: 5, basePrice: 8, growDays: 3, yieldQty: 4,
    bestSeason: 'winter', leaf: '#2f9e6e', fruit: '#7ed491',
    affinity: { spring: 1.2, summer: 0.6, autumn: 1.0, winter: 1.5 },
    blurb: 'The winter hardy one. Loves the cold.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', seedCost: 6, basePrice: 11, growDays: 4, yieldQty: 3,
    bestSeason: 'summer', leaf: '#2e8b3a', fruit: '#e23b2e',
    affinity: { spring: 1.0, summer: 1.5, autumn: 0.8, winter: 0.3 },
    blurb: 'Summer sun turns into red gold.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', seedCost: 7, basePrice: 13, growDays: 5, yieldQty: 2,
    bestSeason: 'summer', leaf: '#3f9142', fruit: '#f7b731',
    affinity: { spring: 1.0, summer: 1.5, autumn: 0.7, winter: 0.2 },
    blurb: 'Tall, slow, and worth the wait.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', seedCost: 9, basePrice: 22, growDays: 6, yieldQty: 1,
    bestSeason: 'autumn', leaf: '#4a9e3f', fruit: '#f08c1e',
    affinity: { spring: 0.8, summer: 1.1, autumn: 1.5, winter: 0.3 },
    blurb: 'Plant in summer, harvest the autumn prize.',
  },
};

export const CROP_IDS = Object.keys(CROPS);

export function seasonIndexOfDay(day) {
  return Math.floor(((day - 1) % DAYS_PER_YEAR) / DAYS_PER_SEASON);
}

export function seasonOfDay(day) {
  return SEASONS[seasonIndexOfDay(day)];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Growth stages the renderer draws: 0 seed, 1 sprout, 2 young, 3 mature.
export function stageOfGrowth(growth) {
  if (growth >= 1) return 3;
  if (growth >= 0.55) return 2;
  if (growth >= 0.2) return 1;
  return 0;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Mature'];

// Coins one harvested unit is worth: base price, seasonal demand, and a quality
// multiplier from the star rating earned by never letting the soil go dry.
export function unitPrice(crop, seasonId, stars) {
  const demand = seasonId === crop.bestSeason ? 1.5 : (crop.affinity[seasonId] >= 1 ? 1.15 : 1);
  const quality = 0.75 + 0.25 * stars;
  return Math.max(1, Math.round(crop.basePrice * demand * quality));
}

export function starsForMissedDays(missedWaterDays) {
  if (missedWaterDays <= 0) return 3;
  if (missedWaterDays <= 2) return 2;
  return 1;
}

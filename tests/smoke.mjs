// Headless logic smoke test for Seasons in Bloom (Node 22, no dependencies).
// Drives the pure garden rules through a full plant → water → grow → harvest
// → sell loop, a market order, wilting, and a season change.
// Run: node tests/smoke.mjs

import { CROPS, seasonOfDay, stageOfGrowth } from '../game/src/crops.js';
import {
  applyCompost, buySeed, createGarden, deliverOrder, endDay, harvestPlot,
  plantSeed, refillCan, sellAll, waterPlot,
} from '../game/src/garden.js';

let failures = 0;
function check(label, condition) {
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}`);
  if (!condition) failures += 1;
}

const state = createGarden(42);
check('starts on Spring day 1', state.day === 1 && seasonOfDay(state.day).id === 'spring');
check('starts with coins and seeds', state.coins === 60 && state.seeds.radish === 4);
check('starter row is sprouting', state.plots.some((p) => p.crop && stageOfGrowth(p.growth) === 1));

// Plant a radish in an empty plot and water it daily until mature.
state.selectedCrop = 'radish';
check('planting spends a seed', plantSeed(state, 10) === true && state.seeds.radish === 3);
check('planting an occupied plot is refused', plantSeed(state, 10) === false);
let days = 0;
while (stageOfGrowth(state.plots[10].growth) < 3 && days < 8) {
  waterPlot(state, 10);
  endDay(state);
  days += 1;
}
check(`radish matures with daily watering (${days} days)`, stageOfGrowth(state.plots[10].growth) === 3);
check('watering can drains and refills', state.can < state.canMax && (refillCan(state), state.can === state.canMax));

// Harvest: perfect watering earns three stars and basket value.
const before = state.basket.radish.qty;
const result = harvestPlot(state, 10);
check('harvest yields radishes at three stars', result?.qty === CROPS.radish.yieldQty && result?.stars === 3);
check('basket holds the harvest', state.basket.radish.qty === before + CROPS.radish.yieldQty);
check('harvest tires the soil', state.plots[10].fertility < 82);
check('compost restores soil for coins', applyCompost(state, 10) === true && state.plots[10].fertility === 100);

// Sell the basket for coins.
const coinsBefore = state.coins;
const sold = sellAll(state);
check('selling pays coins and empties the basket', sold > 0 && state.coins === coinsBefore + sold && state.basket.radish.qty === 0);

// Buy a seed, then starve a crop of water: growth stalls and stars drop.
check('buying a seed spends coins', buySeed(state, 'tomato') === true);
state.selectedCrop = 'tomato';
plantSeed(state, 11);
state.plots[11].moisture = 0;
endDay(state);
check('dry soil stalls growth and counts a missed watering', state.plots[11].growth <= 0.02 && state.plots[11].missedWater === 1);

// Market order: stock the basket and deliver.
state.basket[state.order.crop] = { qty: state.order.qty, value: 50 };
const orderCoins = state.coins;
const orderReward = state.order.reward;
check('delivering the order pays its reward', deliverOrder(state) === true && state.coins === orderCoins + orderReward);
check('a fresh order is posted after delivery', state.order && state.order.qty >= 2);

// Wilting: a mature crop left unharvested wilts.
state.plots[12].crop = 'lettuce';
state.plots[12].growth = 1;
state.plots[12].moisture = 1;
for (let i = 0; i < 5; i++) endDay(state);
check('mature crops wilt when left too long', state.plots[12].wilted === true);
check('harvesting a wilted crop clears it for nothing', harvestPlot(state, 12)?.wilted === true && state.plots[12].crop === null);

// Seasons advance: push through spring and confirm the calendar moves on.
while (seasonOfDay(state.day).id === 'spring' && state.day < 28) endDay(state);
check('the season advances past spring', seasonOfDay(state.day).id !== 'spring' && state.day >= 8);

// A full year ends in the festival.
while (!state.festival) endDay(state);
check('day 28 ends in the harvest festival', state.festival === true && state.day === 28);

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;

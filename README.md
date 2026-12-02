# gardening-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/locky504/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/locky504/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Seasons in Bloom: plant, water and harvest six crops across four seasons — soil moisture, seasonal demand, market orders and a year-end festival.

You tend 24 plots in four beds through a 28-day year. Every crop grows on its own schedule and loves one season: radishes sprint in spring, tomatoes and sunflowers pay off in summer, pumpkins are the autumn prize, and snow peas thrive in winter. Watered soil grows crops overnight and earns three-star harvests; dry soil stalls growth, tired soil needs rest or compost, and mature crops wilt if left waiting. Sell the basket when seasonal demand peaks, fill the market order for a premium, and chase a Master Gardener rating at the year-end Harvest Festival.

Played with keyboard and mouse: click a plot and the gardener walks there with the tool in hand — seed pouch, watering can, basket or compost bucket. WASD walks, Space works the nearest plot, 1–4 switch tools, N ends the day, E sells the basket.

## Run it

```sh
node serve.ts
# then open http://localhost:8080

# hand-in build (writes game/, screenshots/ and dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

# headless logic test:
node tests/smoke.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

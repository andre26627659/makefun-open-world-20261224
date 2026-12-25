# makefun-open-world-20261224

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/andre26627659/makefun-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/andre26627659/makefun-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Embermere Vale** — a complete open-world game in the browser: one dense lantern-lit valley with a clock-tower town, pinewood, windmill farm, ember ruins, crystal grotto, a river with a stone bridge and a mirror lake with a harbour and beacon. Cross it on foot, by ember scooter on the road loop, or under sail. Five linked festival quests pull you across every district, with a gold route on the minimap and full valley map, named villagers with dialogue, bramble-sprite combat, coins and ember shards to collect, synthesized music and sound, and a festival ending with free roam after. Static files, no network, keyboard + mouse.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Controls: WASD / arrows walk · Shift sprint · E talk / use · F ride scooter or sailboat · Space / click sword · M valley map · mouse wheel zoom · P pause · R return to the fountain.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`, one job per file: world generation, quest chain, villagers/sprites/vehicles, valley painter, HUD/minimap/full map, synthesized audio, game loop and screenshot staging)
- `screenshots/` — real renders of the game (cover first)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>

# kestrel-reach-makefun

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Rizkiakbar00010/kestrel-reach-makefun/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Rizkiakbar00010/kestrel-reach-makefun/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Fly the survey ship **Kestrel** across an uncharted star map: thrust and drift physics, fuel as the real decision, a scan pulse to reveal seven named worlds, docking to collect their cargo, and a log of every discovery. Chart all seven worlds of the Reach to complete the survey.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser and play with keyboard and mouse. No network, no build step.

## Play

- **W / ↑** thrust · **A / D** turn · **S / ↓** brake · **E** scan for new sites
- Fly slow near a site to dock and collect its cargo
- Refuel and repair at Haven Station; click the map to set a navigation beacon
- Asteroids hurt, solar flares burn, and running dry means a rescue tow — for a fee

## How it is built

Plain static files under `game/`: one canvas, ES modules, no library, no assets
beyond code. The simulation lives in `game/src/world.js`, the drawing in
`game/src/render.js`, tuning and the map in `game/src/config.js`. Sounds are
synthesized with the Web Audio API. Screenshots are staged by
`game/src/shots.js` (`?shot=cover|start|discovery|end&seed=7`) and are real
renders of the game's own code.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=mw7f5eck&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

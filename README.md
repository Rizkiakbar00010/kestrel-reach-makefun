# Kestrel Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game: fly the survey ship **Kestrel** across an uncharted
star map, scan for new worlds, dock to collect their cargo, and mind your fuel.
Chart all seven worlds of the Reach to complete the survey.

## Play

Serve `game/` with any static server — `node serve.ts`, then open
http://localhost:8080 — and play with keyboard and mouse in a desktop browser.
No network, no build step.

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

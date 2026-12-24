# AGENTS.md

Asteroids clone in plain HTML5 Canvas. The entire game is one classic script, `game.js`, loaded by `index.html`.

## No tooling

By design there is no `package.json`, build step, test suite, linter, or CI (see `README.md`: no frameworks, bundler, or dependencies). `npm install` / `npm test` / `npm run build` do not apply.

The only automated check is a syntax check:

```bash
node --check game.js
```

`node game.js` fails at runtime because the script needs the browser DOM (`document`, `window`).

## Running

Open `index.html` directly in a browser, or serve the folder:

```bash
npx serve .   # http://localhost:3000
```

`game.js` must stay a classic `<script>`. Switching to `type="module"`, `import`, or `fetch` breaks opening `index.html` from `file://`, because browsers block those on local files.

## Gotchas

- **Canvas size is defined twice and must match**: the `width`/`height` attributes on `<canvas>` in `index.html`, and `const W = 800; const H = 600;` in `game.js`. Edge wrapping (`wrap`) and HUD placement use `W`/`H`, so changing only one of them breaks the play area.
- **`README.md` features are all implemented**: the "estrella fugaz" asteroid is `ShootingStar` (a subclass of `Asteroid`), and the power-ups are "Velocidad" (`PowerUp`), "Disparo triple" (`TriplePowerUp`) and "Escudo" (`ShieldPowerUp`), the last two being subclasses of `PowerUp`. The other entities are `Bullet`, `Asteroid`, `Ship`, and `Particle`. Do not remove these mentions from the README.
- **Shooting stars share the `asteroids` list**: they hit bullets and the ship like any asteroid, but they do not block level completion (see the `every(... instanceof ShootingStar)` check in `update()`). Their spawn interval (`starInterval`) is rolled once per level in `resetStarTimer()`.
- **Spanish UI**: user-facing strings and code comments are in Spanish (`lang="es"`); identifiers are in English. Keep new UI text in Spanish.
- **Entity pattern**: each entity is a class with `update(dt)` / `draw()` and a `dead` flag. The entity lists are filtered in `update()` every frame, and all motion is scaled by `dt` (seconds, clamped to 0.05 in `loop`). New entity types should follow the same shape.
- **Skins are data, not entities**: `SKINS` (just above `Ship`) holds the ship silhouettes, and both `Ship.draw()` and `drawLifeIcon()` read `SKINS[skinIndex]`. `skinIndex` is persisted in `localStorage` (key `asteroids-skin`) inside `try/catch`, because storage can be unavailable on `file://`. Keep every skin's nose at x ≈ 20 and within the classic hull's envelope: `tryShoot()` hardcodes `NOSE = 21` and the collision `radius` (12) is shared by all skins.

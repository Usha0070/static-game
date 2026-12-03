# STATIC

A five-episode first-person horror game for the browser. Every radio in the valley is playing your voice.

**Play it: https://usha0070.github.io/static-game/** on a computer (keyboard and mouse, or a controller) or on a phone or tablet held sideways. Headphones recommended.

Built with [Three.js](https://threejs.org/) and [Vite](https://vitejs.dev/). All of the art and sound is generated in code: there are no image or audio files.

## Quick start

```sh
npm install
npm run dev          # http://localhost:5173, with hot reload
```

Open an episode directly with `?ep=1` to `?ep=5`.

The game needs a web server, because ES modules do not load from `file://`. To get a copy that opens straight from disk, run `npm run build:single`, which writes everything (code, CSS and fonts) into `dist-single/index.html`.

## Scripts

| Script                 | What it does                                                                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`          | Development server with hot reload                                                                                                                                                                     |
| `npm run build`        | Production build into `dist/`, which can be hosted on any static host                                                                                                                                  |
| `npm run build:single` | The whole game as one offline HTML file in `dist-single/`                                                                                                                                              |
| `npm run preview`      | Serves `dist/` locally                                                                                                                                                                                 |
| `npm run lint`         | ESLint                                                                                                                                                                                                 |
| `npm run format`       | Prettier                                                                                                                                                                                               |
| `npm test`             | Vitest unit tests: episode data and saved progress                                                                                                                                                     |
| `npm run smoke`        | Builds, then plays each episode for a few seconds in headless Edge or Chrome, plus one emulated-phone pass that checks the touch controls. Fails on any page error. Screenshots go to `test-results/`. |
| `npm run check`        | Lint, then tests, then the build                                                                                                                                                                       |

## How the code is organised

```
src/
  main.js            entry point: builds the episode, runs the frame loop
  core/              shared state (G, P), the current episode, settings, saved progress, helpers
  engine/            renderer, post-processing, lights, flashlight beam, particles, input, quality switch
  world/             terrain, forest, sky, weather, props, colliders, decals, trail posts
  actors/            player, enemies (types.js holds their stats and descriptions), figure, viewmodel
  audio/             synthesized sound (WebAudio): ambience, voices, effects
  story/             stage flow, objectives, cutscenes, interactables and tapes
  ui/                HUD, menu and settings, map, subtitles, tips
  episodes/
    data/epN.js      one episode's data: setting, layout, objectives, enemy waves, tapes and text
    epN.js           one episode's builder: its scenery and scripted events
docs/STORY.md        the story bible: timeline, characters, creature rules and writing rules
```

**One page load per episode.** `core/episode.js` reads `?ep=N` once, and every module builds against that episode's data (`LV`). Moving to the next episode reloads the page, so no scene teardown code is needed.

**Shared mutable state** lives on `G` (game state) and `P` (the player) in `core/state.js`. Other modules export constants and functions only.

**Episode hooks.** Each `episodes/epN.js` default-exports `build()`. It adds the episode's scenery and returns hooks the engine calls:

| Hook                        | Called                                |
| --------------------------- | ------------------------------------- |
| `intro()`                   | when the player presses Tune in       |
| `onStage(n)`                | when the objective changes            |
| `tick(dt)`                  | every frame during play               |
| `fx(dt)`                    | every frame, menu included            |
| `hold`                      | the hold-E action (verb, line, done)  |
| `map`, `mapUnder`, `mapDyn` | to draw the episode on the survey map |
| `gust()`, `stat()`, `hum()` | weather, static and hum levels        |

### Adding an episode

1. Add `src/episodes/data/ep6.js`. Copy an existing one and keep the same fields.
2. Add `src/episodes/ep6.js` with a `build()` that returns at least `intro` and `hold`.
3. Register both, in `core/episode.js` and `episodes/index.js`.
4. Run `npm test`. It checks the objectives, tapes, enemy types and menu entries.
5. Update `docs/STORY.md`.

## Phones and tablets

Phones and tablets are detected with the `(pointer: coarse)` media query. On them, `src/engine/touch.js` adds on-screen controls:

- **Move:** a floating stick under the left thumb. Push it past the rim to sprint.
- **Look:** drag on the right side. The FIRE button turns the camera too while it's held.
- **Buttons:** Aim, Jump, Crouch, Use (hold for the long objectives), Reload, Swap, Light, Map and Pause.

All instruction text switches to the button names. Graphics start on Low. On Android, the game goes full screen and locks to landscape. On iPhone, a "turn sideways" screen covers the game while the phone is upright.

## Saved data

Two localStorage keys hold the saved data. Both are checked and cleaned when read, so hand-edited values cannot break the game:

- `static-settings`: sensitivity, field of view, invert, graphics, volume, reduced effects.
- `static-progress`: finished episodes, best times, and the tapes found per episode.

## Accessibility

- Subtitles for all dialogue.
- A **Reduce screen shake and static** setting.
- Invertible look and adjustable sensitivity and field of view.
- A Low graphics mode.
- Full controller support.
- Keyboard-focusable menus.

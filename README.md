# SkingKong

A 2D pixel-art platformer that runs in the browser, on desktop and mobile. You play a skiing gorilla through seven snowy worlds.

**[Play the game](https://skingkong.estp-ski.workers.dev)** (in French, no account needed)

![World 1, sunrise over the ski resort](docs/screenshots/world1.png)

| Boss fight: the Ice Dragon | World 4: night and lasers |
|---|---|
| ![Ice Dragon boss](docs/screenshots/boss.png) | ![Night level](docs/screenshots/world4.png) |

## Why it exists

The game was made for the 2027 ski-trip student team at ESTP Cachan. It had to run in any browser, phones included, with nothing to install.

## What is in it

- 42 levels and 7 boss fights, plus a daily level, an endless run, a horde mode and a level editor
- Keyboard, gamepad and touch controls, with remappable keys and an assisted mode
- Optional accounts, cloud saves and leaderboards; without a server, everything works locally
- Installable as a web app

## How it works

There is no game engine and no runtime dependency: plain JavaScript modules and Canvas 2D, built with Vite.

| Folder | Role |
|---|---|
| `src/engine` | Input, camera, particles, lighting, audio |
| `src/game` | Player physics, enemies, bosses, menus, rendering |
| `src/modes` | Level generator, editor, ghosts, bonus modes |
| `src/online` | Accounts, save merging, leaderboards (Supabase) |
| `tools/levels` | Python scripts that build and validate the levels |
| `supabase` | Database schema and access rules |

Some choices worth a look:

- **Frame-rate independent physics.** Movement is computed in sub-steps of at most 1/240 s, so a jump has the same height at 30 or 240 fps.
- **Save merging.** When two devices sync, the best records are kept and unlocked items are combined (`src/online/merge.js`).
- **Score checks on the server.** The database rejects implausible times and limits how often scores can be sent.

## Run it

Requires Node.js 18 or later.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 688 checks on physics, levels, saves and online rules
npm run build
```

To enable the online features, copy `.env.example` to `.env` and fill in a Supabase project.

More detail, in French: [development notes](docs/DEVELOPMENT.fr.md) and [changelog](CHANGELOG.md).

## Credits and rights

Music: royalty-free tracks from [Pixabay](https://pixabay.com/music/).

This repository is a public snapshot of the project. The code is here to be read; all rights reserved.

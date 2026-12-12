# Inventário de Gavetas Infinitas 2000

A small Windows desktop app for keeping track of electronics parts (ESP32s, Arduinos, potentiometers, tools…) stored in plastic drawer units. It is styled in the Frutiger Aero look: sky, grass, bubbles, glossy gel buttons and glass panels. The interface is in Portuguese (PT-BR).

![Original mockup](example.png)

## Features

- **Drawer units drawn as glossy stacks.** Click a drawer to open it. Add, rename and remove units ("gaveteiros") and drawers ("gavetas").
- **Items** have a name, a quantity and an optional note or link. Use the quick **−/+** buttons to change the quantity. An item at 0 stays in the list, faded, so you know to restock.
- **Photos.** Each drawer can have a photo, and so can each item. Click an item's thumbnail to see it large.
- **Search** across item names and notes. Matching drawers glow on the overview, and each result shows where the item is (e.g. "Gaveteiro 2 › Gaveta 3").
- **Totals across drawers.** The "Todos os itens" list adds up the same item stored in different drawers. Names match ignoring case, accents and spaces, so "ESP 32" and "esp32" count as one item.
- **Portable.** It runs as one `.exe` with nothing to install, and keeps its data beside the `.exe`.

## Download and run

1. Download `Inventario-Gavetas-Infinitas-<version>.exe` from the [latest release](https://github.com/bwz-kk/shelder-inventory/releases/latest).
2. Put it in a folder of its own (a USB stick works).
3. Double-click it. The first launch takes a few seconds while the portable app unpacks itself.

It needs Windows 10 or 11, 64-bit. The `.exe` is not code-signed, so Windows SmartScreen may warn the first time: choose "More info → Run anyway".

## Where your data lives

The app creates a `gavetas-dados/` folder next to the `.exe`:

```
gavetas-dados/
├── data.json      all units, drawers and items
└── fotos/         copies of the photos you picked
```

- **Backup:** copy the `.exe` together with the `gavetas-dados/` folder. To move the app to another PC, copy both.
- Every change is saved immediately. The app writes a temporary file and then renames it, so a crash never leaves a half-written `data.json`.
- If `data.json` cannot be read, the app keeps it as `data.corrompido-<timestamp>.json` and starts fresh. It never overwrites the unreadable file.
- Photos no longer used by any drawer, item or project are deleted automatically. A photo is never deleted within its first minute. While a `data.corrompido-*.json` file is in the folder, no photo is deleted; remove that file once you no longer need it.
- If `data.json` was written by a newer version of the app, the app shows an error and changes nothing.
- **Do not open an upgraded `gavetas-dados/` folder with v0.2.1 or older.** Those versions treat the new format as unreadable and delete every photo.
- **Upgrading:** the first launch converts an older `data.json` to the version 4 format and keeps the original as `data.v1-backup.json` (from v0.1.x), `data.v2-backup.json` (from v0.2.0 or v0.2.1) or `data.v3-backup.json` (from a version 3 file).

## Building from source

You need Node.js 26 and npm.

```bash
npm ci
npm run dev        # run the app with hot reload
npm test           # unit tests (node:test)
npm run typecheck  # TypeScript check
npm run dist       # build the portable Windows .exe into dist/
```

To build the Windows `.exe` on Linux, `npm run dist` needs [Wine](https://www.winehq.org/), e.g. `sudo pacman -S wine`. You can then test the result with `wine dist/Inventario-Gavetas-Infinitas-<version>.exe`.

Releases are built by GitHub Actions on a Windows runner whenever a `v*` tag is pushed. See [`.github/workflows/build.yml`](.github/workflows/build.yml).

## Tech stack

- Electron 45, with a sandboxed renderer, context isolation and no Node in the renderer
- React 19, TypeScript, Vite through electron-vite
- electron-builder for the portable `.exe`
- Plain CSS for the Aero look. No UI framework.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

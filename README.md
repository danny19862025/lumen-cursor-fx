<div align="center">

<img src="assets/icon.png" width="96" alt="Lumen Cursor FX icon">

# Lumen Cursor FX

**Make every click feel alive.**
System-wide cursor effects for Windows: click bursts, glowing trails, ambient particles, little companions, a spotlight and a magnifier, drawn over every app.

[**Website & Live Demo**](https://danny19862025.github.io/lumen-cursor-fx/) · [**Download for Windows**](https://github.com/danny19862025/lumen-cursor-fx/releases/latest) · [Watch the demo (MP4)](docs/demo.mp4) · [Buy me a coffee ☕](https://buymeacoffee.com/danny1986)

<img src="docs/demo.gif" width="100%" alt="Lumen Cursor FX demo: switching looks while click effects and trails play">

</div>

## Features

| | |
|---|---|
| **9 one-click looks** | Aurora, Galaxy, Neon Arcade, Sakura, Winter, Enchanted, Minimal Pro, Streamer, Chaos, plus *Surprise me* |
| **Click effects** | Ripple, Firework, Confetti, Lightning, Ink splash, Hearts, Comic (POW! WOW!), Sparkle, Shockwave, Black hole, Ring, Random. Separate left and right click styles |
| **Trails** | Ribbon, Neon, Comet, Stardust, Drift, Smoke, Ghost, with width, linger and density controls |
| **Ambient** | Snowfall, Sakura, Fireflies, Stardust, Bubbles. Your cursor and clicks push them around |
| **Companions** | A friendly wisp or a firefly swarm that follows your cursor and reacts to clicks |
| **Focus tools** | Spotlight, cursor halo, click rings while a button is held, full-screen crosshair. Great for demos and streaming |
| **Magnifier** | Lens, fisheye Bubble, or Pixel loupe with a color picker |
| **Hotkeys** | Work from any app and can be remapped |
| **Lightweight** | Runs on the GPU with a frame-rate cap and particle budget. Clicks always pass through to your apps |

## Screenshots

<table>
<tr>
<td><img src="docs/home.png" alt="Home: pick a look"></td>
<td><img src="docs/clicks.png" alt="Click effects"></td>
</tr>
<tr>
<td><img src="docs/trails.png" alt="Trails"></td>
<td><img src="docs/ambient.png" alt="Ambient snowfall with a wisp companion"></td>
</tr>
<tr>
<td><img src="docs/focus.png" alt="Focus: spotlight, halo and click rings"></td>
<td><img src="docs/about.png" alt="About"></td>
</tr>
</table>

## Install

1. Grab the latest build from [Releases](https://github.com/danny19862025/lumen-cursor-fx/releases/latest):
   - `Lumen-Cursor-FX-Setup-x.y.z.exe`: installer with Start-menu and desktop shortcuts
   - `Lumen-Cursor-FX-x.y.z-portable.exe`: runs without installing
2. Windows SmartScreen may warn because the app isn't code-signed. Click **More info → Run anyway**.
3. Lumen lives in the system tray. Closing the window keeps the effects running; quit from the tray icon.

Use **About → Check for updates** to see if a newer release is out.

## Hotkeys

| Shortcut | Action |
|---|---|
| `Ctrl+Alt+E` | Effects on / off |
| `Ctrl+Alt+S` | Spotlight |
| `Ctrl+Alt+M` | Magnifier |
| `Ctrl+Alt+D` | Play demo |
| `Ctrl+Alt+R` | Surprise me (random look) |

## Build from source

Requires Node.js 20+ on Windows.

```powershell
git clone https://github.com/danny19862025/lumen-cursor-fx.git
cd lumen-cursor-fx
npm install
npm start          # run the app
npm run dist       # build the installer + portable .exe into dist/
npm run capture    # re-record docs/ screenshots and the demo clip (needs ffmpeg)
```

### How it works

- **Overlay:** one transparent, always-on-top, click-through window per monitor ([`overlay/overlay.js`](overlay/overlay.js)) draws everything on a canvas.
- **Input:** cursor position comes from Electron's `screen` API. Clicks come from a global mouse hook ([`uiohook-napi`](https://github.com/SnosMe/uiohook-napi)).
- **Settings:** the window in [`settings/`](settings/) saves to `%APPDATA%\lumen-cursor-fx\settings.json` and updates the overlay live.

## Known limitations

- Games running in exclusive fullscreen draw over the overlay. Borderless-windowed games work.
- While the magnifier is open, the overlay hides itself from screen capture so the lens doesn't magnify its own effects.

## Credits

Created by **Danny Rudd**. Also check out [ArchEasy](https://github.com/danny19862025/ArchEasy), a software browser for Arch Linux.

If you enjoy Lumen, you can [buy me a coffee ☕](https://buymeacoffee.com/danny1986).

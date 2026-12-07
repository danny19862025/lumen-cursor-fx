<div align="center">

<img src="assets/icon.png" width="96" alt="Lumen Cursor FX icon">

# Lumen Cursor FX

**Make every click feel alive.**
System-wide cursor effects for **Windows and Linux**: click bursts, glowing trails, ambient particles, little companions, a spotlight and a magnifier, drawn over every app.

[**Website & Live Demo**](https://danny19862025.github.io/lumen-cursor-fx/) · [**Download for Windows**](https://github.com/danny19862025/lumen-cursor-fx/releases/latest) · [**Download for Linux**](#linux) · [Watch the demo (MP4)](docs/demo.mp4) · [Buy me a coffee ☕](https://buymeacoffee.com/danny1986)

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
| **Hotkeys** | Work from any app and can be remapped (on KDE Plasma, through System Settings) |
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

Pick your system: [Windows](#windows) · [Linux](#linux)

### Windows

1. Open the [latest release](https://github.com/danny19862025/lumen-cursor-fx/releases/latest) and download one of these:
   - `Lumen-Cursor-FX-Setup-x.y.z.exe`: installer with Start-menu and desktop shortcuts
   - `Lumen-Cursor-FX-x.y.z-portable.exe`: runs without installing
2. Run it. Windows SmartScreen may warn because the app isn't code-signed. Click **More info → Run anyway**.
3. Lumen lives in the system tray. Closing the window keeps the effects running; quit from the tray icon.

Use **About → Check for updates** to see if a newer release is out.

### Linux

#### Which desktops work?

| Session | Effects & trails | Click effects | Hotkeys | Magnifier |
|---|---|---|---|---|
| **KDE Plasma 6, Wayland** (recommended) | ✅ | ✅ everywhere | ✅ via KWin | ✅ KDE's built-in lens |
| **KDE Plasma, X11** | ✅ | ✅ everywhere | ✅ | ✅ KDE's built-in lens |
| **Any other X11 session** (Xfce, Cinnamon, MATE, i3…) | ✅ | ✅ everywhere | ✅ | Use your desktop's zoom |
| **GNOME / other Wayland** | ✅ over X11 apps only | ⚠️ only on X11 apps | ⚠️ only while an X11 app is focused | Use your desktop's zoom |

Wayland doesn't let normal apps see the mouse outside their own windows. On KDE Plasma, Lumen gets around this with a small KWin effect (more in [How it works on Linux](#how-it-works-on-linux)). Other Wayland desktops don't have an equivalent yet, so if you're on GNOME, pick **GNOME on Xorg** at the login screen for the full experience.

Requirements: a 64-bit (x86_64) PC, a compositing desktop (every modern desktop is), and for the AppImage, FUSE 2 (`fuse2` on Arch, `libfuse2` / `libfuse2t64` on Debian and Ubuntu).

#### Option A: AppImage (quickest)

1. Download `Lumen-Cursor-FX-x.y.z-x86_64.AppImage` from the [latest release](https://github.com/danny19862025/lumen-cursor-fx/releases/latest).
2. Make it executable. Either right-click it → **Properties → Permissions → Is executable**, or in a terminal:
   ```bash
   chmod +x ~/Downloads/Lumen-Cursor-FX-*-x86_64.AppImage
   ```
3. Double-click it, or run it from a terminal:
   ```bash
   ~/Downloads/Lumen-Cursor-FX-*-x86_64.AppImage
   ```
4. The settings window opens and Lumen's icon appears in the system tray. Click anywhere to see the effects.

If it doesn't start, see [Troubleshooting](#troubleshooting-on-linux).

#### Option B: install with the tar.gz (adds a menu entry)

1. Download `Lumen-Cursor-FX-x.y.z-linux-x64.tar.gz` from the [latest release](https://github.com/danny19862025/lumen-cursor-fx/releases/latest).
2. Extract it and run the installer. No root or `sudo` is needed; everything goes into your home folder:
   ```bash
   cd ~/Downloads
   tar -xzf Lumen-Cursor-FX-*-linux-x64.tar.gz
   cd Lumen-Cursor-FX-*-linux-x64
   ./install.sh               # or: ./install.sh --autostart  (start Lumen when you log in)
   ```
3. Open **Lumen Cursor FX** from your app menu, or run `lumen-cursor-fx` in a terminal.

The installer puts the app in `~/.local/share/lumen-cursor-fx/app`, a launcher in `~/.local/bin/lumen-cursor-fx`, and a menu entry in `~/.local/share/applications`. Running it again updates an existing install.

To remove it:
```bash
~/.local/share/lumen-cursor-fx/app/uninstall.sh           # keeps your settings
~/.local/share/lumen-cursor-fx/app/uninstall.sh --purge   # also deletes your settings
```

#### First run on KDE Plasma

- Nothing to configure. When Lumen starts, it installs its KWin effect to `~/.local/share/kwin/effects/lumencursorbridge` and loads it. It unloads the effect again when you quit.
- **Hotkeys** are registered with KWin, so they work in every app, including Wayland ones. To change them, open **System Settings → Keyboard → Shortcuts → KWin** and search for **Lumen**.
- **Magnifier:** turn it on in Lumen's **Magnifier** page, then press `Ctrl+Alt+M`. Lumen opens KDE's built-in magnifier, and `Meta + =` / `Meta + -` zoom in and out. Lens size is under **System Settings → Window Management → Desktop Effects → Magnifier**.

#### Start Lumen when you log in

- tar.gz install: run `./install.sh --autostart`, or delete `~/.config/autostart/lumen-cursor-fx.desktop` to stop it.
- AppImage on KDE: **System Settings → Autostart → Add… → Add Application** and pick the AppImage.
- AppImage elsewhere: add the AppImage path to your desktop's "Startup Applications" list.

#### Troubleshooting on Linux

- **The AppImage won't start / "dlopen(): error loading libfuse.so.2":** install FUSE 2 (`sudo pacman -S fuse2`, or `sudo apt install libfuse2t64` on Ubuntu 24.04+, `libfuse2` on older releases). Or skip FUSE with `./Lumen-Cursor-FX-*.AppImage --appimage-extract-and-run`.
- **"The SUID sandbox helper binary was found, but is not configured correctly"** (some Ubuntu setups): start it with `--no-sandbox` (for the tar.gz install, edit the `Exec=` line in `~/.local/share/applications/lumen-cursor-fx.desktop` the same way).
- **Effects show but clicks don't on KDE:** check that Lumen's effect is loaded:
  ```bash
  qdbus6 org.kde.KWin /Effects org.kde.kwin.Effects.isEffectLoaded lumencursorbridge
  ```
  If it prints `false`, quit Lumen from the tray and start it again. You need Plasma 6.
- **The Lumen window or a tiny window appears in the taskbar:** quit and restart Lumen. It loads a KWin script that hides its helper windows, and that can fail if KWin scripting is turned off.
- **See what's going on:** run it from a terminal with `LUMEN_DEBUG=1` to print what the KWin bridge receives.
- **Remove all traces after using the AppImage:** delete `~/.config/Lumen Cursor FX`, `~/.local/share/lumen-cursor-fx` and `~/.local/share/kwin/effects/lumencursorbridge`.

## Hotkeys

These work on Windows and Linux. On KDE Plasma, change them in System Settings → Keyboard → Shortcuts → KWin.

| Shortcut | Action |
|---|---|
| `Ctrl+Alt+E` | Effects on / off |
| `Ctrl+Alt+S` | Spotlight |
| `Ctrl+Alt+M` | Magnifier |
| `Ctrl+Alt+D` | Play demo |
| `Ctrl+Alt+R` | Surprise me (random look) |

## Build from source

Requires Node.js 20+.

**Windows**

```powershell
git clone https://github.com/danny19862025/lumen-cursor-fx.git
cd lumen-cursor-fx
npm install
npm start          # run the app
npm run dist       # build the installer + portable .exe into dist/
npm run capture    # re-record docs/ screenshots and the demo clip (needs ffmpeg)
```

**Linux**

```bash
git clone https://github.com/danny19862025/lumen-cursor-fx.git
cd lumen-cursor-fx
npm install
npm start               # run the app (restarts itself under XWayland on Wayland)
npm run dist:linux      # build the AppImage + tar.gz into dist/
```

If `npm start` complains that Electron failed to install, run `node node_modules/electron/install.js` once. Newer npm versions skip install scripts unless you approve them.

### How it works

- **Overlay:** one transparent, always-on-top, click-through window per monitor ([`overlay/overlay.js`](overlay/overlay.js)) draws everything on a canvas.
- **Input:** cursor position comes from Electron's `screen` API. Clicks come from a global mouse hook ([`uiohook-napi`](https://github.com/SnosMe/uiohook-napi)).
- **Settings:** the window in [`settings/`](settings/) saves to `%APPDATA%\Lumen Cursor FX\settings.json` (Linux: `~/.config/Lumen Cursor FX/settings.json`) and updates the overlay live.

### How it works on Linux

- **XWayland:** on Wayland sessions Lumen runs as an X11 app (the launcher adds `--ozone-platform=x11`), because native Wayland apps can't keep a window on top of everything or make it click-through.
- **KWin bridge** ([`linux/`](linux/)): Wayland hides the global pointer from apps, but KWin effects can see it. Lumen installs a tiny JavaScript effect ([`linux/kwin-effect`](linux/kwin-effect/contents/code/main.js)) that watches the pointer, mouse buttons and Lumen's hotkeys. Effects can't talk D-Bus, so it reports by moving two 1×1 and 2×2 offscreen windows that Lumen owns: the position of one encodes the cursor, the other encodes button and hotkey events. It also paints the overlays above panels and fullscreen apps.
- **Window rules** ([`linux/kwin-script`](linux/kwin-script/main.js)): a KWin script keeps the overlay and helper windows out of the taskbar and Alt+Tab and keeps the overlays on top.
- **X11 sessions** use the same global mouse hook and shortcuts as Windows.

## Known limitations

- Games running in exclusive fullscreen draw over the overlay. Borderless-windowed games work.
- While the magnifier is open, the overlay hides itself from screen capture so the lens doesn't magnify its own effects. Linux has no way to hide a window from capture, so there Lumen uses KDE's built-in magnifier instead.
- Linux: the mouse wheel isn't reported on KDE Wayland, and GNOME's Wayland session only reports clicks on X11 apps (see the [support table](#which-desktops-work)).
- Linux: only x86_64 builds are published.

## Credits

Created by **Danny Rudd**. Also check out [ArchEasy](https://github.com/danny19862025/ArchEasy), a software browser for Arch Linux.

If you enjoy Lumen, you can [buy me a coffee ☕](https://buymeacoffee.com/danny1986).

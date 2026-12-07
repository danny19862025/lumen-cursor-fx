#!/usr/bin/env bash
# Installs Lumen Cursor FX for the current user (no root needed).
#   ./install.sh              install to ~/.local/share/lumen-cursor-fx and add a menu entry
#   ./install.sh --autostart  also start Lumen when you log in
set -euo pipefail
SRC=$(cd "$(dirname "$0")" && pwd)
DATA=${XDG_DATA_HOME:-$HOME/.local/share}
DEST=$DATA/lumen-cursor-fx/app
BIN=$HOME/.local/bin
AUTOSTART=0
for a in "$@"; do
  case $a in
    --autostart) AUTOSTART=1 ;;
    -h|--help) sed -n 2,4p "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown option: $a" >&2; exit 1 ;;
  esac
done

if [ ! -x "$SRC/lumen-cursor-fx" ]; then
  echo "Run this from the extracted Lumen-Cursor-FX folder." >&2; exit 1
fi

pkill -x lumen-cursor-fx 2>/dev/null && sleep 1 || true
echo "Installing to $DEST"
rm -rf "$DEST"
mkdir -p "$DEST" "$BIN" "$DATA/applications" "$DATA/icons/hicolor/256x256/apps"
cp -a "$SRC/." "$DEST/"
ln -sf "$DEST/lumen-cursor-fx" "$BIN/lumen-cursor-fx"
cp "$SRC/lumen-cursor-fx.png" "$DATA/icons/hicolor/256x256/apps/lumen-cursor-fx.png"

DESKTOP="[Desktop Entry]
Type=Application
Name=Lumen Cursor FX
Comment=Click bursts, trails, particles and a spotlight over every app
Exec=$DEST/lumen-cursor-fx %U
Icon=lumen-cursor-fx
Categories=Utility;
Keywords=cursor;mouse;effects;click;trail;spotlight;
StartupWMClass=lumen-cursor-fx
Terminal=false"
printf '%s\n' "$DESKTOP" > "$DATA/applications/lumen-cursor-fx.desktop"

if [ "$AUTOSTART" = 1 ]; then
  mkdir -p "${XDG_CONFIG_HOME:-$HOME/.config}/autostart"
  printf '%s\n' "$DESKTOP" > "${XDG_CONFIG_HOME:-$HOME/.config}/autostart/lumen-cursor-fx.desktop"
  echo "Lumen will start when you log in."
fi
command -v update-desktop-database >/dev/null && update-desktop-database "$DATA/applications" 2>/dev/null || true
command -v gtk-update-icon-cache >/dev/null && gtk-update-icon-cache -q "$DATA/icons/hicolor" 2>/dev/null || true

echo "Done. Start \"Lumen Cursor FX\" from your app menu, or run: lumen-cursor-fx"

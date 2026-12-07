#!/usr/bin/env bash
# Removes Lumen Cursor FX installed by install.sh. Pass --purge to also delete your settings.
set -u
DATA=${XDG_DATA_HOME:-$HOME/.local/share}
CONF=${XDG_CONFIG_HOME:-$HOME/.config}
pkill -x lumen-cursor-fx 2>/dev/null && sleep 1
rm -rf "$DATA/lumen-cursor-fx" "$DATA/kwin/effects/lumencursorbridge"
rm -f "$HOME/.local/bin/lumen-cursor-fx" "$DATA/applications/lumen-cursor-fx.desktop" \
      "$DATA/icons/hicolor/256x256/apps/lumen-cursor-fx.png" "$CONF/autostart/lumen-cursor-fx.desktop"
[ "${1:-}" = "--purge" ] && rm -rf "$CONF/Lumen Cursor FX"
echo "Lumen Cursor FX removed."

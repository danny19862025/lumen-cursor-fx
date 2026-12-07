// Linux: wrap the Electron binary in a launcher script that starts Lumen under
// XWayland on Wayland sessions (see linux/bridge.js for why). Works for both the
// AppImage (AppRun execs the launcher) and the tar.gz.
const fs = require('fs');
const path = require('path');

exports.default = async function afterPack(ctx) {
  if (ctx.electronPlatformName !== 'linux') return;
  const name = ctx.packager.executableName;
  const dir = ctx.appOutDir;
  const bin = path.join(dir, name);
  fs.renameSync(bin, `${bin}.bin`);
  fs.writeFileSync(bin, `#!/bin/sh
# Lumen Cursor FX launcher: Wayland sessions run through XWayland so the
# overlay can stay on top and let clicks pass through.
HERE=$(dirname "$(readlink -f "$0")")
if [ -n "$WAYLAND_DISPLAY" ] || [ "$XDG_SESSION_TYPE" = wayland ]; then
  exec "$HERE/${name}.bin" --ozone-platform=x11 "$@"
fi
exec "$HERE/${name}.bin" "$@"
`, { mode: 0o755 });
};

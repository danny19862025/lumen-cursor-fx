// Shared defaults + looks. Loaded by main (CommonJS) and settings page (<script>).
(function (root) {
  const DEFAULTS = {
    enabled: true,
    look: 'aurora',
    palette: ['#7b5cff', '#4fc3ff', '#36e0ff', '#c86bff'],
    clicks: { enabled: true, left: 'ripple', right: 'firework', size: 1, intensity: 1, colorMode: 'palette', solid: '#4fc3ff' },
    trails: { enabled: true, style: 'ribbon', width: 14, linger: 0.7, density: 1, colorMode: 'palette', solid: '#4fc3ff', interactive: true },
    ambient: { style: 'off', amount: 1, wind: 0.15, push: 1, colorMode: 'palette', solid: '#ffffff', companion: 'none' },
    focus: { spotlight: false, radius: 190, darkness: 0.6, halo: false, haloColor: '#ffd84d', clickRings: false, crosshair: false },
    magnifier: { enabled: false, style: 'lens', zoom: 2.2, size: 340, mode: 'toggle' },
    hotkeys: { toggle: 'Ctrl+Alt+E', spotlight: 'Ctrl+Alt+S', magnifier: 'Ctrl+Alt+M', demo: 'Ctrl+Alt+D', surprise: 'Ctrl+Alt+R' },
    performance: { fpsCap: 0, maxParticles: 5000, glow: true },
  };

  const LOOKS = {
    aurora: {
      name: 'Aurora', desc: 'The signature look — glowing ripples and a silky gradient ribbon.',
      gradient: ['#7b5cff', '#4fc3ff'],
      settings: { palette: ['#7b5cff', '#4fc3ff', '#36e0ff', '#c86bff'], clicks: { left: 'ripple', right: 'shockwave' }, trails: { style: 'ribbon', width: 14 }, ambient: { style: 'off' } },
    },
    galaxy: {
      name: 'Galaxy', desc: 'Stardust trails, fireworks, and a right-click black hole that swallows everything.',
      gradient: ['#a24bff', '#3fa9ff'],
      settings: { palette: ['#b07bff', '#5ab8ff', '#ffffff', '#ff7bd5'], clicks: { left: 'firework', right: 'blackhole' }, trails: { style: 'stardust', density: 1.4 }, ambient: { style: 'stardust', amount: 0.8 } },
    },
    arcade: {
      name: 'Neon Arcade', desc: 'Light-painting trails, lightning, and comic-book POW! bursts.',
      gradient: ['#12ff8a', '#ff2bd6'],
      settings: { palette: ['#12ff8a', '#00e5ff', '#ff2bd6', '#ffe600'], clicks: { left: 'comic', right: 'lightning' }, trails: { style: 'neon', width: 8, linger: 1.4 }, ambient: { style: 'off' } },
    },
    sakura: {
      name: 'Sakura', desc: 'Drifting petals you can sweep aside, with hearts on every click.',
      gradient: ['#f6b6d9', '#ffe0a3'],
      settings: { palette: ['#ffb7d5', '#ff8fc0', '#ffe0ef', '#ffd3a3'], clicks: { left: 'hearts', right: 'confetti' }, trails: { style: 'drift', density: 0.8 }, ambient: { style: 'sakura', amount: 1, wind: 0.25 } },
    },
    winter: {
      name: 'Winter', desc: 'Gentle snowfall that parts around your cursor, plus icy sparkles.',
      gradient: ['#6a8dff', '#d9f3ff'],
      settings: { palette: ['#ffffff', '#cfefff', '#8fd3ff', '#b9c9ff'], clicks: { left: 'sparkle', right: 'shockwave' }, trails: { style: 'stardust' }, ambient: { style: 'snow', amount: 1.5, wind: 0.15, push: 1.5 } },
    },
    enchanted: {
      name: 'Enchanted', desc: 'A little wisp follows you around while fireflies glow in the dark.',
      gradient: ['#7c4dff', '#ff9a3c'],
      settings: { palette: ['#ffcf5c', '#ff9a3c', '#c6ff7a', '#ffe9a8'], clicks: { left: 'sparkle', right: 'firework' }, trails: { style: 'comet' }, ambient: { style: 'fireflies', amount: 1, companion: 'wisp' } },
    },
    minimal: {
      name: 'Minimal Pro', desc: 'Quiet, crisp click rings and a soft halo. Great for work.',
      gradient: ['#9aa0a6', '#f1f3f4'],
      settings: { palette: ['#e8eaed', '#bdc1c6', '#ffffff', '#9aa0a6'], clicks: { left: 'ring', right: 'ring', size: 0.8 }, trails: { enabled: false }, ambient: { style: 'off' }, focus: { halo: true, haloColor: '#ffffff', clickRings: true } },
    },
    streamer: {
      name: 'Streamer', desc: 'Spotlight, click rings and a bright halo so viewers never lose you.',
      gradient: ['#8f5bff', '#3ab0ff'],
      settings: { palette: ['#8f5bff', '#3ab0ff', '#36e0ff', '#ff5bd6'], clicks: { left: 'ripple', right: 'ripple' }, trails: { style: 'comet' }, ambient: { style: 'off' }, focus: { halo: true, haloColor: '#ffd84d', clickRings: true } },
    },
    chaos: {
      name: 'Chaos', desc: 'Everything, everywhere, all at once. Random burst on every click.',
      gradient: ['#ff2b8a', '#ffe600'],
      settings: { palette: ['#ff2b8a', '#ffe600', '#00e5ff', '#12ff8a', '#ff7a00'], clicks: { left: 'random', right: 'random', size: 1.2, intensity: 1.4 }, trails: { style: 'smoke', density: 1.6 }, ambient: { style: 'bubbles', amount: 1 } },
    },
  };

  const CLICK_STYLES = {
    ripple: ['Ripple', 'Glowing rings that spread out'],
    firework: ['Firework', 'A burst of glowing streaks'],
    confetti: ['Confetti', 'Tumbling paper confetti'],
    lightning: ['Lightning', 'Forked electric bolts'],
    splash: ['Ink splash', 'A gooey blob with droplets'],
    hearts: ['Hearts', 'A puff of bouncy hearts'],
    comic: ['Comic', 'POW! WOW! BAM! bursts'],
    sparkle: ['Sparkle', 'Twinkling four-point stars'],
    shockwave: ['Shockwave', 'A sharp ring with spikes'],
    blackhole: ['Black hole', 'Sucks in nearby particles'],
    ring: ['Ring', 'A single clean ring'],
    random: ['Random', 'Something different every time'],
    none: ['None', 'No click effect'],
  };
  const TRAIL_STYLES = {
    ribbon: ['Ribbon', 'A smooth gradient line'],
    neon: ['Neon', 'Long glowing light-painting'],
    comet: ['Comet', 'A blazing head with a spark tail'],
    stardust: ['Stardust', 'Twinkling sparkles'],
    drift: ['Drift', 'Particles fall and drift; your cursor carves through them', 'INTERACTIVE'],
    smoke: ['Smoke', 'Soft swirling ink you stir with your cursor', 'FLUID'],
    ghost: ['Ghost', 'Fading copies of your cursor'],
  };
  const AMBIENT_STYLES = {
    off: ['Off', 'No ambient particles'],
    snow: ['Snowfall', 'Flakes that part around your cursor'],
    sakura: ['Sakura', 'Drifting cherry-blossom petals'],
    fireflies: ['Fireflies', 'Glowing specks that wander'],
    stardust: ['Stardust', 'Fine dust that swirls in the wind'],
    bubbles: ['Bubbles', 'They pop when you touch them'],
  };
  const COMPANIONS = {
    none: ['None', 'Just you and your cursor'],
    swarm: ['Firefly swarm', 'A glowing swarm circles your cursor'],
    wisp: ['Wisp', 'A friendly spirit that follows you'],
  };

  const api = { DEFAULTS, LOOKS, CLICK_STYLES, TRAIL_STYLES, AMBIENT_STYLES, COMPANIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LUMEN_PRESETS = api;
})(typeof window !== 'undefined' ? window : globalThis);

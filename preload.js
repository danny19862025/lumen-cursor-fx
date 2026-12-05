const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lumen', {
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSettings: (patch) => ipcRenderer.send('set-settings', patch),
  applyLook: (name) => ipcRenderer.send('apply-look', name),
  reset: () => ipcRenderer.send('reset'),
  cursor: () => ipcRenderer.invoke('cursor'),
  reportFps: (fps) => ipcRenderer.send('fps', fps),
  demo: () => ipcRenderer.send('demo'),
  win: (cmd) => ipcRenderer.send('win', cmd),
  quit: () => ipcRenderer.send('quit'),
  openUrl: (url) => ipcRenderer.send('open-url', url),
  checkUpdate: () => ipcRenderer.invoke('check-update'),
  version: () => ipcRenderer.invoke('app-version'),
  screenSource: (displayId) => ipcRenderer.invoke('screen-source', displayId),
  setCaptureExclusion: (on) => ipcRenderer.send('capture-exclusion', on),
  on: (channel, cb) => {
    const allowed = ['settings', 'mouse', 'fps', 'demo', 'magnifier-toggle'];
    if (!allowed.includes(channel)) return;
    ipcRenderer.on(channel, (_e, data) => cb(data));
  },
});

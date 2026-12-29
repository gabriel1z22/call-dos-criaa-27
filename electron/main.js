const { app, BrowserWindow, ipcMain, desktopCapturer, session } = require('electron');
const path = require('path');

const isDev = !app.isPackaged;

// Desliga aceleração por GPU: em alguns drivers Windows isso faz a janela congelar
// e fazer o desktopCapturer retornar quadros pretos no compartilhamento de tela.
app.disableHardwareAcceleration();

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#1a1f1c',
    autoHideMenuBar: true,
    title: 'Call dos Cria',
    icon: path.join(__dirname, '../build/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // Permissões de mídia (microfone/câmera) para getUserMedia no Electron
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowed = ['media', 'display-capture', 'mediaKeySystem', 'fullscreen'];
    callback(allowed.includes(permission));
  });

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    const allowed = ['media', 'display-capture', 'mediaKeySystem', 'fullscreen'];
    return allowed.includes(permission);
  });

  // Handler para getDisplayMedia no renderer (Electron)
  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen', 'window'],
      });
      // Por padrão escolhe a primeira tela; o app pode pedir uma fonte específica via IPC antes.
      const preferredId = global.__preferredDisplaySourceId;
      const picked = sources.find((s) => s.id === preferredId) || sources[0];
      if (!picked) {
        callback({});
        return;
      }
      // Sem áudio loopback: no Windows isso pode quebrar/escurecer a captura de vídeo.
      callback({ video: picked });
    } catch (err) {
      console.error('Display media handler error:', err);
      callback({});
    }
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  return win;
}

ipcMain.handle('get-desktop-sources', async () => {
  const sources = await desktopCapturer.getSources({
    types: ['screen', 'window'],
    thumbnailSize: { width: 320, height: 180 },
    fetchWindowIcons: true,
  });
  return sources.map((s) => ({
    id: s.id,
    name: s.name,
    thumbnail: s.thumbnail ? s.thumbnail.toDataURL() : null,
    appIcon: s.appIcon ? s.appIcon.toDataURL() : null,
  }));
});

ipcMain.handle('set-display-source', async (_event, sourceId) => {
  global.__preferredDisplaySourceId = sourceId || null;
  return true;
});

ipcMain.handle('get-app-version', () => app.getVersion());

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

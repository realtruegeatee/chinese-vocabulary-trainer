const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const { APP_URL, isSecureUrl, isAppUrl } = require('./navigation.cjs');

app.setName('Hanzi Heft');
let mainWindow;
const securePreferences = {
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  webSecurity: true,
};

function secureContents(contents, isMain = false) {
  contents.on('will-attach-webview', (event) => event.preventDefault());
  contents.on('will-navigate', (event, url) => {
    if (!isSecureUrl(url)) event.preventDefault();
    else if (isMain && !isAppUrl(url)) {
      event.preventDefault();
      shell.openExternal(url).catch(() => {});
    }
  });
  contents.on('will-redirect', (event, url) => {
    if (!isSecureUrl(url)) event.preventDefault();
    else if (isMain && !isAppUrl(url)) {
      event.preventDefault();
      shell.openExternal(url).catch(() => {});
    }
  });
  contents.setWindowOpenHandler(({ url }) => {
    if (isSecureUrl(url)) shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });
}

async function loadApp() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    await mainWindow.loadURL(APP_URL);
  } catch {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      title: 'Hanzi Heft',
      message: 'Hanzi Heft konnte nicht geladen werden.',
      detail: 'Prüfe deine Internetverbindung und versuche es erneut.',
      buttons: ['Erneut versuchen', 'Schließen'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) void loadApp();
    else app.quit();
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'Hanzi Heft',
    width: 1100,
    height: 850,
    minWidth: 420,
    minHeight: 600,
    show: false,
    webPreferences: securePreferences,
  });
  secureContents(mainWindow.webContents, true);
  mainWindow.once('ready-to-show', () => mainWindow?.show());
  mainWindow.on('closed', () => { mainWindow = undefined; });
  void loadApp();
  mainWindow.show();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow?.isMinimized()) mainWindow.restore();
    mainWindow?.focus();
  });
  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    app.on('web-contents-created', (_event, contents) => {
      if (contents.getType() === 'window') secureContents(contents);
    });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Hanzi Heft', submenu: [
        { label: 'Neu laden', accelerator: 'CmdOrCtrl+R', click: () => { void loadApp(); } },
        { type: 'separator' },
        { role: 'quit', label: 'Beenden' },
      ] },
      { label: 'Bearbeiten', submenu: [
        { role: 'undo', label: 'Rückgängig' }, { role: 'redo', label: 'Wiederholen' },
        { type: 'separator' },
        { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' },
        { role: 'paste', label: 'Einfügen' }, { role: 'selectAll', label: 'Alles auswählen' },
      ] },
      { label: 'Ansicht', submenu: [
        { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Vergrößern' },
        { role: 'zoomOut', label: 'Verkleinern' }, { role: 'togglefullscreen', label: 'Vollbild' },
      ] },
    ]));
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => app.quit());
}
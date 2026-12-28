const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
  const win = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'MANOJ ONLINE CENTER — Shop PC (Owner + Staff Login) | Design by Rudra: @asur9399',
    autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });
  const packagedLogin = path.join(__dirname, 'www', 'pc-login.html');
  const devLogin = path.join(__dirname, '..', 'web', 'pc-login.html');
  win.loadFile(fs.existsSync(packagedLogin) ? packagedLogin : devLogin);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url || url === 'about:blank') return { action: 'allow' };
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

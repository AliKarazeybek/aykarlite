const { app, BrowserWindow, ipcMain, dialog, nativeImage, shell } = require('electron');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const { fork } = require('node:child_process');

const APP_USER_MODEL_ID = 'com.turcomultilink.showroom.white.v4';

// Unique AppUserModelId so Windows Taskbar uses our crisp white-bg black-T icon (never cached old icon)
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_USER_MODEL_ID);
}

let mainWindow;
let serverProcess = null;

function writePngAsIco(pngBuffer, icoPath) {
  // Standard Windows Vista/10/11 PNG-in-ICO (256x256) container: 6-byte ICONDIR + 16-byte ICONDIRENTRY + PNG bytes
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);              // reserved
  header.writeUInt16LE(1, 2);              // type = 1 (ICO)
  header.writeUInt16LE(1, 4);              // count = 1 image
  header.writeUInt8(0, 6);                 // width 0 => 256px
  header.writeUInt8(0, 7);                 // height 0 => 256px
  header.writeUInt8(0, 8);                 // color palette
  header.writeUInt8(0, 9);                 // reserved
  header.writeUInt16LE(1, 10);             // color planes
  header.writeUInt16LE(32, 12);            // bits per pixel
  header.writeUInt32LE(pngBuffer.length, 14); // image size
  header.writeUInt32LE(22, 18);            // offset to PNG data
  fs.writeFileSync(icoPath, Buffer.concat([header, pngBuffer]));
}

function getAppIconPath() {
  const customIco = path.join(__dirname, 'app_icon_custom.ico');
  if (fs.existsSync(customIco)) return customIco;
  const v4Ico = path.join(__dirname, 'app_icon_white_v4.ico');
  if (fs.existsSync(v4Ico)) return v4Ico;
  const lightIco = path.join(__dirname, 'app_icon_light.ico');
  if (fs.existsSync(lightIco)) return lightIco;
  return path.join(__dirname, 'app.ico');
}

function syncDesktopShortcut(storeName = 'AykarLite', removeOldNames = []) {
  if (process.platform !== 'win32') return;
  try {
    const iconPath = getAppIconPath();
    const cleanName = String(storeName || 'AykarLite').replace(/[\\/:*?"<>|]/g, '').trim() || 'AykarLite';
    const primaryDesktop = app.getPath('desktop');
    const otherDesktops = [
      path.join(os.homedir(), 'Desktop'),
      path.join(os.homedir(), 'OneDrive', 'Desktop')
    ].filter(d => d && d.toLowerCase() !== String(primaryDesktop || '').toLowerCase());

    // Remove duplicates from secondary desktop folders so only 1 icon ever appears
    for (const dir of otherDesktops) {
      if (!fs.existsSync(dir)) continue;
      for (const nm of [cleanName, ...removeOldNames]) {
        if (!nm) continue;
        try {
          const p = path.join(dir, `${nm}.lnk`);
          if (fs.existsSync(p)) fs.unlinkSync(p);
        } catch (_) {}
      }
    }

    if (primaryDesktop && fs.existsSync(primaryDesktop)) {
      for (const oldName of removeOldNames) {
        if (!oldName || oldName.toLowerCase() === cleanName.toLowerCase()) continue;
        try {
          const oldPath = path.join(primaryDesktop, `${oldName}.lnk`);
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        } catch (_) {}
      }
      const lnkPath = path.join(primaryDesktop, `${cleanName}.lnk`);
      shell.writeShortcutLink(lnkPath, 'create', {
        target: process.execPath,
        args: `"${__dirname}"`,
        cwd: __dirname,
        icon: iconPath,
        iconIndex: 0,
        description: cleanName,
        appUserModelId: APP_USER_MODEL_ID
      });
    }
  } catch (e) {
    console.error('[Electron] syncDesktopShortcut error:', e.message);
  }
}

function loadAppNativeIcon() {
  try {
    const p = getAppIconPath();
    if (fs.existsSync(p)) {
      const img = nativeImage.createFromPath(p);
      if (!img.isEmpty()) return img;
    }
  } catch (e) {}
  return getAppIconPath();
}

function ensureServerRunning(callback) {
  let done = false;
  const finish = (ok) => {
    if (done) return;
    done = true;
    if (ok) callback();
    else spawnServerAndRetry(callback);
  };
  const req = http.get('http://127.0.0.1:5000/api/system/info', res => {
    res.resume();
    if (res.statusCode === 200) {
      finish(true);
    } else {
      finish(false);
    }
  });
  req.setTimeout(2500, () => {
    req.destroy();
    finish(false);
  });
  req.on('error', () => {
    finish(false);
  });
}

function spawnServerAndRetry(callback) {
  if (!serverProcess) {
    const serverScript = path.join(__dirname, 'server.js');
    console.log('[Electron] Starting server.js automatically...');
    try {
      serverProcess = fork(serverScript, [], {
        cwd: __dirname,
        stdio: 'ignore',
        windowsHide: true
      });
      serverProcess.on('error', err => {
        console.error('[Electron] Server child error:', err);
      });
    } catch (e) {
      console.error('[Electron] Fork error:', e);
    }
  }
  setTimeout(() => {
    ensureServerRunning(callback);
  }, 250);
}

let lastSyncedBrandKey = '';
function updateWindowTitle() {
  http.get('http://127.0.0.1:5000/api/settings', res => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        const s = JSON.parse(data);
        if (!s) return;
        const sn = String(s.store_name || '').trim();
        const ss = String(s.store_sub || '').trim();
        const fullTitle = (sn && ss && !sn.toLowerCase().includes(ss.toLowerCase()) && ss.toLowerCase() !== 'software')
          ? `${sn} ${ss}`
          : (sn || 'AykarLite');
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setTitle(fullTitle);
        }

        // Convert uploaded store_logo_image into a real Windows 256x256 .ico for Taskbar + Desktop Shortcut
        const customIcoPath = path.join(__dirname, 'app_icon_custom.ico');
        const logoDataUrl = String(s.store_logo_image || '').trim();
        const brandKey = `${fullTitle}|${logoDataUrl.length}|${logoDataUrl.slice(-24)}`;
        if (brandKey !== lastSyncedBrandKey) {
          lastSyncedBrandKey = brandKey;
          if (logoDataUrl.startsWith('data:image/')) {
            try {
              const img = nativeImage.createFromDataURL(logoDataUrl);
              if (!img.isEmpty()) {
                const resized = img.resize({ width: 256, height: 256, quality: 'best' });
                writePngAsIco(resized.toPNG(), customIcoPath);
                if (mainWindow && !mainWindow.isDestroyed()) {
                  mainWindow.setIcon(resized);
                }
              }
            } catch (e) {
              console.warn('[Electron] Custom logo ICO error:', e.message);
            }
          } else {
            try { if (fs.existsSync(customIcoPath)) fs.unlinkSync(customIcoPath); } catch (_) {}
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.setIcon(loadAppNativeIcon());
            }
          }
          syncDesktopShortcut(fullTitle, ['TURCO', 'AykarLite', 'TURCOMULTILINK']);
        }
      } catch (e) {}
    });
  }).on('error', () => {});
}

// Native Electron PDF Save Handler:
// 1. Opens native Save dialog directly over mainWindow with pre-filled File name
// 2. Renders HTML in a completely invisible offscreen BrowserWindow (NO second popup window!)
// 3. Prints upright Landscape A4 PDF cleanly via Chromium printToPDF (NEVER sideways!)
ipcMain.handle('save-pdf', async (event, options = {}) => {
  const {
    urlPath = '/api/daily-report/print-html?autoprint=0',
    defaultFilename = 'TURCOMULTILINK_Daily_Report.pdf',
    landscape = true,
    lang = 'en'
  } = options;

  const parentWin = BrowserWindow.fromWebContents(event.sender) || mainWindow;

  const saveRes = await dialog.showSaveDialog(parentWin, {
    title: lang === 'tr' ? 'PDF Raporunu Kaydet' : 'Save PDF Report',
    defaultPath: path.join(app.getPath('desktop'), defaultFilename),
    buttonLabel: lang === 'tr' ? 'Kaydet' : 'Save',
    filters: [
      { name: 'PDF Document', extensions: ['pdf'] }
    ]
  });

  if (saveRes.canceled || !saveRes.filePath) {
    return { canceled: true };
  }

  let pdfWin = null;
  try {
    pdfWin = new BrowserWindow({
      show: false,
      width: 1200,
      height: 850,
      backgroundColor: '#ffffff',
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    });

    const fullUrl = urlPath.startsWith('http')
      ? urlPath
      : `http://127.0.0.1:5000${urlPath}`;

    await pdfWin.loadURL(fullUrl);
    // Allow CSS layout & fonts to settle cleanly
    await new Promise(resolve => setTimeout(resolve, 250));

    const pdfBuffer = await pdfWin.webContents.printToPDF({
      landscape: landscape !== false,
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: false,
      margins: {
        top: 0.15,
        bottom: 0.15,
        left: 0.15,
        right: 0.15
      }
    });

    fs.writeFileSync(saveRes.filePath, pdfBuffer);
    return {
      success: true,
      filePath: saveRes.filePath,
      fileName: path.basename(saveRes.filePath)
    };
  } catch (err) {
    console.error('[Electron] save-pdf error:', err);
    return { success: false, error: err.message };
  } finally {
    if (pdfWin && !pdfWin.isDestroyed()) {
      pdfWin.destroy();
    }
  }
});

function createWindow() {
  const iconPath = getAppIconPath();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    title: 'AykarLite Showroom Management',
    icon: loadAppNativeIcon(),
    backgroundColor: '#f8fafc',
    show: false,
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#1e293b',
      symbolColor: '#f8fafc',
      height: 34
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Intercept downloads so Chromium's top-left bubble never covers the store logo;
  // save directly to Downloads and show a crisp top-right in-app toast instead.
  const dlSession = mainWindow.webContents.session;
  if (dlSession && !dlSession._turcoDlBound) {
    dlSession._turcoDlBound = true;
    dlSession.on('will-download', (event, item) => {
      try {
        const downloadsDir = app.getPath('downloads');
        const origName = item.getFilename() || 'download';
        const ext = path.extname(origName);
        const base = path.basename(origName, ext);
        let dest = path.join(downloadsDir, origName);
        let counter = 1;
        while (fs.existsSync(dest)) {
          dest = path.join(downloadsDir, `${base} (${counter++})${ext}`);
        }
        item.setSavePath(dest);
        item.once('done', (_e, state) => {
          if (state === 'completed' && mainWindow && !mainWindow.isDestroyed()) {
            const finalName = path.basename(dest);
            const safeJson = JSON.stringify(finalName);
            mainWindow.webContents.executeJavaScript(`
              if (typeof showToast === 'function') {
                showToast((typeof currentLang !== 'undefined' && currentLang === 'tr' ? '📥 İndirildi (İndirilenler): ' : '📥 Downloaded (Downloads): ') + ${safeJson}, 'success');
              }
            `).catch(() => {});
          }
        });
      } catch (err) {
        console.error('[Electron] will-download error:', err);
      }
    });
  }

  // Only show the window when the page content has loaded
  mainWindow.once('ready-to-show', () => {
    try {
      mainWindow.setIcon(loadAppNativeIcon());
    } catch (e) {}
    mainWindow.show();
    updateWindowTitle();
  });

  // Fallback timeout to display window (long enough so white blank screen never flashes)
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 8000);

  // Auto-retry if initial load fails (e.g., server.js was not started yet)
  mainWindow.webContents.on('did-fail-load', () => {
    console.log('[Electron] Load failed, ensuring server is running and retrying...');
    ensureServerRunning(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL('http://127.0.0.1:5000');
      }
    });
  });

  // Keep window title clean & synced with store name
  mainWindow.on('page-title-updated', (evt) => {
    evt.preventDefault();
    updateWindowTitle();
  });

  // Dynamically watch icon file to update window and taskbar icon live
  try {
    fs.watchFile(iconPath, { interval: 1000 }, () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        try {
          mainWindow.setIcon(loadAppNativeIcon());
          updateWindowTitle();
        } catch (e) {}
      }
    });
  } catch (e) {}

  // Load immediately at t=0ms (Startup server is already running; did-fail-load auto-spawns if not)
  mainWindow.loadURL('http://127.0.0.1:5000');
  updateWindowTitle();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

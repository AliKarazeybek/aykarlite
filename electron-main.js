const { app, BrowserWindow, ipcMain, dialog, nativeImage, shell } = require('electron');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const { fork } = require('node:child_process');
const brandService = require('./brand_service');

const APP_USER_MODEL_ID = 'com.turcomultilink.showroom.white.v4';

// Unique AppUserModelId so Windows Taskbar uses our crisp white-bg black-T icon (never cached old icon)
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_USER_MODEL_ID);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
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

function syncDesktopShortcutFromSettings(settings) {
  if (process.platform !== 'win32') return null;
  try {
    // Single branding path (letter/logo + one desktop shortcut). Avoids duplicate Electron vs Node icons.
    return brandService.applyInstalledBrand({
      store_name: settings && settings.store_name,
      store_sub: settings && settings.store_sub,
      store_logo: settings && settings.store_logo,
      store_logo_image: settings && settings.store_logo_image
    });
  } catch (e) {
    console.error('[Electron] syncDesktopShortcutFromSettings error:', e.message);
    return null;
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

function resolveRemoteBaseUrl() {
  try {
    const arg = (process.argv || []).find(a => /^--remote=/i.test(String(a || '')));
    let raw = arg ? String(arg).slice('--remote='.length).trim() : String(process.env.AYKAR_REMOTE_URL || '').trim();
    if (!raw) {
      const localCfg = path.join(__dirname, 'remote_url.txt');
      if (fs.existsSync(localCfg)) raw = fs.readFileSync(localCfg, 'utf8').trim();
    }
    if (!raw) {
      const cfgFile = path.join(app.getPath('userData'), 'remote_url.txt');
      if (fs.existsSync(cfgFile)) raw = fs.readFileSync(cfgFile, 'utf8').trim();
    }
    if (!raw) return '';
    if (!/^https?:\/\//i.test(raw)) raw = `http://${raw}`;
    return raw.replace(/\/+$/, '');
  } catch (_) {
    return '';
  }
}

function getServerBaseUrl() {
  return resolveRemoteBaseUrl() || 'http://127.0.0.1:5000';
}

function ensureServerRunning(callback) {
  if (resolveRemoteBaseUrl()) {
    // Remote Client Mode: connect to the store's Main Terminal PC without starting a local server
    callback();
    return;
  }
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

function resolveNodeExecPath() {
  const candidates = [
    process.env.NODE_BINARY,
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'nodejs', 'node.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'nodejs', 'node.exe'),
    'C:\\Program Files\\nodejs\\node.exe'
  ].filter(Boolean);
  for (const p of candidates) {
    try { if (fs.existsSync(p)) return p; } catch (_) {}
  }
  return process.execPath;
}

function spawnServerAndRetry(callback) {
  if (!serverProcess) {
    const serverScript = path.join(__dirname, 'server.js');
    const nodeExec = resolveNodeExecPath();
    console.log(`[Electron] Starting server.js via ${nodeExec}...`);
    try {
      serverProcess = fork(serverScript, [], {
        cwd: __dirname,
        execPath: nodeExec,
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
        stdio: 'ignore',
        windowsHide: true
      });
      serverProcess.on('error', err => {
        console.error('[Electron] Server child error:', err);
      });
      serverProcess.on('exit', () => {
        serverProcess = null;
      });
    } catch (e) {
      console.error('[Electron] Fork error:', e);
    }
  }
  setTimeout(() => {
    ensureServerRunning(callback);
  }, 180);
}

let lastSyncedBrandKey = '';
function updateWindowTitle() {
  http.get(`${getServerBaseUrl()}/api/settings`, res => {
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

        const logoDataUrl = String(s.store_logo_image || '').trim();
        const logoLetter = String(s.store_logo || '').trim();
        const brandKey = `${sn}|${logoLetter}|${logoDataUrl.length}|${logoDataUrl.slice(-24)}`;
        if (brandKey !== lastSyncedBrandKey) {
          lastSyncedBrandKey = brandKey;
          // Defer PowerShell brand work so UI paint is never blocked
          setTimeout(() => {
            Promise.resolve()
              .then(() => syncDesktopShortcutFromSettings(s))
              .then((branded) => {
                try {
                  if (mainWindow && !mainWindow.isDestroyed()) {
                    if (logoDataUrl.startsWith('data:image/')) {
                      const img = nativeImage.createFromDataURL(logoDataUrl);
                      if (!img.isEmpty()) {
                        mainWindow.setIcon(img.resize({ width: 256, height: 256, quality: 'best' }));
                      } else {
                        mainWindow.setIcon(loadAppNativeIcon());
                      }
                    } else {
                      mainWindow.setIcon(loadAppNativeIcon());
                    }
                  }
                } catch (e) {
                  console.warn('[Electron] Window icon sync error:', e.message);
                }
                if (branded && branded.name && !branded.skipped) {
                  console.log(`[Electron] Brand synced: ${branded.name} / ${branded.logo}`);
                }
              })
              .catch((e) => console.warn('[Electron] Brand sync error:', e && e.message ? e.message : e));
          }, 400);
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
    defaultFilename = 'AykarLite - Daily Closing Report.pdf',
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
      : `${getServerBaseUrl()}${urlPath}`;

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

function probeAykarTerminal(ip, timeoutMs = 550) {
  return new Promise((resolve) => {
    const req = http.get(`http://${ip}:5000/api/system/info`, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => {
        try {
          if (res.statusCode !== 200) return resolve(null);
          const info = JSON.parse(body);
          if (!info || info.port === undefined) return resolve(null);
          const sReq = http.get(`http://${ip}:5000/api/settings`, (sRes) => {
            let sBody = '';
            sRes.on('data', (c) => { sBody += c; });
            sRes.on('end', () => {
              let storeName = info.hostname || ip;
              try {
                const st = JSON.parse(sBody);
                if (st && st.store_name) storeName = String(st.store_name).trim();
              } catch (_) {}
              resolve({
                ip,
                url: info.hostname ? `http://${String(info.hostname).toLowerCase()}.local:5000` : `http://${ip}:5000`,
                directUrl: `http://${ip}:5000`,
                hostname: info.hostname || '',
                storeName
              });
            });
          });
          sReq.setTimeout(timeoutMs, () => { sReq.destroy(); resolve({ ip, url: `http://${ip}:5000`, directUrl: `http://${ip}:5000`, hostname: info.hostname || '', storeName: info.hostname || ip }); });
          sReq.on('error', () => resolve({ ip, url: `http://${ip}:5000`, directUrl: `http://${ip}:5000`, hostname: info.hostname || '', storeName: info.hostname || ip }));
        } catch (_) {
          resolve(null);
        }
      });
    });
    req.setTimeout(timeoutMs, () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

ipcMain.handle('get-remote-status', () => {
  const remoteUrl = resolveRemoteBaseUrl();
  return { isRemoteMode: Boolean(remoteUrl), remoteUrl };
});

ipcMain.handle('discover-terminal-pcs', async () => {
  const ifaces = os.networkInterfaces();
  const myIps = new Set(['127.0.0.1']);
  const prefixes = new Set();
  for (const list of Object.values(ifaces)) {
    for (const info of (list || [])) {
      if (info.family === 'IPv4' && !info.internal && info.address) {
        myIps.add(info.address);
        const parts = info.address.split('.');
        if (parts.length === 4) prefixes.add(`${parts[0]}.${parts[1]}.${parts[2]}`);
      }
    }
  }
  const found = [];
  for (const prefix of prefixes) {
    const ips = [];
    for (let i = 1; i <= 254; i++) {
      const ip = `${prefix}.${i}`;
      if (!myIps.has(ip)) ips.push(ip);
    }
    const batchSize = 64;
    for (let i = 0; i < ips.length; i += batchSize) {
      const chunk = ips.slice(i, i + batchSize);
      const resList = await Promise.all(chunk.map(ip => probeAykarTerminal(ip, 550)));
      resList.forEach(item => { if (item) found.push(item); });
    }
  }
  return found;
});

ipcMain.handle('set-remote-url', async (_evt, rawUrl) => {
  const cfgFile = path.join(app.getPath('userData'), 'remote_url.txt');
  let clean = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (clean && !/^https?:\/\//i.test(clean)) clean = `http://${clean}`;
  if (!clean) {
    try { if (fs.existsSync(cfgFile)) fs.unlinkSync(cfgFile); } catch (_) {}
    if (mainWindow && !mainWindow.isDestroyed()) {
      ensureServerRunning(() => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.loadURL('http://127.0.0.1:5000/#/');
      });
    }
    return { ok: true, isRemoteMode: false, remoteUrl: '' };
  }
  fs.mkdirSync(path.dirname(cfgFile), { recursive: true });
  fs.writeFileSync(cfgFile, clean, 'utf8');
  if (serverProcess) {
    try { serverProcess.kill(); } catch (_) {}
    serverProcess = null;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.loadURL(`${clean}/#/`);
  }
  return { ok: true, isRemoteMode: true, remoteUrl: clean };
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
    // Match boot intro — avoid long white blank while server warms up
    backgroundColor: '#0b1120',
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

  // Intercept external links -> always open in real system browser (Chrome/Edge), never Electron popup or broken whatsapp:// stub!
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const u = String(url || '');
      const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i.test(u);
      const isSameRemote = resolveRemoteBaseUrl() && u.startsWith(resolveRemoteBaseUrl());
      if (isLocal || isSameRemote) {
        return { action: 'allow' };
      }
      if (/^https?:\/\//i.test(u) || /^mailto:/i.test(u)) {
        shell.openExternal(u).catch(() => {});
        return { action: 'deny' };
      }
    } catch (_) {}
    return { action: 'deny' };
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

  // Show as soon as Chromium paints — dark boot bg instead of white void
  mainWindow.once('ready-to-show', () => {
    try {
      mainWindow.setIcon(loadAppNativeIcon());
    } catch (e) {}
    mainWindow.show();
  });

  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 900);

  let loadRetryTimer = null;
  const baseUrl = getServerBaseUrl();
  const isRemoteMode = Boolean(resolveRemoteBaseUrl());
  const loadApp = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.loadURL(`${baseUrl}/#/`);
  };

  mainWindow.webContents.on('did-fail-load', (_e, _code, _desc, url) => {
    if (!url || !String(url).includes(baseUrl.replace(/^https?:\/\//i, ''))) return;
    if (loadRetryTimer) clearTimeout(loadRetryTimer);
    if (isRemoteMode) {
      loadRetryTimer = setTimeout(loadApp, 2500);
      return;
    }
    console.log('[Electron] Load failed, ensuring server is running and retrying...');
    loadRetryTimer = setTimeout(() => {
      ensureServerRunning(loadApp);
    }, 220);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    updateWindowTitle();
  });

  mainWindow.on('page-title-updated', (evt) => {
    evt.preventDefault();
    updateWindowTitle();
  });

  try {
    fs.watchFile(iconPath, { interval: 2000 }, () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        try {
          mainWindow.setIcon(loadAppNativeIcon());
        } catch (e) {}
      }
    });
  } catch (e) {}

  // Wait for local API before first navigation — avoids failed loads while Node boots
  ensureServerRunning(loadApp);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

if (gotSingleInstanceLock) {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

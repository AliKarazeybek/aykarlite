const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const APP_DIR = __dirname;
const PORT = 5000;
const URL = `http://localhost:${PORT}`;

function isServerUp() {
  return new Promise((resolve) => {
    const req = http.get(`${URL}/api/settings`, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(800, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function findBrowser() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    localAppData ? path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return 'msedge.exe';
}

function launchBrowser() {
  const browser = findBrowser();
  const child = spawn(browser, [`--app=${URL}`, '--window-size=1440,900'], {
    cwd: APP_DIR,
    detached: true,
    stdio: 'ignore',
    windowsHide: false
  });
  child.unref();
}

async function main() {
  const up = await isServerUp();
  if (!up) {
    const serverChild = spawn(process.execPath, [path.join(APP_DIR, 'server.js')], {
      cwd: APP_DIR,
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    });
    serverChild.unref();

    // Wait up to 8 seconds for server to listen
    for (let i = 0; i < 32; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (await isServerUp()) break;
    }
  }
  launchBrowser();
}

main();

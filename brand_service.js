const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const APP_DIR = __dirname;
const DEFAULT_PNG = path.join(APP_DIR, 'public', 'app-icon.png');
const DEFAULT_ICO = path.join(APP_DIR, 'app_icon_white_v4.ico');
const LIVE_ICO = path.join(APP_DIR, 'app_icon_aykar.ico');
const CUSTOM_ICO = path.join(APP_DIR, 'app_icon_custom.ico');
const FAVICON_ICO = path.join(APP_DIR, 'public', 'favicon.ico');
const BUILD_SCRIPT = path.join(APP_DIR, 'build_icon.ps1');
const SHORTCUT_SCRIPT = path.join(APP_DIR, 'update_desktop_shortcut.ps1');
const DEFAULT_COPIES = [
  DEFAULT_ICO,
  path.join(APP_DIR, 'app.ico'),
  path.join(APP_DIR, 'app_icon_light.ico'),
  FAVICON_ICO
];

function runPs(script, args) {
  execFileSync('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy', 'Bypass',
    '-File', script,
    ...args
  ], { windowsHide: true, stdio: 'pipe' });
}

function buildIcon(mode, outIco, extra) {
  const args = ['-Mode', mode, '-OutIco', outIco];
  if (extra && extra.text) args.push('-Text', extra.text);
  if (extra && extra.sourcePng) args.push('-SourcePng', extra.sourcePng);
  runPs(BUILD_SCRIPT, args);
}

function ensureDefaultIcons() {
  buildIcon('Default', DEFAULT_ICO, { sourcePng: DEFAULT_PNG });
  for (const dest of DEFAULT_COPIES) {
    if (dest !== DEFAULT_ICO) fs.copyFileSync(DEFAULT_ICO, dest);
  }
  fs.copyFileSync(DEFAULT_ICO, LIVE_ICO);
  return LIVE_ICO;
}

function writeLetterIcon(letter) {
  const text = String(letter || 'A').trim().slice(0, 16) || 'A';
  buildIcon('Letter', CUSTOM_ICO, { text });
  fs.copyFileSync(CUSTOM_ICO, FAVICON_ICO);
  fs.copyFileSync(CUSTOM_ICO, LIVE_ICO);
  return LIVE_ICO;
}

function writeImageIcon(dataUrl) {
  const match = String(dataUrl || '').match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
  if (!match) throw new Error('Logo image is not a supported image');
  const tmp = path.join(os.tmpdir(), `aykar-logo-${process.pid}.png`);
  fs.writeFileSync(tmp, Buffer.from(match[1], 'base64'));
  try {
    buildIcon('Image', CUSTOM_ICO, { sourcePng: tmp });
  } finally {
    try { fs.unlinkSync(tmp); } catch (_) {}
  }
  fs.copyFileSync(CUSTOM_ICO, FAVICON_ICO);
  fs.copyFileSync(CUSTOM_ICO, LIVE_ICO);
  return LIVE_ICO;
}

function syncDesktopShortcut(storeName, iconPath) {
  runPs(SHORTCUT_SCRIPT, [
    '-StoreName', String(storeName || 'AykarLite'),
    '-IconPath', iconPath,
    '-AppDir', APP_DIR,
    '-NodeExe', process.execPath
  ]);
}

function applyInstalledBrand(settings) {
  const name = String((settings && settings.store_name) || 'AykarLite').trim() || 'AykarLite';
  const logo = String((settings && settings.store_logo) || 'A').trim() || 'A';
  const image = String((settings && settings.store_logo_image) || '');
  let iconPath;
  if (image.startsWith('data:image/')) {
    iconPath = writeImageIcon(image);
  } else if (logo.toUpperCase() !== 'A') {
    iconPath = writeLetterIcon(logo);
  } else {
    iconPath = ensureDefaultIcons();
  }
  syncDesktopShortcut(name, iconPath);
  return { name, logo, iconPath };
}

function applyInstalledBrandFromDb(db) {
  const read = (key) => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : '';
  };
  return applyInstalledBrand({
    store_name: read('store_name') || 'AykarLite',
    store_logo: read('store_logo') || 'A',
    store_logo_image: read('store_logo_image') || ''
  });
}

module.exports = {
  applyInstalledBrand,
  applyInstalledBrandFromDb
};

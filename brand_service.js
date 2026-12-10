const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');

const APP_DIR = __dirname;
const DEFAULT_PNG = path.join(APP_DIR, 'public', 'app-icon.png');
const DEFAULT_ICO = path.join(APP_DIR, 'app_icon_white_v4.ico');
const LIVE_ICO = path.join(APP_DIR, 'app_icon_aykar.ico');
const CUSTOM_ICO = path.join(APP_DIR, 'app_icon_custom.ico');
const FAVICON_ICO = path.join(APP_DIR, 'public', 'favicon.ico');
const BUILD_SCRIPT = path.join(APP_DIR, 'build_icon.ps1');
const SHORTCUT_SCRIPT = path.join(APP_DIR, 'update_desktop_shortcut.ps1');
const BRAND_STAMP = path.join(APP_DIR, '.brand_stamp');
const DEFAULT_COPIES = [
  DEFAULT_ICO,
  path.join(APP_DIR, 'app.ico'),
  path.join(APP_DIR, 'app_icon_light.ico'),
  FAVICON_ICO
];

function runPsAsync(script, args) {
  return new Promise((resolve, reject) => {
    execFile('powershell.exe', [
      '-NoProfile',
      '-ExecutionPolicy', 'Bypass',
      '-File', script,
      ...args
    ], { windowsHide: true, windowsVerbatimArguments: false, timeout: 60000 }, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function brandFingerprint(settings) {
  const name = String((settings && settings.store_name) || 'AykarLite').trim() || 'AykarLite';
  const sub = String((settings && settings.store_sub) || '').trim();
  const logo = String((settings && settings.store_logo) || 'A').trim();
  const image = String((settings && settings.store_logo_image) || '');
  return [
    name,
    sub,
    logo,
    String(image.length),
    image.slice(0, 24),
    image.slice(-32)
  ].join('|');
}

function readStamp() {
  try {
    return fs.readFileSync(BRAND_STAMP, 'utf8').trim();
  } catch (_) {
    return '';
  }
}

function writeStamp(fp) {
  try { fs.writeFileSync(BRAND_STAMP, fp, 'utf8'); } catch (_) {}
}

async function buildIcon(mode, outIco, extra) {
  const args = ['-Mode', mode, '-OutIco', outIco];
  if (extra && extra.text) args.push('-Text', extra.text);
  if (extra && extra.sourcePng) args.push('-SourcePng', extra.sourcePng);
  await runPsAsync(BUILD_SCRIPT, args);
}

async function ensureDefaultIcons() {
  await buildIcon('Default', DEFAULT_ICO, { sourcePng: DEFAULT_PNG });
  for (const dest of DEFAULT_COPIES) {
    if (dest !== DEFAULT_ICO) fs.copyFileSync(DEFAULT_ICO, dest);
  }
  fs.copyFileSync(DEFAULT_ICO, LIVE_ICO);
  return LIVE_ICO;
}

async function writeLetterIcon(letter) {
  const text = String(letter || 'A').trim().slice(0, 16) || 'A';
  await buildIcon('Letter', CUSTOM_ICO, { text });
  fs.copyFileSync(CUSTOM_ICO, FAVICON_ICO);
  fs.copyFileSync(CUSTOM_ICO, LIVE_ICO);
  return LIVE_ICO;
}

async function writeImageIcon(dataUrl) {
  const match = String(dataUrl || '').match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
  if (!match) throw new Error('Logo image is not a supported image');
  const tmp = path.join(os.tmpdir(), `aykar-logo-${process.pid}.png`);
  fs.writeFileSync(tmp, Buffer.from(match[1], 'base64'));
  try {
    await buildIcon('Image', CUSTOM_ICO, { sourcePng: tmp });
  } finally {
    try { fs.unlinkSync(tmp); } catch (_) {}
  }
  fs.copyFileSync(CUSTOM_ICO, FAVICON_ICO);
  fs.copyFileSync(CUSTOM_ICO, LIVE_ICO);
  return LIVE_ICO;
}

async function syncDesktopShortcut(storeName, iconPath, storeSub) {
  const name = String(storeName || 'AykarLite').trim() || 'AykarLite';
  const sub = String(storeSub || '').trim();
  // Desktop label = store identity (name + subtitle), not hardcoded AykarLite / Turco
  const desktopLabel = sub && !new RegExp(`\\b${sub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(name)
    ? `${name} ${sub}`.trim()
    : name;
  await runPsAsync(SHORTCUT_SCRIPT, [
    '-StoreName', desktopLabel,
    '-IconPath', iconPath,
    '-AppDir', APP_DIR,
    '-NodeExe', process.execPath
  ]);
}

function resolveBrandLetter(storeName, storeLogo) {
  const name = String(storeName || '').trim() || 'AykarLite';
  const logo = String(storeLogo || '').trim();
  const isDefaultName = /^aykar\s*lite$/i.test(name);
  if (logo && logo.toUpperCase() !== 'A') return logo.slice(0, 16);
  if (!isDefaultName) return (name.charAt(0) || 'A').toUpperCase();
  return (logo || 'A').slice(0, 16) || 'A';
}

function resolveExistingIconPath() {
  if (fs.existsSync(CUSTOM_ICO)) return CUSTOM_ICO;
  if (fs.existsSync(LIVE_ICO)) return LIVE_ICO;
  if (fs.existsSync(DEFAULT_ICO)) return DEFAULT_ICO;
  return LIVE_ICO;
}

async function applyInstalledBrand(settings, opts) {
  const options = opts || {};
  const name = String((settings && settings.store_name) || 'AykarLite').trim() || 'AykarLite';
  const sub = String((settings && settings.store_sub) || '').trim();
  const image = String((settings && settings.store_logo_image) || '');
  const logo = resolveBrandLetter(name, settings && settings.store_logo);
  const fp = brandFingerprint({ store_name: name, store_logo: logo, store_logo_image: image, store_sub: sub });
  const existingIcon = resolveExistingIconPath();
  const customOk = fs.existsSync(CUSTOM_ICO);

  // Fast path only when stamp matches AND custom/live icon still looks store-branded.
  // After updates, package icons can overwrite live files while stamp still matches — never skip then.
  if (!options.force && readStamp() === fp && customOk && fs.existsSync(existingIcon)) {
    return { name, logo, iconPath: existingIcon, skipped: true };
  }

  let iconPath;
  if (image.startsWith('data:image/')) {
    iconPath = await writeImageIcon(image);
  } else if (!/^aykar\s*lite$/i.test(name) || String(logo).toUpperCase() !== 'A') {
    iconPath = await writeLetterIcon(logo);
  } else {
    iconPath = await ensureDefaultIcons();
  }
  try {
    await syncDesktopShortcut(name, iconPath, sub);
  } catch (e) {
    console.warn('[Brand] Shortcut sync skipped:', e.message);
  }
  writeStamp(fp);
  return { name, logo, iconPath, skipped: false };
}

async function applyInstalledBrandFromDb(db, opts) {
  const read = (key) => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : '';
  };
  return applyInstalledBrand({
    store_name: read('store_name') || 'AykarLite',
    store_sub: read('store_sub') || '',
    store_logo: read('store_logo') || 'A',
    store_logo_image: read('store_logo_image') || ''
  }, opts);
}

module.exports = {
  applyInstalledBrand,
  applyInstalledBrandFromDb
};

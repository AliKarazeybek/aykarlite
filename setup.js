const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');

const SRC_APP = __dirname;
const NODE_EXE = process.execPath;

let pkgVersion = '1.5';
try {
  pkgVersion = JSON.parse(fs.readFileSync(path.join(SRC_APP, 'package.json'), 'utf8')).version || pkgVersion;
} catch (e) {}

console.log('======================================================');
console.log(`   AYKARLITE SHOWROOM MANAGEMENT - INSTALLER v${pkgVersion}`);
console.log('                Powered by Aykarprime');
console.log('======================================================\n');

function resolveTargetDir() {
  const preferred = 'C:\\AykarLite';
  try {
    if (!fs.existsSync(preferred)) fs.mkdirSync(preferred, { recursive: true });
    const probe = path.join(preferred, '.write_test_' + Date.now());
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return preferred;
  } catch (e) {
    const fallback = path.join(process.env.LOCALAPPDATA || process.env.USERPROFILE || 'C:\\Users\\Public', 'AykarLite');
    if (!fs.existsSync(fallback)) fs.mkdirSync(fallback, { recursive: true });
    console.log(`[INFO] C:\\AykarLite yazma izni yok, kurulum buraya yapiliyor: ${fallback}`);
    return fallback;
  }
}

function sleepSync(ms) {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch (e) {}
}

function copyFileWithRetry(src, dest) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      fs.copyFileSync(src, dest);
      return;
    } catch (err) {
      if (attempt === 4) throw err;
      sleepSync(250 * attempt);
    }
  }
}

function copyDirSync(src, dest) {
  // Preserve live DB and this store's custom brand icons on reinstall/update via setup.
  const skipNames = new Set([
    'aykarlite.db', 'aykarlite.db-wal', 'aykarlite.db-shm',
    'turco_store.db', 'turco_store.db-wal', 'turco_store.db-shm',
    '.brand_stamp',
    'app_icon_custom.ico',
    'app_icon_aykar.ico'
  ]);
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skipNames.has(entry.name)) continue;
    if (entry.name.endsWith('.db') || entry.name.endsWith('.bak')) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      // If target already has a custom favicon from branding, keep it until brand re-applies
      if (entry.name === 'favicon.ico' && fs.existsSync(destPath) && dest.includes(path.sep + 'public')) {
        continue;
      }
      copyFileWithRetry(srcPath, destPath);
    }
  }
}

const TARGET = resolveTargetDir();

console.log(`[1/3] Installing AykarLite to ${TARGET}...`);
// Stop any previously running AykarLite server so updated code loads immediately
try {
  execFileSync('powershell.exe', [
    '-NoProfile',
    '-Command',
    "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*AykarLite*server.js*' -or $_.CommandLine -match 'node\\.exe\"?\\s+server\\.js\\s*$' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
  ], { stdio: 'ignore' });
  sleepSync(500);
} catch (e) {}

copyDirSync(SRC_APP, TARGET);

console.log('[2/3] Restoring this store brand (name/logo/shortcut) from local database...');
try {
  const stampPath = path.join(TARGET, '.brand_stamp');
  if (fs.existsSync(stampPath)) fs.unlinkSync(stampPath);
  // Run brand from TARGET so shortcuts/icons land in the installed copy
  execFileSync(NODE_EXE, ['-e', `
    const brand = require(${JSON.stringify(path.join(TARGET, 'brand_service.js'))});
    const db = require(${JSON.stringify(path.join(TARGET, 'db.js'))});
    brand.applyInstalledBrandFromDb(db, { force: true }).then(() => process.exit(0)).catch((e) => {
      console.error(e && e.message ? e.message : e);
      process.exit(0);
    });
  `], { cwd: TARGET, stdio: 'ignore', timeout: 90000 });
} catch (e) {
  console.log('Brand restore warning:', e.message);
  // Fallback generic shortcut only if brand restore failed (first install / empty DB)
  try {
    const safeNode = NODE_EXE.replace(/'/g, "''");
    const safeTarget = TARGET.replace(/'/g, "''");
    const psScript = `
$ws = New-Object -ComObject WScript.Shell
$desk = [Environment]::GetFolderPath('Desktop')
$lnk = $ws.CreateShortcut((Join-Path $desk 'AykarLite.lnk'))
$lnk.TargetPath = '${safeNode}'
$lnk.Arguments = 'launch-app.js'
$lnk.WorkingDirectory = '${safeTarget}'
$lnk.WindowStyle = 7
$lnk.IconLocation = '${safeTarget}\\app_icon_white_v4.ico,0'
$lnk.Description = 'AykarLite Showroom Management - Powered by Aykarprime'
$lnk.Save()
$st = [Environment]::GetFolderPath('Startup')
$lnk2 = $ws.CreateShortcut((Join-Path $st 'AykarLite_Server.lnk'))
$lnk2.TargetPath = '${safeNode}'
$lnk2.Arguments = '${safeTarget}\\server.js'
$lnk2.WorkingDirectory = '${safeTarget}'
$lnk2.WindowStyle = 7
$lnk2.IconLocation = '${safeTarget}\\app_icon_white_v4.ico,0'
$lnk2.Description = 'AykarLite Local Server'
$lnk2.Save()
`;
    execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], { stdio: 'ignore' });
  } catch (e2) {
    console.log('Shortcut warning:', e2.message);
  }
}

console.log('[3/3] Launching AykarLite...');
const child = spawn(NODE_EXE, [path.join(TARGET, 'launch-app.js')], {
  cwd: TARGET,
  detached: true,
  stdio: 'ignore',
  windowsHide: true
});
child.unref();

console.log('\n======================================================');
console.log('   INSTALLATION COMPLETE!');
console.log('   Store name/logo restored from local database when present.');
console.log('   You can now open AykarLite from your Desktop icon.');
console.log('======================================================');

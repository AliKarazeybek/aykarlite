const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');

const SRC_APP = __dirname;
const TARGET = 'C:\\AykarLite';
const NODE_EXE = process.execPath;

console.log('======================================================');
console.log('   AYKARLITE SHOWROOM MANAGEMENT — INSTALLER v1.2');
console.log('                Powered by Aykarprime');
console.log('======================================================\n');

function copyDirSync(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log(`[1/3] Installing AykarLite to ${TARGET}...`);
copyDirSync(SRC_APP, TARGET);

console.log('[2/3] Creating Desktop & Startup shortcuts...');
const psScript = `
$ws = New-Object -ComObject WScript.Shell
$desk = [Environment]::GetFolderPath('Desktop')
$lnk = $ws.CreateShortcut((Join-Path $desk 'AykarLite.lnk'))
$lnk.TargetPath = '${NODE_EXE.replace(/'/g, "''")}'
$lnk.Arguments = 'launch-app.js'
$lnk.WorkingDirectory = '${TARGET}'
$lnk.WindowStyle = 7
$lnk.IconLocation = '${TARGET}\\app_icon_white_v4.ico,0'
$lnk.Description = 'AykarLite Showroom Management — Powered by Aykarprime'
$lnk.Save()

$st = [Environment]::GetFolderPath('Startup')
$lnk2 = $ws.CreateShortcut((Join-Path $st 'AykarLite_Server.lnk'))
$lnk2.TargetPath = '${NODE_EXE.replace(/'/g, "''")}'
$lnk2.Arguments = 'server.js'
$lnk2.WorkingDirectory = '${TARGET}'
$lnk2.WindowStyle = 7
$lnk2.IconLocation = '${TARGET}\\app_icon_white_v4.ico,0'
$lnk2.Description = 'AykarLite Local Server'
$lnk2.Save()
`;

try {
  execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], { stdio: 'ignore' });
} catch (e) {
  console.log('Shortcut warning:', e.message);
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
console.log('   You can now open AykarLite from your Desktop icon.');
console.log('======================================================');

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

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

function focusExistingWindow() {
  const script = `
$ErrorActionPreference = 'Stop'
Add-Type @"
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class AykarFocus {
  public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder sb, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int cmd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr extra);
  public static IntPtr Found = IntPtr.Zero;
  public static bool Collect(IntPtr h, IntPtr l) {
    if (!IsWindowVisible(h) || Found != IntPtr.Zero) return true;
    var sb = new StringBuilder(512);
    GetWindowText(h, sb, sb.Capacity);
    var t = sb.ToString();
    if (!t.EndsWith(" Management")) return true;
    if (t.Contains(" - Google Chrome") || t.Contains(" - Microsoft Edge")) return true;
    uint pid;
    GetWindowThreadProcessId(h, out pid);
    try {
      var name = System.Diagnostics.Process.GetProcessById((int)pid).ProcessName.ToLowerInvariant();
      if (name != "chrome" && name != "msedge") return true;
    } catch { return true; }
    Found = h;
    return true;
  }
}
"@
[AykarFocus]::Found = [IntPtr]::Zero
[AykarFocus]::EnumWindows([AykarFocus+EnumProc]{ param($h,$l) [AykarFocus]::Collect($h,$l) }, [IntPtr]::Zero) | Out-Null
if ([AykarFocus]::Found -eq [IntPtr]::Zero) { Write-Output 'NONE'; exit 0 }
$hwnd = [AykarFocus]::Found
if ([AykarFocus]::IsIconic($hwnd)) { [void][AykarFocus]::ShowWindow($hwnd, 9) } else { [void][AykarFocus]::ShowWindow($hwnd, 5) }
[AykarFocus]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
[void][AykarFocus]::SetForegroundWindow($hwnd)
[AykarFocus]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
Write-Output 'FOCUSED'
`;
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  const result = spawnSync('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy', 'Bypass',
    '-EncodedCommand', encoded
  ], { encoding: 'utf8', windowsHide: true, timeout: 8000 });
  return String(result.stdout || '').includes('FOCUSED');
}

function getRemoteUrl() {
  try {
    const f = path.join(APP_DIR, 'remote_url.txt');
    if (fs.existsSync(f)) {
      const raw = fs.readFileSync(f, 'utf8').trim().replace(/\/+$/, '');
      if (raw) return /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
    }
  } catch (_) {}
  return '';
}

function findElectronExe() {
  const candidate = path.join(APP_DIR, 'node_modules', 'electron', 'dist', 'electron.exe');
  return fs.existsSync(candidate) ? candidate : '';
}

function launchBrowser(targetUrl) {
  const electronExe = findElectronExe();
  if (electronExe) {
    const args = [APP_DIR];
    if (targetUrl && !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(targetUrl)) {
      args.push(`--remote=${targetUrl}`);
    }
    const child = spawn(electronExe, args, {
      cwd: APP_DIR,
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.unref();
    return;
  }
  const browser = findBrowser();
  const profileDir = path.join(process.env.LOCALAPPDATA || APP_DIR, 'AykarLite', 'AppProfile');
  try { fs.mkdirSync(profileDir, { recursive: true }); } catch (_) {}
  const child = spawn(browser, [`--app=${targetUrl || URL}`, `--user-data-dir=${profileDir}`, '--window-size=1440,900'], {
    cwd: APP_DIR,
    detached: true,
    stdio: 'ignore',
    windowsHide: false
  });
  child.unref();
}

function syncRemoteDesktopShortcut(remoteUrl) {
  return new Promise((resolve) => {
    try {
      const target = `${remoteUrl.replace(/\/+$/, '')}/api/system/brand-shortcut`;
      const client = target.startsWith('https://') ? require('https') : http;
      const req = client.get(target, { timeout: 3000 }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(false);
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (c) => {
          body += c;
          if (body.length > 2 * 1024 * 1024) { req.destroy(); resolve(false); }
        });
        res.on('end', () => {
          try {
            const data = JSON.parse(body);
            if (!data || !data.ok || !data.brandHash) return resolve(false);
            const hashFile = path.join(APP_DIR, '.remote_brand_hash');
            const prevHash = fs.existsSync(hashFile) ? fs.readFileSync(hashFile, 'utf8').trim() : '';
            if (prevHash === data.brandHash) return resolve(true);

            let iconPath = path.join(APP_DIR, 'app_icon_aykar.ico');
            if (data.iconBase64) {
              const customIco = path.join(APP_DIR, 'app_icon_custom.ico');
              fs.writeFileSync(customIco, Buffer.from(data.iconBase64, 'base64'));
              iconPath = customIco;
            } else if (!fs.existsSync(iconPath)) {
              iconPath = path.join(APP_DIR, 'app_icon_white_v4.ico');
            }

            const psScript = path.join(APP_DIR, 'update_desktop_shortcut.ps1');
            if (fs.existsSync(psScript)) {
              spawnSync('powershell.exe', [
                '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psScript,
                '-StoreName', String(data.storeName || 'AykarLite'),
                '-IconPath', iconPath,
                '-AppDir', APP_DIR,
                '-NodeExe', process.execPath
              ], { cwd: APP_DIR, windowsHide: true, timeout: 10000 });
            }
            fs.writeFileSync(hashFile, data.brandHash, 'utf8');
            resolve(true);
          } catch (_) {
            resolve(false);
          }
        });
      });
      req.on('timeout', () => { req.destroy(); resolve(false); });
      req.on('error', () => resolve(false));
    } catch (_) {
      resolve(false);
    }
  });
}

function acquireLaunchDebounceLock() {
  const lockPath = path.join(APP_DIR, '.launch.lock');
  try {
    if (fs.existsSync(lockPath)) {
      const stat = fs.statSync(lockPath);
      if (Date.now() - stat.mtimeMs < 5000) return false;
      fs.unlinkSync(lockPath);
    }
    const fd = fs.openSync(lockPath, 'wx');
    fs.writeSync(fd, String(process.pid));
    fs.closeSync(fd);
    setTimeout(() => { try { fs.unlinkSync(lockPath); } catch (_) {} }, 5000).unref();
    return true;
  } catch (_) {
    return false;
  }
}

async function main() {
  if (focusExistingWindow()) return;
  if (!acquireLaunchDebounceLock()) return;

  const remoteUrl = getRemoteUrl();
  if (remoteUrl) {
    launchBrowser(remoteUrl);
    await syncRemoteDesktopShortcut(remoteUrl);
    return;
  }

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

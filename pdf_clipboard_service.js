// pdf_clipboard_service.js
// Generates real A4 PDF files silently via local Chrome/Edge headless and puts the PDF file onto the Windows Clipboard (CF_HDROP)
// so pressing Ctrl+V in WhatsApp Web / WhatsApp Desktop attaches the PDF file directly!

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn, spawnSync } = require('node:child_process');

const PDF_TMP_DIR = path.join(os.tmpdir(), 'aykarlite-pdfs');

function ensurePdfDir() {
  if (!fs.existsSync(PDF_TMP_DIR)) {
    fs.mkdirSync(PDF_TMP_DIR, { recursive: true });
  }
  // Best-effort cleanup of stale files older than 24 hours
  try {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    for (const f of fs.readdirSync(PDF_TMP_DIR)) {
      const full = path.join(PDF_TMP_DIR, f);
      const st = fs.statSync(full);
      if (st.isFile() && st.mtimeMs < cutoff) {
        try { fs.unlinkSync(full); } catch (e) {}
      }
    }
  } catch (e) {}
}

function findChromiumBrowser() {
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
  return null;
}

function sanitizePdfFilename(name) {
  // Keep readable names (spaces + dots). Only strip Windows-illegal characters.
  let clean = String(name || 'AykarLite Document.pdf')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/_+/g, ' ')
    .trim();
  if (!clean) clean = 'AykarLite Document.pdf';
  if (!clean.toLowerCase().endsWith('.pdf')) clean += '.pdf';
  if (clean.length > 180) {
    const ext = '.pdf';
    clean = clean.slice(0, 180 - ext.length).trim() + ext;
  }
  return clean;
}

function renderHtmlToPdfFile(html, filename) {
  ensurePdfDir();
  const browser = findChromiumBrowser();
  if (!browser) {
    throw new Error('Chrome or Microsoft Edge not found for PDF rendering');
  }

  const safeName = sanitizePdfFilename(filename);
  const pdfPath = path.join(PDF_TMP_DIR, safeName);
  const tmpHtmlPath = path.join(PDF_TMP_DIR, `_render_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.html`);

  // Strip auto-print script if present so headless print-to-pdf never hangs on print dialog
  const cleanHtml = String(html || '').replace(/<script>[\s\S]*?window\.print\(\)[\s\S]*?<\/script>/gi, '');

  fs.writeFileSync(tmpHtmlPath, cleanHtml, 'utf8');
  if (fs.existsSync(pdfPath)) {
    try { fs.unlinkSync(pdfPath); } catch (e) {}
  }

  try {
    const profileDir = path.join(PDF_TMP_DIR, '_chrome_profile');
    if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });
    const fileUrl = 'file:///' + tmpHtmlPath.replace(/\\/g, '/');
    const res = spawnSync(browser, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-extensions',
      '--no-first-run',
      '--disable-default-apps',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-component-update',
      '--mute-audio',
      '--disable-dev-shm-usage',
      '--no-pdf-header-footer',
      `--user-data-dir=${profileDir}`,
      `--print-to-pdf=${pdfPath}`,
      fileUrl
    ], { encoding: 'utf8', timeout: 20000, windowsHide: true });

    if (!fs.existsSync(pdfPath) || fs.statSync(pdfPath).size < 100) {
      throw new Error(`PDF render failed (code ${res.status}): ${(res.stderr || '').slice(0, 200)}`);
    }
    return { pdfPath, fileName: safeName };
  } finally {
    try { if (fs.existsSync(tmpHtmlPath)) fs.unlinkSync(tmpHtmlPath); } catch (e) {}
  }
}

function copyFilesToWindowsClipboard(filePaths) {
  if (process.platform !== 'win32') return false;
  const list = (Array.isArray(filePaths) ? filePaths : [filePaths])
    .map(p => String(p || '').trim())
    .filter(p => p && fs.existsSync(p));
  if (!list.length) return false;
  const adds = list.map(p => `[void]$sc.Add('${p.replace(/'/g, "''")}');`).join(' ');
  const psScript = `Add-Type -AssemblyName System.Windows.Forms; $sc = New-Object System.Collections.Specialized.StringCollection; ${adds} [System.Windows.Forms.Clipboard]::SetFileDropList($sc)`;
  const res = spawnSync('powershell.exe', ['-NoProfile', '-STA', '-Command', psScript], {
    encoding: 'utf8',
    timeout: 10000,
    windowsHide: true
  });
  return res.status === 0;
}

function copyFileToWindowsClipboard(filePath) {
  return copyFilesToWindowsClipboard([filePath]);
}

function renderHtmlToPdfFileAsync(html, filename, subProfile = 'default') {
  return new Promise((resolve, reject) => {
    ensurePdfDir();
    const browser = findChromiumBrowser();
    if (!browser) {
      return reject(new Error('Chrome or Microsoft Edge not found for PDF rendering'));
    }

    const safeName = sanitizePdfFilename(filename);
    const pdfPath = path.join(PDF_TMP_DIR, safeName);
    const tmpHtmlPath = path.join(PDF_TMP_DIR, `_render_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.html`);
    const cleanHtml = String(html || '').replace(/<script>[\s\S]*?window\.print\(\)[\s\S]*?<\/script>/gi, '');

    try {
      fs.writeFileSync(tmpHtmlPath, cleanHtml, 'utf8');
      if (fs.existsSync(pdfPath)) {
        try { fs.unlinkSync(pdfPath); } catch (_) {}
      }
      const profileDir = path.join(PDF_TMP_DIR, `_chrome_profile_${subProfile}`);
      if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });
      const fileUrl = 'file:///' + tmpHtmlPath.replace(/\\/g, '/');

      const child = spawn(browser, [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-extensions',
        '--no-first-run',
        '--disable-default-apps',
        '--disable-background-networking',
        '--disable-sync',
        '--disable-component-update',
        '--mute-audio',
        '--disable-dev-shm-usage',
        '--no-pdf-header-footer',
        `--user-data-dir=${profileDir}`,
        `--print-to-pdf=${pdfPath}`,
        fileUrl
      ], { stdio: 'ignore', windowsHide: true });

      const killTimer = setTimeout(() => {
        try { child.kill('SIGKILL'); } catch (_) {}
      }, 20000);

      child.on('error', (err) => {
        clearTimeout(killTimer);
        try { if (fs.existsSync(tmpHtmlPath)) fs.unlinkSync(tmpHtmlPath); } catch (_) {}
        reject(err);
      });

      child.on('close', (code) => {
        clearTimeout(killTimer);
        try { if (fs.existsSync(tmpHtmlPath)) fs.unlinkSync(tmpHtmlPath); } catch (_) {}
        if (!fs.existsSync(pdfPath) || fs.statSync(pdfPath).size < 100) {
          return reject(new Error(`PDF render failed (code ${code})`));
        }
        resolve({ pdfPath, fileName: safeName });
      });
    } catch (err) {
      try { if (fs.existsSync(tmpHtmlPath)) fs.unlinkSync(tmpHtmlPath); } catch (_) {}
      reject(err);
    }
  });
}

function copyFilesToWindowsClipboardAsync(filePaths) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(false);
    const list = (Array.isArray(filePaths) ? filePaths : [filePaths])
      .map(p => String(p || '').trim())
      .filter(p => p && fs.existsSync(p));
    if (!list.length) return resolve(false);
    const adds = list.map(p => `[void]$sc.Add('${p.replace(/'/g, "''")}');`).join(' ');
    const psScript = `Add-Type -AssemblyName System.Windows.Forms; $sc = New-Object System.Collections.Specialized.StringCollection; ${adds} [System.Windows.Forms.Clipboard]::SetFileDropList($sc)`;
    const child = spawn('powershell.exe', ['-NoProfile', '-STA', '-Command', psScript], {
      stdio: 'ignore',
      windowsHide: true
    });
    const timer = setTimeout(() => {
      try { child.kill(); } catch (_) {}
      resolve(false);
    }, 10000);
    child.on('error', () => { clearTimeout(timer); resolve(false); });
    child.on('close', (code) => { clearTimeout(timer); resolve(code === 0); });
  });
}

function getSafePdfPath(name) {
  const safeName = sanitizePdfFilename(path.basename(String(name || '')));
  const full = path.join(PDF_TMP_DIR, safeName);
  if (!fs.existsSync(full)) return null;
  return { full, safeName };
}

module.exports = {
  renderHtmlToPdfFile,
  renderHtmlToPdfFileAsync,
  copyFileToWindowsClipboard,
  copyFilesToWindowsClipboard,
  copyFilesToWindowsClipboardAsync,
  getSafePdfPath,
  sanitizePdfFilename
};

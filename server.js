const express = require('express');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn, execFileSync } = require('node:child_process');
const { WebSocketServer, WebSocket } = require('ws');
const db = require('./db');
const ExcelJS = require('exceljs');
const dailyReportService = require('./daily_report_service');
const monthlyReportService = require('./monthly_report_service');
const salesReportService = require('./sales_report_service');
const documentService = require('./document_service');
const pdfClipboardService = require('./pdf_clipboard_service');
const warehouseFormService = require('./warehouse_form_service');
const brandService = require('./brand_service');
const hikvisionService = require('./hikvision_service');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 5000;

/** Readable export filenames: "Turco Multilink - Daily Closing Report - 01.12.2026 - 09.12.2026.pdf" */
function formatExportDate(d) {
  const s = String(d || '').trim();
  if (!s) return '';
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, day] = s.slice(0, 10).split('-');
    return `${day}.${m}.${y}`;
  }
  return s.replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ').replace(/\s+/g, ' ').trim();
}
function formatExportDateRange(start, end) {
  const a = formatExportDate(start);
  const b = formatExportDate(end);
  if (a && b && a !== b) return `${a} - ${b}`;
  return a || b || '';
}
function cleanExportPart(s) {
  return String(s || '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function buildExportFileName(parts, ext) {
  const name = (Array.isArray(parts) ? parts : [parts])
    .map(cleanExportPart)
    .filter(Boolean)
    .join(' - ');
  const e = String(ext || 'bin').replace(/^\./, '');
  return `${name || 'AykarLite'}.${e}`;
}
function setDownloadFilename(res, fileName) {
  const safe = cleanExportPart(fileName) || 'download.bin';
  const ascii = safe.replace(/[^\x20-\x7E]/g, '_').replace(/"/g, '');
  const encoded = encodeURIComponent(safe);
  res.setHeader('Content-Disposition', `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`);
}

// --- image sanitization helper (stored in DB, lazy-loaded via /:id/image) ---
function sanitizeImageDataUrl(val) {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  if (!s) return '';
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return '';
  if (s.length > 2600000) return ''; // ~2MB base64 cap
  return s;
}

// --- sale_items helpers (modal: name / qty / price) ---
function parseSaleItemsMoney(v) {
  const cleaned = String(v || '').replace(/[^\d]/g, '');
  return cleaned ? parseInt(cleaned, 10) : 0;
}

function parseLegacySaleItemsText(itemsStr) {
  if (!itemsStr || !String(itemsStr).trim()) return [];
  return String(itemsStr).split(',').map((part) => {
    let text = part.trim();
    if (!text) return null;
    let unitPrice = 0;
    const priceM = text.match(/@\s*([\d.,]+)/);
    if (priceM) {
      unitPrice = parseSaleItemsMoney(priceM[1]) || 0;
      text = text.replace(/@\s*[\d.,]+/g, '').trim();
    }
    text = text.replace(/\(\s*(GIFT|HEDİYE)\s*\)/gi, '').trim();
    let qty = 1;
    const prefixM = text.match(/^(\d+)\s*[xX×]\s+(.+)$/);
    const suffixM = text.match(/^(.+?)\s*\(\s*(\d+)\s*(?:PCS|ADET)?\s*\)$/i);
    if (prefixM) {
      qty = Math.max(1, parseInt(prefixM[1], 10) || 1);
      text = prefixM[2].trim();
    } else if (suffixM) {
      text = suffixM[1].trim();
      qty = Math.max(1, parseInt(suffixM[2], 10) || 1);
    }
    return text ? { name: text, qty, unit_price: unitPrice } : null;
  }).filter(Boolean);
}

function normalizeSaleLineItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((it, idx) => {
    const name = String(it.name || it.product_name || '').trim();
    if (!name) return null;
    const qty = Math.max(1, parseInt(it.qty ?? it.quantity ?? 1, 10) || 1);
    const unit_price = Math.max(0, parseFloat(it.unit_price ?? it.price ?? it.unitPrice ?? 0) || 0);
    const location = String(it.location ?? it.loc ?? '').trim();
    const id = parseInt(it.id, 10) || null;
    const product_id = parseInt(it.product_id, 10) || null;
    const image_data = it.image_data !== undefined ? sanitizeImageDataUrl(it.image_data) : undefined;
    return { id, product_id, name, qty, unit_price, location, sort_order: idx, image_data };
  }).filter(Boolean);
}

function buildSaleItemsSummaryText(lines) {
  return (lines || []).map((it) => {
    let str = it.qty > 1 ? `${it.qty}x ${it.name}` : it.name;
    if (it.unit_price > 0) str += ` @ ${Math.round(it.unit_price)}`;
    return str;
  }).join(', ');
}

function resolveSaleLineItemsFromBody(body) {
  let lines = normalizeSaleLineItems(body && body.line_items);
  if (!lines.length) lines = normalizeSaleLineItems(body && body.sale_items);
  if (!lines.length && body && body.items) lines = parseLegacySaleItemsText(body.items);
  return lines;
}

function replaceSaleItems(saleId, lines) {
  const existingRows = db.prepare('SELECT id, image_data FROM sale_items WHERE sale_id = ?').all(saleId);
  const existingImageById = new Map();
  for (const r of existingRows) {
    if (r.image_data) existingImageById.set(r.id, r.image_data);
  }
  db.prepare('DELETE FROM sale_items WHERE sale_id = ?').run(saleId);
  if (!lines || !lines.length) return;
  const ins = db.prepare(
    'INSERT INTO sale_items (sale_id, name, qty, unit_price, location, sort_order, image_data) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const getProdImg = db.prepare('SELECT image_data FROM products WHERE id = ?');
  lines.forEach((it, idx) => {
    let img = '';
    if (it.image_data !== undefined) {
      img = it.image_data;
    } else if (it.product_id) {
      const p = getProdImg.get(it.product_id);
      if (p && p.image_data) img = p.image_data;
    } else if (it.id && existingImageById.has(it.id)) {
      img = existingImageById.get(it.id);
    }
    ins.run(saleId, it.name, it.qty, it.unit_price, String(it.location || '').trim(), it.sort_order != null ? it.sort_order : idx, img);
  });
}

function getSaleLineItems(saleId) {
  return db.prepare(
    `SELECT id, name, qty, unit_price, location, sort_order,
            CASE WHEN LENGTH(COALESCE(image_data, '')) > 0 THEN 1 ELSE 0 END AS has_image
     FROM sale_items WHERE sale_id = ? ORDER BY sort_order ASC, id ASC`
  ).all(saleId);
}

function attachSaleLineItems(sales) {
  const list = Array.isArray(sales) ? sales : (sales ? [sales] : []);
  if (!list.length) return Array.isArray(sales) ? [] : sales;
  const ids = list.map((s) => s.id).filter(Boolean);
  if (!ids.length) {
    return Array.isArray(sales)
      ? list.map((s) => ({ ...s, line_items: [], is_delivered: false, delivered_date: '', source_locations: '' }))
      : { ...sales, line_items: [], is_delivered: false, delivered_date: '', source_locations: '' };
  }
  const placeholders = ids.map(() => '?').join(',');
  const rows = db.prepare(
    `SELECT id, sale_id, name, qty, unit_price, location, sort_order,
            CASE WHEN LENGTH(COALESCE(image_data, '')) > 0 THEN 1 ELSE 0 END AS has_image
     FROM sale_items WHERE sale_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`
  ).all(...ids);
  const bySale = new Map();
  for (const r of rows) {
    if (!bySale.has(r.sale_id)) bySale.set(r.sale_id, []);
    bySale.get(r.sale_id).push({
      id: r.id,
      name: r.name,
      qty: r.qty,
      unit_price: r.unit_price,
      location: r.location || '',
      sort_order: r.sort_order,
      has_image: r.has_image ? 1 : 0
    });
  }

  // Real delivery truth from deliveries table (exclude partial deliveries)
  const deliveredByReceipt = new Map();
  try {
    const delivRows = db.prepare(`
      SELECT UPPER(TRIM(receipt_no)) AS rn, delivery_date, status
      FROM deliveries
      WHERE receipt_no IS NOT NULL AND TRIM(receipt_no) != ''
        AND (
          UPPER(COALESCE(status, '')) LIKE '%DELIVER%'
          OR UPPER(COALESCE(status, '')) LIKE '%GİTTİ%'
          OR UPPER(COALESCE(status, '')) LIKE '%GITTI%'
          OR UPPER(COALESCE(status, '')) LIKE '%TESLİM%'
          OR UPPER(COALESCE(status, '')) LIKE '%TESLIM%'
        )
        AND UPPER(COALESCE(status, '')) NOT LIKE '%PARTIAL%'
        AND UPPER(COALESCE(status, '')) NOT LIKE '%PARÇA%'
      ORDER BY id DESC
    `).all();
    for (const d of delivRows) {
      if (d.rn && !deliveredByReceipt.has(d.rn)) {
        deliveredByReceipt.set(d.rn, d.delivery_date || '');
      }
    }
  } catch (_) {}

  // Secondary source fallback from warehouse_reservations when older delivered sale has empty item locations
  const resStatusBySale = new Map();
  try {
    const resRows = db.prepare(`SELECT sale_id, product_status FROM warehouse_reservations WHERE sale_id IN (${placeholders})`).all(...ids);
    for (const rr of resRows) {
      if (rr.sale_id && rr.product_status) resStatusBySale.set(rr.sale_id, String(rr.product_status).trim());
    }
  } catch (_) {}

  const DELIVERED_TOKENS = new Set(['DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ']);
  const NON_SOURCE_TOKENS = new Set(['DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ', 'PENDING', 'BEKLEMEDE', 'CANCELLED', 'İPTAL', 'IPTAL', '']);

  const mapped = list.map((s) => {
    const items = bySale.get(s.id) || [];
    const uniqueLocs = Array.from(new Set(
      items
        .map((it) => String(it.location || '').trim())
        .filter((loc) => loc && !warehouseFormService.isServiceFeeLocation(loc))
    ));
    const rawStU = String(s.status || '').trim().toUpperCase();
    const rnU = String(s.receipt_no || '').trim().toUpperCase();
    const hasDelivRow = rnU ? deliveredByReceipt.has(rnU) : false;
    const isDelivered = !Number(s.is_cancelled) && (hasDelivRow || DELIVERED_TOKENS.has(rawStU));
    const deliveredDate = hasDelivRow ? (deliveredByReceipt.get(rnU) || '') : '';

    let sourceLocs = uniqueLocs.join(', ');
    if (!sourceLocs && !NON_SOURCE_TOKENS.has(rawStU)) {
      sourceLocs = String(s.status || '').trim();
    }
    if (!sourceLocs && resStatusBySale.has(s.id)) {
      const wrSt = resStatusBySale.get(s.id);
      if (!NON_SOURCE_TOKENS.has(wrSt.toUpperCase())) sourceLocs = wrSt;
    }

    return {
      ...s,
      line_items: items,
      is_delivered: isDelivered,
      delivered_date: deliveredDate,
      source_locations: sourceLocs
    };
  });
  return Array.isArray(sales) ? mapped : mapped[0];
}

// Shared sales list filters — screen, Excel and PDF must use the same rules
function buildSalesListQuery(filters = {}) {
  const { search, staff, status, startDate, endDate } = filters;
  let query = 'SELECT * FROM sales WHERE COALESCE(is_cancelled, 0) = 0';
  const params = [];

  const deliveredSubquery = `UPPER(TRIM(receipt_no)) IN (
    SELECT UPPER(TRIM(receipt_no)) FROM deliveries
    WHERE receipt_no IS NOT NULL AND TRIM(receipt_no) != ''
      AND (
        UPPER(COALESCE(status, '')) LIKE '%DELIVER%'
        OR UPPER(COALESCE(status, '')) LIKE '%GİTTİ%'
        OR UPPER(COALESCE(status, '')) LIKE '%GITTI%'
        OR UPPER(COALESCE(status, '')) LIKE '%TESLİM%'
        OR UPPER(COALESCE(status, '')) LIKE '%TESLIM%'
      )
      AND UPPER(COALESCE(status, '')) NOT LIKE '%PARTIAL%'
      AND UPPER(COALESCE(status, '')) NOT LIKE '%PARÇA%'
  )`;

  if (search) {
    query += ' AND (receipt_no LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR items LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }
  if (staff && staff !== 'ALL') {
    query += ' AND sales_staff = ?';
    params.push(staff);
  }
  if (status && status !== 'ALL') {
    if (status === 'WITH_BALANCE') {
      query += ' AND balance > 0';
    } else if (status === 'PAID_IN_FULL') {
      query += ' AND balance <= 0';
    } else if (status === 'DELIVERED') {
      query += ` AND (UPPER(TRIM(status)) IN ('DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ') OR ${deliveredSubquery})`;
    } else if (status === 'PENDING_DELIVERY') {
      query += ` AND UPPER(TRIM(status)) NOT IN ('DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ') AND NOT (${deliveredSubquery})`;
    } else {
      query += ' AND UPPER(TRIM(status)) = ?';
      params.push(String(status).trim().toUpperCase());
    }
  }
  if (startDate) {
    const sClean = String(startDate).replace(/-/g, '').replace(/\./g, '');
    const sVal = sClean.length === 8 && String(startDate).includes('.')
      ? String(startDate).split('.').reverse().join('')
      : sClean;
    query += ' AND (substr(date, 7, 4) || substr(date, 4, 2) || substr(date, 1, 2)) >= ?';
    params.push(sVal);
  }
  if (endDate) {
    const eClean = String(endDate).replace(/-/g, '').replace(/\./g, '');
    const eVal = eClean.length === 8 && String(endDate).includes('.')
      ? String(endDate).split('.').reverse().join('')
      : eClean;
    query += ' AND (substr(date, 7, 4) || substr(date, 4, 2) || substr(date, 1, 2)) <= ?';
    params.push(eVal);
  }

  query += " ORDER BY CAST(substr(receipt_no, instr(receipt_no, '/') + 1) AS INTEGER) DESC, (substr(date, 7, 4) || substr(date, 4, 2) || substr(date, 1, 2)) DESC, id DESC";
  return { query, params };
}

function fetchSalesByFilters(filters = {}) {
  const { query, params } = buildSalesListQuery(filters);
  return db.prepare(query).all(...params);
}

function formatSalesStatusFilterLabel(status, lang = 'en') {
  const isTr = lang === 'tr';
  const s = String(status || 'ALL');
  if (!s || s === 'ALL') return isTr ? 'Tüm Durumlar' : 'All Statuses';
  if (s === 'WITH_BALANCE') return isTr ? 'Bakiyeli' : 'With Balance';
  if (s === 'PAID_IN_FULL') return isTr ? 'Tam Ödendi' : 'Paid in Full';
  if (s === 'DELIVERED') return isTr ? 'Teslim Edildi' : 'Delivered';
  if (s === 'PENDING_DELIVERY') return isTr ? 'Teslim Bekleyen' : 'Pending Delivery';
  return s;
}

app.use(express.json({ limit: '25mb' }));

// Global 5-second duplicate-POST shield (blocks accidental double-clicks / retries across all POST endpoints)
const recentPostSubmissions = new Map();
app.use('/api', (req, res, next) => {
  if (req.method !== 'POST') return next();
  if (/\/(copy-pdf|reload|backup|restore|update|check)/i.test(req.path)) return next();
  try {
    const now = Date.now();
    if (recentPostSubmissions.size > 200) {
      for (const [k, ts] of recentPostSubmissions.entries()) {
        if (now - ts > 6000) recentPostSubmissions.delete(k);
      }
    }
    const pinHdr = String(req.headers['x-manager-pin'] || '').trim();
    const sig = `${req.path}|${JSON.stringify(req.body || {})}|${pinHdr}`;
    const lastTs = recentPostSubmissions.get(sig);
    if (lastTs && (now - lastTs) < 5000) {
      let langIsTr = false;
      try {
        const lr = db.prepare("SELECT value FROM settings WHERE key = 'app_lang'").get();
        langIsTr = Boolean(lr && lr.value === 'tr');
      } catch (_) {}
      return res.status(409).json({
        code: 'DUPLICATE_SUBMIT',
        error: langIsTr
          ? 'Bu kayıt az önce gönderildi, mükerrer kayıt engellendi.'
          : 'Duplicate submission blocked (already sent a moment ago).'
      });
    }
    recentPostSubmissions.set(sig, now);
    res.on('finish', () => {
      if (res.statusCode >= 400) recentPostSubmissions.delete(sig);
    });
  } catch (_) {}
  next();
});
app.get('/api/brand/mobile-icon.png', (req, res) => {
  try {
    const rows = db.prepare("SELECT key, value FROM settings WHERE key IN ('store_logo_image', 'doc_logo_image', 'store_logo')").all();
    const byKey = new Map(rows.map(r => [r.key, r.value]));
    const candidates = [byKey.get('store_logo_image'), byKey.get('doc_logo_image'), byKey.get('store_logo')];
    for (const val of candidates) {
      if (!val) continue;
      const m = String(val).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (m) {
        res.setHeader('Content-Type', m[1]);
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(Buffer.from(m[2], 'base64'));
      }
    }
  } catch (_) {}
  const fallback = path.join(__dirname, 'public', 'icon-256.png');
  if (fs.existsSync(fallback)) return res.sendFile(fallback);
  res.status(404).end();
});

app.get('/manifest.json', (req, res) => {
  let storeName = 'AykarLite';
  try {
    const row = db.prepare("SELECT value FROM settings WHERE key = 'store_name'").get();
    if (row && row.value && String(row.value).trim()) {
      storeName = String(row.value).trim();
    }
  } catch (_) {}
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.json({
    name: storeName,
    short_name: storeName.slice(0, 24),
    start_url: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    icons: [
      {
        src: '/api/brand/mobile-icon.png',
        sizes: '256x256',
        type: 'image/png',
        purpose: 'any maskable'
      }
    ]
  });
});

app.get(['/', '/index.html'], (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  try {
    const row = db.prepare("SELECT value FROM settings WHERE key = 'store_name'").get();
    const storeName = (row && row.value ? String(row.value).trim() : '') || '';
    if (storeName) {
      const esc = storeName.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      html = html
        .replace('<meta name="apple-mobile-web-app-title" content="AykarLite">', `<meta name="apple-mobile-web-app-title" content="${esc}">`)
        .replace('<title>AykarLite - Powered by Aykarprime</title>', `<title>${esc}</title>`);
    }
  } catch (_) {}
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(html);
});

// Blocked Remote IP Guard (Main Terminal PC 127.0.0.1 / ::1 can never be blocked)
app.use((req, res, next) => {
  try {
    const rawIp = String((req.socket && req.socket.remoteAddress) || req.ip || '').replace(/^::ffff:/, '');
    const isLocal = !rawIp || rawIp === '127.0.0.1' || rawIp === '::1';
    if (!isLocal && typeof isClientIpBlocked === 'function' && isClientIpBlocked(rawIp)) {
      if (req.path.startsWith('/api')) {
        return res.status(403).json({ error: 'Access blocked by administrator', blocked: true });
      }
      res.status(403).setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Access Blocked</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1120;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center;"><div style="max-width:420px;background:#111827;border:1px solid #334155;border-radius:14px;padding:28px 24px;box-shadow:0 20px 50px rgba(0,0,0,0.5);"><div style="font-size:40px;margin-bottom:10px;">⛔</div><h2 style="margin:0 0 8px;font-size:18px;color:#f87171;">Erişim Yönetici Tarafından Durduruldu</h2><p style="margin:0 0 18px;font-size:13px;color:#94a3b8;line-height:1.5;">Access to AykarLite from this device (${rawIp}) has been paused by the administrator.<br>Engel kaldırıldığında yeniden bağlanabilirsiniz.</p><button onclick="location.reload()" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:9px 18px;font-weight:700;cursor:pointer;font-size:13px;">Yeniden Dene / Retry</button></div></body></html>`);
    }
  } catch (_) {}
  next();
});

app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    } else if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    } else if (filePath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

// Network IP Helper
function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

function getTodayStr() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}.${m}.${y}`;
}

// WebSocket Real-time Broadcast
function broadcast(type, payload) {
  const msg = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

function getClientDeviceNames() {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('client_device_names');
    if (row && row.value) {
      const obj = JSON.parse(row.value);
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
    }
  } catch (_) {}
  return {};
}

function setClientDeviceName(ip, name) {
  const cleanIp = String(ip || '').trim();
  if (!cleanIp) return;
  const map = getClientDeviceNames();
  const cleanName = String(name || '').trim().slice(0, 40);
  if (cleanName) map[cleanIp] = cleanName;
  else delete map[cleanIp];
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('client_device_names', JSON.stringify(map));
}

function getBlockedClientIps() {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('blocked_client_ips');
    if (row && row.value) {
      const arr = JSON.parse(row.value);
      if (Array.isArray(arr)) return arr.map(x => String(x || '').trim()).filter(Boolean);
    }
  } catch (_) {}
  return [];
}

function isClientIpBlocked(ip) {
  const cleanIp = String(ip || '').replace(/^::ffff:/, '').trim();
  if (!cleanIp || cleanIp === '127.0.0.1' || cleanIp === '::1') return false;
  return getBlockedClientIps().includes(cleanIp);
}

function setBlockedClientIp(ip, blocked) {
  const cleanIp = String(ip || '').replace(/^::ffff:/, '').trim();
  if (!cleanIp || cleanIp === '127.0.0.1' || cleanIp === '::1') return false;
  const set = new Set(getBlockedClientIps());
  if (blocked) set.add(cleanIp);
  else set.delete(cleanIp);
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('blocked_client_ips', JSON.stringify(Array.from(set)));
  return true;
}

function getRemoteClientsSnapshot() {
  const namesMap = getClientDeviceNames();
  const blockedIps = getBlockedClientIps();
  const byIp = new Map();
  wss.clients.forEach(client => {
    if (client.readyState !== WebSocket.OPEN) return;
    const meta = client._clientMeta;
    if (!meta || meta.isLocal) return;
    if (!byIp.has(meta.ip)) {
      byIp.set(meta.ip, {
        ip: meta.ip,
        device: meta.device || 'Laptop',
        deviceKind: meta.deviceKind || 'laptop',
        customName: namesMap[meta.ip] || '',
        currentView: meta.currentView || '',
        currentViewLabel: meta.currentViewLabel || '',
        connectedAt: meta.connectedAt,
        tabs: 1
      });
    } else {
      const entry = byIp.get(meta.ip);
      entry.tabs += 1;
      if (meta.currentView) {
        entry.currentView = meta.currentView;
        entry.currentViewLabel = meta.currentViewLabel || entry.currentViewLabel;
      }
    }
  });
  const clients = Array.from(byIp.values());
  const blocked = blockedIps.map(ip => ({ ip, customName: namesMap[ip] || '' }));
  return { count: clients.length, clients, blocked };
}

function sendToClientIp(targetIp, payloadObj) {
  const cleanIp = String(targetIp || '').trim();
  if (!cleanIp) return 0;
  const raw = JSON.stringify(payloadObj);
  let sent = 0;
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN && client._clientMeta && !client._clientMeta.isLocal && client._clientMeta.ip === cleanIp) {
      try {
        client.send(raw);
        sent += 1;
      } catch (_) {}
    }
  });
  return sent;
}

function disconnectClientIp(targetIp) {
  const cleanIp = String(targetIp || '').trim();
  if (!cleanIp) return 0;
  let closed = 0;
  wss.clients.forEach(client => {
    if (client._clientMeta && !client._clientMeta.isLocal && client._clientMeta.ip === cleanIp) {
      try {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ type: 'CLIENT_BLOCKED', message: 'Access blocked by administrator' }));
        }
        setTimeout(() => { try { client.close(4003, 'Blocked by administrator'); } catch (_) {} }, 120);
        closed += 1;
      } catch (_) {}
    }
  });
  return closed;
}

function broadcastRemoteClients() {
  broadcast('REMOTE_CLIENTS_UPDATED', getRemoteClientsSnapshot());
}

function detectClientDevice(uaRaw) {
  const ua = String(uaRaw || '');
  if (/Smart[- ]?TV|BRAVIA|AppleTV|HbbTV|WebOS|Tizen|CrKey|AFT[A-Z]|Android TV|GoogleTV|Roku|Viera|NetCast/i.test(ua)) {
    return { kind: 'tv', label: 'TV' };
  }
  if (/iPad|Tablet|PlayBook|Silk\/|Kindle|Android(?!.*Mobile)/i.test(ua)
      || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    return { kind: 'tablet', label: 'Tablet' };
  }
  if (/iPhone|iPod|Android.*Mobile|Mobile|Windows Phone|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return { kind: 'phone', label: 'Phone' };
  }
  // Desktop / laptop browsers share the same UA family — show as laptop (store terminal)
  return { kind: 'laptop', label: 'Laptop' };
}

wss.on('connection', (ws, req) => {
  const rawIp = String((req && req.socket && req.socket.remoteAddress) || '').replace(/^::ffff:/, '');
  const isLocal = !rawIp || rawIp === '127.0.0.1' || rawIp === '::1';
  if (!isLocal && isClientIpBlocked(rawIp)) {
    try { ws.send(JSON.stringify({ type: 'CLIENT_BLOCKED', message: 'Access blocked by administrator' })); } catch (_) {}
    try { ws.close(4003, 'Blocked by administrator'); } catch (_) {}
    return;
  }
  const ua = String((req && req.headers && req.headers['user-agent']) || '');
  const detected = detectClientDevice(ua);
  ws._clientMeta = {
    ip: rawIp || 'unknown',
    device: detected.label,
    deviceKind: detected.kind,
    currentView: 'dashboard',
    currentViewLabel: 'Dashboard',
    isLocal,
    connectedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  };
  ws.send(JSON.stringify({
    type: 'CONNECTED',
    message: 'AykarLite Real-time Sync Bağlandı',
    localIp: getLocalIp(),
    remoteClients: getRemoteClientsSnapshot()
  }));
  if (!isLocal) broadcastRemoteClients();
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw || ''));
      if (!msg || !ws._clientMeta || ws._clientMeta.isLocal) return;
      if (msg.type === 'CLIENT_HELLO') {
        const touch = Number(msg.touch) || 0;
        const sw = Number(msg.screenWidth) || 0;
        let changed = false;
        let nextKind = ws._clientMeta.deviceKind;
        let nextLabel = ws._clientMeta.device;
        if (touch > 0 && sw > 0 && sw <= 520) {
          nextKind = 'phone';
          nextLabel = 'Phone';
        } else if (touch > 0 && sw > 520 && sw <= 1100 && nextKind === 'laptop') {
          nextKind = 'tablet';
          nextLabel = 'Tablet';
        }
        if (nextKind !== ws._clientMeta.deviceKind) {
          ws._clientMeta.deviceKind = nextKind;
          ws._clientMeta.device = nextLabel;
          changed = true;
        }
        if (msg.view && String(msg.view) !== ws._clientMeta.currentView) {
          ws._clientMeta.currentView = String(msg.view).slice(0, 48);
          ws._clientMeta.currentViewLabel = String(msg.viewLabel || msg.view).slice(0, 64);
          changed = true;
        }
        if (changed) broadcastRemoteClients();
      } else if (msg.type === 'CLIENT_VIEW') {
        const nextView = String(msg.view || '').slice(0, 48);
        const nextLabel = String(msg.viewLabel || nextView).slice(0, 64);
        if (nextView && (nextView !== ws._clientMeta.currentView || nextLabel !== ws._clientMeta.currentViewLabel)) {
          ws._clientMeta.currentView = nextView;
          ws._clientMeta.currentViewLabel = nextLabel;
          broadcastRemoteClients();
        }
      }
    } catch (_) {}
  });
  ws.on('close', () => {
    if (!isLocal) setTimeout(broadcastRemoteClients, 150);
  });
});

function getConfiguredManagerPin() {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('manager_pin');
    return row && row.value ? String(row.value).trim() : '';
  } catch (_) {
    return '';
  }
}

function hasAnyOverridePin() {
  if (getConfiguredManagerPin()) return true;
  try {
    const r = db.prepare("SELECT COUNT(*) as c FROM staff WHERE active = 1 AND TRIM(COALESCE(pin, '')) != ''").get();
    return Boolean(r && r.c > 0);
  } catch (_) {
    return false;
  }
}

function resolvePinActor(suppliedPin) {
  const clean = String(suppliedPin || '').trim();
  if (!clean) return null;
  try {
    const staffMatch = db.prepare("SELECT id, name, role FROM staff WHERE active = 1 AND TRIM(COALESCE(pin, '')) = ? LIMIT 1").get(clean);
    if (staffMatch) {
      return { name: staffMatch.name, role: staffMatch.role || 'ASSISTANT', source: 'STAFF_PIN' };
    }
  } catch (_) {}
  const sharedPin = getConfiguredManagerPin();
  if (sharedPin && clean === sharedPin) {
    return { name: 'Manager (Shared PIN)', role: 'MANAGER', source: 'SHARED_PIN' };
  }
  return null;
}

function getAuditModuleAndSummary(req) {
  const p = String(req.path || '').replace(/^\/api(?=\/|$)/i, '');
  const b = (req.body && typeof req.body === 'object') ? req.body : {};
  const before = req._auditBefore || null;
  let module = 'System';
  if (/^\/sales\/\d+\/payments/i.test(p) || /^\/sale-payments/i.test(p)) module = 'Payments';
  else if (/^\/sales/i.test(p)) module = 'Sales';
  else if (/^\/deliveries/i.test(p)) module = 'Deliveries';
  else if (/^\/reservations/i.test(p)) module = 'Item Reservation';
  else if (/^\/production-forms/i.test(p)) module = 'Production Form';
  else if (/^\/item-requests/i.test(p)) module = 'Item Request';
  else if (/^\/customer-followups/i.test(p)) module = 'Daily Follow-up';
  else if (/^\/sale-followups/i.test(p)) module = 'Delivery & Balance';
  else if (/^\/expenses|^\/petty-cash/i.test(p)) module = 'Expenses / Cash';
  else if (/^\/offers/i.test(p)) module = 'Quotes & Offers';
  else if (/^\/complaints/i.test(p)) module = 'Complaints';
  else if (/^\/pr/i.test(p)) module = 'PR & Outreach';
  else if (/^\/staff/i.test(p)) module = 'Staff';
  else if (/^\/products|^\/stock/i.test(p)) module = 'Inventory / Stock';
  else if (/^\/tasks/i.test(p)) module = 'Tasks';
  else if (/^\/daily-product/i.test(p)) module = 'Product Transfers';
  else if (/^\/banks/i.test(p)) module = 'Banks';
  else if (/^\/settings|^\/security|^\/preferences/i.test(p)) module = 'Settings';
  else if (/^\/database|^\/backup/i.test(p)) module = 'Database';

  // Rich, human-readable action summaries by module
  if (module === 'Staff') {
    const staffName = String(b.name || (before && before.name) || '').trim() || 'Staff';
    if (req.method === 'POST') {
      const roleStr = b.role ? ` (${String(b.role).trim()})` : '';
      const pinNote = b.pin ? ' • PIN set' : '';
      return { module, summary: `Added ${staffName}${roleStr}${pinNote}`.slice(0, 220) };
    }
    if (req.method === 'DELETE') {
      return { module, summary: `Removed staff: ${staffName}`.slice(0, 220) };
    }
    const changes = [];
    if (before) {
      const oldPin = String(before.pin || '').trim();
      const hasPinKey = Object.prototype.hasOwnProperty.call(b, 'pin');
      const newPin = hasPinKey ? String(b.pin || '').trim() : oldPin;
      if (hasPinKey && newPin !== oldPin) {
        if (!oldPin && newPin) changes.push('Personal PIN set');
        else if (oldPin && !newPin) changes.push('Personal PIN removed');
        else changes.push('Personal PIN changed');
      }
      if (b.active !== undefined && Number(b.active) !== Number(before.active)) {
        changes.push(Number(b.active) === 1 ? 'Set to Active' : 'Set to Inactive');
      }
      if (b.role && String(b.role).trim() !== String(before.role || '').trim()) {
        changes.push(`Role: ${before.role || '-'} → ${String(b.role).trim()}`);
      }
      if (b.name && String(b.name).trim() !== String(before.name || '').trim()) {
        changes.push(`Renamed: ${before.name} → ${String(b.name).trim()}`);
      }
      if (b.avatar && String(b.avatar) !== String(before.avatar || '')) {
        changes.push('Profile photo updated');
      }
    }
    const detail = changes.length ? changes.join(', ') : 'Profile updated';
    return { module, summary: `${staffName} — ${detail}`.slice(0, 220) };
  }

  if (/^\/attendance\/override/i.test(p)) {
    const sName = String(b.staffName || b.empNo || '').trim();
    const dRange = (b.startDate && b.endDate && b.startDate !== b.endDate)
      ? `${b.startDate} → ${b.endDate}`
      : (b.startDate || '');
    const noteStr = b.note ? ` (${String(b.note).trim()})` : '';
    return { module: 'Attendance', summary: `${sName} • ${dRange} • ${String(b.status || '').trim()}${noteStr}`.slice(0, 220) };
  }

  if (/^\/security\/pin/i.test(p)) {
    const rawPin = String(b.pin || '').trim();
    return { module: 'Settings', summary: rawPin ? 'Shared Manager Override PIN updated' : 'Shared Manager Override PIN disabled' };
  }

  if (/^\/settings/i.test(p)) {
    const labelMap = {
      store_name: 'Store Name', store_sub: 'Store Subtitle', store_phone: 'Phone',
      store_address: 'Address', monthly_sales_target: 'Monthly Target',
      store_logo_image: 'Store Logo', app_lang: 'Language', app_theme: 'Theme',
      invoice_footer: 'Invoice Footer', waybill_footer: 'Waybill Footer'
    };
    const keys = Object.keys(b).filter(k => b[k] !== undefined).map(k => labelMap[k] || k);
    const desc = keys.length ? `Updated: ${keys.slice(0, 5).join(', ')}${keys.length > 5 ? '…' : ''}` : 'Updated store settings';
    return { module: 'Settings', summary: desc.slice(0, 220) };
  }

  if (/^\/preferences/i.test(p)) {
    const prefParts = [];
    if (b.lang) prefParts.push(`Language: ${String(b.lang).toUpperCase()}`);
    if (b.theme) prefParts.push(`Theme: ${String(b.theme)}`);
    return { module: 'Settings', summary: prefParts.length ? `Preferences (${prefParts.join(', ')})` : 'Preferences updated' };
  }

  if (module === 'Database') {
    if (/restore/i.test(p)) return { module, summary: 'Database restored from backup' };
    return { module, summary: 'Manual database backup created' };
  }

  if (module === 'Payments') {
    const amt = parseFloat(b.amount);
    const amtStr = !isNaN(amt) && amt > 0 ? `₦ ${Math.round(amt).toLocaleString('en-US')}` : '';
    const ch = b.payment_channel ? ` (${String(b.payment_channel).trim()})` : '';
    const rcpt = (before && before.receipt_no) || b.receipt_no || '';
    const cust = (before && before.customer_name) || '';
    const pArr = [rcpt, cust, amtStr ? `Payment ${amtStr}${ch}` : 'Payment recorded'].filter(Boolean);
    return { module, summary: pArr.join(' • ').slice(0, 220) };
  }

  if (module === 'Sales') {
    const rcpt = String(b.receipt_no || (before && before.receipt_no) || '').trim();
    const cust = String(b.customer_name || (before && before.customer_name) || '').trim();
    const amt = parseFloat(b.total_amount ?? b.amount ?? (before && before.total_amount));
    const amtStr = !isNaN(amt) && amt > 0 ? `₦ ${Math.round(amt).toLocaleString('en-US')}` : '';
    if (req.method === 'DELETE') {
      return { module, summary: [`Deleted Sale ${rcpt}`.trim(), cust, amtStr].filter(Boolean).join(' • ').slice(0, 220) };
    }
    if (req.method === 'PATCH' && /\/cancel-toggle$/i.test(p)) {
      const isCancel = !!(b && b.cancel);
      const nextSt = isCancel ? 'CANCELLED' : ((before && before.prev_status) || 'ACTIVE');
      const note = isCancel ? ' — Cancelled (Hidden)' : ` — Restored (${nextSt})`;
      return { module, summary: (`${rcpt}${cust ? ' • ' + cust : ''}${note}`).slice(0, 220) };
    }
    if (req.method === 'PUT' && before) {
      const ch = [];
      if (b.status && String(b.status).trim() !== String(before.status || '').trim()) ch.push(`Status: ${before.status || '-'} → ${String(b.status).trim()}`);
      if (b.total_amount !== undefined && Number(b.total_amount) !== Number(before.total_amount)) ch.push(`Total: ₦ ${Math.round(Number(b.total_amount)).toLocaleString('en-US')}`);
      if (b.paid_amount !== undefined && Number(b.paid_amount) !== Number(before.paid_amount)) ch.push(`Paid: ₦ ${Math.round(Number(b.paid_amount)).toLocaleString('en-US')}`);
      const note = ch.length ? ` — ${ch.join(', ')}` : ' — Updated';
      return { module, summary: (`${rcpt}${cust ? ' • ' + cust : ''}${note}`).slice(0, 220) };
    }
    return { module, summary: [rcpt, cust, amtStr].filter(Boolean).join(' • ').slice(0, 220) };
  }

  if (module === 'Product Transfers') {
    const item = String(b.item_name || (before && before.item_name) || '').trim();
    const fromL = String(b.from_location || (before && before.from_location) || '').trim();
    const toL = String(b.to_location || (before && before.to_location) || '').trim();
    const route = (fromL || toL) ? `${fromL || '?'} → ${toL || '?'}` : '';
    const prefix = req.method === 'DELETE' ? 'Deleted Transfer' : 'Transfer';
    return { module, summary: [`${prefix}${item ? ': ' + item : ''}`, route].filter(Boolean).join(' • ').slice(0, 220) };
  }

  if (module === 'Expenses / Cash') {
    const kind = String(b.type || (before && before.type) || 'EXPENSE').toUpperCase() === 'INFLOW' ? 'Cash Inflow' : 'Expense';
    const desc = String(b.description || b.category || (before && before.description) || '').trim();
    const amt = parseFloat(b.amount ?? (before && before.amount));
    const amtStr = !isNaN(amt) && amt > 0 ? `₦ ${Math.round(amt).toLocaleString('en-US')}` : '';
    const prefix = req.method === 'DELETE' ? `Deleted ${kind}` : kind;
    return { module, summary: [`${prefix}${desc ? ': ' + desc : ''}`, amtStr].filter(Boolean).join(' • ').slice(0, 220) };
  }

  if (module === 'Item Reservation') {
    const rcpt = String(b.receipt_no || (before && before.receipt_no) || '').trim();
    const cust = String(b.customer_name || (before && before.customer_name) || '').trim();
    const pCount = Array.isArray(b.photos) ? b.photos.length : 0;
    const extra = pCount > 0 ? ` (${pCount} photo${pCount > 1 ? 's' : ''})` : '';
    return { module, summary: [rcpt, cust, `Warehouse reservation updated${extra}`].filter(Boolean).join(' • ').slice(0, 220) };
  }

  if (module === 'Production Form') {
    const rcpt = String(b.receipt_no || (before && before.receipt_no) || '').trim();
    const cust = String(b.customer_name || (before && before.customer_name) || '').trim();
    const verb = req.method === 'DELETE' ? 'Deleted production form' : (req.method === 'POST' ? 'Created production form' : 'Production form updated');
    return { module, summary: [rcpt, cust, verb].filter(Boolean).join(' • ').slice(0, 220) };
  }

  if (module === 'Item Request') {
    const by = String(b.requested_by || '').trim();
    const dt = String(b.request_date || '').trim();
    const verb = req.method === 'DELETE' ? 'Deleted item request' : (req.method === 'POST' ? 'Created item request' : 'Item request updated');
    return { module, summary: [dt, by, verb].filter(Boolean).join(' • ').slice(0, 220) };
  }

  const parts = [];
  if (b.receipt_no) parts.push(String(b.receipt_no).trim());
  if (b.customer_name) parts.push(String(b.customer_name).trim());
  if (b.name && (module === 'Banks' || module === 'Inventory / Stock')) parts.push(String(b.name).trim());
  if (b.title && module === 'Tasks') parts.push(String(b.title).trim());
  const amt = parseFloat(b.amount ?? b.total_amount);
  if (!isNaN(amt) && amt > 0) parts.push(`₦ ${Math.round(amt).toLocaleString('en-US')}`);
  const idMatch = p.match(/\/(\d+)(?:\/|$)/);
  if (parts.length === 0 && idMatch) parts.push(`Record #${idMatch[1]}`);
  if (parts.length === 0) parts.push(p);
  return { module, summary: parts.join(' • ').slice(0, 220) };
}

function formatAuditMoney(val) {
  if (val === null || val === undefined || val === '') return '-';
  const s = String(val).trim();
  if (s.startsWith('₦')) return s;
  const n = Number(s);
  if (!Number.isFinite(n)) return s;
  return `₦${Math.round(n).toLocaleString('en-US')}`;
}

function formatAuditItemsList(lineItemsArr, fallbackText) {
  if (Array.isArray(lineItemsArr) && lineItemsArr.length > 0) {
    return lineItemsArr.map((it) => {
      const name = String(it.name || '').trim();
      if (!name) return '';
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const unitPrice = parseFloat(it.unit_price ?? it.price) || 0;
      const loc = String(it.location || '').trim();
      const qtyTag = qty > 1 ? ` ×${qty}` : '';
      const locTag = loc ? ` [${loc}]` : '';
      const priceTag = unitPrice > 0 ? ` — ₦${Math.round(unitPrice * qty).toLocaleString('en-US')}` : '';
      return `• ${name}${qtyTag}${locTag}${priceTag}`;
    }).filter(Boolean).join('\n');
  }
  const raw = String(fallbackText || '').trim();
  if (!raw) return '';
  return raw.split(/\s*,\s*/).map((part) => {
    let text = part.trim();
    if (!text) return '';
    const m = text.match(/@\s*([\d.,]+)/);
    let priceTag = '';
    if (m) {
      const num = parseInt(String(m[1]).replace(/[^\d]/g, ''), 10) || 0;
      if (num > 0) priceTag = ` — ₦${num.toLocaleString('en-US')}`;
      text = text.replace(/@\s*[\d.,]+/g, '').trim();
    }
    return `• ${text}${priceTag}`;
  }).filter(Boolean).join('\n');
}

function buildAuditDetailsJson(req, module, action) {
  try {
    const b = req.body || {};
    const before = req._auditBefore || null;
    const skipKeys = new Set(['id', 'created_at', 'updated_at', 'avatar', 'store_logo_image', 'doc_logo_image', 'photos', 'photos_json', 'items_json', 'image_data', 'line_items', 'stock_items', 'items']);
    const moneyKeys = new Set(['total_amount', 'paid_amount', 'balance', 'amount', 'baffi_price', 'customer_price', 'cost_price', 'sale_price']);
    const labelMap = {
      name: 'Name', customer_name: 'Customer Name', receipt_no: 'Receipt No', date: 'Date',
      phone: 'Phone', role: 'Role', status: 'Status', total_amount: 'Total Amount',
      paid_amount: 'Paid Amount', balance: 'Balance', payment_method: 'Payment Channel',
      payment_type: 'Payment Type', category: 'Category', staff: 'Staff',
      sales_staff: 'Sales Rep', notes: 'Notes', items: 'Items', description: 'Description',
      amount: 'Amount', active: 'Active', pin: 'PIN', staffName: 'Staff', startDate: 'Start Date',
      endDate: 'End Date', note: 'Note', delivery_date: 'Delivery Date', team: 'Delivery Team',
      in_charge: 'In-Charge', feedback: 'Feedback', customer_feedback: 'Customer Feedback',
      visiting_to: 'Visit Type', baffi_price: 'Baffi Price', customer_price: 'Customer Price',
      call_date: 'Call Date', complaint: 'Complaint', resolution_note: 'Resolution Note',
      resolved_date: 'Resolved Date', sku: 'SKU', cost_price: 'Cost Price', sale_price: 'Sale Price',
      stock_qty: 'Stock Qty', min_stock: 'Min Stock', unit: 'Unit', title: 'Title',
      due_date: 'Due Date', priority: 'Priority', assigned_to: 'Assigned To', is_completed: 'Completed',
      payment_date: 'Payment Date', hik_employee_no: 'Device ID', off_day: 'Off Day'
    };
    const fmtVal = (k, v) => {
      if (v === null || v === undefined || String(v).trim() === '') return '-';
      if (moneyKeys.has(k)) return formatAuditMoney(v);
      return String(v).trim();
    };
    const changes = [];
    if (action === 'UPDATE' && before && req.method === 'PATCH' && /\/cancel-toggle$/i.test(String(req.path || ''))) {
      const isCancel = !!(b && b.cancel);
      const nextStatus = isCancel ? 'CANCELLED' : (before.prev_status || 'PENDING');
      changes.push({ field: 'Status', from: String(before.status || '-'), to: String(nextStatus) });
      changes.push({
        field: 'Cancelled',
        from: before.is_cancelled ? 'Yes (Hidden)' : 'No (Active)',
        to: isCancel ? 'Yes (Hidden)' : 'No (Active)'
      });
    } else if (action === 'UPDATE' && before) {
      for (const k of Object.keys(before)) {
        if (k === 'id' || b[k] === undefined) continue;
        if (skipKeys.has(k)) {
          if (k === 'avatar' || k === 'pin') {
            if (String(b[k] || '') !== String(before[k] || '')) {
              changes.push({ field: labelMap[k] || k, from: '(previous)', to: '(updated)' });
            }
          }
          continue;
        }
        const oldVal = before[k] == null ? '' : String(before[k]).trim();
        const newVal = b[k] == null ? '' : String(b[k]).trim();
        const isSameNum = moneyKeys.has(k) && Number(oldVal || 0) === Number(newVal || 0);
        if (oldVal !== newVal && !isSameNum) {
          changes.push({ field: labelMap[k] || k, from: fmtVal(k, oldVal), to: fmtVal(k, newVal) });
        }
      }
      // Compare line items (name, qty, price, location) cleanly line-by-line
      if (before.items !== undefined || Array.isArray(req._auditBeforeLineItems) || Array.isArray(b.line_items) || b.items !== undefined) {
        const beforeItemsFmt = formatAuditItemsList(req._auditBeforeLineItems, before.items);
        const afterItemsFmt = formatAuditItemsList(b.line_items, b.items);
        if (beforeItemsFmt !== afterItemsFmt && (beforeItemsFmt || afterItemsFmt)) {
          changes.push({ field: 'Items', from: beforeItemsFmt || '-', to: afterItemsFmt || '-' });
        }
      }
    } else if (action === 'CREATE') {
      for (const k of Object.keys(b)) {
        if (skipKeys.has(k) || b[k] === undefined || b[k] === null || String(b[k]).trim() === '') continue;
        if (typeof b[k] === 'object') continue;
        changes.push({ field: labelMap[k] || k, from: '-', to: fmtVal(k, b[k]) });
      }
      const createdItemsFmt = formatAuditItemsList(b.line_items, b.items);
      if (createdItemsFmt) {
        changes.push({ field: 'Items', from: '-', to: createdItemsFmt });
      }
    } else if (action === 'DELETE' && before) {
      for (const k of Object.keys(before)) {
        if (k === 'id' || skipKeys.has(k) || before[k] === null || before[k] === '') continue;
        changes.push({ field: labelMap[k] || k, from: fmtVal(k, before[k]), to: '(deleted)' });
      }
      const delItemsFmt = formatAuditItemsList(req._auditBeforeLineItems, before.items);
      if (delItemsFmt) {
        changes.push({ field: 'Items', from: delItemsFmt, to: '(deleted)' });
      }
    }
    return JSON.stringify({ module, action, changes: changes.slice(0, 20) });
  } catch (_) {
    return '';
  }
}

function recordAuditEvent(req) {
  try {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return;
    if (/\/(copy-pdf|reload|check|verify-pin|hikvision\/(test|discover|sync|sync-time|push-staff|config|enroll)|preferences|audit-logs|update|system)/i.test(req.path)) return;
    const isHost = isLocalClientReq(req);
    let actorName = 'Manager (Terminal PC)';
    let actorRole = 'MANAGER';
    let source = 'TERMINAL';

    if (isHost) {
      try {
        const mgr = db.prepare("SELECT name, role FROM staff WHERE active = 1 AND (UPPER(role) = 'MANAGER' OR UPPER(role) LIKE '%MÜDÜR%') ORDER BY id ASC LIMIT 1").get();
        if (mgr && mgr.name) actorName = `${mgr.name} (Terminal PC)`;
      } catch (_) {}
    } else if (req._pinActor) {
      actorName = req._pinActor.name;
      actorRole = req._pinActor.role || 'ASSISTANT';
      source = req._pinActor.source || 'STAFF_PIN';
    } else {
      const b = req.body || {};
      const ipShort = String(req.ip || (req.socket && req.socket.remoteAddress) || '').replace(/^::ffff:/, '');
      const candidate = String(b.sales_staff || b.staff || '').trim();
      let matchedStaff = null;
      if (candidate) {
        try {
          matchedStaff = db.prepare('SELECT name, role FROM staff WHERE LOWER(name) = LOWER(?) LIMIT 1').get(candidate);
        } catch (_) {}
      }
      if (matchedStaff && matchedStaff.name) {
        actorName = matchedStaff.name;
        actorRole = matchedStaff.role || 'STAFF';
      } else {
        actorName = ipShort ? `Remote PC (${ipShort})` : 'Remote Staff PC';
        actorRole = 'STAFF';
      }
      source = 'REMOTE_PC';
    }

    const action = req.method === 'POST' ? 'CREATE' : (req.method === 'DELETE' ? 'DELETE' : 'UPDATE');
    let { module, summary } = getAuditModuleAndSummary(req);
    const detailsJson = buildAuditDetailsJson(req, module, action);
    if (action === 'UPDATE' && detailsJson) {
      try {
        const parsed = JSON.parse(detailsJson);
        if (parsed && Array.isArray(parsed.changes) && parsed.changes.length > 0) {
          const changedNames = parsed.changes.map(c => c.field).filter(Boolean).slice(0, 4).join(', ');
          if (changedNames && !summary.includes(`(${changedNames})`)) {
            summary = `${summary} (${changedNames})`.slice(0, 220);
          }
        }
      } catch (_) {}
    }
    const ip = String(req.ip || (req.socket && req.socket.remoteAddress) || '').replace(/^::ffff:/, '');

    db.prepare(`
      INSERT INTO audit_logs (actor_name, actor_role, source, action, module, summary, details_json, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(actorName, actorRole, source, action, module, summary, detailsJson, ip);

    // Also append to permanent human-readable log file on Terminal PC
    try {
      const logDir = path.join(__dirname, 'backups');
      if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
      const ts = new Date().toLocaleString('sv-SE');
      const line = `[${ts}] [${action}] [${module}] ${actorName} (${source}, ${ip}) -> ${summary}\n`;
      fs.appendFileSync(path.join(logDir, 'activity_audit.log'), line, 'utf8');
    } catch (_) {}
  } catch (e) {
    console.warn('[AuditLog] error:', e.message);
  }
}

// Host-PC-Only Guard + Per-Staff / Shared PIN One-Time Override + Auto Audit Logger + Silent Local Downloads
app.use('/api', (req, res, next) => {
  // Capture full before-state for human-readable Audit Log diffs across ALL modules
  try {
    if (['PUT', 'PATCH', 'DELETE', 'POST'].includes(req.method)) {
      const mStaff = req.path.match(/^\/staff\/(\d+)$/i);
      const mSale = req.path.match(/^\/sales\/(\d+)(?:\/(?:payments|cancel-toggle))?$/i);
      const mPay = req.path.match(/^\/(?:sale-payments|payments)\/(\d+)$/i);
      const mExp = req.path.match(/^\/(?:expenses|petty-cash)\/(\d+)$/i);
      const mInflow = req.path.match(/^\/petty-cash-inflows\/(\d+)$/i);
      const mDailyProd = req.path.match(/^\/daily-product\/(\d+)$/i);
      const mDeliv = req.path.match(/^\/deliveries\/(\d+)$/i);
      const mOffer = req.path.match(/^\/offers\/(\d+)$/i);
      const mComp = req.path.match(/^\/complaints\/(\d+)$/i);
      const mProd = req.path.match(/^\/products\/(\d+)$/i);
      const mTask = req.path.match(/^\/tasks\/(\d+)$/i);
      const mPr = req.path.match(/^\/(?:pr-logs|pr)\/(\d+)$/i);
      const mCf = req.path.match(/^\/customer-followups\/(\d+)$/i);
      const mRes = req.path.match(/^\/reservations\/(\d+)$/i);
      const mPf = req.path.match(/^\/production-forms\/(\d+)$/i);
      const mIr = req.path.match(/^\/item-requests\/(\d+)$/i);
      const mBank = req.path.match(/^\/banks\/(\d+)$/i);
      if (mStaff) {
        req._auditBefore = db.prepare('SELECT * FROM staff WHERE id = ?').get(parseInt(mStaff[1], 10));
      } else if (mSale) {
        const saleId = parseInt(mSale[1], 10);
        req._auditBefore = db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId);
        try {
          req._auditBeforeLineItems = db.prepare('SELECT name, qty, unit_price, location FROM sale_items WHERE sale_id = ? ORDER BY sort_order ASC, id ASC').all(saleId);
        } catch (_) {
          req._auditBeforeLineItems = [];
        }
      } else if (mPay) {
        req._auditBefore = db.prepare('SELECT * FROM sale_payments WHERE id = ?').get(parseInt(mPay[1], 10));
      } else if (mExp) {
        req._auditBefore = db.prepare('SELECT * FROM expenses WHERE id = ?').get(parseInt(mExp[1], 10));
      } else if (mInflow) {
        req._auditBefore = db.prepare('SELECT * FROM petty_cash_inflows WHERE id = ?').get(parseInt(mInflow[1], 10));
      } else if (mDailyProd) {
        req._auditBefore = db.prepare('SELECT * FROM daily_product_tracking WHERE id = ?').get(parseInt(mDailyProd[1], 10));
      } else if (mDeliv) {
        req._auditBefore = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(parseInt(mDeliv[1], 10));
      } else if (mOffer) {
        req._auditBefore = db.prepare('SELECT * FROM offers WHERE id = ?').get(parseInt(mOffer[1], 10));
      } else if (mComp) {
        req._auditBefore = db.prepare('SELECT * FROM complaints WHERE id = ?').get(parseInt(mComp[1], 10));
      } else if (mProd) {
        req._auditBefore = db.prepare('SELECT * FROM products WHERE id = ?').get(parseInt(mProd[1], 10));
      } else if (mTask) {
        req._auditBefore = db.prepare('SELECT * FROM tasks WHERE id = ?').get(parseInt(mTask[1], 10));
      } else if (mPr) {
        req._auditBefore = db.prepare('SELECT * FROM pr_logs WHERE id = ?').get(parseInt(mPr[1], 10));
      } else if (mCf) {
        req._auditBefore = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(parseInt(mCf[1], 10));
      } else if (mRes) {
        req._auditBefore = db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(parseInt(mRes[1], 10));
      } else if (mPf) {
        req._auditBefore = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(parseInt(mPf[1], 10));
      } else if (mIr) {
        req._auditBefore = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(parseInt(mIr[1], 10));
      } else if (mBank) {
        req._auditBefore = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(parseInt(mBank[1], 10));
      }
    }
  } catch (_) {}

  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      recordAuditEvent(req);
    }
  });

  // App-wide delete + Cancel/Hide: if Manager PIN is configured, require it even on the
  // Main Terminal PC so only Müdür / Yardımcı (PIN holders) can erase data.
  const isCancelToggle = req.method === 'PATCH' && /\/sales\/[^/]+\/cancel-toggle$/i.test(req.path);
  const isInflowEdit = req.method === 'PUT' && /^\/petty-cash-inflows\/\d+$/i.test(req.path);
  const isClientBlockToggle = req.method === 'POST' && /^\/system\/clients\/(?:block|unblock)$/i.test(req.path);
  const isAnyDelete = req.method === 'DELETE';
  if ((isCancelToggle || isInflowEdit || isClientBlockToggle || isAnyDelete) && hasAnyOverridePin()) {
    const suppliedPin = String(req.headers['x-manager-pin'] || '').trim();
    const actor = suppliedPin ? resolvePinActor(suppliedPin) : null;
    if (!actor) {
      const msgNoPin = isAnyDelete
        ? 'Veri silmek yalnızca Müdür / Yardımcı PIN ile yapılabilir. Yetkin yoksa elini çek 😄 / Only Manager / Assistant PIN holders can delete data.'
        : 'İptal / Gizle için Yetkili PIN onayı gereklidir. / Manager PIN is required for Cancel / Hide.';
      return res.status(403).json({
        error: suppliedPin
          ? 'Hatalı Yönetici PIN kodu! / Incorrect Manager PIN!'
          : msgNoPin,
        hostOnly: true,
        pinRequired: true,
        invalidPin: Boolean(suppliedPin)
      });
    }
    req._pinActor = actor;
  }

  if (!isLocalClientReq(req)) {
    const isAdminPostOnly = req.method === 'POST' && /^\/(settings|banks|staff$|security\/pin|database\/restore|backup|update\/apply)/i.test(req.path);
    if (isAdminPostOnly) {
      return res.status(403).json({
        error: "Yönetici ayarları yalnızca Ana Terminal PC üzerinden değiştirilebilir. / Admin settings can only be changed on the Main Terminal PC.",
        hostOnly: true,
        pinRequired: false
      });
    }
    const isProtectedMethod = ['PUT', 'PATCH', 'DELETE'].includes(req.method);
    if (isProtectedMethod) {
      const anyPinEnabled = hasAnyOverridePin();
      const suppliedPin = String(req.headers['x-manager-pin'] || '').trim();
      const isHostAbsoluteOnly = /\/(security\/pin|database\/restore|update\/apply|audit-logs)/i.test(req.path);

      if (!isHostAbsoluteOnly && anyPinEnabled && suppliedPin) {
        const actor = resolvePinActor(suppliedPin);
        if (actor) {
          req._pinActor = actor;
          return next();
        }
      }
      if (!isHostAbsoluteOnly && anyPinEnabled) {
        return res.status(403).json({
          error: suppliedPin
            ? 'Hatalı Yönetici PIN kodu! / Incorrect Manager PIN!'
            : 'Bu işlem için Yetkili / Müdür Yardımcısı PIN onayı gereklidir. / Manager PIN authorization is required for this action.',
          hostOnly: true,
          pinRequired: true,
          invalidPin: Boolean(suppliedPin)
        });
      }
      return res.status(403).json({
        error: "Bu işlem yalnızca Ana Terminal PC üzerinden yapılabilir. / This action is restricted to the Main Terminal PC.",
        hostOnly: true,
        pinRequired: false
      });
    }
    return next();
  }
  if (req.query && req.query.saveLocal === '1') {
    const origSend = res.send.bind(res);
    res.send = (body) => {
      try {
        const disp = String(res.getHeader('Content-Disposition') || '');
        let origName = '';
        const mStar = disp.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
        if (mStar) {
          try { origName = decodeURIComponent(mStar[1].trim()); } catch (_) { origName = mStar[1].trim(); }
        } else {
          const m = disp.match(/filename="?([^";]+)"?/i);
          if (m) origName = m[1].trim();
        }
        if (origName && Buffer.isBuffer(body)) {
          const downloadsDir = path.join(os.homedir(), 'Downloads');
          if (!fs.existsSync(downloadsDir)) fs.mkdirSync(downloadsDir, { recursive: true });
          const ext = path.extname(origName) || '.xlsx';
          const base = path.basename(origName, ext);
          let dest = path.join(downloadsDir, origName);
          let counter = 1;
          while (fs.existsSync(dest)) {
            dest = path.join(downloadsDir, `${base} (${counter++})${ext}`);
          }
          fs.writeFileSync(dest, body);
          res.removeHeader('Content-Disposition');
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          return origSend(JSON.stringify({ success: true, fileName: path.basename(dest), savedPath: dest }));
        }
      } catch (e) {
        console.error('saveLocal error:', e);
      }
      return origSend(body);
    };
  }
  next();
});

// Save UI preferences (language / theme) directly to SQLite settings so they persist permanently
app.post('/api/preferences', (req, res) => {
  try {
    const { app_lang, app_theme, app_festive } = req.body || {};
    if (app_lang === 'tr' || app_lang === 'en') {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('app_lang', app_lang);
    }
    if (app_theme === 'light' || app_theme === 'dark') {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('app_theme', app_theme);
    }
    if (app_festive === 'on' || app_festive === 'off') {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('app_festive', app_festive);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Connected Remote PCs Status & Remote Controls (Host PC only for mutations)
app.get('/api/system/clients', (req, res) => {
  res.json(getRemoteClientsSnapshot());
});

app.post('/api/system/clients/rename', (req, res) => {
  if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
  const { ip, name } = req.body || {};
  if (!ip) return res.status(400).json({ error: 'IP required' });
  setClientDeviceName(ip, name);
  broadcastRemoteClients();
  res.json({ success: true, snapshot: getRemoteClientsSnapshot() });
});

app.post('/api/system/clients/reload', (req, res) => {
  if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
  const { ip } = req.body || {};
  if (!ip) return res.status(400).json({ error: 'IP required' });
  const sent = sendToClientIp(ip, { type: 'FORCE_RELOAD' });
  res.json({ success: true, sent });
});

app.post('/api/system/clients/message', (req, res) => {
  if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
  const { ip, message } = req.body || {};
  const cleanMsg = String(message || '').trim().slice(0, 400);
  if (!ip || !cleanMsg) return res.status(400).json({ error: 'IP and message required' });
  const time = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const sent = sendToClientIp(ip, { type: 'ADMIN_MESSAGE', message: cleanMsg, from: 'Admin', time });
  res.json({ success: true, sent });
});

app.post('/api/system/clients/navigate', (req, res) => {
  if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
  const { ip, view, viewLabel } = req.body || {};
  const cleanView = String(view || '').trim().slice(0, 48);
  if (!ip || !cleanView) return res.status(400).json({ error: 'IP and view required' });
  const sent = sendToClientIp(ip, { type: 'ADMIN_NAVIGATE', view: cleanView, viewLabel: String(viewLabel || cleanView).slice(0, 64) });
  res.json({ success: true, sent });
});

app.post('/api/system/clients/block', (req, res) => {
  if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
  const { ip } = req.body || {};
  if (!ip) return res.status(400).json({ error: 'IP required' });
  const ok = setBlockedClientIp(ip, true);
  if (!ok) return res.status(400).json({ error: 'Main Terminal PC cannot be blocked' });
  const closed = disconnectClientIp(ip);
  setTimeout(broadcastRemoteClients, 200);
  res.json({ success: true, closed, snapshot: getRemoteClientsSnapshot() });
});

app.post('/api/system/clients/unblock', (req, res) => {
  if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
  const { ip } = req.body || {};
  if (!ip) return res.status(400).json({ error: 'IP required' });
  setBlockedClientIp(ip, false);
  broadcastRemoteClients();
  res.json({ success: true, snapshot: getRemoteClientsSnapshot() });
});

function runInTransaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (_) {}
    throw err;
  }
}

function dmyToIsoSafe(d) {
  const p = String(d || '').trim().split('.');
  if (p.length !== 3) return '';
  return `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
}

function runSystemHealthCheck() {
  const issues = [];
  const checks = [];
  const checkedAt = new Date().toLocaleString('tr-TR');

  // 1. SQLite file integrity (quick_check)
  let integrityOk = false;
  try {
    const ic = db.prepare('PRAGMA quick_check').get();
    const val = ic && (ic.quick_check || Object.values(ic)[0]);
    integrityOk = String(val || '').toLowerCase() === 'ok';
    checks.push({ id: 'sqlite_integrity', ok: integrityOk, label_tr: 'SQLite Dosya Bütünlüğü', label_en: 'SQLite File Integrity', detail: integrityOk ? 'OK' : String(val || 'Error') });
    if (!integrityOk) issues.push({ severity: 'critical', code: 'DB_CORRUPT', repairable: false, message_tr: `Veritabanı bütünlük hatası: ${val}`, message_en: `Database integrity error: ${val}` });
  } catch (e) {
    checks.push({ id: 'sqlite_integrity', ok: false, label_tr: 'SQLite Dosya Bütünlüğü', label_en: 'SQLite File Integrity', detail: e.message });
    issues.push({ severity: 'critical', code: 'DB_CORRUPT', repairable: false, message_tr: e.message, message_en: e.message });
  }

  // 2. Sales math check (total - paid - discount == balance, no negative balance)
  const badMath = db.prepare(`
    SELECT receipt_no, customer_name, total_amount, paid_amount, COALESCE(discount_amount, 0) AS discount_amount, balance
    FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0
      AND (ABS((total_amount - paid_amount - COALESCE(discount_amount, 0)) - balance) > 0.5 OR balance < -0.5)
  `).all();
  checks.push({ id: 'sales_math', ok: badMath.length === 0, label_tr: 'Satış & Bakiye Matematiği', label_en: 'Sales & Balance Math', detail: badMath.length === 0 ? 'OK' : `${badMath.length} kayıt` });
  badMath.slice(0, 5).forEach(r => {
    issues.push({
      severity: 'error',
      code: 'SALES_MATH',
      repairable: true,
      message_tr: `${r.receipt_no} (${r.customer_name}): Bakiye tutarsız (Toplam: ₦${Math.round(r.total_amount).toLocaleString()}, Ödenen: ₦${Math.round(r.paid_amount).toLocaleString()}, Bakiye: ₦${Math.round(r.balance).toLocaleString()})`,
      message_en: `${r.receipt_no} (${r.customer_name}): Balance mismatch (Total: ₦${Math.round(r.total_amount).toLocaleString()}, Paid: ₦${Math.round(r.paid_amount).toLocaleString()}, Balance: ₦${Math.round(r.balance).toLocaleString()})`
    });
  });

  // 3. Sale line items sum vs total_amount (when line items have prices)
  const badItems = db.prepare(`
    SELECT s.receipt_no, s.customer_name, s.date, s.total_amount,
      COALESCE((SELECT SUM(si.qty * si.unit_price) FROM sale_items si WHERE si.sale_id = s.id), 0) AS items_sum
    FROM sales s
    WHERE COALESCE(s.is_cancelled, 0) = 0
      AND (SELECT COALESCE(SUM(si.qty * si.unit_price), 0) FROM sale_items si WHERE si.sale_id = s.id) > 0
      AND ABS((SELECT COALESCE(SUM(si.qty * si.unit_price), 0) FROM sale_items si WHERE si.sale_id = s.id) - s.total_amount) > 1
  `).all();
  checks.push({ id: 'sale_items_sum', ok: badItems.length === 0, label_tr: 'Ürün Satırları vs Fiş Toplamı', label_en: 'Line Items vs Receipt Total', detail: badItems.length === 0 ? 'OK' : `${badItems.length} fiş` });
  badItems.slice(0, 5).forEach(r => {
    issues.push({
      severity: 'warning',
      code: 'ITEMS_SUM_MISMATCH',
      repairable: false,
      message_tr: `${r.receipt_no} (${r.customer_name}): Fiş ₦${Math.round(r.total_amount).toLocaleString()}, ürün satırları toplamı ₦${Math.round(r.items_sum).toLocaleString()}`,
      message_en: `${r.receipt_no} (${r.customer_name}): Receipt ₦${Math.round(r.total_amount).toLocaleString()}, line items sum ₦${Math.round(r.items_sum).toLocaleString()}`
    });
  });

  // 4. Payments integrity (no orphan sale_payments, sum <= paid_amount)
  const orphanPays = db.prepare(`
    SELECT p.id, p.receipt_no, p.amount
    FROM sale_payments p LEFT JOIN sales s ON s.id = p.sale_id
    WHERE s.id IS NULL
  `).all();
  const overPays = db.prepare(`
    SELECT s.receipt_no, s.customer_name, s.paid_amount,
      COALESCE((SELECT SUM(p.amount) FROM sale_payments p WHERE p.sale_id = s.id), 0) AS pay_sum
    FROM sales s
    WHERE COALESCE((SELECT SUM(p.amount) FROM sale_payments p WHERE p.sale_id = s.id), 0) > s.paid_amount + 0.5
  `).all();
  const payOk = orphanPays.length === 0 && overPays.length === 0;
  checks.push({ id: 'payments_integrity', ok: payOk, label_tr: 'Ödeme Kayıtları Tutarlılığı', label_en: 'Payment Records Integrity', detail: payOk ? 'OK' : `${orphanPays.length + overPays.length} sorun` });
  overPays.slice(0, 5).forEach(r => {
    issues.push({
      severity: 'error',
      code: 'OVER_PAYMENT',
      repairable: false,
      message_tr: `${r.receipt_no} (${r.customer_name}): Tahsilat kayıtları (₦${Math.round(r.pay_sum).toLocaleString()}) ödenen tutarı (₦${Math.round(r.paid_amount).toLocaleString()}) aşıyor`,
      message_en: `${r.receipt_no} (${r.customer_name}): Payments sum (₦${Math.round(r.pay_sum).toLocaleString()}) exceeds paid amount (₦${Math.round(r.paid_amount).toLocaleString()})`
    });
  });
  if (orphanPays.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'ORPHAN_PAYMENTS',
      repairable: false,
      message_tr: `${orphanPays.length} adet satışa bağlı olmayan (yetim) ödeme kaydı var`,
      message_en: `${orphanPays.length} orphan payment record(s) without parent sale`
    });
  }

  // 5. Petty cash live balance vs daily_closing_summary
  const totalInflows = db.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM petty_cash_inflows').get().s || 0;
  const totalExpenses = db.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM expenses').get().s || 0;
  const liveCash = totalInflows - totalExpenses;
  const latestClosing = db.prepare('SELECT date, closing_balance FROM daily_closing_summary ORDER BY substr(date,7,4)||substr(date,4,2)||substr(date,1,2) DESC LIMIT 1').get();
  const cashDrift = latestClosing ? Math.abs((Number(latestClosing.closing_balance) || 0) - liveCash) : 0;
  const cashOk = !latestClosing || cashDrift < 1;
  checks.push({ id: 'petty_cash_sync', ok: cashOk, label_tr: 'Kasa & Gün Sonu Özeti Uyumu', label_en: 'Petty Cash & Closing Sync', detail: cashOk ? `OK (₦${Math.round(liveCash).toLocaleString()})` : `Fark: ₦${Math.round(cashDrift).toLocaleString()}` });
  if (!cashOk) {
    issues.push({
      severity: 'warning',
      code: 'CASH_SUMMARY_DRIFT',
      repairable: true,
      message_tr: `Gün sonu özet tablosu canlı kasayla ₦${Math.round(cashDrift).toLocaleString()} farklı (Canlı: ₦${Math.round(liveCash).toLocaleString()}, Özet: ₦${Math.round(latestClosing.closing_balance).toLocaleString()})`,
      message_en: `Daily closing summary drifted by ₦${Math.round(cashDrift).toLocaleString()} from live petty cash`
    });
  }

  // 6. Date format integrity (DD.MM.YYYY)
  const badDates = (db.prepare("SELECT COUNT(*) c FROM sales WHERE date IS NULL OR length(date) != 10").get().c || 0)
    + (db.prepare("SELECT COUNT(*) c FROM expenses WHERE date IS NULL OR length(date) != 10").get().c || 0);
  checks.push({ id: 'date_format', ok: badDates === 0, label_tr: 'Tarih Formatı Bütünlüğü', label_en: 'Date Format Integrity', detail: badDates === 0 ? 'OK' : `${badDates} kayıt` });
  if (badDates > 0) {
    issues.push({ severity: 'warning', code: 'BAD_DATES', repairable: false, message_tr: `${badDates} kayıtta tarih formatı eksik/hatalı`, message_en: `${badDates} record(s) with malformed date` });
  }

  // 7. Backup & Google Drive sync freshness
  const localDir = getLocalBackupDir();
  const cloudRoots = detectCloudBackupRoots();
  let latestLocal = null;
  let latestCloud = null;
  try {
    if (fs.existsSync(localDir)) {
      const f = fs.readdirSync(localDir).filter(x => x.startsWith('aykarlite_backup_') && x.endsWith('.db')).sort().reverse()[0];
      if (f) {
        const st = fs.statSync(path.join(localDir, f));
        latestLocal = { file: f, mtime: st.mtime.toISOString(), ageHours: Math.round(((Date.now() - st.mtimeMs) / 3600000) * 10) / 10, sizeKb: Math.round(st.size / 1024) };
      }
    }
    for (const r of cloudRoots) {
      const cDir = path.join(r.path, 'AykarLite_Backups');
      if (fs.existsSync(cDir)) {
        const f = fs.readdirSync(cDir).filter(x => x.startsWith('aykarlite_backup_') && x.endsWith('.db')).sort().reverse()[0];
        if (f) {
          const st = fs.statSync(path.join(cDir, f));
          latestCloud = { label: r.label, dir: cDir, file: f, mtime: st.mtime.toISOString(), ageHours: Math.round(((Date.now() - st.mtimeMs) / 3600000) * 10) / 10 };
          break;
        }
      }
    }
  } catch (_) {}
  const backupOk = Boolean(latestLocal && latestLocal.ageHours <= 36);
  const cloudDetail = latestCloud ? `${latestCloud.label}: ${latestCloud.file}` : (cloudRoots.length ? `${cloudRoots[0].label} hazır` : 'Sadece yerel');
  checks.push({ id: 'backup_freshness', ok: backupOk, label_tr: 'Yerel & Bulut (Google Drive) Yedek', label_en: 'Local & Cloud (Google Drive) Backup', detail: latestLocal ? `${latestLocal.file} · ${cloudDetail}` : 'Yedek yok' });
  if (!backupOk) {
    issues.push({ severity: 'warning', code: 'STALE_BACKUP', repairable: false, message_tr: 'Son 36 saat içinde güncel yedek bulunamadı — Şimdi Yedekle butonuna basın.', message_en: 'No recent backup in the last 36 hours — click Backup Now.' });
  }

  const repairableCount = issues.filter(i => i.repairable).length;
  return {
    ok: issues.length === 0,
    checkedAt,
    issueCount: issues.length,
    repairableCount,
    checks,
    issues,
    backupStatus: { latestLocal, latestCloud }
  };
}

function repairSafeDataDrift() {
  const repaired = [];
  runInTransaction(() => {
    const fixedBal = db.prepare(`
      UPDATE sales
      SET balance = MAX(0, COALESCE(total_amount, 0) - COALESCE(paid_amount, 0) - COALESCE(discount_amount, 0))
      WHERE COALESCE(is_cancelled, 0) = 0
        AND (ABS((COALESCE(total_amount, 0) - COALESCE(paid_amount, 0) - COALESCE(discount_amount, 0)) - COALESCE(balance, 0)) > 0.5 OR balance < 0)
    `).run();
    if (fixedBal.changes > 0) repaired.push(`sales.balance (${fixedBal.changes})`);

    const inflows = db.prepare('SELECT date, amount FROM petty_cash_inflows').all();
    const expenses = db.prepare('SELECT date, amount FROM expenses').all();
    const existingDates = db.prepare('SELECT date FROM daily_closing_summary').all().map(r => r.date);
    const upd = db.prepare('UPDATE daily_closing_summary SET previous_balance = ?, today_expense = ?, closing_balance = ? WHERE date = ?');
    for (const dStr of existingDates) {
      const iso = dmyToIsoSafe(dStr);
      if (!iso) continue;
      let priorIn = 0, todayIn = 0, priorExp = 0, todayExp = 0;
      for (const i of inflows) {
        const ii = dmyToIsoSafe(i.date);
        const a = Number(i.amount) || 0;
        if (ii < iso) priorIn += a;
        else if (ii === iso) todayIn += a;
      }
      for (const e of expenses) {
        const ei = dmyToIsoSafe(e.date);
        const a = Number(e.amount) || 0;
        if (ei < iso) priorExp += a;
        else if (ei === iso) todayExp += a;
      }
      upd.run(priorIn - priorExp, todayExp, (priorIn - priorExp) + todayIn - todayExp, dStr);
    }
    if (existingDates.length > 0) repaired.push(`daily_closing_summary (${existingDates.length})`);
  });
  return { ok: true, repaired, health: runSystemHealthCheck() };
}

app.get('/api/system/health-check', (req, res) => {
  try {
    res.json(runSystemHealthCheck());
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/system/health-check/repair', (req, res) => {
  if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
  try {
    res.json(repairSafeDataDrift());
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// System Info
app.get('/api/system/info', (req, res) => {
  res.json({
    localIp: getLocalIp(),
    port: PORT,
    hostname: os.hostname(),
    currentTime: new Date().toISOString(),
    isHostPc: isLocalClientReq(req),
    managerPinEnabled: hasAnyOverridePin()
  });
});

// Remote Client Mode & Main Terminal Auto-Discovery (works in browser & Electron)
const REMOTE_URL_FILE = path.join(__dirname, 'remote_url.txt');

function readRemoteUrlConfig() {
  try {
    if (!fs.existsSync(REMOTE_URL_FILE)) return '';
    const val = fs.readFileSync(REMOTE_URL_FILE, 'utf8').trim();
    return /^https?:\/\//i.test(val) ? val.replace(/\/+$/, '') : '';
  } catch {
    return '';
  }
}

function probeHttpJson(ip, port, reqPath, timeoutMs = 550) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    try {
      const req = require('http').get({ host: ip, port, path: reqPath, timeout: timeoutMs }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return done(null);
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
          if (body.length > 65536) {
            req.destroy();
            done(null);
          }
        });
        res.on('end', () => {
          try {
            done(JSON.parse(body));
          } catch {
            done(null);
          }
        });
      });
      req.on('timeout', () => {
        req.destroy();
        done(null);
      });
      req.on('error', () => done(null));
    } catch {
      done(null);
    }
  });
}

async function probeAykarTerminal(ip, port = PORT) {
  const info = await probeHttpJson(ip, port, '/api/system/info', 550);
  if (!info || !info.hostname || !info.port) return null;
  let storeName = '';
  try {
    const settings = await probeHttpJson(ip, port, '/api/settings', 550);
    if (settings && settings.store_name) storeName = String(settings.store_name);
  } catch {}
  return {
    ip,
    url: `http://${ip}:${port}`,
    hostname: String(info.hostname),
    storeName
  };
}

app.get('/api/system/remote-status', (req, res) => {
  const remoteUrl = readRemoteUrlConfig();
  res.json({
    isRemoteMode: Boolean(remoteUrl),
    remoteUrl
  });
});

app.get('/api/system/discover-terminals', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ ok: false, error: 'Only available on local PC.' });
  }
  try {
    const ifaces = os.networkInterfaces();
    const myIps = new Set();
    const prefixes = new Set();
    for (const list of Object.values(ifaces)) {
      if (!Array.isArray(list)) continue;
      for (const iface of list) {
        if (iface && iface.family === 'IPv4' && !iface.internal && iface.address) {
          myIps.add(iface.address);
          const parts = iface.address.split('.');
          if (parts.length === 4) {
            prefixes.add(`${parts[0]}.${parts[1]}.${parts[2]}`);
          }
        }
      }
    }

    const candidates = [];
    for (const prefix of prefixes) {
      for (let i = 1; i <= 254; i++) {
        const ip = `${prefix}.${i}`;
        if (!myIps.has(ip)) candidates.push(ip);
      }
    }

    const terminals = [];
    const batchSize = 64;
    for (let i = 0; i < candidates.length; i += batchSize) {
      const batch = candidates.slice(i, i + batchSize);
      const results = await Promise.all(batch.map((ip) => probeAykarTerminal(ip, PORT)));
      for (const r of results) {
        if (r) terminals.push(r);
      }
    }

    res.json({ ok: true, terminals });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/system/set-remote', (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ ok: false, error: 'Only available on local PC.' });
  }
  try {
    const rawUrl = req.body && req.body.url ? String(req.body.url).trim() : '';
    if (!rawUrl) {
      if (fs.existsSync(REMOTE_URL_FILE)) {
        fs.unlinkSync(REMOTE_URL_FILE);
      }
      return res.json({
        ok: true,
        isRemoteMode: false,
        redirectUrl: `http://localhost:${PORT}`
      });
    }
    if (!/^https?:\/\//i.test(rawUrl)) {
      return res.status(400).json({ ok: false, error: 'Invalid URL. Must start with http:// or https://' });
    }
    const cleanUrl = rawUrl.replace(/\/+$/, '');
    fs.writeFileSync(REMOTE_URL_FILE, cleanUrl, 'utf8');
    res.json({
      ok: true,
      isRemoteMode: true,
      redirectUrl: cleanUrl
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Local clipboard bridge for Remote PCs: copies a remote PDF onto this PC's Windows clipboard
app.options('/api/local/copy-pdf', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.sendStatus(204);
});

app.post('/api/local/copy-pdf', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ ok: false, error: 'Only available on local PC.' });
  }
  try {
    const pdfUrl = req.body && req.body.pdfUrl ? String(req.body.pdfUrl).trim() : '';
    const rawName = (req.body && req.body.fileName ? String(req.body.fileName).trim() : '') || 'document.pdf';
    if (!/^https?:\/\//i.test(pdfUrl)) {
      return res.status(400).json({ ok: false, error: 'Invalid pdfUrl' });
    }
    const safeName = path.basename(rawName).replace(/[<>:"/\\|?*\x00-\x1F]/g, '_');
    const dir = path.join(os.tmpdir(), 'aykarlite-pdfs');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const destPath = path.join(dir, safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`);

    const resp = await fetch(pdfUrl);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const buf = Buffer.from(await resp.arrayBuffer());
    fs.writeFileSync(destPath, buf);

    const copiedToClipboard = pdfClipboardService.copyFileToWindowsClipboard(destPath);
    res.json({ ok: true, copiedToClipboard, fileName: path.basename(destPath) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Expose store name + custom desktop .ico so remote PCs auto-sync their desktop shortcut
app.get('/api/system/brand-shortcut', (req, res) => {
  try {
    const row = db.prepare("SELECT value FROM settings WHERE key = 'store_name'").get();
    const storeName = (row && row.value ? String(row.value).trim() : '') || 'AykarLite';
    const customIco = path.join(__dirname, 'app_icon_custom.ico');
    let iconBuf = null;
    if (fs.existsSync(customIco)) {
      iconBuf = fs.readFileSync(customIco);
    }
    const brandHash = require('node:crypto')
      .createHash('sha1')
      .update(storeName)
      .update('|')
      .update(iconBuf || '')
      .digest('hex');
    res.json({
      ok: true,
      storeName,
      iconBase64: iconBuf ? iconBuf.toString('base64') : '',
      brandHash
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Manager / Assistant Override PIN Endpoints (Host PC sets PIN; remote PCs never see the PIN value)
app.get('/api/security/pin-status', (req, res) => {
  res.json({
    enabled: hasAnyOverridePin(),
    sharedPinEnabled: Boolean(getConfiguredManagerPin()),
    isHostPc: isLocalClientReq(req)
  });
});

// Audit Log Endpoint (Terminal / Host PC ONLY)
app.get('/api/audit-logs', (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Denetim kayıtları yalnızca Ana Terminal PC üzerinden görüntülenebilir.' });
  }
  try {
    const action = String(req.query.action || '').trim().toUpperCase();
    const q = String(req.query.q || '').trim().toLowerCase();
    const limit = Math.min(300, Math.max(20, parseInt(req.query.limit, 10) || 120));
    let rows = action && ['CREATE', 'UPDATE', 'DELETE'].includes(action)
      ? db.prepare("SELECT * FROM audit_logs WHERE action = ? AND module != 'System' AND summary NOT LIKE '/%' ORDER BY id DESC LIMIT ?").all(action, limit)
      : db.prepare("SELECT * FROM audit_logs WHERE module != 'System' AND summary NOT LIKE '/%' ORDER BY id DESC LIMIT ?").all(limit);
    if (q) {
      rows = rows.filter(r =>
        `${r.actor_name} ${r.actor_role} ${r.action} ${r.module} ${r.summary} ${r.created_at}`.toLowerCase().includes(q)
      );
    }
    res.json({
      logs: rows,
      logFile: path.join(__dirname, 'backups', 'activity_audit.log')
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/security/pin', (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'PIN yalnızca Ana Terminal PC üzerinden değiştirilebilir. / PIN can only be changed on the Main Terminal PC.' });
  }
  try {
    const rawPin = String((req.body && req.body.pin) || '').trim();
    if (rawPin && !/^\d{4,8}$/.test(rawPin)) {
      return res.status(400).json({ error: 'PIN 4 ile 8 hane arasında sadece rakamlardan oluşmalıdır. / PIN must be 4 to 8 digits.' });
    }
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('manager_pin', rawPin);
    broadcast('PIN_STATUS_UPDATED', { enabled: Boolean(rawPin) });
    res.json({ ok: true, enabled: Boolean(rawPin) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard Stats (Automatic Current-Month Reset for Sales KPIs & Staff Ranking; Carry-Over for Deliveries, Balances & Cash Float)
app.get('/api/dashboard/stats', (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const currentDay = now.getDate();
    const monthStr = String(currentMonth).padStart(2, '0');
    const monthPattern = `%.${monthStr}.${currentYear}`;

    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const prevMonthStr = String(prevMonth).padStart(2, '0');
    const prevMonthPattern = `%.${prevMonthStr}.${prevYear}`;

    // 1. Current-Month Sales KPIs (automatically resets to 0 on the 1st of every new month)
    const salesSummary = db.prepare(`
      SELECT 
        COUNT(*) as totalOrders,
        COALESCE(SUM(total_amount), 0) as totalSales,
        COALESCE(SUM(paid_amount), 0) as totalPaid,
        COALESCE(SUM(balance), 0) as totalBalance
      FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0 AND date LIKE ?
    `).get(monthPattern);

    // Total open customer receivables across ALL months (so prior-month unpaid debts are never hidden)
    const allOpenBalanceRow = db.prepare(`
      SELECT COALESCE(SUM(CASE WHEN (COALESCE(total_amount, 0) - COALESCE(paid_amount, 0)) > 0.01 THEN (COALESCE(total_amount, 0) - COALESCE(paid_amount, 0)) ELSE 0 END), 0) as allTimeBalance
      FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0
    `).get();
    salesSummary.monthBalance = salesSummary.totalBalance || 0;
    salesSummary.totalBalance = allOpenBalanceRow ? (allOpenBalanceRow.allTimeBalance || 0) : (salesSummary.totalBalance || 0);

    const todayDate = getTodayStr();
    
    const todaySales = db.prepare(`
      SELECT COALESCE(SUM(paid_amount), 0) as todayPaid, COUNT(*) as todayCount
      FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0 AND date = ?
    `).get(todayDate);

    const expensesSummary = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as totalExpenses
      FROM expenses
      WHERE date LIKE ?
    `).get(monthPattern);

    const todayExpenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as todayAmount
      FROM expenses
      WHERE date = ?
    `).get(todayDate);

    const deliveryStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'TESLİM EDİLDİ' OR status = 'DELIVERED' THEN 1 ELSE 0 END) as delivered,
        SUM(CASE WHEN status != 'TESLİM EDİLDİ' AND status != 'DELIVERED' THEN 1 ELSE 0 END) as pending
      FROM deliveries
    `).get();

    const pendingTasks = db.prepare(`
      SELECT COUNT(*) as count FROM tasks WHERE is_completed = 0
    `).get().count;

    // 2. Current-Month Staff Sales Ranking (resets automatically every new month; seeds active sales staff at 0)
    const rawMonthStaffStats = db.prepare(`
      SELECT UPPER(TRIM(sales_staff)) as sales_staff, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total
      FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0 AND date LIKE ? AND sales_staff IS NOT NULL AND TRIM(sales_staff) != ''
      GROUP BY UPPER(TRIM(sales_staff))
      ORDER BY total DESC
    `).all(monthPattern);

    const staffMap = new Map();
    // Seed active sales representatives at 0 so the new month starts clean & structured
    const activeStaffRows = db.prepare(`SELECT name, role FROM staff WHERE active = 1`).all();
    activeStaffRows.forEach(s => {
      const r = (s.role || '').toUpperCase();
      const n = (s.name || '').trim().toUpperCase();
      if (!n) return;
      if (r.includes('MANAGER') || r.includes('MÜDÜR') || r.includes('ASISTANT') || r.includes('ASİSTAN') ||
          r.includes('KASİYER') || r.includes('CASHIER') || r.includes('SERVİS') || r.includes('SERVICE') ||
          r.includes('MONTAJ') || r.includes('ASSEMBLY') || r.includes('CLEANER') || r.includes('TEMİZLİK') ||
          r.includes('TEMIZLIK') || r.includes('INSTALLER') || r.includes('KURULUM') || r.includes('DRIVER') ||
          r.includes('ŞOFÖR') || r.includes('SOFOR') || r.includes('SECURITY') || r.includes('GÜVENLİK') ||
          r.includes('GUVENLIK') || r.includes('WAREHOUSE') || r.includes('DEPO') ||
          n.includes('MÜDÜR') || n.includes('MANAGER')) {
        return;
      }
      staffMap.set(n, { sales_staff: n, count: 0, total: 0 });
    });

    rawMonthStaffStats.forEach(row => {
      const n = (row.sales_staff || '').trim().toUpperCase();
      if (!n) return;
      staffMap.set(n, { sales_staff: n, count: row.count || 0, total: row.total || 0 });
    });

    const prevMonthFull = db.prepare(`
      SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total
      FROM sales WHERE COALESCE(is_cancelled, 0) = 0 AND date LIKE ?
    `).get(prevMonthPattern);

    const prevMonthMtd = db.prepare(`
      SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total
      FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0 AND date LIKE ?
        AND CAST(substr(date, 1, 2) AS INTEGER) <= ?
    `).get(prevMonthPattern, currentDay);

    const prevStaffRows = db.prepare(`
      SELECT UPPER(TRIM(sales_staff)) as sales_staff,
             COALESCE(SUM(total_amount), 0) as prev_full_total,
             COALESCE(SUM(CASE WHEN CAST(substr(date, 1, 2) AS INTEGER) <= ? THEN total_amount ELSE 0 END), 0) as prev_mtd_total
      FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0 AND date LIKE ? AND sales_staff IS NOT NULL AND TRIM(sales_staff) != ''
      GROUP BY UPPER(TRIM(sales_staff))
    `).all(currentDay, prevMonthPattern);
    const prevStaffMap = new Map();
    prevStaffRows.forEach(r => {
      const n = (r.sales_staff || '').trim().toUpperCase();
      if (n) prevStaffMap.set(n, { prevMtdTotal: r.prev_mtd_total || 0, prevFullTotal: r.prev_full_total || 0 });
    });

    const staffStats = Array.from(staffMap.values()).map(st => {
      const prev = prevStaffMap.get(st.sales_staff) || { prevMtdTotal: 0, prevFullTotal: 0 };
      return { ...st, prevMtdTotal: prev.prevMtdTotal, prevFullTotal: prev.prevFullTotal };
    }).sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      return a.sales_staff.localeCompare(b.sales_staff);
    });

    // 3. Current-Month Recent Sales (Dashboard shows only current month; all history stays in Sales & Receipts menu)
    const recentSales = db.prepare(`
      SELECT * FROM sales WHERE COALESCE(is_cancelled, 0) = 0 AND date LIKE ?
      ORDER BY CAST(substr(receipt_no, instr(receipt_no, '/') + 1) AS INTEGER) DESC, id DESC
      LIMIT 10
    `).all(monthPattern);

    // 4. Carry-Over: Yaklaşan & Bekleyen Teslimatlar (Exclude sales already marked Delivered in sales OR deliveries!)
    const upcomingDeliveries = db.prepare(`
      SELECT id, receipt_no, date, customer_name, phone, sales_staff, items, status, total_amount, balance, promised_delivery_date, agreement_note, notes
      FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0
        AND UPPER(TRIM(status)) NOT IN ('DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ', 'CANCELLED', 'İPTAL', 'IPTAL')
        AND UPPER(TRIM(receipt_no)) NOT IN (
          SELECT UPPER(TRIM(receipt_no)) FROM deliveries
          WHERE receipt_no IS NOT NULL AND TRIM(receipt_no) != ''
            AND (
              UPPER(status) LIKE '%DELIVER%'
              OR UPPER(status) LIKE '%GİTTİ%'
              OR UPPER(status) LIKE '%GITTI%'
              OR UPPER(status) LIKE '%TESLİM%'
              OR UPPER(status) LIKE '%TESLIM%'
            )
            AND UPPER(status) NOT LIKE '%PARTIAL%'
            AND UPPER(status) NOT LIKE '%PARÇA%'
        )
      ORDER BY (substr(date, 7, 4) || substr(date, 4, 2) || substr(date, 1, 2)) ASC, id ASC
      LIMIT 14
    `).all();

    // 5. Carry-Over: Kalan Bakiye & Vade Takibi (Grouped by customer -> combined total debt across all invoices!)
    const rawPendingBalances = db.prepare(`
      SELECT id, receipt_no, date, customer_name, phone, total_amount, paid_amount, balance, sales_staff, status, promised_delivery_date, agreement_note, notes
      FROM sales
      WHERE balance > 0 AND COALESCE(is_cancelled, 0) = 0
      ORDER BY (substr(date, 7, 4) || substr(date, 4, 2) || substr(date, 1, 2)) ASC, id ASC
    `).all();

    const balByCustomer = new Map();
    rawPendingBalances.forEach(row => {
      const key = (row.customer_name || '').trim().toUpperCase().replace(/\s+/g, ' ');
      if (!balByCustomer.has(key)) {
        balByCustomer.set(key, {
          id: row.id,
          customer_name: (row.customer_name || '').trim(),
          phone: (row.phone || '').trim(),
          date: row.date,
          receipt_no: row.receipt_no,
          receipts: [row.receipt_no],
          invoice_count: 1,
          total_amount: parseFloat(row.total_amount) || 0,
          paid_amount: parseFloat(row.paid_amount) || 0,
          balance: parseFloat(row.balance) || 0,
          sales_staff: row.sales_staff,
          status: row.status,
          promised_delivery_date: row.promised_delivery_date || '',
          agreement_note: row.agreement_note || '',
          notes: row.notes || ''
        });
      } else {
        const entry = balByCustomer.get(key);
        if (!entry.phone && row.phone) entry.phone = row.phone.trim();
        if (!entry.promised_delivery_date && row.promised_delivery_date) entry.promised_delivery_date = row.promised_delivery_date;
        if (row.agreement_note) entry.agreement_note = [entry.agreement_note, row.agreement_note].filter(Boolean).join(' | ');
        if (row.notes) entry.notes = [entry.notes, row.notes].filter(Boolean).join(' | ');
        entry.receipts.push(row.receipt_no);
        entry.receipt_no = entry.receipts.join(', ');
        entry.invoice_count += 1;
        entry.total_amount += parseFloat(row.total_amount) || 0;
        entry.paid_amount += parseFloat(row.paid_amount) || 0;
        entry.balance += parseFloat(row.balance) || 0;
      }
    });
    const pendingBalances = Array.from(balByCustomer.values());

    const pendingDeliveries = db.prepare(`
      SELECT * FROM deliveries WHERE status != 'TESLİM EDİLDİ' AND status != 'DELIVERED' ORDER BY id ASC LIMIT 5
    `).all();

    const targetRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('monthly_sales_target');
    const parsedDashTarget = targetRow ? parseFloat(targetRow.value) : 0;
    const monthlyTarget = Number.isFinite(parsedDashTarget) && parsedDashTarget >= 0 ? parsedDashTarget : 0;

    res.json({
      currentPeriod: {
        month: currentMonth,
        year: currentYear,
        day: currentDay,
        pattern: monthPattern
      },
      prevPeriodComparison: {
        month: prevMonth,
        year: prevYear,
        day: currentDay,
        prevFullTotal: prevMonthFull ? (prevMonthFull.total || 0) : 0,
        prevFullOrders: prevMonthFull ? (prevMonthFull.count || 0) : 0,
        prevMtdTotal: prevMonthMtd ? (prevMonthMtd.total || 0) : 0,
        prevMtdOrders: prevMonthMtd ? (prevMonthMtd.count || 0) : 0
      },
      salesSummary,
      todaySales,
      expensesSummary,
      todayExpenses,
      deliveryStats,
      pendingTasks,
      staffStats,
      monthlyTarget,
      recentSales,
      upcomingDeliveries,
      pendingBalances,
      pendingDeliveries
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sales Endpoints
app.get('/api/sales', (req, res) => {
  const sales = fetchSalesByFilters(req.query);
  res.json(attachSaleLineItems(sales));
});

app.get('/api/sales/lookup', (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) return res.json([]);
    const likeQ = `%${q}%`;
    const digits = q.replace(/\D/g, '');
    const likeDigits = digits.length >= 4 ? `%${digits}%` : '';
    const rows = db.prepare(`
      SELECT * FROM sales
      WHERE COALESCE(is_cancelled, 0) = 0
        AND (
          UPPER(COALESCE(receipt_no, '')) LIKE UPPER(?)
          OR UPPER(COALESCE(customer_name, '')) LIKE UPPER(?)
          ${likeDigits ? "OR REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '+', '') LIKE ?" : "OR COALESCE(phone, '') LIKE ?"}
        )
      ORDER BY id DESC
      LIMIT 8
    `).all(likeQ, likeQ, likeDigits || likeQ);
    res.json(attachSaleLineItems(rows));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sales Excel (.xlsx) Native Export
app.get('/api/sales/excel', async (req, res) => {
  try {
    const { search, staff, status, startDate, endDate } = req.query;
    const sales = fetchSalesByFilters({ search, staff, status, startDate, endDate });

    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';

    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const buffer = await salesReportService.generateSalesExcel(sales, {
      storeName,
      startDate: startDate || '',
      endDate: endDate || '',
      staff: staff || 'ALL',
      status: formatSalesStatusFilterLabel(status, lang),
      lang
    });

    const excelFileName = buildExportFileName([
      storeName,
      lang === 'tr' ? 'Satis Raporu' : 'Sales Report',
      formatExportDateRange(startDate, endDate) || (lang === 'tr' ? 'Tum Kayitlar' : 'All Records')
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelFileName);
    res.send(buffer);
  } catch (err) {
    res.status(500).send(`Excel export error: ${err.message}`);
  }
});

// Sales Clean Landscape Print / PDF HTML
app.get('/api/sales/print-html', (req, res) => {
  try {
    const { search, staff, status, startDate, endDate } = req.query;
    const sales = fetchSalesByFilters({ search, staff, status, startDate, endDate });

    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';

    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const html = salesReportService.generateSalesPrintHtml(sales, {
      storeName,
      startDate: startDate || '',
      endDate: endDate || '',
      staff: staff || 'ALL',
      status: formatSalesStatusFilterLabel(status, lang),
      lang,
      autoPrint: req.query.autoprint !== '0'
    });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Print HTML error: ${err.message}`);
  }
});

function normalizePromisedDateStr(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  let y = 0, m = 0, d = 0;
  let match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    y = parseInt(match[1], 10);
    m = parseInt(match[2], 10);
    d = parseInt(match[3], 10);
  } else {
    match = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (!match) return s;
    d = parseInt(match[1], 10);
    m = parseInt(match[2], 10);
    y = parseInt(match[3], 10);
  }
  if (!y || m < 1 || m > 12 || d < 1) return '';
  const maxDay = new Date(y, m, 0).getDate();
  const clampedDay = Math.min(d, maxDay);
  return `${String(clampedDay).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

app.post('/api/sales', (req, res) => {
  try {
    const { receipt_no, date, customer_name, phone, total_amount, paid_amount, discount_amount, coupon_note, payment_method, status, sales_staff, notes, promised_delivery_date } = req.body;
    const normPromised = normalizePromisedDateStr(promised_delivery_date);
    const normReceipt = (receipt_no || '').toUpperCase().trim();
    if (!normReceipt) {
      return res.status(400).json({ error: 'Receipt number is required.' });
    }
    const duplicate = db.prepare('SELECT id, receipt_no, customer_name, date FROM sales WHERE UPPER(TRIM(receipt_no)) = ?').get(normReceipt);
    if (duplicate) {
      return res.status(409).json({
        code: 'DUPLICATE_RECEIPT',
        error: `Receipt ${duplicate.receipt_no} already exists (${duplicate.customer_name}, ${duplicate.date}).`,
        existing: duplicate
      });
    }

    const lineItems = resolveSaleLineItemsFromBody(req.body);
    if (!lineItems.length) {
      return res.status(400).json({ error: 'At least one product line is required (name, qty, price).' });
    }
    const itemsSummary = buildSaleItemsSummaryText(lineItems);

    const total = parseFloat(total_amount) || 0;
    const discount = Math.max(0, parseFloat(discount_amount) || 0);
    const couponNote = String(coupon_note || '').trim();
    const paid = parseFloat(paid_amount) || 0;
    const balance = total - paid - discount;

    const { newSale, newSaleWithLines, anyDeducted } = runInTransaction(() => {
      const stmt = db.prepare(`
        INSERT INTO sales (receipt_no, date, customer_name, phone, total_amount, paid_amount, discount_amount, coupon_note, balance, payment_method, status, sales_staff, items, notes, promised_delivery_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        normReceipt,
        date || new Date().toLocaleDateString('tr-TR'),
        customer_name.trim(),
        phone || '',
        total,
        paid,
        discount,
        couponNote,
        balance,
        payment_method || '',
        status || '',
        sales_staff || '',
        itemsSummary,
        notes || '',
        normPromised
      );

      const created = db.prepare('SELECT * FROM sales WHERE receipt_no = ?').get(normReceipt);
      replaceSaleItems(created.id, lineItems);
      const withLines = attachSaleLineItems(created);

      // Optional Stock Deduction when products are picked from Inventory (atomic with sale!)
      const stockItems = Array.isArray(req.body.stock_items) ? req.body.stock_items : [];
      let deducted = false;
      if (stockItems.length > 0) {
        for (const si of stockItems) {
          const pid = parseInt(si.product_id, 10);
          const qty = Math.max(1, parseInt(si.qty, 10) || 1);
          if (!pid) continue;
          const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(pid);
          if (!prod) continue;
          const nextQty = Math.max(0, (parseInt(prod.stock_qty, 10) || 0) - qty);
          db.prepare("UPDATE products SET stock_qty = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(nextQty, pid);
          db.prepare(`
            INSERT INTO stock_movements (product_id, product_name, movement_type, qty_change, balance_after, ref_no, note)
            VALUES (?, ?, 'SALE', ?, ?, ?, ?)
          `).run(pid, prod.name, -qty, nextQty, normReceipt, customer_name.trim());
          deducted = true;
        }
      }
      return { newSale: created, newSaleWithLines: withLines, anyDeducted: deducted };
    });
    if (anyDeducted) broadcast('STOCK_UPDATED', { receipt_no: normReceipt });

    // Auto-create Warehouse Item Reservation form (zero prices) + Production Form if status/items mention PRODUCTION/FACTORY
    try {
      const resRec = warehouseFormService.syncSaleToReservation(db, newSaleWithLines);
      if (resRec) broadcast('RESERVATIONS_UPDATED', { id: resRec.id, sale_id: newSale.id });
      const prodRec = warehouseFormService.syncSaleToProduction(db, newSaleWithLines);
      if (prodRec) broadcast('PRODUCTION_UPDATED', { id: prodRec.id, sale_id: newSale.id });
    } catch (re) {
      console.warn('[Reservations/Production] auto-create warning:', re.message);
    }

    // Auto-sync sale into Daily Customer Follow-up (converts same-day walk-in to Sold or creates new Sold row)
    try {
      const fuSync = syncSaleToCustomerFollowup(newSaleWithLines);
      if (fuSync) broadcast('CUSTOMER_FOLLOWUP_UPDATED', fuSync.row || { sale_id: newSale.id, action: fuSync.action });
    } catch (fe) {
      console.warn('[CustomerFollowup] auto-sync warning:', fe.message);
    }

    broadcast('SALE_CREATED', newSaleWithLines);
    res.status(201).json(newSaleWithLines);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/sales/:id', (req, res) => {
  try {
    const id = req.params.id;
    const { receipt_no, date, customer_name, phone, total_amount, paid_amount, discount_amount, coupon_note, payment_method, status, sales_staff, notes, promised_delivery_date } = req.body;
    const normReceipt = (receipt_no || '').toUpperCase().trim();
    const duplicate = db.prepare('SELECT id, receipt_no, customer_name, date FROM sales WHERE UPPER(TRIM(receipt_no)) = ? AND id != ?').get(normReceipt, id);
    if (duplicate) {
      return res.status(409).json({
        code: 'DUPLICATE_RECEIPT',
        error: `Receipt ${duplicate.receipt_no} already exists (${duplicate.customer_name}, ${duplicate.date}).`,
        existing: duplicate
      });
    }

    const lineItems = resolveSaleLineItemsFromBody(req.body);
    if (!lineItems.length) {
      return res.status(400).json({ error: 'At least one product line is required (name, qty, price).' });
    }
    const itemsSummary = buildSaleItemsSummaryText(lineItems);

    const existingSale = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
    const total = parseFloat(total_amount) || 0;
    const discount = discount_amount !== undefined
      ? Math.max(0, parseFloat(discount_amount) || 0)
      : Math.max(0, parseFloat(existingSale && existingSale.discount_amount) || 0);
    const couponNote = coupon_note !== undefined
      ? String(coupon_note || '').trim()
      : String((existingSale && existingSale.coupon_note) || '').trim();
    const paid = parseFloat(paid_amount) || 0;
    const balance = total - paid - discount;
    const nextPromised = promised_delivery_date !== undefined
      ? normalizePromisedDateStr(promised_delivery_date)
      : (existingSale ? String(existingSale.promised_delivery_date || '').trim() : '');

    let waSaleTag = 'UPDATED';
    const updated = runInTransaction(() => {
      db.prepare(`
        UPDATE sales SET
          receipt_no = ?, date = ?, customer_name = ?, phone = ?, total_amount = ?, paid_amount = ?, discount_amount = ?, coupon_note = ?, balance = ?, payment_method = ?, status = ?, sales_staff = ?, items = ?, notes = ?, promised_delivery_date = ?
        WHERE id = ?
      `).run(normReceipt, date, customer_name, phone, total, paid, discount, couponNote, balance, payment_method || '', status || '', sales_staff || '', itemsSummary, notes, nextPromised, id);

      // Auto-detect Sales Upgrade / Downgrade / Balance Payment when editing after 15 mins from initial creation
      if (existingSale) {
        const oldTotal = parseFloat(existingSale.total_amount) || 0;
        const oldPaid = parseFloat(existingSale.paid_amount) || 0;
        const totalDelta = total - oldTotal;
        const paidDelta = paid - oldPaid;
        let ageMins = 999;
        if (existingSale.created_at) {
          const dt = new Date(String(existingSale.created_at).replace(' ', 'T'));
          if (!isNaN(dt.getTime())) ageMins = (Date.now() - dt.getTime()) / 60000;
        }
        if (ageMins >= 15 && paidDelta > 5) {
          const autoTag = totalDelta > 0 ? 'SALES UPGRADE' : (totalDelta < 0 ? 'SALES DOWNGRADE' : '');
          const todayStr = getTodayStr();
          db.prepare(`
            INSERT INTO sale_payments (sale_id, receipt_no, customer_name, payment_date, amount, payment_method, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(existingSale.id, normReceipt || existingSale.receipt_no, customer_name || existingSale.customer_name, todayStr, paidDelta, payment_method || existingSale.payment_method || '', autoTag);
        }
        waSaleTag = (ageMins >= 15 && totalDelta > 0)
          ? 'SALES UPGRADE'
          : (ageMins >= 15 && totalDelta < 0)
            ? 'SALES DOWNGRADE'
            : 'UPDATED';
      }

      replaceSaleItems(parseInt(id, 10), lineItems);
      return attachSaleLineItems(db.prepare('SELECT * FROM sales WHERE id = ?').get(id));
    });
    try {
      const resRec = warehouseFormService.syncSaleToReservation(db, updated);
      if (resRec) broadcast('RESERVATIONS_UPDATED', { id: resRec.id, sale_id: updated.id });
      const prodRec = warehouseFormService.syncSaleToProduction(db, updated);
      if (prodRec) broadcast('PRODUCTION_UPDATED', { id: prodRec.id, sale_id: updated.id });
    } catch (_) {}
    try {
      const fuSync = syncSaleToCustomerFollowup(updated);
      if (fuSync) broadcast('CUSTOMER_FOLLOWUP_UPDATED', fuSync.row || { sale_id: updated.id, action: fuSync.action });
    } catch (fe) {
      console.warn('[CustomerFollowup] update-sync warning:', fe.message);
    }
    broadcast('SALE_UPDATED', updated);
    res.json({ ...updated, _wa_tag: waSaleTag });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/sales/:id', (req, res) => {
  try {
    const id = req.params.id;
    let fuDeleteSync = null;
    const existing = runInTransaction(() => {
      const ex = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
      try { db.prepare('DELETE FROM sale_items WHERE sale_id = ?').run(id); } catch (_) {}
      db.prepare('DELETE FROM sales WHERE id = ?').run(id);
      try { db.prepare('DELETE FROM warehouse_reservations WHERE sale_id = ?').run(id); } catch (_) {}
      try { db.prepare('DELETE FROM production_forms WHERE sale_id = ?').run(id); } catch (_) {}
      try { fuDeleteSync = removeOrRevertFollowupForDeletedSale(id); } catch (_) {}
      return ex;
    });
    if (fuDeleteSync) broadcast('CUSTOMER_FOLLOWUP_UPDATED', fuDeleteSync.row || { deleted_sale_id: id });
    broadcast('RESERVATIONS_UPDATED', { deleted_sale_id: id });
    broadcast('SALE_DELETED', { id, existing });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

function resolveDeliverySalesStaff(receiptNo, requested) {
  const raw = String(requested || '').trim();
  if (raw && !/^store\s*staff$/i.test(raw)) return raw;
  const rn = String(receiptNo || '').trim().toUpperCase();
  if (!rn) return raw;
  const sale = db.prepare(`
    SELECT sales_staff FROM sales
    WHERE UPPER(TRIM(receipt_no)) = ? AND COALESCE(is_cancelled, 0) = 0
    LIMIT 1
  `).get(rn);
  const fromSale = sale ? String(sale.sales_staff || '').trim() : '';
  if (fromSale && !/^store\s*staff$/i.test(fromSale)) return fromSale;
  return fromSale || raw || '';
}

// Deliveries Endpoints
app.get('/api/deliveries', (req, res) => {
  const deliveries = db.prepare(`
    SELECT d.*,
           COALESCE(NULLIF(d.customer_name, ''), s.customer_name, '') as customer_name,
           COALESCE(NULLIF(d.phone, ''), s.phone, '') as phone,
           CASE
             WHEN TRIM(COALESCE(d.sales_staff, '')) = '' OR UPPER(TRIM(d.sales_staff)) = 'STORE STAFF'
             THEN COALESCE(NULLIF(TRIM(s.sales_staff), ''), d.sales_staff, '')
             ELSE d.sales_staff
           END as sales_staff,
           s.notes as sale_notes
    FROM deliveries d
    LEFT JOIN sales s ON UPPER(TRIM(d.receipt_no)) = UPPER(TRIM(s.receipt_no))
    ORDER BY (substr(d.delivery_date, 7, 4) || substr(d.delivery_date, 4, 2) || substr(d.delivery_date, 1, 2)) ASC, d.id ASC
  `).all();
  res.json(deliveries);
});

app.post('/api/deliveries', (req, res) => {
  try {
    const {
      receipt_no, customer_name, phone, delivery_date, items, team, in_charge,
      sales_staff, picture_uploaded, feedback, customer_feedback, status,
      approved_with_balance, balance_override_reason, manager_pin
    } = req.body;
    const normReceipt = String(receipt_no || '').trim().toUpperCase();
    const resolvedStaff = resolveDeliverySalesStaff(normReceipt, sales_staff);
    let overrideFlag = 0;
    let overrideReason = '';
    let overrideBy = '';

    if (normReceipt) {
      const dup = db.prepare(`SELECT id FROM deliveries WHERE UPPER(TRIM(receipt_no)) = ?`).get(normReceipt);
      if (dup) {
        return res.status(409).json({
          code: 'DUPLICATE_DELIVERY',
          receipt_no: normReceipt,
          error: `A delivery record already exists for receipt ${normReceipt}.`
        });
      }
      // Block delivery creation if the linked sale still has an unpaid balance (unless Manager Approved override)
      const linkedSale = db.prepare(`
        SELECT id, receipt_no, customer_name, total_amount, paid_amount, discount_amount, status
        FROM sales
        WHERE UPPER(TRIM(receipt_no)) = ? AND COALESCE(is_cancelled, 0) = 0
      `).get(normReceipt);
      if (linkedSale) {
        const saleSt = String(linkedSale.status || '').toUpperCase();
        const saleFullyDelivered = (saleSt.includes('DELIVER') || saleSt.includes('GİTTİ') || saleSt.includes('GITTI') || saleSt.includes('TESLİM') || saleSt.includes('TESLIM'))
          && !saleSt.includes('PARTIAL') && !saleSt.includes('PARÇA') && !saleSt.includes('PARCA');
        if (saleFullyDelivered) {
          return res.status(409).json({
            code: 'ALREADY_DELIVERED',
            receipt_no: normReceipt,
            error: `The selected sale (${normReceipt}) is already delivered.`
          });
        }
        const remaining = Math.max(
          0,
          (parseFloat(linkedSale.total_amount) || 0)
            - (parseFloat(linkedSale.paid_amount) || 0)
            - Math.max(0, parseFloat(linkedSale.discount_amount) || 0)
        );
        if (remaining > 0.01) {
          if (!approved_with_balance) {
            const fmtRem = Math.round(remaining).toLocaleString('en-US');
            return res.status(400).json({
              code: 'UNPAID_BALANCE',
              receipt_no: normReceipt,
              remaining: Math.round(remaining),
              error: `Customer still has an unpaid balance of ₦ ${fmtRem}! Delivery cannot be created until full payment is completed.`
            });
          }
          const cleanReason = String(balance_override_reason || '').trim();
          if (!cleanReason) {
            return res.status(400).json({
              code: 'OVERRIDE_REASON_REQUIRED',
              receipt_no: normReceipt,
              error: 'Please enter a reason for delivering with an open balance.'
            });
          }
          if (hasAnyOverridePin()) {
            const actor = resolvePinActor(manager_pin);
            if (!actor) {
              return res.status(403).json({
                code: 'INVALID_MANAGER_PIN',
                receipt_no: normReceipt,
                error: 'Invalid or missing Manager PIN for open-balance delivery approval.'
              });
            }
            overrideBy = actor.name;
          } else {
            overrideBy = 'Manager';
          }
          overrideFlag = 1;
          overrideReason = cleanReason;
        }
      }
    }
    const stmt = db.prepare(`
      INSERT INTO deliveries (
        receipt_no, customer_name, phone, delivery_date, items, team, in_charge,
        sales_staff, picture_uploaded, feedback, customer_feedback, status,
        approved_with_balance, balance_override_reason, balance_override_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      normReceipt || receipt_no, customer_name || '', phone || '', delivery_date, items, team, in_charge, resolvedStaff,
      picture_uploaded ? 1 : 0, feedback || '', customer_feedback || '', status || 'DELIVERED',
      overrideFlag, overrideReason, overrideBy
    );
    const delivStatusUpper = String(status || 'DELIVERED').toUpperCase();
    if (normReceipt && (delivStatusUpper.includes('DELIVER') || delivStatusUpper.includes('GİTTİ') || delivStatusUpper.includes('GITTI') || delivStatusUpper.includes('TESLİM')) && !delivStatusUpper.includes('PARTIAL') && !delivStatusUpper.includes('PARÇA')) {
      try {
        db.prepare(`UPDATE sales SET status = 'DELIVERED' WHERE UPPER(TRIM(receipt_no)) = ?`).run(normReceipt);
      } catch (_) {}
    }
    const created = db.prepare('SELECT * FROM deliveries ORDER BY id DESC LIMIT 1').get();
    broadcast('DELIVERY_CREATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/deliveries/:id', (req, res) => {
  try {
    const id = req.params.id;
    const { receipt_no, customer_name, phone, delivery_date, items, team, in_charge, sales_staff, picture_uploaded, feedback, customer_feedback, status } = req.body;
    const normReceipt = String(receipt_no || '').trim().toUpperCase();
    const resolvedStaff = resolveDeliverySalesStaff(normReceipt, sales_staff);
    db.prepare(`
      UPDATE deliveries SET
        receipt_no = ?, customer_name = COALESCE(?, customer_name), phone = COALESCE(?, phone),
        delivery_date = ?, items = ?, team = ?, in_charge = ?, sales_staff = ?, picture_uploaded = ?,
        feedback = ?, customer_feedback = ?, status = ?
      WHERE id = ?
    `).run(
      normReceipt || receipt_no, customer_name ?? null, phone ?? null, delivery_date, items, team, in_charge, resolvedStaff,
      picture_uploaded ? 1 : 0, feedback || '', customer_feedback || '', status, id
    );
    const delivStatusUpper = String(status || '').toUpperCase();
    if (normReceipt && (delivStatusUpper.includes('DELIVER') || delivStatusUpper.includes('GİTTİ') || delivStatusUpper.includes('GITTI') || delivStatusUpper.includes('TESLİM')) && !delivStatusUpper.includes('PARTIAL') && !delivStatusUpper.includes('PARÇA')) {
      try {
        db.prepare(`UPDATE sales SET status = 'DELIVERED' WHERE UPPER(TRIM(receipt_no)) = ?`).run(normReceipt);
      } catch (_) {}
    }
    const updated = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(id);
    broadcast('DELIVERY_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/deliveries/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Delivery not found' });
    db.prepare('DELETE FROM deliveries WHERE id = ?').run(id);
    broadcast('DELIVERY_DELETED', { id, receipt_no: existing.receipt_no });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.patch('/api/deliveries/:id/photo', (req, res) => {
  try {
    const id = req.params.id;
    const val = req.body && req.body.picture_uploaded ? 1 : 0;
    db.prepare('UPDATE deliveries SET picture_uploaded = ? WHERE id = ?').run(val, id);
    const updated = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(id);
    if (!updated) return res.status(404).json({ error: 'Delivery not found' });
    broadcast('DELIVERY_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


function updateDailyClosingForDate(dateStr) {
  if (!dateStr) return;
  try {
    const todayExp = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date = ?').get(dateStr).total;
    const existingClosing = db.prepare('SELECT * FROM daily_closing_summary WHERE date = ?').get(dateStr);
    let prevBal = 0;
    if (existingClosing && existingClosing.previous_balance !== undefined) {
      prevBal = existingClosing.previous_balance;
    } else {
      const allSummaries = db.prepare('SELECT date, closing_balance FROM daily_closing_summary').all();
      const parts = dateStr.split('.');
      const targetIso = parts.length === 3 ? `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}` : dateStr;
      const prior = allSummaries
        .filter(s => {
          const sp = s.date.split('.');
          const sIso = sp.length === 3 ? `${sp[2]}-${sp[1].padStart(2, '0')}-${sp[0].padStart(2, '0')}` : s.date;
          return sIso < targetIso;
        })
        .sort((a, b) => {
          const ap = a.date.split('.');
          const aIso = ap.length === 3 ? `${ap[2]}-${ap[1].padStart(2, '0')}-${ap[0].padStart(2, '0')}` : a.date;
          const bp = b.date.split('.');
          const bIso = bp.length === 3 ? `${bp[2]}-${bp[1].padStart(2, '0')}-${bp[0].padStart(2, '0')}` : b.date;
          return bIso.localeCompare(aIso);
        });
      prevBal = prior.length > 0 ? prior[0].closing_balance : 0;
    }
    const inflows = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM petty_cash_inflows WHERE date = ?').get(dateStr).total;
    const newClosing = prevBal + inflows - todayExp;
    db.prepare(`
      INSERT OR REPLACE INTO daily_closing_summary (date, previous_balance, today_expense, closing_balance, notes)
      VALUES (?, ?, ?, ?, ?)
    `).run(dateStr, prevBal, todayExp, newClosing, 'Güncellenen Kasa Durumu');
  } catch (e) {
    console.error('updateDailyClosingForDate error:', e);
  }
}

// Expenses Endpoints
function fetchExpensesByFilters(filters = {}) {
  const { period, date, startDate, endDate, category, search } = filters;
  let query = 'SELECT * FROM expenses WHERE 1=1';
  const params = [];
  const now = new Date();
  const currMonthPattern = `.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;

  if (period === 'today' || date) {
    const targetDate = date || getTodayStr();
    query += ' AND date = ?';
    params.push(targetDate);
  } else if (period === 'custom' && startDate && endDate) {
    query += " AND (substr(date,7,4)||'-'||substr(date,4,2)||'-'||substr(date,1,2)) BETWEEN ? AND ?";
    const s = String(startDate).split('.').reverse().join('-');
    const e = String(endDate).split('.').reverse().join('-');
    params.push(s, e);
  } else if (period === 'month') {
    query += ' AND date LIKE ?';
    params.push(`%${currMonthPattern}`);
  }

  if (category && category !== 'ALL') {
    query += ' AND category = ?';
    params.push(category);
  }

  if (search) {
    query += ' AND (description LIKE ? OR staff LIKE ? OR category LIKE ?)';
    const sTerm = `%${search}%`;
    params.push(sTerm, sTerm, sTerm);
  }

  query += ' ORDER BY substr(date,7,4) DESC, substr(date,4,2) DESC, substr(date,1,2) DESC, id DESC';
  return db.prepare(query).all(...params);
}

function buildExpensesPeriodLabel(filters = {}, lang = 'en') {
  const isTr = lang === 'tr';
  const { period, date, startDate, endDate } = filters;
  if (period === 'today' || date) {
    const d = date || getTodayStr();
    return isTr ? `Bugün (${d})` : `Today (${d})`;
  }
  if (period === 'custom' && startDate && endDate) {
    return isTr ? `${startDate} ile ${endDate} arası` : `${startDate} to ${endDate}`;
  }
  if (period === 'month') {
    const now = new Date();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const y = now.getFullYear();
    return isTr ? `Bu Ay (${m}.${y})` : `This Month (${m}.${y})`;
  }
  return isTr ? 'Tüm Kayıtlar' : 'All Records';
}

app.get('/api/expenses', (req, res) => {
  try {
    const { period, date, startDate, endDate, category, search } = req.query;
    const now = new Date();
    const currMonthPattern = `.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
    const expenses = fetchExpensesByFilters({ period, date, startDate, endDate, category, search });

    const monthTotal = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date LIKE ?").get(`%${currMonthPattern}`).total;
    const allExpensesTotal = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM expenses").get().total;
    const todayTotal = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date = ?").get(getTodayStr()).total;
    const filteredTotal = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    const inflows = db.prepare('SELECT * FROM petty_cash_inflows ORDER BY id DESC').all();
    const totalInflows = inflows.reduce((sum, inf) => sum + (inf.amount || 0), 0);
    const currentBalance = totalInflows - allExpensesTotal;

    const todayClosing = {
      previous_balance: totalInflows,
      today_expense: allExpensesTotal,
      closing_balance: currentBalance
    };

    res.json({
      expenses,
      totalExpenses: filteredTotal,
      monthTotal,
      allExpensesTotal,
      todayTotal,
      todayClosing,
      currentBalance,
      inflows,
      totalInflows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/expenses/excel', async (req, res) => {
  try {
    const { period, date, startDate, endDate, category, search } = req.query;
    const expenses = fetchExpensesByFilters({ period, date, startDate, endDate, category, search });
    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const buffer = await salesReportService.generateExpensesExcel(expenses, {
      storeName,
      periodLabel: buildExpensesPeriodLabel({ period, date, startDate, endDate }, lang),
      category: category || 'ALL',
      lang
    });
    const datePart = (period === 'custom' && startDate && endDate)
      ? formatExportDateRange(startDate, endDate)
      : (period === 'today' || date)
        ? formatExportDate(date || getTodayStr())
        : (period === 'month' ? (lang === 'tr' ? 'Bu Ay' : 'This Month') : (lang === 'tr' ? 'Tum Kayitlar' : 'All Records'));
    const excelFileName = buildExportFileName([
      storeName,
      lang === 'tr' ? 'Masraf Raporu' : 'Expenses Report',
      datePart
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelFileName);
    res.send(buffer);
  } catch (err) {
    res.status(500).send(`Excel export error: ${err.message}`);
  }
});

app.get('/api/expenses/print-html', (req, res) => {
  try {
    const { period, date, startDate, endDate, category, search } = req.query;
    const expenses = fetchExpensesByFilters({ period, date, startDate, endDate, category, search });
    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const html = salesReportService.generateExpensesPrintHtml(expenses, {
      storeName,
      periodLabel: buildExpensesPeriodLabel({ period, date, startDate, endDate }, lang),
      category: category || 'ALL',
      lang,
      autoPrint: req.query.autoprint !== '0'
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Print HTML error: ${err.message}`);
  }
});

app.post('/api/expenses', (req, res) => {
  try {
    const { date, description, amount, category, staff } = req.body;
    const targetDate = date || getTodayStr();
    const expenseAmt = parseFloat(amount) || 0;
    // Petty cash only — independent from bank/POS collections
    const payment_type = 'NAKİT';
    db.prepare(`
      INSERT INTO expenses (date, description, amount, payment_type, category, staff)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      targetDate,
      description,
      expenseAmt,
      payment_type,
      category || 'GENEL',
      staff || 'Müdür'
    );
    const created = db.prepare('SELECT * FROM expenses ORDER BY id DESC LIMIT 1').get();
    updateDailyClosingForDate(targetDate);
    broadcast('EXPENSE_CREATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/expenses/:id', (req, res) => {
  try {
    const id = req.params.id;
    const { date, description, amount, category, staff } = req.body;
    const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Masraf kaydı bulunamadı' });

    db.prepare(`
      UPDATE expenses
      SET date = ?, description = ?, amount = ?, payment_type = ?, category = ?, staff = ?
      WHERE id = ?
    `).run(
      date || existing.date,
      description !== undefined ? description : existing.description,
      amount !== undefined ? parseFloat(amount) : existing.amount,
      'NAKİT',
      category || existing.category,
      staff || existing.staff,
      id
    );

    const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    updateDailyClosingForDate(updated.date);
    if (existing.date !== updated.date) updateDailyClosingForDate(existing.date);

    broadcast('EXPENSE_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/expenses/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    if (existing) updateDailyClosingForDate(existing.date);
    broadcast('EXPENSE_DELETED', { id });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Accounting Budget Inflows (Muhasebeden Gelen Kasa Avansı / Bütçe Girişi)
app.get('/api/petty-cash-inflows', (req, res) => {
  try {
    const inflows = db.prepare('SELECT * FROM petty_cash_inflows ORDER BY id DESC').all();
    const total = inflows.reduce((sum, i) => sum + (i.amount || 0), 0);
    res.json({ inflows, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/petty-cash-inflows', (req, res) => {
  try {
    const { date, amount, source, notes } = req.body;
    const amt = parseFloat(amount) || 0;
    const targetDate = date || getTodayStr();
    db.prepare(`
      INSERT INTO petty_cash_inflows (date, amount, source, notes)
      VALUES (?, ?, ?, ?)
    `).run(targetDate, amt, source || 'Muhasebe / Merkez', notes || 'Mağaza Gider Avansı');
    const created = db.prepare('SELECT * FROM petty_cash_inflows ORDER BY id DESC LIMIT 1').get();
    updateDailyClosingForDate(targetDate);
    broadcast('PETTY_CASH_UPDATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/petty-cash-inflows/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM petty_cash_inflows WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Cash inflow not found' });
    const { date, amount, source, notes } = req.body;
    const amt = parseFloat(amount) || 0;
    const targetDate = String(date || existing.date || getTodayStr()).trim();
    const cleanSource = String(source || existing.source || 'Muhasebe / Merkez').trim();
    const cleanNotes = String(notes !== undefined ? notes : (existing.notes || '')).trim();
    db.prepare(`
      UPDATE petty_cash_inflows
      SET date = ?, amount = ?, source = ?, notes = ?
      WHERE id = ?
    `).run(targetDate, amt, cleanSource, cleanNotes, id);
    const updated = db.prepare('SELECT * FROM petty_cash_inflows WHERE id = ?').get(id);
    updateDailyClosingForDate(targetDate);
    if (existing.date && existing.date !== targetDate) updateDailyClosingForDate(existing.date);
    broadcast('PETTY_CASH_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/petty-cash-inflows/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM petty_cash_inflows WHERE id = ?').get(id);
    db.prepare('DELETE FROM petty_cash_inflows WHERE id = ?').run(id);
    if (existing) updateDailyClosingForDate(existing.date);
    broadcast('PETTY_CASH_UPDATED', { id });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Offers Endpoints
app.get('/api/offers', (req, res) => {
  const { status, staff, search, startDate, endDate } = req.query;
  let query = 'SELECT * FROM offers WHERE 1=1';
  const params = [];

  if (status && status !== 'ALL') {
    if (status === 'ACTIVE') {
      query += " AND status NOT IN ('SATILDI', 'SOLD', 'SATIŞ') AND (offer_no NOT LIKE 'T/0%' OR status = 'GÖRÜŞÜLÜYOR' OR status = 'PAZARLIK')";
    } else if (status === 'SOLD') {
      query += " AND (status IN ('SATILDI', 'SOLD', 'SATIŞ') OR (offer_no LIKE 'T/0%' AND status NOT IN ('GÖRÜŞÜLÜYOR', 'PAZARLIK')))";
    } else {
      query += ' AND status = ?';
      params.push(status);
    }
  }

  if (staff && staff !== 'ALL') {
    query += ' AND sales_staff = ?';
    params.push(staff);
  }

  if (search) {
    query += ' AND (offer_no LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR items LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }

  query += ' ORDER BY id DESC';
  const offers = db.prepare(query).all(...params);
  res.json(offers);
});

app.post('/api/offers', (req, res) => {
  try {
    const { offer_no, date, customer_name, phone, sales_staff, visiting_to, items, baffi_price, customer_price, call_date, status, notes } = req.body;
    db.prepare(`
      INSERT INTO offers (offer_no, date, customer_name, phone, sales_staff, visiting_to, items, baffi_price, customer_price, call_date, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      offer_no || 'TEKLİF',
      date || new Date().toLocaleDateString('tr-TR'),
      customer_name,
      phone || '',
      sales_staff,
      visiting_to || 'OFFER',
      items,
      parseFloat(baffi_price) || 0,
      parseFloat(customer_price) || 0,
      call_date || '',
      status || 'BEKLİYOR',
      notes || ''
    );
    const created = db.prepare('SELECT * FROM offers ORDER BY id DESC LIMIT 1').get();
    broadcast('OFFER_CREATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/offers/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM offers WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Quote not found' });
    const { offer_no, date, customer_name, phone, sales_staff, visiting_to, items, baffi_price, customer_price, call_date, status, notes } = req.body || {};
    db.prepare(`
      UPDATE offers SET
        offer_no = ?, date = ?, customer_name = ?, phone = ?, sales_staff = ?, visiting_to = ?,
        items = ?, baffi_price = ?, customer_price = ?, call_date = ?, status = ?, notes = ?
      WHERE id = ?
    `).run(
      offer_no !== undefined ? String(offer_no || '').trim() : existing.offer_no,
      date !== undefined ? String(date || '').trim() : existing.date,
      customer_name !== undefined ? String(customer_name || '').trim() : existing.customer_name,
      phone !== undefined ? String(phone || '').trim() : existing.phone,
      sales_staff !== undefined ? String(sales_staff || '').trim() : existing.sales_staff,
      visiting_to !== undefined ? String(visiting_to || '').trim() : existing.visiting_to,
      items !== undefined ? String(items || '').trim() : existing.items,
      baffi_price !== undefined ? (parseFloat(baffi_price) || 0) : existing.baffi_price,
      customer_price !== undefined ? (parseFloat(customer_price) || 0) : existing.customer_price,
      call_date !== undefined ? String(call_date || '').trim() : existing.call_date,
      status !== undefined ? String(status || '').trim() : existing.status,
      notes !== undefined ? String(notes || '').trim() : existing.notes,
      id
    );
    const updated = db.prepare('SELECT * FROM offers WHERE id = ?').get(id);
    broadcast('OFFER_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/offers/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM offers WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Quote not found' });
    db.prepare('DELETE FROM offers WHERE id = ?').run(id);
    broadcast('OFFER_DELETED', { id });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Complaints Endpoints
function filterComplaintsRows(rows, search, status) {
  const q = (search || '').trim().toLowerCase();
  const sel = (status || 'ALL').toUpperCase();
  return rows.filter(c => {
    if (q) {
      const match =
        (c.receipt_no && c.receipt_no.toLowerCase().includes(q)) ||
        (c.customer_name && c.customer_name.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.item_name && c.item_name.toLowerCase().includes(q)) ||
        (c.complaint && c.complaint.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.resolution_note && c.resolution_note.toLowerCase().includes(q));
      if (!match) return false;
    }
    if (sel !== 'ALL') {
      const s = (c.status || '').toUpperCase();
      const isRes = s.includes('RESOLV') || s.includes('ÇÖZÜL') || s.includes('TAMİR EDİLDİ') || s.includes('REPAIRED');
      const isProg = s.includes('PROGRESS') || s.includes('TAMİRDE') || s.includes('İŞLEMDE') || s.includes('IN REPAIR');
      if (sel === 'RESOLVED' && !isRes) return false;
      if (sel === 'IN PROGRESS' && !isProg) return false;
      if (sel === 'PENDING' && (isRes || isProg)) return false;
    }
    return true;
  });
}

function formatComplaintStatusLabel(status, lang) {
  const s = (status || '').toUpperCase();
  const isTr = lang === 'tr';
  if (s.includes('RESOLV') || s.includes('ÇÖZÜL') || s.includes('TAMİR EDİLDİ') || s.includes('REPAIRED')) {
    return isTr ? 'TAMİR EDİLDİ / ÇÖZÜLDÜ' : 'REPAIRED / RESOLVED';
  }
  if (s.includes('PROGRESS') || s.includes('TAMİRDE') || s.includes('İŞLEMDE') || s.includes('IN REPAIR')) {
    return isTr ? 'TAMİRDE / İŞLEMDE' : 'IN REPAIR';
  }
  return isTr ? 'BEKLEMEDE' : 'PENDING';
}

app.get('/api/complaints', (req, res) => {
  const complaints = db.prepare('SELECT * FROM complaints ORDER BY id DESC').all();
  res.json(complaints);
});

app.post('/api/complaints', (req, res) => {
  try {
    const {
      customer_name, phone, purchase_date, receipt_no, item_name, complaint, status,
      description, resolution_note, resolved_date,
      delivery_date, complain_date, pickup_date, address, qty, warranty_status, note, image_data
    } = req.body;
    if (!customer_name || !complaint) {
      return res.status(400).json({ error: 'Customer name and defect/issue are required.' });
    }
    const info = db.prepare(`
      INSERT INTO complaints (
        customer_name, phone, purchase_date, receipt_no, item_name, complaint, status,
        description, resolution_note, resolved_date,
        delivery_date, complain_date, pickup_date, address, qty, warranty_status, note, image_data
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      customer_name.trim(),
      (phone || '').trim(),
      (purchase_date || '').trim(),
      (receipt_no || '').trim(),
      (item_name || '').trim(),
      complaint.trim(),
      (status || 'PENDING').trim(),
      (description || '').trim(),
      (resolution_note || '').trim(),
      (resolved_date || '').trim(),
      (delivery_date || '').trim(),
      (complain_date || '').trim(),
      (pickup_date || '').trim(),
      (address || '').trim(),
      Math.max(1, parseInt(qty, 10) || 1),
      (warranty_status || 'UNDER_WARRANTY').trim(),
      (note || '').trim(),
      String(image_data || '').trim()
    );
    const created = db.prepare('SELECT * FROM complaints WHERE id = ?').get(info.lastInsertRowid);
    broadcast('COMPLAINT_CREATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/complaints/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Complaint record not found' });

    const {
      customer_name, phone, purchase_date, receipt_no, item_name, complaint, status,
      description, resolution_note, resolved_date,
      delivery_date, complain_date, pickup_date, address, qty, warranty_status, note, image_data
    } = req.body;

    db.prepare(`
      UPDATE complaints
      SET customer_name = ?, phone = ?, purchase_date = ?, receipt_no = ?, item_name = ?,
          complaint = ?, status = ?, description = ?, resolution_note = ?, resolved_date = ?,
          delivery_date = ?, complain_date = ?, pickup_date = ?, address = ?, qty = ?,
          warranty_status = ?, note = ?, image_data = ?
      WHERE id = ?
    `).run(
      customer_name !== undefined ? customer_name.trim() : existing.customer_name,
      phone !== undefined ? phone.trim() : (existing.phone || ''),
      purchase_date !== undefined ? purchase_date.trim() : (existing.purchase_date || ''),
      receipt_no !== undefined ? receipt_no.trim() : (existing.receipt_no || ''),
      item_name !== undefined ? item_name.trim() : (existing.item_name || ''),
      complaint !== undefined ? complaint.trim() : existing.complaint,
      status !== undefined ? status.trim() : (existing.status || 'PENDING'),
      description !== undefined ? description.trim() : (existing.description || ''),
      resolution_note !== undefined ? resolution_note.trim() : (existing.resolution_note || ''),
      resolved_date !== undefined ? resolved_date.trim() : (existing.resolved_date || ''),
      delivery_date !== undefined ? String(delivery_date).trim() : (existing.delivery_date || ''),
      complain_date !== undefined ? String(complain_date).trim() : (existing.complain_date || ''),
      pickup_date !== undefined ? String(pickup_date).trim() : (existing.pickup_date || ''),
      address !== undefined ? String(address).trim() : (existing.address || ''),
      qty !== undefined ? Math.max(1, parseInt(qty, 10) || 1) : (parseInt(existing.qty, 10) || 1),
      warranty_status !== undefined ? String(warranty_status).trim() : (existing.warranty_status || 'UNDER_WARRANTY'),
      note !== undefined ? String(note).trim() : (existing.note || ''),
      image_data !== undefined ? String(image_data).trim() : (existing.image_data || ''),
      id
    );
    const updated = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    broadcast('COMPLAINT_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Single Customer Official Complaint Form (PDF / Copy WhatsApp / Excel)
function buildSingleComplaintFormHtml(c) {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const storeName = getStoreNameSafe();
  let logoData = '';
  try {
    const lr = db.prepare("SELECT value FROM settings WHERE key IN ('store_logo', 'logo') AND TRIM(COALESCE(value, '')) != '' LIMIT 1").get();
    if (lr && lr.value) logoData = String(lr.value).trim();
  } catch (_) {}

  // Auto-fill delivery_date from deliveries table if empty and receipt_no exists
  let delivDate = String(c.delivery_date || '').trim();
  if (!delivDate && c.receipt_no) {
    try {
      const d = db.prepare('SELECT delivery_date FROM deliveries WHERE UPPER(TRIM(receipt_no)) = UPPER(TRIM(?)) ORDER BY id DESC LIMIT 1').get(c.receipt_no);
      if (d && d.delivery_date) delivDate = String(d.delivery_date).trim();
    } catch (_) {}
  }

  const complainDate = String(c.complain_date || '').trim() || (c.created_at ? String(c.created_at).slice(0, 10).split('-').reverse().join('/') : '');
  const qty = Math.max(1, parseInt(c.qty, 10) || 1);
  const warrantyUp = String(c.warranty_status || 'UNDER_WARRANTY').toUpperCase();
  const isOutWarranty = warrantyUp.includes('OUT');
  const descMain = [String(c.complaint || '').trim(), String(c.description || '').trim()]
    .filter((v, i, arr) => v && v !== 'Servis kaydı inceleniyor' && v !== 'Service record under review' && arr.indexOf(v) === i)
    .join(' — ');
  const formNote = String(c.note || '').trim();
  const imgVal = String(c.image_data || '').trim();
  let imageCellHtml = '';
  if (imgVal === 'VIDEO_ATTACHED') {
    imageCellHtml = `<div style="transform: rotate(-28deg); font-size: 13px; font-weight: 600; color: #111827; text-align: center;">Video attached</div>`;
  } else if (/^data:image\//i.test(imgVal)) {
    imageCellHtml = `<img src="${imgVal}" style="max-width: 100%; max-height: 185px; object-fit: contain; display: block; margin: 0 auto;" />`;
  }

  const logoHtml = logoData && /^data:image\//i.test(logoData)
    ? `<img src="${logoData}" style="max-height: 54px; max-width: 180px; object-fit: contain; display: block; margin: 0 auto 6px;" />`
    : `<div style="display: inline-block; background: #111827; color: #ffffff; padding: 7px 18px; font-weight: 800; font-size: 16px; letter-spacing: 1.5px; margin-bottom: 6px;">${esc(storeName.toUpperCase())}</div>`;

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(c.customer_name)} COMPLAINT FORM</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 14mm; }
    * { box-sizing: border-box; }
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #111827; margin: 0; font-size: 11px; }
    .header { text-align: center; margin-bottom: 14px; }
    .form-title { font-size: 14px; font-weight: 800; text-decoration: underline; letter-spacing: 0.4px; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .info-tbl td { border: 1px solid #111827; padding: 5px 8px; font-size: 10.5px; }
    .info-tbl td.lbl { width: 28%; font-weight: 700; text-transform: uppercase; }
    .info-tbl td.val { width: 72%; }
    .items-tbl { margin-top: -1px; }
    .items-tbl th { background: #000000; color: #ffffff; font-size: 10.5px; font-weight: 800; padding: 6px 6px; border: 1px solid #111827; text-align: center; }
    .items-tbl td { border: 1px solid #111827; padding: 10px 7px; vertical-align: middle; font-size: 10.5px; }
    .items-row td { height: 210px; }
    .items-blank td { height: 26px; }
    .warranty-row { display: flex; align-items: center; gap: 70px; margin-top: 14px; font-size: 12px; font-weight: 600; }
    .w-item { display: inline-flex; align-items: center; gap: 8px; }
    .w-box { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border: 1.5px solid #111827; font-size: 14px; font-weight: 800; line-height: 1; }
    .note-box { margin-top: 12px; font-size: 11.5px; line-height: 1.45; min-height: 50px; }
    .divider { border: none; border-top: 1px solid #374151; margin: 44px 0 44px; }
    .sigs { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 16px; padding: 0 8px; }
    .sig-col { width: 38%; text-align: left; }
    .sig-line { border-top: 1px solid #111827; padding-top: 5px; font-size: 10.5px; font-weight: 700; }
  </style></head><body>
  <div class="header">
    ${logoHtml}
    <div class="form-title">CUSTOMER COMPLAINT FORM</div>
  </div>

  <table class="info-tbl">
    <tr><td class="lbl">CUSTOMER NAME</td><td class="val">${esc(c.customer_name || '')}</td></tr>
    <tr><td class="lbl">RECEIPT NO</td><td class="val">${esc(c.receipt_no || '')}</td></tr>
    <tr><td class="lbl">PHONE NUMBER</td><td class="val">${esc(c.phone || '')}</td></tr>
    <tr><td class="lbl">PURCHASE DATE</td><td class="val">${esc(c.purchase_date || '')}</td></tr>
    <tr><td class="lbl">DELIVERY DATE</td><td class="val">${esc(delivDate)}</td></tr>
    <tr><td class="lbl">COMPLAIN DATE</td><td class="val">${esc(complainDate)}</td></tr>
    <tr><td class="lbl">PICKUP DATE</td><td class="val">${esc(c.pickup_date || '')}</td></tr>
    <tr><td class="lbl">ADDRESS:</td><td class="val">${esc(c.address || '')}</td></tr>
  </table>

  <table class="items-tbl">
    <thead>
      <tr>
        <th style="width: 7%;">SN</th>
        <th style="width: 21%;">ITEM(S)</th>
        <th style="width: 8%;">PCS</th>
        <th style="width: 28%;">DESCRIPTION</th>
        <th style="width: 36%;">IMAGE</th>
      </tr>
    </thead>
    <tbody>
      <tr class="items-row">
        <td style="text-align: center; font-weight: 700;">1</td>
        <td style="font-weight: 600;">${esc(c.item_name || '')}</td>
        <td style="text-align: center; font-weight: 600;">${qty}</td>
        <td style="line-height: 1.4;">${esc(descMain)}</td>
        <td style="text-align: center;">${imageCellHtml}</td>
      </tr>
      <tr class="items-blank"><td></td><td></td><td></td><td></td><td></td></tr>
    </tbody>
  </table>

  <div class="warranty-row">
    <div class="w-item"><span>Under Warranty</span><span class="w-box">${!isOutWarranty ? 'X' : ''}</span></div>
    <div class="w-item"><span>Out of Warranty</span><span class="w-box">${isOutWarranty ? 'X' : ''}</span></div>
  </div>

  <div class="note-box">
    <strong>Note:</strong> ${esc(formNote)}
  </div>

  <hr class="divider" />

  <div class="sigs">
    <div class="sig-col"><div class="sig-line">CUSTOMER'S SIGNATURE</div></div>
    <div class="sig-col"><div class="sig-line">MANAGER'S SIGNATURE</div></div>
  </div>
  </body></html>`;
}

app.get('/api/complaints/:id/form-pdf', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const c = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    if (!c) return res.status(404).json({ error: 'Complaint not found' });
    const html = buildSingleComplaintFormHtml(c);
    const safeCust = String(c.customer_name || 'CUSTOMER').replace(/[^a-zA-Z0-9_-]+/g, ' ').trim();
    const fileName = `${safeCust} COMPLAIN.pdf`;
    const { pdfPath } = pdfClipboardService.renderHtmlToPdfFile(html, fileName);
    res.download(pdfPath, fileName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/complaints/:id/copy-form-pdf', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const c = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    if (!c) return res.status(404).json({ error: 'Complaint not found' });
    const html = buildSingleComplaintFormHtml(c);
    const safeCust = String(c.customer_name || 'CUSTOMER').replace(/[^a-zA-Z0-9_-]+/g, ' ').trim();
    const targetName = `${safeCust} COMPLAIN.pdf`;
    const { pdfPath, fileName } = pdfClipboardService.renderHtmlToPdfFile(html, targetName);
    const copiedToClipboard = isLocalClientReq(req) ? pdfClipboardService.copyFileToWindowsClipboard(pdfPath) : false;
    res.json({
      success: true,
      fileName,
      copiedToClipboard,
      downloadUrl: `/api/complaints/${id}/form-pdf`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/complaints/:id/form-excel', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const c = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    if (!c) return res.status(404).json({ error: 'Complaint not found' });
    const storeName = getStoreNameSafe().toUpperCase();
    let delivDate = String(c.delivery_date || '').trim();
    if (!delivDate && c.receipt_no) {
      const d = db.prepare('SELECT delivery_date FROM deliveries WHERE UPPER(TRIM(receipt_no)) = UPPER(TRIM(?)) ORDER BY id DESC LIMIT 1').get(c.receipt_no);
      if (d && d.delivery_date) delivDate = String(d.delivery_date).trim();
    }
    const complainDate = String(c.complain_date || '').trim() || (c.created_at ? String(c.created_at).slice(0, 10).split('-').reverse().join('/') : '');
    const qty = Math.max(1, parseInt(c.qty, 10) || 1);
    const isOutWarranty = String(c.warranty_status || 'UNDER_WARRANTY').toUpperCase().includes('OUT');
    const descMain = [String(c.complaint || '').trim(), String(c.description || '').trim()]
      .filter((v, i, arr) => v && v !== 'Servis kaydı inceleniyor' && v !== 'Service record under review' && arr.indexOf(v) === i)
      .join(' — ');

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Complaint Form', {
      pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
    });
    ws.columns = [{ width: 8 }, { width: 22 }, { width: 8 }, { width: 28 }, { width: 26 }];
    const thin = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };

    ws.mergeCells('A1:E1');
    ws.getCell('A1').value = storeName;
    ws.getCell('A1').font = { bold: true, size: 15 };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 26;

    ws.mergeCells('A2:E2');
    ws.getCell('A2').value = 'CUSTOMER COMPLAINT FORM';
    ws.getCell('A2').font = { bold: true, size: 12, underline: true };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 22;

    const infoRows = [
      ['CUSTOMER NAME', c.customer_name || ''],
      ['RECEIPT NO', c.receipt_no || ''],
      ['PHONE NUMBER', c.phone || ''],
      ['PURCHASE DATE', c.purchase_date || ''],
      ['DELIVERY DATE', delivDate],
      ['COMPLAIN DATE', complainDate],
      ['PICKUP DATE', c.pickup_date || ''],
      ['ADDRESS:', c.address || '']
    ];
    infoRows.forEach(([lbl, val], idx) => {
      const rNum = 4 + idx;
      ws.mergeCells(`A${rNum}:B${rNum}`);
      ws.mergeCells(`C${rNum}:E${rNum}`);
      const c1 = ws.getCell(`A${rNum}`);
      const c2 = ws.getCell(`C${rNum}`);
      c1.value = lbl; c1.font = { bold: true, size: 10 }; c1.border = thin;
      c2.value = val; c2.font = { size: 10 }; c2.border = thin;
      ws.getCell(`B${rNum}`).border = thin;
      ws.getCell(`D${rNum}`).border = thin;
      ws.getCell(`E${rNum}`).border = thin;
      ws.getRow(rNum).height = 19;
    });

    const hdr = ws.getRow(12);
    ['SN', 'ITEM(S)', 'PCS', 'DESCRIPTION', 'IMAGE'].forEach((t, i) => {
      const cell = hdr.getCell(i + 1);
      cell.value = t;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };
      cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = thin;
    });
    hdr.height = 20;

    const itemRow = ws.getRow(13);
    const imgText = String(c.image_data || '') === 'VIDEO_ATTACHED' ? 'Video attached' : '';
    [1, c.item_name || '', qty, descMain, imgText].forEach((v, i) => {
      const cell = itemRow.getCell(i + 1);
      cell.value = v;
      cell.alignment = { horizontal: (i === 0 || i === 2 || i === 4) ? 'center' : 'left', vertical: 'middle', wrapText: true };
      cell.border = thin;
    });
    itemRow.height = 110;

    ws.mergeCells('A15:B15');
    ws.getCell('A15').value = `Under Warranty  [${!isOutWarranty ? ' X ' : '   '}]`;
    ws.getCell('A15').font = { bold: true, size: 11 };
    ws.mergeCells('D15:E15');
    ws.getCell('D15').value = `Out of Warranty  [${isOutWarranty ? ' X ' : '   '}]`;
    ws.getCell('D15').font = { bold: true, size: 11 };

    ws.mergeCells('A17:E18');
    ws.getCell('A17').value = `Note: ${c.note || ''}`;
    ws.getCell('A17').alignment = { vertical: 'top', wrapText: true };
    ws.getCell('A17').font = { size: 10.5 };

    ws.mergeCells('A21:B21');
    ws.getCell('A21').value = "CUSTOMER'S SIGNATURE";
    ws.getCell('A21').border = { top: { style: 'thin' } };
    ws.getCell('A21').font = { bold: true, size: 10 };

    ws.mergeCells('D21:E21');
    ws.getCell('D21').value = "MANAGER'S SIGNATURE";
    ws.getCell('D21').border = { top: { style: 'thin' } };
    ws.getCell('D21').font = { bold: true, size: 10 };

    const safeCust = String(c.customer_name || 'CUSTOMER').replace(/[^a-zA-Z0-9_-]+/g, '_');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${safeCust}_COMPLAIN.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});




app.delete('/api/complaints/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    db.prepare('DELETE FROM complaints WHERE id = ?').run(id);
    broadcast('COMPLAINT_DELETED', { id });
    res.json({ success: true, id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/complaints/excel', async (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const allRows = db.prepare('SELECT * FROM complaints ORDER BY id DESC').all();
    const rows = filterComplaintsRows(allRows, req.query.search, req.query.status);

    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(isTr ? 'Sikayet ve Servis' : 'Complaints & Service');

    ws.mergeCells('A1:J1');
    const titleCell = ws.getCell('A1');
    titleCell.value = isTr
      ? `${storeName} — MÜŞTERİ ŞİKAYETLERİ VE SERVİS RAPORU`
      : `${storeName} — COMPLAINTS & AFTER-SALES SERVICE REPORT`;
    titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 28;

    const headers = isTr
      ? ['#', 'Tarih', 'Müşteri Adı', 'Telefon', 'Makbuz No', 'Ürün', 'Şikayet / Arıza', 'Açıklama', 'Tamir / Servis Cevabı', 'Durum & Çözüm Tarihi']
      : ['#', 'Date', 'Customer Name', 'Phone', 'Receipt No', 'Product / Item', 'Defect / Issue', 'Description', 'Repair / Service Response', 'Status & Resolved Date'];

    const headerRow = ws.addRow(headers);
    headerRow.height = 22;
    headerRow.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD97706' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
    });

    rows.forEach((c, idx) => {
      const desc = (!isTr && c.description === 'Servis kaydı inceleniyor') ? 'Service record under review' : (c.description || '-');
      const statusText = formatComplaintStatusLabel(c.status, lang) + (c.resolved_date ? ` (${c.resolved_date})` : '');
      const r = ws.addRow([
        idx + 1,
        c.purchase_date || '-',
        c.customer_name || '-',
        c.phone || '-',
        c.receipt_no || '-',
        c.item_name || '-',
        c.complaint || '-',
        desc,
        c.resolution_note || '-',
        statusText
      ]);
      r.eachCell((cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 10 };
        cell.alignment = { vertical: 'middle', horizontal: colNumber === 1 || colNumber === 2 || colNumber === 5 ? 'center' : 'left', wrapText: true };
        cell.border = { top: { style: 'thin', color: { argb: 'FFE2E8F0' } }, bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } }, left: { style: 'thin', color: { argb: 'FFE2E8F0' } }, right: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
      });
    });

    ws.columns = [
      { width: 5 }, { width: 13 }, { width: 24 }, { width: 16 }, { width: 13 },
      { width: 24 }, { width: 24 }, { width: 26 }, { width: 30 }, { width: 24 }
    ];

    const buffer = await wb.xlsx.writeBuffer();
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const filename = buildExportFileName([
      (storeRow && storeRow.value) || 'AykarLite',
      isTr ? 'Sikayet ve Servis Raporu' : 'Complaints Service Report'
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, filename);
    res.send(Buffer.from(buffer));
  } catch (err) {
    res.status(500).send(`Complaints Excel export error: ${err.message}`);
  }
});

app.get('/api/complaints/print-html', (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const autoPrint = req.query.autoprint !== '0';
    const allRows = db.prepare('SELECT * FROM complaints ORDER BY id DESC').all();
    const rows = filterComplaintsRows(allRows, req.query.search, req.query.status);

    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';

    let resolvedCount = 0;
    let inProgressCount = 0;
    let pendingCount = 0;
    rows.forEach(c => {
      const s = (c.status || '').toUpperCase();
      if (s.includes('RESOLV') || s.includes('ÇÖZÜL') || s.includes('TAMİR EDİLDİ') || s.includes('REPAIRED')) resolvedCount++;
      else if (s.includes('PROGRESS') || s.includes('TAMİRDE') || s.includes('İŞLEMDE') || s.includes('IN REPAIR')) inProgressCount++;
      else pendingCount++;
    });

    const esc = (v) => String(v || '-').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const nowStr = new Date().toLocaleDateString(isTr ? 'tr-TR' : 'en-GB');

    const tbodyHtml = rows.map((c, idx) => {
      const s = (c.status || '').toUpperCase();
      const isRes = s.includes('RESOLV') || s.includes('ÇÖZÜL') || s.includes('TAMİR EDİLDİ') || s.includes('REPAIRED');
      const isProg = s.includes('PROGRESS') || s.includes('TAMİRDE') || s.includes('İŞLEMDE') || s.includes('IN REPAIR');
      const badgeColor = isRes ? '#059669' : (isProg ? '#d97706' : '#dc2626');
      const badgeBg = isRes ? '#ecfdf5' : (isProg ? '#fffbeb' : '#fef2f2');
      const desc = (!isTr && c.description === 'Servis kaydı inceleniyor') ? 'Service record under review' : (c.description || '-');
      const resNote = c.resolution_note ? esc(c.resolution_note) : '-';
      const resDate = c.resolved_date ? `<div style="font-size:9px;color:#059669;margin-top:2px;">${esc(c.resolved_date)}</div>` : '';

      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td style="white-space:nowrap;">${esc(c.purchase_date)}</td>
          <td><strong>${esc(c.customer_name)}</strong>${c.phone ? `<div style="font-size:9.5px;color:#64748b;">${esc(c.phone)}</div>` : ''}</td>
          <td style="font-weight:700;color:#b45309;white-space:nowrap;">${esc(c.receipt_no)}</td>
          <td>${esc(c.item_name)}</td>
          <td style="color:#b91c1c;font-weight:600;">${esc(c.complaint)}</td>
          <td>${esc(desc)}</td>
          <td style="color:#047857;">${resNote}</td>
          <td style="text-align:center;">
            <span style="display:inline-block;padding:2px 6px;border-radius:4px;font-size:9.5px;font-weight:700;color:${badgeColor};background:${badgeBg};border:1px solid ${badgeColor}33;">
              ${esc(formatComplaintStatusLabel(c.status, lang))}
            </span>
            ${resDate}
          </td>
        </tr>
      `;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>${isTr ? 'Şikayet ve Servis Raporu' : 'Complaints & Service Report'}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 12px; font-size: 11px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
    .header h1 { margin: 0; font-size: 16px; letter-spacing: 0.3px; }
    .header .sub { font-size: 11px; color: #475569; margin-top: 2px; }
    .summary { display: flex; gap: 10px; margin-bottom: 12px; }
    .card { flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; background: #f8fafc; }
    .card .lbl { font-size: 9.5px; color: #64748b; text-transform: uppercase; font-weight: 700; }
    .card .val { font-size: 15px; font-weight: 800; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #1e293b; color: #fff; text-align: left; padding: 6px 7px; font-size: 10px; text-transform: uppercase; }
    td { border-bottom: 1px solid #e2e8f0; padding: 6px 7px; vertical-align: top; font-size: 10.5px; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${esc(storeName)} — ${isTr ? 'MÜŞTERİ ŞİKAYETLERİ & SATIŞ SONRASI SERVİS RAPORU' : 'COMPLAINTS & AFTER-SALES SERVICE REPORT'}</h1>
      <div class="sub">${isTr ? 'Rapor Tarihi' : 'Report Date'}: ${nowStr}</div>
    </div>
    <div style="font-size:10.5px;color:#475569;font-weight:700;">${rows.length} ${isTr ? 'Kayıt' : 'Records'}</div>
  </div>
  <div class="summary">
    <div class="card"><div class="lbl">${isTr ? 'Toplam Kayıt' : 'Total Records'}</div><div class="val">${rows.length}</div></div>
    <div class="card"><div class="lbl">${isTr ? 'Beklemede' : 'Pending'}</div><div class="val" style="color:#dc2626;">${pendingCount}</div></div>
    <div class="card"><div class="lbl">${isTr ? 'Tamirde / İşlemde' : 'In Repair'}</div><div class="val" style="color:#d97706;">${inProgressCount}</div></div>
    <div class="card"><div class="lbl">${isTr ? 'Tamir Edildi / Çözüldü' : 'Repaired / Resolved'}</div><div class="val" style="color:#059669;">${resolvedCount}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;text-align:center;">#</th>
        <th style="width:74px;">${isTr ? 'Tarih' : 'Date'}</th>
        <th>${isTr ? 'Müşteri & Telefon' : 'Customer & Phone'}</th>
        <th style="width:76px;">${isTr ? 'Makbuz No' : 'Receipt No'}</th>
        <th>${isTr ? 'Ürün' : 'Product / Item'}</th>
        <th>${isTr ? 'Şikayet / Arıza' : 'Defect / Issue'}</th>
        <th>${isTr ? 'Açıklama' : 'Description'}</th>
        <th>${isTr ? 'Tamir / Servis Cevabı' : 'Repair / Service Response'}</th>
        <th style="width:110px;text-align:center;">${isTr ? 'Durum' : 'Status'}</th>
      </tr>
    </thead>
    <tbody>${tbodyHtml || `<tr><td colspan="9" style="text-align:center;padding:16px;color:#64748b;">${isTr ? 'Kayıt bulunamadı.' : 'No records found.'}</td></tr>`}</tbody>
  </table>
  ${autoPrint ? '<script>window.onload = () => setTimeout(() => window.print(), 300);</script>' : ''}
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Complaints print HTML error: ${err.message}`);
  }
});

// Tasks & Reminders Endpoints
app.get('/api/tasks', (req, res) => {
  const tasks = db.prepare('SELECT * FROM tasks ORDER BY is_completed ASC, id DESC').all();
  res.json(tasks);
});

app.post('/api/tasks', (req, res) => {
  try {
    const { title, due_date, priority, category, assigned_to } = req.body;
    db.prepare(`
      INSERT INTO tasks (title, due_date, priority, category, assigned_to, is_completed)
      VALUES (?, ?, ?, ?, ?, 0)
    `).run(title, due_date || '', priority || 'NORMAL', category || 'GENEL', assigned_to || 'Müdür');
    const created = db.prepare('SELECT * FROM tasks ORDER BY id DESC LIMIT 1').get();
    broadcast('TASK_CREATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/tasks/:id/toggle', (req, res) => {
  try {
    const id = req.params.id;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    const newStatus = task.is_completed ? 0 : 1;
    db.prepare('UPDATE tasks SET is_completed = ? WHERE id = ?').run(newStatus, id);
    const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    broadcast('TASK_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/tasks/:id', (req, res) => {
  try {
    const id = req.params.id;
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    broadcast('TASK_DELETED', { id });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Staff Endpoints
app.get('/api/staff', (req, res) => {
  const onlyActive = req.query.active === '1';
  const sql = onlyActive
    ? 'SELECT * FROM staff WHERE active = 1 ORDER BY id ASC'
    : 'SELECT * FROM staff ORDER BY active DESC, id ASC';
  const isHost = isLocalClientReq(req);
  const staff = db.prepare(sql).all().map(s => {
    const hasPin = Boolean(s.pin && String(s.pin).trim());
    if (!isHost) {
      const { pin, ...safe } = s;
      return { ...safe, has_pin: hasPin };
    }
    return { ...s, has_pin: hasPin };
  });
  res.json(staff);
});

app.post('/api/staff', (req, res) => {
  try {
    const { name, role, phone, email, address, start_date, avatar } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });
    const stmt = db.prepare('INSERT INTO staff (name, role, phone, email, address, start_date, avatar, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)');
    const result = stmt.run(
      name.trim(),
      (role || 'SALES').trim(),
      String(phone || '').trim(),
      String(email || '').trim(),
      String(address || '').trim(),
      String(start_date || '').trim(),
      String(avatar || '')
    );
    const newStaff = db.prepare('SELECT * FROM staff WHERE id = ?').get(result.lastInsertRowid);
    broadcast('STAFF_UPDATED', newStaff);
    // Auto-sync new staff member to Hikvision terminal in background
    try {
      const cfg = hikvisionService.getHikConfig(db);
      if (cfg.ip && cfg.pass) {
        hikvisionService.pushStaffToDevice(cfg, db).catch(() => {});
      }
    } catch (_) {}
    res.status(201).json(newStaff);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/staff/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT hik_employee_no FROM staff WHERE id = ?').get(id);
    db.prepare('DELETE FROM staff WHERE id = ?').run(id);
    broadcast('STAFF_UPDATED', { id });
    try {
      const cfg = hikvisionService.getHikConfig(db);
      if (cfg.ip && cfg.pass && existing && existing.hik_employee_no) {
        hikvisionService.syncSingleStaffToDevice(cfg, db, id, existing.hik_employee_no).catch(() => {});
      }
    } catch (_) {}
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/staff/:id', (req, res) => {
  try {
    const id = req.params.id;
    const { name, role, active, phone, email, address, start_date, avatar, pin, off_day } = req.body;
    let pinParam = null;
    if (pin !== undefined && isLocalClientReq(req)) {
      const cleanPin = String(pin || '').trim();
      if (cleanPin && !/^\d{4,8}$/.test(cleanPin)) {
        return res.status(400).json({ error: 'PIN 4 ile 8 hane arasında sadece rakamlardan oluşmalıdır. / PIN must be 4 to 8 digits.' });
      }
      if (cleanPin) {
        const dupPin = db.prepare("SELECT name FROM staff WHERE id != ? AND active = 1 AND TRIM(COALESCE(pin, '')) = ?").get(id, cleanPin);
        if (dupPin) {
          return res.status(409).json({ error: `Bu PIN zaten "${dupPin.name}" tarafından kullanılıyor! Her yetkiliye farklı PIN verin. / This PIN is already assigned to "${dupPin.name}".` });
        }
      }
      pinParam = cleanPin;
    }
    db.prepare(`
      UPDATE staff SET
        name = COALESCE(?, name),
        role = COALESCE(?, role),
        phone = COALESCE(?, phone),
        email = COALESCE(?, email),
        address = COALESCE(?, address),
        start_date = COALESCE(?, start_date),
        avatar = COALESCE(?, avatar),
        pin = COALESCE(?, pin),
        active = COALESCE(?, active)
      WHERE id = ?
    `).run(
      name !== undefined ? String(name || '').trim() : null,
      role !== undefined ? String(role || '').trim() : null,
      phone !== undefined ? String(phone || '').trim() : null,
      email !== undefined ? String(email || '').trim() : null,
      address !== undefined ? String(address || '').trim() : null,
      start_date !== undefined ? String(start_date || '').trim() : null,
      avatar !== undefined ? String(avatar || '') : null,
      pinParam,
      active !== undefined ? (active ? 1 : 0) : null,
      id
    );
    if (off_day !== undefined) {
      const cleanOff = (off_day === '' || off_day === null) ? null : Number(off_day);
      db.prepare('UPDATE staff SET off_day = ? WHERE id = ?').run(Number.isInteger(cleanOff) && cleanOff >= 0 && cleanOff <= 6 ? cleanOff : null, id);
    }
    const updated = db.prepare('SELECT * FROM staff WHERE id = ?').get(id);
    broadcast('STAFF_UPDATED', updated);
    if (pinParam !== null) {
      broadcast('PIN_STATUS_UPDATED', { enabled: hasAnyOverridePin() });
    }
    try {
      const cfg = hikvisionService.getHikConfig(db);
      if (cfg.ip && cfg.pass) {
        hikvisionService.syncSingleStaffToDevice(cfg, db, id).catch(() => {});
      }
    } catch (_) {}
    res.json({ ...updated, has_pin: Boolean(updated && updated.pin && String(updated.pin).trim()) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


// Daily End-of-Day Report API (Matching Excel Gün Sonu Raporu)
app.get('/api/daily-report', (req, res) => {
  try {
    const reportDate = req.query.date || getTodayStr();
    const endDate = req.query.endDate || null;
    const data = dailyReportService.getDailyReportData(db, reportDate, endDate);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Native .xlsx (OpenXML) Export for Gün Sonu Raporu
app.get('/api/daily-report/excel', async (req, res) => {
  try {
    const reportDate = req.query.date || getTodayStr();
    const endDate = req.query.endDate || null;
    const lang = req.query.lang || 'en';
    const data = dailyReportService.getDailyReportData(db, reportDate, endDate);
    const buffer = await dailyReportService.generateExcelXlsx(data, lang);
    const excelFileName = buildExportFileName([
      data.storeName || 'AykarLite',
      lang === 'tr' ? 'Gun Sonu Raporu' : 'Daily Closing Report',
      formatExportDateRange(reportDate, endDate)
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelFileName);
    res.send(buffer);
  } catch (err) {
    res.status(500).send(`Excel export error: ${err.message}`);
  }
});

// Standalone Isolated HTML for PDF Print (Clean Landscape, NO Sidebar, NO App Chrome)

// Force client reload
app.post('/api/system/reload', (req, res) => {
  broadcast('FORCE_RELOAD', {});
  res.json({ ok: true, message: 'Reload signal broadcasted' });
});
// Cached async check for REAL installed WhatsApp Desktop (never blocks requests & ignores stale empty registry keys!)
let _waDesktopInstalledCache = false;
function refreshWhatsAppDesktopCacheAsync() {
  if (process.platform !== 'win32') return;
  try {
    const localApp = process.env.LOCALAPPDATA || '';
    if (localApp && fs.existsSync(path.join(localApp, 'WhatsApp', 'WhatsApp.exe'))) {
      _waDesktopInstalledCache = true;
      return;
    }
    const child = spawn('powershell.exe', [
      '-NoProfile', '-Command',
      "$p = Get-AppxPackage -Name '*WhatsApp*' -ErrorAction SilentlyContinue | Where-Object { $_.InstallLocation -and ((Test-Path (Join-Path $_.InstallLocation 'WhatsApp.exe')) -or (Test-Path (Join-Path $_.InstallLocation 'WhatsApp.Root.exe'))) }; if ($p) { 'YES' } else { 'NO' }"
    ], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    let out = '';
    child.stdout.on('data', d => { out += d.toString(); });
    child.on('close', () => { _waDesktopInstalledCache = out.trim().includes('YES'); });
    child.on('error', () => { _waDesktopInstalledCache = false; });
  } catch (_) {
    _waDesktopInstalledCache = false;
  }
}
refreshWhatsAppDesktopCacheAsync();

const FOCUS_WA_PS_SCRIPT = [
  "$p = Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -like '*WhatsApp*' } | Select-Object -First 1;",
  "if ($p) {",
  "  Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class WaWin { [DllImport(\"user32.dll\")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool SetForegroundWindow(IntPtr hWnd); }';",
  "  [WaWin]::ShowWindowAsync($p.MainWindowHandle, 9) | Out-Null;",
  "  [WaWin]::SetForegroundWindow($p.MainWindowHandle) | Out-Null;",
  "  'FOCUSED'",
  "} else { 'NOT_FOUND' }"
].join(' ');
const FOCUS_WA_PS_B64 = Buffer.from(FOCUS_WA_PS_SCRIPT, 'utf16le').toString('base64');

app.post('/api/system/open-whatsapp', (req, res) => {
  try {
    const targetUrl = _waDesktopInstalledCache ? 'whatsapp://' : 'https://web.whatsapp.com/';
    if (process.platform === 'win32' && isLocalClientReq(req)) {
      if (_waDesktopInstalledCache) {
        const child = spawn('cmd.exe', ['/c', 'start', '', targetUrl], { detached: true, stdio: 'ignore', windowsHide: true });
        child.unref();
        return res.json({ ok: true, target: 'desktop' });
      }
      let settled = false;
      const ps = spawn('powershell.exe', ['-NoProfile', '-EncodedCommand', FOCUS_WA_PS_B64], {
        stdio: ['ignore', 'pipe', 'ignore'],
        windowsHide: true
      });
      let out = '';
      ps.stdout.on('data', d => { out += d.toString(); });
      const finish = (focused) => {
        if (settled) return;
        settled = true;
        if (!focused) {
          const child = spawn('cmd.exe', ['/c', 'start', '', 'https://web.whatsapp.com/'], { detached: true, stdio: 'ignore', windowsHide: true });
          child.unref();
        }
        res.json({ ok: true, target: focused ? 'existing_browser' : 'web' });
      };
      const timer = setTimeout(() => finish(false), 3500);
      ps.on('close', () => { clearTimeout(timer); finish(out.includes('FOCUSED')); });
      ps.on('error', () => { clearTimeout(timer); finish(false); });
      return;
    }
    res.json({ ok: true, target: 'web', url: 'https://web.whatsapp.com/' });
  } catch (err) {
    res.json({ ok: false, target: 'web', url: 'https://web.whatsapp.com/', error: err.message });
  }
});
app.get('/api/system/reload', (req, res) => {
  broadcast('FORCE_RELOAD', {});
  res.json({ ok: true, message: 'Reload signal broadcasted' });
});

function normDispatchDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return getTodayStr();
  let y = 0, m = 0, d = 0;
  let match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    y = parseInt(match[1], 10); m = parseInt(match[2], 10); d = parseInt(match[3], 10);
  } else {
    match = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (!match) return getTodayStr();
    d = parseInt(match[1], 10); m = parseInt(match[2], 10); y = parseInt(match[3], 10);
  }
  if (!y || m < 1 || m > 12 || d < 1) return getTodayStr();
  const maxDay = new Date(y, m, 0).getDate();
  return `${String(Math.min(d, maxDay)).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

function getYesterdayStr() {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  return `${String(dt.getDate()).padStart(2, '0')}.${String(dt.getMonth() + 1).padStart(2, '0')}.${dt.getFullYear()}`;
}

function getDispatchRow(dateStr) {
  const d = normDispatchDate(dateStr);
  try {
    const row = db.prepare('SELECT * FROM daily_report_dispatch WHERE report_date = ?').get(d);
    if (row) return row;
  } catch (_) {}
  return {
    report_date: d,
    closing_sent_at: '', closing_method: '', closing_by: '',
    followup_sent_at: '', followup_method: '', followup_by: ''
  };
}

function markReportDispatched(dateStr, kind, method, actorName = '') {
  try {
    const d = normDispatchDate(dateStr);
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const stamp = `${now.toISOString().slice(0, 10)} ${hhmm}`;
    const cur = getDispatchRow(d);
    const closingAt = (kind === 'closing' || kind === 'both') ? (cur.closing_sent_at || stamp) : cur.closing_sent_at;
    const closingM = (kind === 'closing' || kind === 'both') ? (method || cur.closing_method || 'MANUAL') : cur.closing_method;
    const closingBy = (kind === 'closing' || kind === 'both') ? (actorName || cur.closing_by || '') : cur.closing_by;
    const fuAt = (kind === 'followup' || kind === 'both') ? (cur.followup_sent_at || stamp) : cur.followup_sent_at;
    const fuM = (kind === 'followup' || kind === 'both') ? (method || cur.followup_method || 'MANUAL') : cur.followup_method;
    const fuBy = (kind === 'followup' || kind === 'both') ? (actorName || cur.followup_by || '') : cur.followup_by;
    db.prepare(`
      INSERT OR REPLACE INTO daily_report_dispatch
        (report_date, closing_sent_at, closing_method, closing_by, followup_sent_at, followup_method, followup_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(d, closingAt || '', closingM || '', closingBy || '', fuAt || '', fuM || '', fuBy || '');
    const updated = getDispatchRow(d);
    broadcast('REPORT_DISPATCH_UPDATED', updated);
    return updated;
  } catch (err) {
    console.warn('[ReportDispatch] mark warning:', err.message);
    return null;
  }
}

app.get('/api/daily-report/print-html', (req, res) => {
  try {
    const reportDate = req.query.date || getTodayStr();
    const endDate = req.query.endDate || null;
    const data = dailyReportService.getDailyReportData(db, reportDate, endDate);
    const lang = req.query.lang || 'en';
    const autoPrint = req.query.autoprint !== '0';
    const html = dailyReportService.generateReportPrintHtml(data, lang, autoPrint);
    const isSingleDay = !endDate || normDispatchDate(endDate) === normDispatchDate(reportDate);
    if (isSingleDay && req.query.notrack !== '1') {
      markReportDispatched(reportDate, 'closing', autoPrint ? 'PRINT' : 'DOWNLOAD_PDF', isLocalClientReq(req) ? 'Main Terminal' : 'Remote PC');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Print HTML error: ${err.message}`);
  }
});

function isLocalClientReq(req) {
  const ip = String(req.ip || (req.socket && req.socket.remoteAddress) || '');
  const host = String(req.hostname || '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

app.get('/api/pdf-file/:name', (req, res) => {
  try {
    const found = pdfClipboardService.getSafePdfPath(req.params.name);
    if (!found) return res.status(404).send('PDF not found');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${found.safeName}"`);
    res.sendFile(found.full);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/daily-report/copy-pdf', async (req, res) => {
  try {
    const reportDate = (req.body && req.body.date) || req.query.date || getTodayStr();
    const endDate = (req.body && req.body.endDate) || req.query.endDate || null;
    const lang = ((req.body && req.body.lang) || req.query.lang) === 'tr' ? 'tr' : 'en';
    const data = dailyReportService.getDailyReportData(db, reportDate, endDate);
    const html = dailyReportService.generateReportPrintHtml(data, lang, false);
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const targetName = buildExportFileName([
      (storeRow && storeRow.value) || 'AykarLite',
      lang === 'tr' ? 'Gun Sonu Raporu' : 'Daily Closing Report',
      formatExportDateRange(reportDate, endDate)
    ], 'pdf');

    const { pdfPath, fileName } = await pdfClipboardService.renderHtmlToPdfFileAsync(html, targetName, 'closing');
    const copiedToClipboard = isLocalClientReq(req)
      ? await pdfClipboardService.copyFilesToWindowsClipboardAsync([pdfPath])
      : false;
    const isSingleDay = !endDate || normDispatchDate(endDate) === normDispatchDate(reportDate);
    if (isSingleDay) {
      markReportDispatched(reportDate, 'closing', 'COPY_PDF', isLocalClientReq(req) ? 'Main Terminal' : 'Remote PC');
    }
    res.json({
      success: true,
      fileName,
      copiedToClipboard,
      downloadUrl: `/api/pdf-file/${encodeURIComponent(fileName)}`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Product Tracking endpoints for Gün Sonu Raporu
app.post('/api/daily-product', (req, res) => {
  try {
    const { date, item_name, from_location, to_location, waybill_no, notes } = req.body;
    const reportDate = date || getTodayStr();
    const lastSn = db.prepare(`SELECT MAX(sn) as maxSn FROM daily_product_tracking WHERE date = ?`).get(reportDate);
    const sn = (lastSn && lastSn.maxSn ? lastSn.maxSn : 0) + 1;
    const info = db.prepare(`
      INSERT INTO daily_product_tracking (date, sn, item_name, from_location, to_location, waybill_no, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `).run(reportDate, sn, item_name, from_location || '', to_location || '', waybill_no || '', notes || '');
    const created = db.prepare(`SELECT * FROM daily_product_tracking WHERE id = ?`).get(info.lastInsertRowid);
    broadcast('DAILY_REPORT_UPDATED', { date: reportDate });
    res.json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/daily-product/:id', (req, res) => {
  try {
    const id = req.params.id;
    const { item_name, from_location, to_location, waybill_no, notes } = req.body;
    const existing = db.prepare(`SELECT * FROM daily_product_tracking WHERE id = ?`).get(id);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    db.prepare(`
      UPDATE daily_product_tracking
      SET item_name = ?, from_location = ?, to_location = ?, waybill_no = ?, notes = ?
      WHERE id = ?
    `).run(item_name, from_location || '', to_location || '', waybill_no || '', notes || '', id);
    const updated = db.prepare(`SELECT * FROM daily_product_tracking WHERE id = ?`).get(id);
    broadcast('DAILY_REPORT_UPDATED', { date: existing.date });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/daily-product/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare(`SELECT * FROM daily_product_tracking WHERE id = ?`).get(id);
    db.prepare(`DELETE FROM daily_product_tracking WHERE id = ?`).run(id);
    broadcast('DAILY_REPORT_UPDATED', { date: existing ? existing.date : '' });
    res.json({ success: true, id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update Petty Cash Budget
app.post('/api/petty-cash', (req, res) => {
  try {
    const { initial_budget, notes } = req.body;
    const current = db.prepare('SELECT * FROM petty_cash ORDER BY id DESC LIMIT 1').get();
    const newBudget = parseFloat(initial_budget) || 200000;
    const spentToday = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date = ?`).get(getTodayStr()).total;
    const newBalance = newBudget - spentToday;

    db.prepare('INSERT INTO petty_cash (date, initial_budget, current_balance, notes) VALUES (?, ?, ?, ?)').run(
      new Date().toLocaleDateString('tr-TR'),
      newBudget,
      newBalance,
      notes || 'Güncellenen Mağaza Nakit Bütçesi'
    );

    const updated = db.prepare('SELECT * FROM petty_cash ORDER BY id DESC LIMIT 1').get();
    broadcast('PETTY_CASH_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


// Store Settings Endpoints
app.get('/api/settings', (req, res) => {
  try {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {
      store_name: 'AykarLite',
      store_sub: 'Software',
      store_logo: 'A',
      store_logo_image: '',
      store_phone: '',
      store_email: '',
      store_address: '',
      monthly_sales_target: 0,
      report_remind_enabled: 'on',
      report_open_time: '08:00',
      report_close_time: '19:00',
      report_remind_before_mins: 15,
      report_morning_deadline: '10:00',
      report_remind_scope: 'host'
    };
    rows.forEach(r => { 
      if (r.key === 'monthly_sales_target') {
        const parsed = parseFloat(r.value);
        settings[r.key] = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      } else if (r.key === 'report_remind_before_mins') {
        const parsed = parseInt(r.value, 10);
        settings[r.key] = Number.isFinite(parsed) && parsed >= 0 ? parsed : 15;
      } else {
        settings[r.key] = r.value; 
      }
    });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', (req, res) => {
  try {
    const { store_name, store_sub, store_logo, store_logo_image, store_phone, store_email, store_address, monthly_sales_target } = req.body;
    const name = (store_name !== undefined ? store_name : 'AykarLite').trim();
    const sub = (store_sub !== undefined ? store_sub : 'Software').trim();
    let logo = (store_logo !== undefined ? String(store_logo) : (name.charAt(0) || 'A')).trim();
    if (!logo) logo = (name.charAt(0) || 'A').toUpperCase();
    if (logo.length > 16) logo = logo.substring(0, 16);

    if (store_name !== undefined) db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_name', name);
    if (store_sub !== undefined) db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_sub', sub);
    if (store_logo !== undefined) db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_logo', logo);
    if (store_logo_image !== undefined) db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_logo_image', store_logo_image || '');
    if (store_phone !== undefined) db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_phone', String(store_phone || '').trim());
    if (store_email !== undefined) db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_email', String(store_email || '').trim());
    if (store_address !== undefined) db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_address', String(store_address || '').trim());
    if (monthly_sales_target !== undefined) {
      const parsed = parseFloat(monthly_sales_target);
      const targetVal = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('monthly_sales_target', String(targetVal));
    }

    const currentTargetRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('monthly_sales_target');
    const parsedCurTarget = currentTargetRow ? parseFloat(currentTargetRow.value) : 0;
    const fullSettings = {
      store_name: name,
      store_sub: sub,
      store_logo: logo,
      store_logo_image: store_logo_image !== undefined ? store_logo_image : (db.prepare('SELECT value FROM settings WHERE key = ?').get('store_logo_image')?.value || ''),
      monthly_sales_target: Number.isFinite(parsedCurTarget) && parsedCurTarget >= 0 ? parsedCurTarget : 0
    };

    Promise.resolve(brandService.applyInstalledBrand({
      store_name: name,
      store_sub: sub,
      store_logo: logo,
      store_logo_image: fullSettings.store_logo_image
    }, { force: true })).catch((brandErr) => {
      console.error('[Server] Brand sync error:', brandErr && brandErr.message ? brandErr.message : brandErr);
    });

    broadcast('SETTINGS_UPDATED', fullSettings);
    res.json({ success: true, ...fullSettings });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Database Backup Download Endpoint
app.get('/api/database/backup', (req, res) => {
  const dbFile = db.dbFilePath || path.resolve(__dirname, 'aykarlite.db');
  const dateStr = new Date().toISOString().slice(0, 10);
  if (fs.existsSync(dbFile)) {
    try {
      try { db.exec('PRAGMA wal_checkpoint(TRUNCATE);'); } catch (_) {}
      const data = fs.readFileSync(dbFile);
      res.setHeader('Content-Type', 'application/x-sqlite3');
      setDownloadFilename(res, buildExportFileName(['AykarLite', 'Database Backup', formatExportDate(dateStr)], 'db'));
      res.setHeader('Content-Length', data.length);
      res.send(data);
    } catch (e) {
      res.status(500).send('Error reading database file: ' + e.message);
    }
  } else {
    res.status(404).send('Database file not found');
  }
});

// Safe Database Restore Endpoint (validates SQLite header, auto-backs up current DB, swaps & restarts)
app.post('/api/database/restore', (req, res) => {
  try {
    if (!isLocalClientReq(req)) {
      return res.status(403).json({ error: 'Yedek geri yükleme yalnızca Ana Terminal PC üzerinden yapılabilir. / Restore is restricted to the Main Terminal PC.' });
    }
    const b64 = String((req.body && req.body.data) || '').trim();
    if (!b64) return res.status(400).json({ error: 'No backup file provided.' });
    const raw = Buffer.from(b64, 'base64');
    if (raw.length < 100 || raw.subarray(0, 16).toString('utf8') !== 'SQLite format 3\0') {
      return res.status(400).json({ error: 'Geçersiz SQLite veritabanı dosyası (.db)! / Invalid SQLite database (.db) file!' });
    }

    const dbFile = db.dbFilePath || path.resolve(__dirname, 'aykarlite.db');
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE);'); } catch (_) {}

    try {
      const backupDir = path.join(__dirname, 'backups');
      if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      if (fs.existsSync(dbFile)) {
        fs.copyFileSync(dbFile, path.join(backupDir, `aykarlite_pre_restore_${stamp}.db`));
      }
    } catch (_) {}

    const tmpFile = `${dbFile}.restore_tmp`;
    fs.writeFileSync(tmpFile, raw);

    try { db.close(); } catch (_) {}
    try { if (fs.existsSync(dbFile + '-wal')) fs.unlinkSync(dbFile + '-wal'); } catch (_) {}
    try { if (fs.existsSync(dbFile + '-shm')) fs.unlinkSync(dbFile + '-shm'); } catch (_) {}
    fs.copyFileSync(tmpFile, dbFile);
    try { fs.unlinkSync(tmpFile); } catch (_) {}

    broadcast('APP_UPDATING', { version: 'restore' });
    res.json({ ok: true, message: 'Database restored. Restarting server...' });

    setTimeout(() => {
      try {
        const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
          cwd: __dirname,
          detached: true,
          stdio: 'ignore',
          windowsHide: true
        });
        child.unref();
      } catch (e) {
        console.error('Failed to respawn server after restore:', e);
      }
      try { server.close(() => process.exit(0)); } catch (_) { process.exit(0); }
      setTimeout(() => process.exit(0), 1000);
    }, 400);
  } catch (err) {
    console.error('[DB Restore] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// CUSTOMIZABLE OPTIONS API (Categories, Delivery Teams, Statuses)
// ============================================================
app.get('/api/custom-options', (req, res) => {
  try {
    const kind = (req.query.kind || '').trim();
    const rows = kind
      ? db.prepare('SELECT * FROM custom_options WHERE kind = ? AND active = 1 ORDER BY sort_order ASC, id ASC').all(kind)
      : db.prepare('SELECT * FROM custom_options WHERE active = 1 ORDER BY kind ASC, sort_order ASC, id ASC').all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/custom-options', (req, res) => {
  try {
    const kind = String(req.body.kind || '').trim();
    const rawName = String(req.body.name || '').trim();
    if (!kind || !rawName) return res.status(400).json({ error: 'Kind and name are required' });
    const name = rawName.toUpperCase();
    const existing = db.prepare('SELECT * FROM custom_options WHERE kind = ? AND UPPER(name) = ?').get(kind, name);
    if (existing) {
      db.prepare('UPDATE custom_options SET active = 1 WHERE id = ?').run(existing.id);
      const reactivated = db.prepare('SELECT * FROM custom_options WHERE id = ?').get(existing.id);
      broadcast('CUSTOM_OPTIONS_UPDATED', reactivated);
      return res.status(200).json(reactivated);
    }
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM custom_options WHERE kind = ?').get(kind).m;
    const info = db.prepare('INSERT INTO custom_options (kind, name, active, sort_order) VALUES (?, ?, 1, ?)').run(kind, name, maxOrder + 1);
    const created = db.prepare('SELECT * FROM custom_options WHERE id = ?').get(info.lastInsertRowid);
    broadcast('CUSTOM_OPTIONS_UPDATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/custom-options/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM custom_options WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Option not found' });
    const rawName = String(req.body.name || '').trim();
    if (!rawName) return res.status(400).json({ error: 'Name is required' });
    const newName = rawName.toUpperCase();
    const oldName = existing.name;

    db.prepare('UPDATE custom_options SET name = ? WHERE id = ?').run(newName, id);
    if (existing.kind === 'product_category' && oldName && oldName !== newName) {
      try { db.prepare('UPDATE product_evaluations SET category = ? WHERE UPPER(category) = UPPER(?)').run(newName, oldName); } catch (e) {}
      try { db.prepare('UPDATE products SET category = ? WHERE UPPER(category) = UPPER(?)').run(newName, oldName); } catch (e) {}
    }
    const updated = db.prepare('SELECT * FROM custom_options WHERE id = ?').get(id);
    broadcast('CUSTOM_OPTIONS_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/custom-options/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM custom_options WHERE id = ?').get(id);
    db.prepare('DELETE FROM custom_options WHERE id = ?').run(id);
    broadcast('CUSTOM_OPTIONS_UPDATED', { id, kind: existing ? existing.kind : '' });
    res.json({ success: true, id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ============================================================
// PRODUCT EVALUATION (ÜRÜN DEĞERLENDİRME) - 100% USER-DEFINED CATEGORIES
// ============================================================
function getProductEvalCategories() {
  try {
    const rows = db.prepare("SELECT name FROM custom_options WHERE kind = 'product_category' AND active = 1 ORDER BY sort_order ASC, id ASC").all();
    return rows.map(r => r.name);
  } catch (e) {
    return [];
  }
}

function classifyProductItem(rawName, activeCategories) {
  const s = String(rawName || '').toUpperCase().trim();
  const cats = Array.isArray(activeCategories) ? activeCategories : [];
  const pickCat = (target) => {
    const found = cats.find(c => c && c.toUpperCase() === target);
    return found || null;
  };
  if (s) {
    // 1. Check user's own inventory products table first
    try {
      const prod = db.prepare("SELECT category FROM products WHERE UPPER(name) = ? AND category IS NOT NULL AND TRIM(category) != '' LIMIT 1").get(s);
      if (prod && prod.category) return String(prod.category).toUpperCase().trim();
    } catch (e) {}

    // 2. Direct match against user-defined categories
    for (const c of cats) {
      if (c && s.includes(c.toUpperCase())) return c;
    }

    // 3. Smart keyword rules mapped to user's active categories
    if (/(ROYAL|CHESTER)/i.test(s) && pickCat('ROYAL SET')) return pickCat('ROYAL SET');
    if (/(L-SHAPE|L SHAPE|CORNER)/i.test(s) && pickCat('L-SHAPE')) return pickCat('L-SHAPE');
    if (/(TV STAND|TV UNIT|WALL UNIT|TV ÜNİTE)/i.test(s) && pickCat('TV STAND')) return pickCat('TV STAND');
    if (/(DINING|DINNING|CHAIR|CONSOLE|YEMEK)/i.test(s) && pickCat('DINING SET')) return pickCat('DINING SET');
    if (/(BED|MATTRESS|WARDROBE|DRESSING|YATAK)/i.test(s) && pickCat('BED SET')) return pickCat('BED SET');
    if (/(COFFEE TABLE|CENTER TABLE|CENTRE TABLE|SIDE TABLE|STOOL|ZIGON|SEHPA|DRESSUAR)/i.test(s) && pickCat('CENTER TABLE / SIDE')) return pickCat('CENTER TABLE / SIDE');
    if (/(SOFA|KOLTUK)/i.test(s) && pickCat('SOFA SET')) return pickCat('SOFA SET');
  }
  return pickCat('OTHERS') || pickCat('OTHER') || pickCat('GENERAL') || 'GENERAL';
}

function parseItemWithQty(part) {
  let clean = String(part || '').trim();
  if (!clean) return null;
  clean = clean.replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
  if (!clean) return null;
  let qty = 1;
  // Detect "(2PCS)", "(4 PCS.)", "2 PCS", "x2"
  const mParen = clean.match(/\((\d+)\s*(?:PCS?\.?|ADET)?\)/i);
  if (mParen) {
    qty = Math.max(1, parseInt(mParen[1], 10) || 1);
    clean = clean.replace(mParen[0], '').trim();
  } else {
    const mTrail = clean.match(/\b(\d+)\s*(?:PCS?\.?|ADET)\b/i);
    if (mTrail) {
      qty = Math.max(1, parseInt(mTrail[1], 10) || 1);
      clean = clean.replace(mTrail[0], '').trim();
    }
  }
  clean = clean
    .replace(/\(\s*(GIFT|HEDİYE|PRODUCTION|PRODUCE|PRODUCED|ÜRETİM|URETIM|TURCO|ZARIA\s*ROAD|FACTORY|IDU|KADO|SHOWROOM)\s*\)/gi, '')
    .replace(/\b(PRODUCTION|PRODUCE|PRODUCED|ÜRETİM|URETIM|GIFT|HEDİYE)\b/gi, '')
    .replace(/\b\d+(?:[.+]\d+){2,}\b/g, '')
    .replace(/\bSOFA\s+SET\b/gi, 'SOFA')
    .replace(/\s+/g, ' ')
    .replace(/^[+\-,&\s]+|[+\-,&\s]+$/g, '')
    .toUpperCase();
  if (!clean || clean.length < 2) return null;
  return { name: clean, qty };
}

app.get('/api/product-evaluation', (req, res) => {
  try {
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const selectedMonth = (req.query.month || defaultMonth).trim();
    const search = (req.query.search || '').trim().toUpperCase();
    const categoryFilter = (req.query.category || 'ALL').trim().toUpperCase();

    // Build list of available months from sales + product_evaluations + current month
    const monthSet = new Set([defaultMonth]);
    const evalMonths = db.prepare('SELECT DISTINCT month FROM product_evaluations').all();
    evalMonths.forEach(r => { if (r.month) monthSet.add(r.month); });
    const saleDates = db.prepare("SELECT DISTINCT substr(date, 7, 4) || '-' || substr(date, 4, 2) as ym FROM sales WHERE length(date) >= 10").all();
    saleDates.forEach(r => { if (r.ym && /^\d{4}-\d{2}$/.test(r.ym)) monthSet.add(r.ym); });
    const availableMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

    // 1. Fetch manual entries from product_evaluations
    let manualRows = [];
    if (selectedMonth === 'ALL') {
      manualRows = db.prepare('SELECT * FROM product_evaluations ORDER BY category ASC, quantity DESC, product_name ASC').all();
    } else {
      manualRows = db.prepare('SELECT * FROM product_evaluations WHERE month = ? ORDER BY category ASC, quantity DESC, product_name ASC').all(selectedMonth);
    }

    // Track which months already have seeded sheet entries (so we don't double-count Nov seeded items with Nov sales)
    const seededMonths = new Set(
      db.prepare("SELECT DISTINCT month FROM product_evaluations WHERE notes LIKE '%Google Sheet%'").all().map(r => r.month)
    );

    const activeCategories = getProductEvalCategories();
    const mergedItems = [];
    // Add manual entries
    manualRows.forEach(r => {
      const cat = String(r.category || '').trim().toUpperCase() || 'OTHER';
      if (!activeCategories.includes(cat)) activeCategories.push(cat);
      mergedItems.push({
        id: r.id,
        month: r.month,
        category: cat,
        product_name: r.product_name,
        quantity: Number(r.quantity) || 0,
        notes: r.notes || '',
        source: 'manual'
      });
    });

    // 2. Auto-aggregate from sales table for non-seeded months
    const monthsToAutoParse = selectedMonth === 'ALL'
      ? availableMonths.filter(m => !seededMonths.has(m))
      : (seededMonths.has(selectedMonth) ? [] : [selectedMonth]);

function normalizeProductEvalName(rawName, category) {
  let s = String(rawName || '').toUpperCase().trim();
  // Strip status/production/payment/gift noise suffixes & stray punctuation
  s = s
    .replace(/\(\s*(PAID|GIFT|HEDİYE|PRODUCTION)\s*\)/gi, ' ')
    .replace(/\bWILL\s+BE\s+PRODUCE[D]?\b/gi, ' ')
    .replace(/\bPRODUCTION\b/gi, ' ')
    .replace(/\bREFURBISHMENT\b/gi, ' ')
    .replace(/\bGIFT\b/gi, ' ')
    .replace(/\bHEDİYE\b/gi, ' ')
    .replace(/\bTHROW\s+SMALL\s+PILLOW\b/gi, 'THROW PILLOW')
    .replace(/[\.\-_,/:;]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (category === 'SOFA SET' && /\bSOFA$/.test(s)) {
    s = `${s} SET`;
  }
  return s || String(rawName || '').toUpperCase().trim();
}

    const autoMap = new Map();
    for (const ym of monthsToAutoParse) {
      const [y, m] = ym.split('-');
      const pattern = `%.${m}.${y}`;
      const salesRows = db.prepare("SELECT receipt_no, items FROM sales WHERE date LIKE ? AND items IS NOT NULL AND TRIM(items) != ''").all(pattern);
      for (const sr of salesRows) {
        const parts = String(sr.items).split(/[,+\n]+/);
        for (const p of parts) {
          const parsed = parseItemWithQty(p);
          if (!parsed) continue;
          const cat = classifyProductItem(parsed.name, activeCategories);
          const cleanName = normalizeProductEvalName(parsed.name, cat);
          const key = `${cat}|||${cleanName}`;
          if (!autoMap.has(key)) {
            autoMap.set(key, {
              id: null,
              month: ym,
              category: cat,
              product_name: cleanName,
              quantity: 0,
              receipts: new Set(),
              source: 'auto'
            });
          }
          const entry = autoMap.get(key);
          entry.quantity += parsed.qty;
          if (sr.receipt_no) entry.receipts.add(sr.receipt_no);
        }
      }
    }

    autoMap.forEach(entry => {
      mergedItems.push({
        id: null,
        month: entry.month,
        category: entry.category,
        product_name: entry.product_name,
        quantity: entry.quantity,
        notes: Array.from(entry.receipts).join(', '),
        source: 'auto'
      });
    });

    // Apply search & category filters
    const filtered = mergedItems.filter(it => {
      if (categoryFilter !== 'ALL' && it.category.toUpperCase() !== categoryFilter) return false;
      if (search && !it.product_name.toUpperCase().includes(search) && !it.category.toUpperCase().includes(search)) return false;
      return it.quantity > 0;
    });

    // Group by active categories (+ any category present in items)
    const byCategory = {};
    activeCategories.forEach(c => { byCategory[c] = []; });
    filtered.forEach(it => {
      if (!byCategory[it.category]) {
        byCategory[it.category] = [];
        if (!activeCategories.includes(it.category)) activeCategories.push(it.category);
      }
      byCategory[it.category].push(it);
    });
    Object.keys(byCategory).forEach(cat => {
      byCategory[cat].sort((a, b) => b.quantity - a.quantity || a.product_name.localeCompare(b.product_name));
    });

    // Compute executive summary
    let totalUnits = 0;
    let topCategory = '-';
    let topCategoryQty = 0;
    let topProduct = '-';
    let topProductQty = 0;

    Object.entries(byCategory).forEach(([cat, list]) => {
      const catSum = list.reduce((acc, x) => acc + x.quantity, 0);
      totalUnits += catSum;
      if (catSum > topCategoryQty) {
        topCategoryQty = catSum;
        topCategory = cat;
      }
      list.forEach(x => {
        if (x.quantity > topProductQty) {
          topProductQty = x.quantity;
          topProduct = x.product_name;
        }
      });
    });

    const categoryRows = db.prepare("SELECT id, name FROM custom_options WHERE kind = 'product_category' AND active = 1 ORDER BY sort_order ASC, id ASC").all();
    res.json({
      month: selectedMonth,
      defaultMonth,
      availableMonths,
      categories: activeCategories,
      categoryItems: categoryRows,
      byCategory,
      summary: {
        totalUnits,
        totalModels: filtered.length,
        topCategory,
        topCategoryQty,
        topProduct,
        topProductQty
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/product-evaluation', (req, res) => {
  try {
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const month = (req.body.month || defaultMonth).trim();
    const category = String(req.body.category || 'GENERAL').trim().toUpperCase() || 'GENERAL';
    const product_name = String(req.body.product_name || '').trim().toUpperCase();
    const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
    const notes = String(req.body.notes || '').trim();

    if (!product_name) return res.status(400).json({ error: 'Product name is required' });

    // Ensure category exists in custom_options so it persists cleanly
    try {
      const maxOrder = db.prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM custom_options WHERE kind = 'product_category'").get().m;
      db.prepare("INSERT OR IGNORE INTO custom_options (kind, name, active, sort_order) VALUES ('product_category', ?, 1, ?)").run(category, maxOrder + 1);
    } catch (e) {}

    // If same month + category + product_name exists, increment quantity cleanly
    const existing = db.prepare('SELECT * FROM product_evaluations WHERE month = ? AND category = ? AND UPPER(product_name) = ?').get(month, category, product_name);
    let record;
    if (existing) {
      db.prepare("UPDATE product_evaluations SET quantity = quantity + ?, notes = COALESCE(NULLIF(?, ''), notes) WHERE id = ?")
        .run(quantity, notes, existing.id);
      record = db.prepare('SELECT * FROM product_evaluations WHERE id = ?').get(existing.id);
    } else {
      const info = db.prepare('INSERT INTO product_evaluations (month, category, product_name, quantity, notes) VALUES (?, ?, ?, ?, ?)')
        .run(month, category, product_name, quantity, notes);
      record = db.prepare('SELECT * FROM product_evaluations WHERE id = ?').get(info.lastInsertRowid);
    }

    broadcast('PRODUCT_EVAL_UPDATED', record);
    res.status(201).json(record);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/product-evaluation/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM product_evaluations WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Record not found' });

    const quantity = req.body.quantity !== undefined ? parseInt(req.body.quantity, 10) : existing.quantity;
    if (quantity <= 0) {
      db.prepare('DELETE FROM product_evaluations WHERE id = ?').run(id);
      broadcast('PRODUCT_EVAL_UPDATED', { id, deleted: true });
      return res.json({ deleted: true, id });
    }

    const category = req.body.category ? String(req.body.category).trim().toUpperCase() : existing.category;
    const product_name = req.body.product_name ? String(req.body.product_name).trim().toUpperCase() : existing.product_name;
    const notes = req.body.notes !== undefined ? String(req.body.notes).trim() : existing.notes;

    db.prepare('UPDATE product_evaluations SET category = ?, product_name = ?, quantity = ?, notes = ? WHERE id = ?')
      .run(category, product_name, quantity, notes, id);
    const updated = db.prepare('SELECT * FROM product_evaluations WHERE id = ?').get(id);
    broadcast('PRODUCT_EVAL_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/product-evaluation/:id', (req, res) => {
  try {
    const id = req.params.id;
    db.prepare('DELETE FROM product_evaluations WHERE id = ?').run(id);
    broadcast('PRODUCT_EVAL_UPDATED', { id, deleted: true });
    res.json({ success: true, id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ============================================================
// BANK & PAYMENT ACCOUNTS (DİNAMİK BANKA / ÖDEME HESAPLARI)
// ============================================================
app.get('/api/banks', (req, res) => {
  try {
    const activeOnly = req.query.activeOnly === 'true';
    const sql = activeOnly
      ? 'SELECT * FROM bank_accounts WHERE active = 1 ORDER BY id ASC'
      : 'SELECT * FROM bank_accounts ORDER BY active DESC, id ASC';
    res.json(db.prepare(sql).all());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/banks', (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const account_type = String(req.body.account_type || 'BANK').trim().toUpperCase();
    if (!name) return res.status(400).json({ error: 'Account name is required' });
    const info = db.prepare('INSERT INTO bank_accounts (name, account_type, active) VALUES (?, ?, 1)').run(name, account_type);
    const created = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(info.lastInsertRowid);
    broadcast('BANKS_UPDATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/banks/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Bank account not found' });

    const name = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
    const account_type = req.body.account_type !== undefined ? String(req.body.account_type).trim().toUpperCase() : existing.account_type;
    const active = req.body.active !== undefined ? (req.body.active ? 1 : 0) : existing.active;
    if (!name) return res.status(400).json({ error: 'Account name is required' });

    db.prepare('UPDATE bank_accounts SET name = ?, account_type = ?, active = ? WHERE id = ?')
      .run(name, account_type, active, id);
    const updated = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(id);
    broadcast('BANKS_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/banks/:id', (req, res) => {
  try {
    const id = req.params.id;
    db.prepare('DELETE FROM bank_accounts WHERE id = ?').run(id);
    broadcast('BANKS_UPDATED', { id });
    res.json({ success: true, id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Customers (CRM / Grouped Customer Balances & History) Endpoints
function buildCustomersSummary() {
  const sales = db.prepare(`
    SELECT * FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0
    ORDER BY (substr(date, 7, 4) || substr(date, 4, 2) || substr(date, 1, 2)) DESC,
             CAST(substr(receipt_no, instr(receipt_no, '/') + 1) AS INTEGER) DESC, id DESC
  `).all();
  const offers = db.prepare('SELECT * FROM offers ORDER BY id DESC').all();
  const complaints = db.prepare('SELECT * FROM complaints ORDER BY id DESC').all();
  let allPayments = [];
  try {
    allPayments = db.prepare('SELECT * FROM sale_payments ORDER BY id DESC').all();
  } catch (_) {}
  const paymentsBySale = new Map();
  allPayments.forEach(p => {
    if (!paymentsBySale.has(p.sale_id)) paymentsBySale.set(p.sale_id, []);
    paymentsBySale.get(p.sale_id).push(p);
  });

  const map = new Map();
  const phoneToKey = new Map();
  const nameToKeys = new Map();
  const normKey = (name) => (name || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const normPhoneKey = (phone) => {
    const d = String(phone || '').replace(/\D/g, '');
    if (d.length >= 10) return d.slice(-10);
    return d.length >= 7 ? d : '';
  };

  sales.forEach(s => {
    const nameKey = normKey(s.customer_name);
    const phoneKey = normPhoneKey(s.phone);
    if (!nameKey && !phoneKey) return;
    const key = phoneKey ? `P:${phoneKey}` : `N:${nameKey}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        customer_name: (s.customer_name || '').trim() || s.phone,
        phone: (s.phone || '').trim(),
        order_count: 0,
        unpaid_count: 0,
        total_spent: 0,
        total_paid: 0,
        total_balance: 0,
        last_order_date: s.date || '-',
        staff_set: new Set(),
        invoices: [],
        offers: [],
        complaints: []
      });
      if (phoneKey) phoneToKey.set(phoneKey, key);
      if (nameKey) {
        if (!nameToKeys.has(nameKey)) nameToKeys.set(nameKey, new Set());
        nameToKeys.get(nameKey).add(key);
      }
    } else if (nameKey) {
      if (!nameToKeys.has(nameKey)) nameToKeys.set(nameKey, new Set());
      nameToKeys.get(nameKey).add(key);
    }
    const c = map.get(key);
    if (!c.phone && s.phone) c.phone = s.phone.trim();
    c.order_count += 1;
    const total = parseFloat(s.total_amount) || 0;
    const paid = parseFloat(s.paid_amount) || 0;
    const bal = parseFloat(s.balance) || 0;
    if (bal > 0) c.unpaid_count += 1;
    c.total_spent += total;
    c.total_paid += paid;
    c.total_balance += bal;
    if (s.sales_staff) c.staff_set.add(s.sales_staff.trim());
    const saleBalPays = paymentsBySale.get(s.id) || [];
    const balSum = saleBalPays.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
    const initialDeposit = Math.max(0, paid - balSum);
    const invPayments = [];
    if (initialDeposit > 0) {
      invPayments.push({
        date: s.date || '-',
        amount: initialDeposit,
        payment_method: s.payment_method || '-',
        type: 'initial',
        notes: ''
      });
    }
    saleBalPays.forEach(p => {
      invPayments.push({
        date: p.payment_date || '-',
        amount: parseFloat(p.amount) || 0,
        payment_method: p.payment_method || '-',
        type: 'balance',
        notes: p.notes || ''
      });
    });
    c.invoices.push({
      id: s.id,
      receipt_no: s.receipt_no,
      date: s.date,
      items: s.items || '',
      total_amount: total,
      paid_amount: paid,
      balance: bal,
      payment_method: s.payment_method || '',
      sales_staff: s.sales_staff || '',
      status: s.status || '',
      payments: invPayments
    });
  });

  const findCustomerKey = (name, phone) => {
    const pKey = normPhoneKey(phone);
    if (pKey && phoneToKey.has(pKey)) return phoneToKey.get(pKey);
    const nKey = normKey(name);
    if (nKey && nameToKeys.has(nKey)) {
      const ks = nameToKeys.get(nKey);
      if (ks.size === 1) return Array.from(ks)[0];
    }
    return null;
  };

  offers.forEach(o => {
    const key = findCustomerKey(o.customer_name, o.phone);
    if (key && map.has(key)) map.get(key).offers.push(o);
  });

  complaints.forEach(comp => {
    const key = findCustomerKey(comp.customer_name, comp.phone);
    if (key && map.has(key)) map.get(key).complaints.push(comp);
  });

  return Array.from(map.values())
    .map(c => ({
      key: c.key,
      customer_name: c.customer_name,
      phone: c.phone,
      order_count: c.order_count,
      unpaid_count: c.unpaid_count,
      total_spent: c.total_spent,
      total_paid: c.total_paid,
      total_balance: c.total_balance,
      last_order_date: c.last_order_date,
      staff: Array.from(c.staff_set).join(', '),
      receipts: c.invoices.map(i => i.receipt_no),
      invoices: c.invoices,
      offers: c.offers,
      complaints: c.complaints
    }))
    .sort((a, b) => (b.total_balance - a.total_balance) || (b.total_spent - a.total_spent));
}

function filterCustomersList(list, search, filter) {
  const q = (search || '').trim().toLowerCase();
  const f = (filter || 'ALL').toUpperCase();
  return list.filter(c => {
    if (f === 'DEBT' && c.total_balance <= 0) return false;
    if (f === 'VIP' && c.order_count < 2) return false;
    if (f === 'PAID' && c.total_balance > 0) return false;
    if (q) {
      const match =
        c.customer_name.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        c.receipts.some(r => r && r.toLowerCase().includes(q)) ||
        (c.staff && c.staff.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });
}

app.get('/api/customers', (req, res) => {
  try {
    const list = buildCustomersSummary();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// VIP CUSTOMERS (AUTO FROM SALES + MANUAL / HISTORICAL VIPs)
// ============================================================
function normVipPhoneKey(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length >= 10) return d.slice(-10);
  return d.length >= 7 ? d : '';
}

app.get('/api/vip-customers', (req, res) => {
  try {
    const autoList = buildCustomersSummary();
    let manualRows = [];
    try {
      manualRows = db.prepare('SELECT * FROM vip_manual_customers ORDER BY total_spent DESC, id DESC').all();
    } catch (_) {}

    const combinedMap = new Map();
    const phoneToKey = new Map();
    const normName = (n) => String(n || '').trim().toUpperCase().replace(/\s+/g, ' ');

    autoList.forEach(c => {
      const pKey = normVipPhoneKey(c.phone);
      const entry = {
        key: c.key,
        customer_name: c.customer_name,
        phone: c.phone || '',
        order_count: Number(c.order_count) || 0,
        total_spent: Number(c.total_spent) || 0,
        auto_spent: Number(c.total_spent) || 0,
        manual_spent: 0,
        total_paid: Number(c.total_paid) || 0,
        total_balance: Number(c.total_balance) || 0,
        last_order_date: c.last_order_date || '-',
        staff: c.staff || '',
        receipts: Array.isArray(c.receipts) ? c.receipts : [],
        notes: '',
        source: 'AUTO',
        manual_id: null,
        has_sales: true
      };
      combinedMap.set(c.key, entry);
      if (pKey) phoneToKey.set(pKey, c.key);
    });

    manualRows.forEach(m => {
      const pKey = normVipPhoneKey(m.phone);
      const mName = String(m.customer_name || '').trim();
      const mSpent = Math.max(0, parseFloat(m.total_spent) || 0);
      const mOrders = Math.max(1, parseInt(m.order_count, 10) || 1);
      const matchKey = pKey && phoneToKey.has(pKey)
        ? phoneToKey.get(pKey)
        : Array.from(combinedMap.values()).find(e => e.has_sales && normName(e.customer_name) === normName(mName))?.key;

      if (matchKey && combinedMap.has(matchKey)) {
        const entry = combinedMap.get(matchKey);
        entry.manual_spent += mSpent;
        entry.total_spent += mSpent;
        entry.order_count += mOrders;
        entry.source = 'COMBINED';
        entry.manual_id = m.id;
        entry.manual_record = m;
        if (!entry.phone && m.phone) entry.phone = m.phone;
        if (!entry.staff && m.sales_staff) entry.staff = m.sales_staff;
        if (m.notes) entry.notes = entry.notes ? `${entry.notes} | ${m.notes}` : m.notes;
      } else {
        const mk = `M:${m.id}`;
        combinedMap.set(mk, {
          key: mk,
          customer_name: mName,
          phone: String(m.phone || '').trim(),
          order_count: mOrders,
          total_spent: mSpent,
          auto_spent: 0,
          manual_spent: mSpent,
          total_paid: mSpent,
          total_balance: 0,
          last_order_date: String(m.last_order_date || '').trim() || '-',
          staff: String(m.sales_staff || '').trim(),
          receipts: [],
          notes: String(m.notes || '').trim(),
          source: 'MANUAL',
          manual_id: m.id,
          manual_record: m,
          has_sales: false
        });
      }
    });

    const result = Array.from(combinedMap.values())
      .filter(c => c.total_spent >= 20000000 || c.source === 'MANUAL')
      .sort((a, b) => (b.total_spent - a.total_spent) || String(a.customer_name || '').localeCompare(String(b.customer_name || '')));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vip-customers', (req, res) => {
  try {
    const b = req.body || {};
    const name = String(b.customer_name || '').trim();
    if (!name) return res.status(400).json({ error: 'Customer name is required.' });
    const totalSpent = Math.max(0, parseFloat(b.total_spent) || 0);
    if (totalSpent <= 0) return res.status(400).json({ error: 'Total spend must be greater than 0.' });
    const info = db.prepare(`
      INSERT INTO vip_manual_customers (customer_name, phone, total_spent, order_count, last_order_date, sales_staff, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      String(b.phone || '').trim(),
      totalSpent,
      Math.max(1, parseInt(b.order_count, 10) || 1),
      String(b.last_order_date || '').trim(),
      String(b.sales_staff || '').trim(),
      String(b.notes || '').trim()
    );
    const created = db.prepare('SELECT * FROM vip_manual_customers WHERE id = ?').get(info.lastInsertRowid);
    broadcast('VIP_UPDATED', { id: created.id });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/vip-customers/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM vip_manual_customers WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'VIP customer record not found.' });
    const b = req.body || {};
    const name = b.customer_name !== undefined ? String(b.customer_name || '').trim() : existing.customer_name;
    if (!name) return res.status(400).json({ error: 'Customer name is required.' });
    const totalSpent = b.total_spent !== undefined ? Math.max(0, parseFloat(b.total_spent) || 0) : existing.total_spent;
    db.prepare(`
      UPDATE vip_manual_customers
      SET customer_name = ?, phone = ?, total_spent = ?, order_count = ?, last_order_date = ?, sales_staff = ?, notes = ?
      WHERE id = ?
    `).run(
      name,
      b.phone !== undefined ? String(b.phone || '').trim() : existing.phone,
      totalSpent,
      b.order_count !== undefined ? Math.max(1, parseInt(b.order_count, 10) || 1) : existing.order_count,
      b.last_order_date !== undefined ? String(b.last_order_date || '').trim() : existing.last_order_date,
      b.sales_staff !== undefined ? String(b.sales_staff || '').trim() : existing.sales_staff,
      b.notes !== undefined ? String(b.notes || '').trim() : existing.notes,
      id
    );
    const updated = db.prepare('SELECT * FROM vip_manual_customers WHERE id = ?').get(id);
    broadcast('VIP_UPDATED', { id });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/vip-customers/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    db.prepare('DELETE FROM vip_manual_customers WHERE id = ?').run(id);
    broadcast('VIP_UPDATED', { deleted: id });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/customers/excel', async (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const rows = filterCustomersList(buildCustomersSummary(), req.query.search, req.query.filter);

    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(isTr ? 'Musteriler' : 'Customers');

    ws.mergeCells('A1:I1');
    const titleCell = ws.getCell('A1');
    titleCell.value = isTr
      ? `${storeName} — MÜŞTERİLER & TOPLAM BAKİYE RAPORU`
      : `${storeName} — CUSTOMERS & TOTAL BALANCE REPORT`;
    titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 28;

    const headers = isTr
      ? ['#', 'Müşteri Adı', 'Telefon', 'Sipariş Adedi', 'Makbuzlar', 'Toplam Alışveriş (₦)', 'Toplam Ödenen (₦)', 'Toplam Kalan Borç (₦)', 'Son Sipariş']
      : ['#', 'Customer Name', 'Phone', 'Orders', 'Receipts', 'Total Spent (₦)', 'Total Paid (₦)', 'Total Balance (₦)', 'Last Order'];

    const headerRow = ws.addRow(headers);
    headerRow.height = 22;
    headerRow.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    });

    rows.forEach((c, idx) => {
      const r = ws.addRow([
        idx + 1,
        c.customer_name,
        c.phone || '-',
        c.order_count,
        c.receipts.join(', '),
        c.total_spent,
        c.total_paid,
        c.total_balance,
        c.last_order_date
      ]);
      [6, 7, 8].forEach(col => { r.getCell(col).numFmt = '#,##0'; });
      if (c.total_balance > 0) {
        r.getCell(8).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFDC2626' } };
      }
    });

    ws.columns = [
      { width: 5 }, { width: 28 }, { width: 16 }, { width: 10 }, { width: 26 },
      { width: 18 }, { width: 18 }, { width: 20 }, { width: 14 }
    ];

    const buffer = await wb.xlsx.writeBuffer();
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const filename = buildExportFileName([
      (storeRow && storeRow.value) || 'AykarLite',
      isTr ? 'Musteriler ve Bakiyeler' : 'Customers Balance Report'
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, filename);
    res.send(Buffer.from(buffer));
  } catch (err) {
    res.status(500).send(`Customers Excel export error: ${err.message}`);
  }
});

app.get('/api/customers/print-html', (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const autoPrint = req.query.autoprint !== '0';
    const rows = filterCustomersList(buildCustomersSummary(), req.query.search, req.query.filter);

    const storeNameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeNameRow ? storeNameRow.value : 'AykarLite';

    const fmtN = (n) => '₦ ' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const esc = (v) => String(v || '-').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const nowStr = new Date().toLocaleDateString(isTr ? 'tr-TR' : 'en-GB');

    const totalReceivable = rows.reduce((s, c) => s + (c.total_balance || 0), 0);
    const totalSpentAll = rows.reduce((s, c) => s + (c.total_spent || 0), 0);
    const debtCount = rows.filter(c => c.total_balance > 0).length;

    const tbodyHtml = rows.map((c, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td><strong>${esc(c.customer_name)}</strong>${c.phone ? `<div style="font-size:9.5px;color:#64748b;">${esc(c.phone)}</div>` : ''}</td>
        <td style="text-align:center;font-weight:700;">${c.order_count}</td>
        <td style="color:#b45309;font-weight:600;">${esc(c.receipts.join(', '))}</td>
        <td style="text-align:right;font-weight:600;">${fmtN(c.total_spent)}</td>
        <td style="text-align:right;color:#059669;font-weight:600;">${fmtN(c.total_paid)}</td>
        <td style="text-align:right;font-weight:800;color:${c.total_balance > 0 ? '#dc2626' : '#059669'};">${fmtN(c.total_balance)}</td>
        <td style="text-align:center;white-space:nowrap;">${esc(c.last_order_date)}</td>
      </tr>
    `).join('');

    const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>${isTr ? 'Müşteriler ve Bakiye Raporu' : 'Customers & Balance Report'}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 12px; font-size: 11px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
    .header h1 { margin: 0; font-size: 16px; }
    .summary { display: flex; gap: 10px; margin-bottom: 12px; }
    .card { flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; background: #f8fafc; }
    .card .lbl { font-size: 9.5px; color: #64748b; text-transform: uppercase; font-weight: 700; }
    .card .val { font-size: 15px; font-weight: 800; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #0f766e; color: #fff; text-align: left; padding: 6px 7px; font-size: 10px; text-transform: uppercase; }
    td { border-bottom: 1px solid #e2e8f0; padding: 6px 7px; vertical-align: top; font-size: 10.5px; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${esc(storeName)} — ${isTr ? 'MÜŞTERİLER & TOPLAM CARİ BAKİYE RAPORU' : 'CUSTOMERS & COMBINED BALANCE REPORT'}</h1>
      <div style="font-size:10.5px;color:#475569;margin-top:2px;">${isTr ? 'Rapor Tarihi' : 'Report Date'}: ${nowStr}</div>
    </div>
    <div style="font-weight:700;color:#475569;">${rows.length} ${isTr ? 'Müşteri' : 'Customers'}</div>
  </div>
  <div class="summary">
    <div class="card"><div class="lbl">${isTr ? 'Toplam Müşteri' : 'Total Customers'}</div><div class="val">${rows.length}</div></div>
    <div class="card"><div class="lbl">${isTr ? 'Toplam Alışveriş' : 'Total Sales Volume'}</div><div class="val">${fmtN(totalSpentAll)}</div></div>
    <div class="card"><div class="lbl">${isTr ? 'Borçlu Müşteri' : 'Customers w/ Balance'}</div><div class="val" style="color:#d97706;">${debtCount}</div></div>
    <div class="card"><div class="lbl">${isTr ? 'Toplam Alacak (Bakiye)' : 'Total Pending Balance'}</div><div class="val" style="color:#dc2626;">${fmtN(totalReceivable)}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;text-align:center;">#</th>
        <th>${isTr ? 'Müşteri & Telefon' : 'Customer & Phone'}</th>
        <th style="width:65px;text-align:center;">${isTr ? 'Sipariş' : 'Orders'}</th>
        <th>${isTr ? 'Makbuzlar' : 'Receipts'}</th>
        <th style="text-align:right;">${isTr ? 'Toplam Alışveriş' : 'Total Spent'}</th>
        <th style="text-align:right;">${isTr ? 'Toplam Ödenen' : 'Total Paid'}</th>
        <th style="text-align:right;">${isTr ? 'Toplam Borç' : 'Total Balance'}</th>
        <th style="width:82px;text-align:center;">${isTr ? 'Son Sipariş' : 'Last Order'}</th>
      </tr>
    </thead>
    <tbody>${tbodyHtml || `<tr><td colspan="8" style="text-align:center;padding:16px;">-</td></tr>`}</tbody>
  </table>
  ${autoPrint ? '<script>window.onload = () => setTimeout(() => window.print(), 300);</script>' : ''}
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Customers print HTML error: ${err.message}`);
  }
});

// Balance Payment Endpoints (Collect Remaining Balance on Existing Receipt)
app.get('/api/sales/:id/payments', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = db.prepare('SELECT * FROM sale_payments WHERE sale_id = ? ORDER BY id DESC').all(id);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales/:id/payments', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
    if (!sale) return res.status(404).json({ error: 'Sale record not found' });

    const amount = parseFloat(req.body.amount) || 0;
    if (amount <= 0) return res.status(400).json({ error: 'Payment amount must be greater than 0' });

    // Block payment if sale has 0 remaining balance or amount exceeds remaining balance
    const saleDiscount = Math.max(0, parseFloat(sale.discount_amount) || 0);
    const currentRemaining = Math.max(0, (parseFloat(sale.total_amount) || 0) - (parseFloat(sale.paid_amount) || 0) - saleDiscount);
    if (currentRemaining <= 0.01) {
      return res.status(400).json({
        code: 'ZERO_BALANCE',
        error: 'Bu satışın kalan bakiyesi ₦ 0 (tamamı ödenmiş)! Yeni tahsilat yapılamaz. / This sale has ₦ 0 remaining balance (fully paid). No further payment can be recorded.'
      });
    }
    if (amount > currentRemaining + 0.01) {
      const fmtRem = Math.round(currentRemaining).toLocaleString('en-US');
      return res.status(400).json({
        code: 'EXCEEDS_BALANCE',
        remaining: Math.round(currentRemaining),
        error: `Girilen tutar kalan bakiyeden (₦ ${fmtRem}) fazla olamaz! / Payment amount exceeds remaining balance (₦ ${fmtRem}).`
      });
    }

    const paymentDate = (req.body.payment_date || '').trim() || new Date().toLocaleDateString('tr-TR');
    const paymentMethod = (req.body.payment_method || sale.payment_method || '').trim();
    const notes = (req.body.notes || '').trim();

    let updatedSale, createdPayment;
    runInTransaction(() => {
      db.prepare(`
        INSERT INTO sale_payments (sale_id, receipt_no, customer_name, payment_date, amount, payment_method, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(sale.id, sale.receipt_no, sale.customer_name, paymentDate, amount, paymentMethod, notes);

      const newPaid = (parseFloat(sale.paid_amount) || 0) + amount;
      const newBalance = Math.max(0, (parseFloat(sale.total_amount) || 0) - newPaid - saleDiscount);

      db.prepare('UPDATE sales SET paid_amount = ?, balance = ? WHERE id = ?').run(newPaid, newBalance, sale.id);

      updatedSale = db.prepare('SELECT * FROM sales WHERE id = ?').get(sale.id);
      createdPayment = db.prepare('SELECT * FROM sale_payments ORDER BY id DESC LIMIT 1').get();
    });
    broadcast('SALE_UPDATED', updatedSale);
    res.status(201).json({ sale: updatedSale, payment: createdPayment });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/sale-payments/:paymentId', (req, res) => {
  try {
    const paymentId = parseInt(req.params.paymentId, 10);
    const existing = db.prepare('SELECT * FROM sale_payments WHERE id = ?').get(paymentId);
    if (!existing) return res.status(404).json({ error: 'Payment record not found' });

    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(existing.sale_id);
    const newAmount = parseFloat(req.body.amount);
    if (!(newAmount > 0)) return res.status(400).json({ error: 'Payment amount must be greater than 0' });

    const paymentDate = (req.body.payment_date || '').trim() || existing.payment_date;
    const paymentMethod = (req.body.payment_method || '').trim() || existing.payment_method;
    const notes = req.body.notes !== undefined ? String(req.body.notes).trim() : (existing.notes || '');

    let updatedSale, updatedPayment;
    runInTransaction(() => {
      db.prepare(`
        UPDATE sale_payments
        SET payment_date = ?, amount = ?, payment_method = ?, notes = ?
        WHERE id = ?
      `).run(paymentDate, newAmount, paymentMethod, notes, paymentId);

      if (sale) {
        const diff = newAmount - (parseFloat(existing.amount) || 0);
        const newPaid = Math.max(0, (parseFloat(sale.paid_amount) || 0) + diff);
        const newBalance = Math.max(0, (parseFloat(sale.total_amount) || 0) - newPaid - Math.max(0, parseFloat(sale.discount_amount) || 0));
        db.prepare('UPDATE sales SET paid_amount = ?, balance = ? WHERE id = ?').run(newPaid, newBalance, sale.id);
      }

      updatedSale = sale ? db.prepare('SELECT * FROM sales WHERE id = ?').get(sale.id) : null;
      updatedPayment = db.prepare('SELECT * FROM sale_payments WHERE id = ?').get(paymentId);
    });
    if (updatedSale) broadcast('SALE_UPDATED', updatedSale);
    res.json({ sale: updatedSale, payment: updatedPayment });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/sale-payments/:paymentId', (req, res) => {
  try {
    const paymentId = parseInt(req.params.paymentId, 10);
    const existing = db.prepare('SELECT * FROM sale_payments WHERE id = ?').get(paymentId);
    if (!existing) return res.status(404).json({ error: 'Payment record not found' });

    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(existing.sale_id);
    let updatedSale = null;
    runInTransaction(() => {
      db.prepare('DELETE FROM sale_payments WHERE id = ?').run(paymentId);

      if (sale) {
        const newPaid = Math.max(0, (parseFloat(sale.paid_amount) || 0) - (parseFloat(existing.amount) || 0));
        const newBalance = Math.max(0, (parseFloat(sale.total_amount) || 0) - newPaid - Math.max(0, parseFloat(sale.discount_amount) || 0));
        db.prepare('UPDATE sales SET paid_amount = ?, balance = ? WHERE id = ?').run(newPaid, newBalance, sale.id);
      }

      updatedSale = sale ? db.prepare('SELECT * FROM sales WHERE id = ?').get(sale.id) : null;
    });
    if (updatedSale) broadcast('SALE_UPDATED', updatedSale);
    res.json({ success: true, sale: updatedSale });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Automatic daily backup: ALWAYS local + mirror to real cloud folders (Google Drive / Dropbox / synced OneDrive)
function getLocalBackupDir() {
  return path.join(__dirname, 'backups');
}

function isOneDriveClientRunning() {
  if (process.platform !== 'win32') return false;
  try {
    const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq OneDrive.exe', '/NH'], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 4000
    });
    return /OneDrive\.exe/i.test(String(out || ''));
  } catch (_) {
    return false;
  }
}

function detectCloudBackupRoots() {
  const home = os.homedir();
  const found = [];
  const pushUnique = (p, label) => {
    const full = path.resolve(p);
    if (!fs.existsSync(full)) return;
    if (found.some((x) => x.path === full)) return;
    found.push({ path: full, label });
  };

  // Google Drive for desktop (folder sync + Drive File Stream letter mounts like G:\My Drive)
  [
    path.join(home, 'Google Drive', 'My Drive'),
    path.join(home, 'Google Drive'),
    path.join(home, 'My Drive'),
    'G:\\My Drive',
    'H:\\My Drive',
    'I:\\My Drive'
  ].forEach((p) => pushUnique(p, 'Google Drive'));
  // Also pick up any drive letter titled "Google Drive"
  try {
    for (const letter of 'DEFGHIJKLMNOPQRSTUVWXYZ') {
      const root = `${letter}:\\`;
      const myDrive = path.join(root, 'My Drive');
      if (fs.existsSync(myDrive)) pushUnique(myDrive, 'Google Drive');
    }
  } catch (_) {}

  // Dropbox
  pushUnique(path.join(home, 'Dropbox'), 'Dropbox');

  // Custom folder from Settings (optional): settings.backup_cloud_dir
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('backup_cloud_dir');
    const custom = String(row && row.value || '').trim();
    if (custom) pushUnique(custom, 'Custom');
  } catch (_) {}

  // OneDrive ONLY if the real sync client is running (orphan local folder is NOT cloud)
  const oneDriveDir = path.join(home, 'OneDrive');
  if (fs.existsSync(oneDriveDir) && isOneDriveClientRunning()) {
    pushUnique(oneDriveDir, 'OneDrive');
  }

  return found;
}

/** @deprecated use getLocalBackupDir + detectCloudBackupRoots — kept for older call sites */
function getBackupDir() {
  return getLocalBackupDir();
}

function pruneDailyBackups(dir) {
  if (!fs.existsSync(dir)) return 0;
  const files = fs.readdirSync(dir)
    .filter((f) => f.startsWith('aykarlite_backup_') && f.endsWith('.db'))
    .sort()
    .reverse();
  files.slice(30).forEach((oldFile) => {
    try { fs.unlinkSync(path.join(dir, oldFile)); } catch (e) {}
  });
  return Math.min(files.length, 30);
}

function runAutoBackup(force = false) {
  try {
    const localDir = getLocalBackupDir();
    if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const filename = `aykarlite_backup_${yyyy}-${mm}-${dd}.db`;
    const localPath = path.join(localDir, filename);
    const srcPath = db.dbFilePath || path.join(__dirname, 'aykarlite.db');

    if (!fs.existsSync(srcPath)) return { ok: false, error: 'Database file not found' };

    // Always flush WAL completely before copying so the backup is 100% self-contained
    try {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    } catch (_) {
      try { db.exec('PRAGMA wal_checkpoint(PASSIVE);'); } catch (__) {}
    }
    fs.copyFileSync(srcPath, localPath);

    // Verify copied backup integrity BEFORE mirroring to Google Drive / cloud (never overwrite good cloud backup with corrupt file)
    let backupVerified = true;
    try {
      const { DatabaseSync } = require('node:sqlite');
      const vdb = new DatabaseSync(localPath, { readOnly: true });
      const chk = vdb.prepare('PRAGMA quick_check').get();
      vdb.close();
      const val = chk && (chk.quick_check || Object.values(chk)[0]);
      if (String(val || '').toLowerCase() !== 'ok') {
        backupVerified = false;
        console.error('[Backup] Integrity check FAILED on copied backup:', val);
      }
    } catch (ve) {
      backupVerified = false;
      console.error('[Backup] Integrity verify error:', ve.message);
    }

    const totalLocal = pruneDailyBackups(localDir);
    const cloudCopies = [];
    const cloudErrors = [];
    if (backupVerified) {
      for (const root of detectCloudBackupRoots()) {
        try {
          const cloudDir = path.join(root.path, 'AykarLite_Backups');
          if (!fs.existsSync(cloudDir)) fs.mkdirSync(cloudDir, { recursive: true });
          const cloudPath = path.join(cloudDir, filename);
          fs.copyFileSync(localPath, cloudPath);
          pruneDailyBackups(cloudDir);
          cloudCopies.push({ label: root.label, dir: cloudDir });
        } catch (e) {
          cloudErrors.push({ label: root.label, error: e.message });
        }
      }
    } else {
      cloudErrors.push({ label: 'Integrity Guard', error: 'Skipped cloud upload because local backup failed integrity check' });
    }

    const stat = fs.statSync(localPath);
    return {
      ok: true,
      backupDir: localDir,
      localDir,
      cloudCopies,
      cloudErrors,
      cloudReady: cloudCopies.length > 0,
      latestFile: filename,
      latestTime: stat.mtime.toISOString(),
      sizeBytes: stat.size,
      totalBackups: totalLocal
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

app.get('/api/backups/status', (req, res) => {
  try {
    const localDir = getLocalBackupDir();
    let files = [];
    if (fs.existsSync(localDir)) {
      files = fs.readdirSync(localDir)
        .filter((f) => f.startsWith('aykarlite_backup_') && f.endsWith('.db'))
        .sort()
        .reverse();
    }
    let latestTime = null;
    let sizeBytes = 0;
    if (files.length > 0) {
      const st = fs.statSync(path.join(localDir, files[0]));
      latestTime = st.mtime.toISOString();
      sizeBytes = st.size;
    }
    const cloudRoots = detectCloudBackupRoots().map((r) => ({
      label: r.label,
      dir: path.join(r.path, 'AykarLite_Backups')
    }));
    res.json({
      backupDir: localDir,
      localDir,
      cloudRoots,
      cloudReady: cloudRoots.length > 0,
      warning: cloudRoots.length === 0
        ? 'No synced Google Drive / Dropbox / OneDrive folder detected. Backups are local-only until a cloud folder is available.'
        : null,
      latestFile: files[0] || null,
      latestTime,
      sizeBytes,
      totalBackups: files.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/backups/now', (req, res) => {
  const result = runAutoBackup(true);
  if (!result.ok) return res.status(500).json(result);
  res.json(result);
});

// Optional: set extra cloud/custom folder (e.g. a Google Drive path you choose)
app.post('/api/backups/cloud-dir', (req, res) => {
  try {
    if (!isLocalClientReq(req)) {
      return res.status(403).json({ error: 'Host PC only', hostOnly: true });
    }
    const dir = String((req.body && req.body.dir) || '').trim();
    if (dir && !fs.existsSync(dir)) {
      return res.status(400).json({ error: 'Folder does not exist' });
    }
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('backup_cloud_dir', dir);
    const result = runAutoBackup(true);
    res.json({ ok: true, dir, backup: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Run automatic daily backup on boot and every 6 hours
runAutoBackup(false);
setInterval(() => runAutoBackup(false), 6 * 60 * 60 * 1000);

// ============================================================
// EXECUTIVE A4 INVOICE (FATURA) & WAYBILL (SEVK İRSALİYESİ)
// ============================================================
const DOC_SETTING_KEYS = [
  'store_phone', 'store_address', 'doc_vat_rate',
  'doc_logo_image', 'doc_tax_id', 'doc_email_web', 'doc_invoice_title', 'doc_waybill_title',
  'doc_receipt_prefix', 'doc_receipt_start',
  'doc_waybill_prefix', 'doc_accent_color', 'doc_bank_details',
  'doc_invoice_terms', 'doc_waybill_clause', 'doc_footer_note',
  'doc_show_logo', 'doc_show_payments', 'doc_show_signatures', 'doc_show_waybill_checks'
];

app.get('/api/document-settings', (req, res) => {
  try {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const map = {};
    rows.forEach(r => { map[r.key] = r.value; });
    const toBool = (v, def = true) => (v === undefined || v === null || v === '') ? def : (v === '1' || v === 'true');
    res.json({
      store_phone: map.store_phone || '',
      store_address: map.store_address || '',
      doc_vat_rate: (map.doc_vat_rate !== undefined && map.doc_vat_rate !== null && map.doc_vat_rate !== '') ? map.doc_vat_rate : '0',
      doc_logo_image: map.doc_logo_image || '',
      doc_tax_id: map.doc_tax_id || '',
      doc_email_web: map.doc_email_web || '',
      doc_invoice_title: map.doc_invoice_title || '',
      doc_waybill_title: map.doc_waybill_title || '',
      doc_receipt_prefix: map.doc_receipt_prefix || 'INV-',
      doc_receipt_start: Math.max(1, parseInt(map.doc_receipt_start, 10) || 1),
      doc_waybill_prefix: map.doc_waybill_prefix || 'WB-',
      doc_accent_color: map.doc_accent_color || '#1e3a8a',
      doc_bank_details: map.doc_bank_details || '',
      doc_invoice_terms: map.doc_invoice_terms || '',
      doc_waybill_clause: map.doc_waybill_clause || '',
      doc_footer_note: map.doc_footer_note || '',
      doc_show_logo: toBool(map.doc_show_logo, true),
      doc_show_payments: toBool(map.doc_show_payments, true),
      doc_show_signatures: toBool(map.doc_show_signatures, true),
      doc_show_waybill_checks: toBool(map.doc_show_waybill_checks, true)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/document-settings', (req, res) => {
  try {
    const upsert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    DOC_SETTING_KEYS.forEach(key => {
      if (req.body[key] !== undefined) {
        const val = typeof req.body[key] === 'boolean'
          ? (req.body[key] ? '1' : '0')
          : String(req.body[key] == null ? '' : req.body[key]).trim();
        upsert.run(key, val);
      }
    });
    broadcast('SETTINGS_UPDATED', { documentSettings: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/sales/:id/item-prices', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ error: 'Invalid sale ID' });
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) return res.status(400).json({ error: 'No items provided' });
    const lines = items.map((it, idx) => {
      const name = String(it.name || '').trim();
      if (!name) return null;
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const unit_price = Math.max(0, Math.round(parseFloat(it.unitPrice ?? it.unit_price ?? it.price) || 0));
      return { name, qty, unit_price, sort_order: idx };
    }).filter(Boolean);
    if (!lines.length) return res.status(400).json({ error: 'No valid items provided' });
    const rebuilt = buildSaleItemsSummaryText(lines);
    db.prepare('UPDATE sales SET items = ? WHERE id = ?').run(rebuilt, id);
    replaceSaleItems(id, lines);
    const updated = attachSaleLineItems(db.prepare('SELECT * FROM sales WHERE id = ?').get(id));
    broadcast('SALE_UPDATED', updated);
    res.json({ success: true, items: rebuilt, line_items: updated.line_items || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/documents/preview/invoice', (req, res) => {
  try {
    const lang = req.query.lang === 'en' ? 'en' : 'tr';
    const isTr = lang === 'tr';
    const today = new Date().toLocaleDateString('tr-TR');
    const sampleSale = {
      id: 0,
      receipt_no: 'INV-0001',
      date: today,
      customer_name: isTr ? 'Örnek Müşteri Ltd.' : 'Sample Customer Ltd.',
      phone: '0800 123 4567',
      items: isTr ? 'Örnek Ürün A (2 Adet) @ 500000, Örnek Ürün B (1 Adet) @ 500000' : 'Sample Product A (2 Pcs) @ 500000, Sample Product B (1 Pc) @ 500000',
      total_amount: 1500000,
      paid_amount: 1000000,
      balance: 500000,
      payment_method: isTr ? 'BANKA HAVALESİ' : 'BANK TRANSFER',
      status: isTr ? 'ONAYLANDI' : 'CONFIRMED',
      sales_staff: isTr ? 'Satış Temsilcisi' : 'Sales Representative',
      notes: isTr ? 'Örnek fatura önizlemesidir. Ayarlarınız bu şablona otomatik yansır.' : 'Sample invoice preview. Your settings apply automatically to this layout.'
    };
    const samplePayments = [
      { payment_date: today, payment_method: isTr ? 'BANKA HAVALESİ' : 'BANK TRANSFER', amount: 400000, notes: isTr ? 'İkinci Ödeme' : 'Second Installment' }
    ];
    const html = documentService.generateInvoiceHtml(db, sampleSale, samplePayments, lang, false);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Preview error: ${err.message}`);
  }
});

app.get('/api/documents/preview/waybill', (req, res) => {
  try {
    const lang = req.query.lang === 'en' ? 'en' : 'tr';
    const isTr = lang === 'tr';
    const today = new Date().toLocaleDateString('tr-TR');
    const sampleInfo = {
      id: 1,
      receipt_no: 'INV-0001',
      date: today,
      customer_name: isTr ? 'Örnek Müşteri Ltd.' : 'Sample Customer Ltd.',
      phone: '0800 123 4567',
      items: isTr ? 'Örnek Ürün A (2 Adet) @ 500000, Örnek Ürün B (1 Adet) @ 500000' : 'Sample Product A (2 Pcs) @ 500000, Sample Product B (1 Pc) @ 500000',
      team: isTr ? 'Teslimat Aracı 1' : 'Delivery Vehicle 1',
      in_charge: isTr ? 'Sevkiyat Sorumlusu' : 'Dispatch Officer',
      status: isTr ? 'SEVK EDİLDİ' : 'DISPATCHED',
      notes: isTr ? 'Örnek irsaliye önizlemesidir. Teslimat öncesi müşteri aranacaktır.' : 'Sample waybill preview. Please call recipient prior to arrival.'
    };
    const html = documentService.generateWaybillHtml(db, sampleInfo, lang, false);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Preview error: ${err.message}`);
  }
});

app.get('/api/sales/:id/invoice-html', (req, res) => {
  try {
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    if (!sale) return res.status(404).send('Sale record not found');
    let payments = [];
    try {
      payments = db.prepare('SELECT * FROM sale_payments WHERE sale_id = ? ORDER BY id ASC').all(sale.id);
    } catch (e) {}
    const lang = req.query.lang === 'en' ? 'en' : 'tr';
    const autoPrint = req.query.autoprint === '1';
    const html = documentService.generateInvoiceHtml(db, sale, payments, lang, autoPrint);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Invoice generation error: ${err.message}`);
  }
});

app.get('/api/sales/:id/waybill-html', (req, res) => {
  try {
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    if (!sale) return res.status(404).send('Sale record not found');
    let linkedDelivery = null;
    try {
      linkedDelivery = db.prepare('SELECT * FROM deliveries WHERE UPPER(TRIM(receipt_no)) = ? ORDER BY id DESC LIMIT 1').get(String(sale.receipt_no || '').toUpperCase().trim());
    } catch (e) {}
    const lang = req.query.lang === 'en' ? 'en' : 'tr';
    const autoPrint = req.query.autoprint === '1';
    const info = {
      id: sale.id,
      receipt_no: sale.receipt_no,
      date: (linkedDelivery && linkedDelivery.delivery_date) || sale.date,
      customer_name: sale.customer_name,
      phone: sale.phone || (linkedDelivery ? linkedDelivery.phone : ''),
      items: sale.items || (linkedDelivery ? linkedDelivery.items : ''),
      team: linkedDelivery ? linkedDelivery.team : '',
      in_charge: linkedDelivery ? linkedDelivery.in_charge : sale.sales_staff,
      sales_staff: sale.sales_staff,
      status: (linkedDelivery && linkedDelivery.status) || sale.status,
      notes: (linkedDelivery && linkedDelivery.feedback) || sale.notes,
      copyPdfEndpoint: `/api/sales/${sale.id}/copy-pdf`
    };
    const html = documentService.generateWaybillHtml(db, info, lang, autoPrint);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Waybill generation error: ${err.message}`);
  }
});

app.get('/api/deliveries/:id/waybill-html', (req, res) => {
  try {
    const deliv = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(req.params.id);
    if (!deliv) return res.status(404).send('Delivery record not found');
    let linkedSale = null;
    try {
      if (deliv.receipt_no) {
        linkedSale = db.prepare('SELECT * FROM sales WHERE UPPER(TRIM(receipt_no)) = ? LIMIT 1').get(String(deliv.receipt_no).toUpperCase().trim());
      }
    } catch (e) {}
    const lang = req.query.lang === 'en' ? 'en' : 'tr';
    const autoPrint = req.query.autoprint === '1';
    const info = {
      id: deliv.id,
      receipt_no: deliv.receipt_no,
      date: deliv.delivery_date || (linkedSale ? linkedSale.date : ''),
      customer_name: deliv.customer_name || (linkedSale ? linkedSale.customer_name : ''),
      phone: deliv.phone || (linkedSale ? linkedSale.phone : ''),
      items: deliv.items || (linkedSale ? linkedSale.items : ''),
      team: deliv.team || '',
      in_charge: deliv.in_charge || deliv.sales_staff || '',
      sales_staff: deliv.sales_staff || '',
      status: deliv.status || '',
      notes: deliv.feedback || (linkedSale ? linkedSale.notes : ''),
      copyPdfEndpoint: `/api/deliveries/${deliv.id}/copy-pdf`
    };
    const html = documentService.generateWaybillHtml(db, info, lang, autoPrint);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(`Waybill generation error: ${err.message}`);
  }
});

app.post('/api/sales/:id/copy-pdf', (req, res) => {
  try {
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    if (!sale) return res.status(404).json({ error: 'Sale record not found' });
    const lang = ((req.body && req.body.lang) || req.query.lang) === 'en' ? 'en' : 'tr';
    const docType = ((req.body && req.body.type) || req.query.type) === 'waybill' ? 'waybill' : 'invoice';
    const recLabel = cleanExportPart(String(sale.receipt_no || sale.id).replace(/\//g, '-'));

    let html = '';
    let targetName = '';
    if (docType === 'waybill') {
      let linkedDelivery = null;
      try {
        linkedDelivery = db.prepare('SELECT * FROM deliveries WHERE UPPER(TRIM(receipt_no)) = ? ORDER BY id DESC LIMIT 1').get(String(sale.receipt_no || '').toUpperCase().trim());
      } catch (e) {}
      const info = {
        id: sale.id,
        receipt_no: sale.receipt_no,
        date: (linkedDelivery && linkedDelivery.delivery_date) || sale.date,
        customer_name: sale.customer_name,
        phone: sale.phone || (linkedDelivery ? linkedDelivery.phone : ''),
        items: sale.items || (linkedDelivery ? linkedDelivery.items : ''),
        team: linkedDelivery ? linkedDelivery.team : '',
        in_charge: linkedDelivery ? linkedDelivery.in_charge : sale.sales_staff,
        sales_staff: sale.sales_staff,
        status: (linkedDelivery && linkedDelivery.status) || sale.status,
        notes: (linkedDelivery && linkedDelivery.feedback) || sale.notes
      };
      html = documentService.generateWaybillHtml(db, info, lang, false);
      targetName = buildExportFileName([lang === 'tr' ? 'Sevk Irsaliyesi' : 'Waybill', recLabel], 'pdf');
    } else {
      let payments = [];
      try {
        payments = db.prepare('SELECT * FROM sale_payments WHERE sale_id = ? ORDER BY id ASC').all(sale.id);
      } catch (e) {}
      html = documentService.generateInvoiceHtml(db, sale, payments, lang, false);
      targetName = buildExportFileName([lang === 'tr' ? 'Fatura' : 'Invoice', recLabel], 'pdf');
    }

    const { pdfPath, fileName } = pdfClipboardService.renderHtmlToPdfFile(html, targetName);
    const copiedToClipboard = isLocalClientReq(req) ? pdfClipboardService.copyFileToWindowsClipboard(pdfPath) : false;
    res.json({
      success: true,
      fileName,
      copiedToClipboard,
      downloadUrl: `/api/pdf-file/${encodeURIComponent(fileName)}`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/deliveries/:id/copy-pdf', (req, res) => {
  try {
    const deliv = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(req.params.id);
    if (!deliv) return res.status(404).json({ error: 'Delivery record not found' });
    let linkedSale = null;
    try {
      if (deliv.receipt_no) {
        linkedSale = db.prepare('SELECT * FROM sales WHERE UPPER(TRIM(receipt_no)) = ? LIMIT 1').get(String(deliv.receipt_no).toUpperCase().trim());
      }
    } catch (e) {}
    const lang = ((req.body && req.body.lang) || req.query.lang) === 'en' ? 'en' : 'tr';
    const recLabel = cleanExportPart(String(deliv.receipt_no || deliv.id).replace(/\//g, '-'));
    const info = {
      id: deliv.id,
      receipt_no: deliv.receipt_no,
      date: deliv.delivery_date || (linkedSale ? linkedSale.date : ''),
      customer_name: deliv.customer_name || (linkedSale ? linkedSale.customer_name : ''),
      phone: deliv.phone || (linkedSale ? linkedSale.phone : ''),
      items: deliv.items || (linkedSale ? linkedSale.items : ''),
      team: deliv.team || '',
      in_charge: deliv.in_charge || deliv.sales_staff || '',
      sales_staff: deliv.sales_staff || '',
      status: deliv.status || '',
      notes: deliv.feedback || (linkedSale ? linkedSale.notes : '')
    };
    const html = documentService.generateWaybillHtml(db, info, lang, false);
    const targetName = buildExportFileName([lang === 'tr' ? 'Sevk Irsaliyesi' : 'Waybill', recLabel], 'pdf');
    const { pdfPath, fileName } = pdfClipboardService.renderHtmlToPdfFile(html, targetName);
    const copiedToClipboard = isLocalClientReq(req) ? pdfClipboardService.copyFileToWindowsClipboard(pdfPath) : false;
    res.json({
      success: true,
      fileName,
      copiedToClipboard,
      downloadUrl: `/api/pdf-file/${encodeURIComponent(fileName)}`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// INVENTORY & STOCK MANAGEMENT (STOKLAR)
// ============================================================
function generateNextSku() {
  const rows = db.prepare('SELECT sku FROM products WHERE sku IS NOT NULL').all();
  let maxNum = 0;
  rows.forEach(r => {
    const m = String(r.sku || '').match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  });
  return `STK-${String(maxNum + 1).padStart(3, '0')}`;
}

const STOCK_SELECT_COLS = `id, sku, name, category, cost_price, sale_price, stock_qty, min_stock, unit, notes, active, created_at, updated_at, CASE WHEN LENGTH(COALESCE(image_data, '')) > 0 THEN 1 ELSE 0 END AS has_image`;

function getFilteredStockData(query = {}) {
  const search = String(query.search || '').trim().toUpperCase();
  const category = String(query.category || 'ALL').trim().toUpperCase();
  const stockFilter = String(query.stockFilter || 'ALL').trim().toUpperCase();
  const startDate = String(query.startDate || '').trim();
  const endDate = String(query.endDate || '').trim();

  const allProducts = db.prepare(`SELECT ${STOCK_SELECT_COLS} FROM products WHERE active = 1 ORDER BY name ASC`).all();

  let totalUnits = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let totalStockValue = 0;
  let totalCostValue = 0;

  allProducts.forEach(p => {
    const qty = parseInt(p.stock_qty, 10) || 0;
    const min = parseInt(p.min_stock, 10) || 0;
    const sp = parseFloat(p.sale_price) || 0;
    const cp = parseFloat(p.cost_price) || 0;
    totalUnits += qty;
    totalStockValue += qty * sp;
    totalCostValue += qty * cp;
    if (qty <= 0) outOfStockCount++;
    else if (qty <= min) lowStockCount++;
  });

  const filtered = allProducts.filter(p => {
    if (category !== 'ALL' && String(p.category || '').toUpperCase() !== category) return false;
    const qty = parseInt(p.stock_qty, 10) || 0;
    const min = parseInt(p.min_stock, 10) || 0;
    if (stockFilter === 'IN_STOCK' && qty <= 0) return false;
    if (stockFilter === 'LOW' && !(qty > 0 && qty <= min)) return false;
    if (stockFilter === 'OUT' && qty > 0) return false;
    if (startDate || endDate) {
      const rowDate = String(p.created_at || p.updated_at || '').slice(0, 10);
      if (startDate && (!rowDate || rowDate < startDate)) return false;
      if (endDate && (!rowDate || rowDate > endDate)) return false;
    }
    if (search) {
      const hay = `${p.sku || ''} ${p.name || ''} ${p.category || ''} ${p.notes || ''}`.toUpperCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return {
    products: filtered,
    allProducts,
    summary: {
      totalProducts: allProducts.length,
      totalUnits,
      lowStockCount,
      outOfStockCount,
      totalStockValue,
      totalCostValue
    }
  };
}

app.get('/api/stock', (req, res) => {
  try {
    res.json(getFilteredStockData(req.query));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stock/excel', async (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const isTemplate = req.query.template === '1';
    const data = isTemplate ? { products: [] } : getFilteredStockData(req.query);
    const storeRow = db.prepare("SELECT value FROM settings WHERE key = 'store_name'").get();
    const storeName = (storeRow && storeRow.value ? String(storeRow.value).trim() : '') || 'AykarLite';

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(isTr ? 'STOK LISTESI' : 'INVENTORY & STOCK', { views: [{ state: 'frozen', ySplit: 3 }] });
    ws.columns = [
      { width: 14 }, { width: 32 }, { width: 18 }, { width: 16 },
      { width: 16 }, { width: 12 }, { width: 12 }, { width: 10 },
      { width: 18 }, { width: 28 }
    ];

    ws.mergeCells('A1:J1');
    const c1 = ws.getCell('A1');
    c1.value = isTemplate
      ? (isTr ? 'TOPLU STOK YÜKLEME ŞABLONU' : 'BULK INVENTORY IMPORT TEMPLATE')
      : `${storeName.toUpperCase()} — ${isTr ? 'STOK & ENVANTER LİSTESİ' : 'INVENTORY & STOCK REPORT'}`;
    c1.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(1).height = 28;

    ws.mergeCells('A2:J2');
    const c2 = ws.getCell('A2');
    c2.value = isTemplate
      ? (isTr ? 'Örnek satırı düzenleyip yeni ürünlerinizi alt satırlara ekleyin ve "Excel / CSV Yükle" ile yükleyin.' : 'Edit or add your products below and upload using "Import Excel / CSV".')
      : `${isTr ? 'Toplam Ürün' : 'Total Items'}: ${data.products.length}   |   ${isTr ? 'Tarih' : 'Date'}: ${getTodayStr()}`;
    c2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
    c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    ws.getRow(2).height = 20;

    const headers = isTr
      ? ['SKU', 'ÜRÜN ADI', 'KATEGORİ', 'ALIŞ FİYATI', 'SATIŞ FİYATI', 'STOK ADEDİ', 'KRİTİK STOK', 'BİRİM', 'STOK DEĞERİ', 'NOTLAR']
      : ['SKU', 'PRODUCT NAME', 'CATEGORY', 'COST PRICE', 'SALE PRICE', 'STOCK QTY', 'MIN STOCK', 'UNIT', 'STOCK VALUE', 'NOTES'];
    const hRow = ws.getRow(3);
    headers.forEach((h, i) => {
      const cell = hRow.getCell(i + 1);
      cell.value = h;
      cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { vertical: 'middle', horizontal: (i >= 3 && i <= 8) ? 'center' : 'left' };
    });
    hRow.height = 24;

    if (isTemplate) {
      ws.addRow(['STK-001', 'Sample Sofa Set', 'SOFA SET', 500000, 750000, 5, 2, isTr ? 'Adet' : 'Pcs', 3750000, 'Showroom']);
    } else {
      let totVal = 0;
      let totQty = 0;
      data.products.forEach((p, idx) => {
        const qty = parseInt(p.stock_qty, 10) || 0;
        const val = qty * (parseFloat(p.sale_price) || 0);
        totQty += qty;
        totVal += val;
        const r = ws.addRow([
          p.sku || '', p.name || '', p.category || '',
          Number(p.cost_price) || 0, Number(p.sale_price) || 0,
          qty, parseInt(p.min_stock, 10) || 0, p.unit || '', val, p.notes || ''
        ]);
        r.getCell(4).numFmt = '#,##0';
        r.getCell(5).numFmt = '#,##0';
        r.getCell(9).numFmt = '#,##0';
        if (idx % 2 === 1) {
          r.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          });
        }
      });
      const totRow = ws.addRow(['', '', isTr ? 'TOPLAM' : 'TOTAL', '', '', totQty, '', '', totVal, '']);
      totRow.font = { name: 'Calibri', size: 11, bold: true };
      totRow.getCell(9).numFmt = '#,##0';
    }

    const fileName = buildExportFileName([
      storeName,
      isTemplate ? (isTr ? 'Stok Sablon' : 'Stock Import Template') : (isTr ? 'Stok Listesi' : 'Inventory Stock'),
      isTemplate ? '' : getTodayStr()
    ], 'xlsx');

    const buf = await wb.xlsx.writeBuffer();
    if (req.query.saveLocal === '1') {
      const downloadsDir = path.join(os.homedir(), 'Downloads');
      if (!fs.existsSync(downloadsDir)) fs.mkdirSync(downloadsDir, { recursive: true });
      fs.writeFileSync(path.join(downloadsDir, fileName), Buffer.from(buf));
      return res.json({ success: true, fileName });
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(Buffer.from(buf));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stock/pdf', (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const data = getFilteredStockData(req.query);
    const storeRow = db.prepare("SELECT value FROM settings WHERE key = 'store_name'").get();
    const storeName = (storeRow && storeRow.value ? String(storeRow.value).trim() : '') || 'AykarLite';
    const fmt = (n) => `₦ ${Math.round(Number(n) || 0).toLocaleString('de-DE')}`;
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const totalVal = data.products.reduce((s, p) => s + (parseInt(p.stock_qty, 10) || 0) * (parseFloat(p.sale_price) || 0), 0);

    const rowsHtml = data.products.map((p, idx) => {
      const qty = parseInt(p.stock_qty, 10) || 0;
      const val = qty * (parseFloat(p.sale_price) || 0);
      return `<tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td><b>${esc(p.sku)}</b></td>
        <td>${esc(p.name)}</td>
        <td>${esc(p.category)}</td>
        <td style="text-align:right;">${fmt(p.cost_price)}</td>
        <td style="text-align:right;">${fmt(p.sale_price)}</td>
        <td style="text-align:center;"><b>${qty} ${esc(p.unit)}</b></td>
        <td style="text-align:right;"><b>${fmt(val)}</b></td>
      </tr>`;
    }).join('');

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{font-family:Segoe UI,Arial,sans-serif;font-size:11px;color:#0f172a;margin:20px;}
      h2{margin:0 0 4px 0;font-size:16px;} .sub{color:#475569;margin-bottom:12px;font-size:11px;}
      table{width:100%;border-collapse:collapse;} th,td{border:1px solid #cbd5e1;padding:6px 8px;}
      th{background:#1e3a8a;color:#fff;font-size:10px;text-transform:uppercase;}
      tr:nth-child(even) td{background:#f8fafc;}
    </style></head><body>
      <h2>${esc(storeName)} — ${isTr ? 'Stok & Envanter Raporu' : 'Inventory & Stock Report'}</h2>
      <div class="sub">${isTr ? 'Tarih' : 'Date'}: ${getTodayStr()} &nbsp;|&nbsp; ${isTr ? 'Ürün Sayısı' : 'Items'}: ${data.products.length} &nbsp;|&nbsp; ${isTr ? 'Toplam Stok Değeri' : 'Total Stock Value'}: <b>${fmt(totalVal)}</b></div>
      <table><thead><tr>
        <th>#</th><th>SKU</th><th>${isTr ? 'Ürün Adı' : 'Product Name'}</th><th>${isTr ? 'Kategori' : 'Category'}</th>
        <th>${isTr ? 'Alış' : 'Cost'}</th><th>${isTr ? 'Satış' : 'Sale'}</th><th>${isTr ? 'Adet' : 'Qty'}</th><th>${isTr ? 'Değer' : 'Value'}</th>
      </tr></thead><tbody>${rowsHtml}</tbody></table>
    </body></html>`;

    const fileName = buildExportFileName([storeName, isTr ? 'Stok Raporu' : 'Inventory Stock', getTodayStr()], 'pdf');
    const { pdfPath } = pdfClipboardService.renderHtmlToPdfFile(html, fileName);
    res.download(pdfPath, fileName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function parseStockSpreadsheetBuffer(fileBase64, fileName) {
  const buf = Buffer.from(fileBase64, 'base64');
  const lower = String(fileName || '').toLowerCase();
  let headers = [];
  const rows = [];

  if (lower.endsWith('.csv')) {
    const text = buf.toString('utf8').replace(/^\uFEFF/, '');
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) throw new Error('CSV file has no data rows.');
    const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
    const splitLine = (ln) => ln.split(sep).map(c => c.replace(/^"|"$/g, '').trim());
    headers = splitLine(lines[0]).map((h, idx) => h || `Column_${idx + 1}`);
    for (let i = 1; i < lines.length; i++) {
      const cols = splitLine(lines[i]);
      const obj = {};
      let hasVal = false;
      headers.forEach((h, idx) => {
        const v = cols[idx] || '';
        if (v) hasVal = true;
        obj[h] = v;
      });
      if (hasVal) rows.push(obj);
    }
  } else {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const ws = wb.worksheets[0];
    if (!ws) throw new Error('Excel worksheet not found.');
    let headerRowIdx = 1;
    for (let r = 1; r <= Math.min(10, ws.rowCount); r++) {
      const vals = ws.getRow(r).values.map(v => String(v || '').toUpperCase());
      if (vals.some(v => v.includes('PRODUCT') || v.includes('ÜRÜN') || v.includes('NAME') || v.includes('SKU') || v.includes('ITEM') || v.includes('MODEL') || v.includes('PRICE') || v.includes('FİYAT'))) {
        headerRowIdx = r;
        break;
      }
    }
    const colToHeader = {};
    ws.getRow(headerRowIdx).eachCell({ includeEmpty: true }, (cell, col) => {
      const h = String(cell.value || '').trim() || `Column_${col}`;
      colToHeader[col] = h;
      headers.push(h);
    });
    for (let r = headerRowIdx + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const obj = {};
      let hasVal = false;
      headers.forEach((h) => { obj[h] = ''; });
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        const key = colToHeader[col];
        if (!key) return;
        const v = cell.value && typeof cell.value === 'object' && cell.value.result !== undefined ? cell.value.result : cell.value;
        const str = (v === null || v === undefined) ? '' : String(v).trim();
        if (str) hasVal = true;
        obj[key] = str;
      });
      if (hasVal) rows.push(obj);
    }
  }
  return { headers: [...new Set(headers.filter(Boolean))], rows };
}

function smartGuessStockMapping(headers, rows) {
  const sample = rows.slice(0, 20);
  const fields = ['name', 'sku', 'category', 'cost_price', 'sale_price', 'stock_qty', 'min_stock', 'unit', 'notes'];
  const headerSynonyms = {
    name: ['PRODUCT NAME', 'ÜRÜN ADI', 'URUN ADI', 'PRODUCT', 'ITEM NAME', 'ITEM', 'MODEL', 'DESCRIPTION', 'TITLE', 'NAME', 'AD', 'MALZEME'],
    sku: ['SKU', 'STOCK CODE', 'STOK KODU', 'PRODUCT CODE', 'CODE', 'KOD', 'BARKOD', 'BARCODE', 'REF', 'ARTICLE'],
    category: ['CATEGORY', 'KATEGORİ', 'KATEGORI', 'GROUP', 'GRUP', 'TYPE', 'TÜR', 'DEPARTMENT', 'DEPT'],
    cost_price: ['COST PRICE', 'COST', 'ALIŞ', 'ALIS', 'MALİYET', 'MALIYET', 'PURCHASE', 'WHOLESALE', 'BUY'],
    sale_price: ['SALE PRICE', 'SELLING PRICE', 'PRICE', 'SATIŞ', 'SATIS', 'FİYAT', 'FIYAT', 'RATE', 'RETAIL', 'AMOUNT', 'UNIT PRICE'],
    stock_qty: ['STOCK QTY', 'QTY', 'QUANTITY', 'STOK ADED', 'STOK', 'ADET', 'MİKTAR', 'MIKTAR', 'BALANCE', 'COUNT', 'ON HAND', 'AVAILABLE'],
    min_stock: ['MIN STOCK', 'MIN', 'KRİTİK', 'KRITIK', 'REORDER', 'ALERT'],
    unit: ['UNIT', 'BİRİM', 'BIRIM', 'UOM', 'MEASURE'],
    notes: ['NOTES', 'NOTE', 'NOTLAR', 'NOT', 'REMARK', 'COMMENT', 'AÇIKLAMA', 'ACIKLAMA', 'LOCATION', 'SHELF']
  };

  const scores = [];
  for (const h of headers) {
    const hu = h.toUpperCase();
    const vals = sample.map(r => String(r[h] || '').trim()).filter(Boolean);
    const numVals = vals.map(v => parseFloat(v.replace(/[^\d.,-]/g, '').replace(/\./g, '').replace(',', '.'))).filter(n => !isNaN(n));
    const isNumericCol = vals.length > 0 && numVals.length / vals.length >= 0.7;
    const avgNum = numVals.length ? numVals.reduce((a, b) => a + b, 0) / numVals.length : 0;
    const uniqRatio = vals.length ? (new Set(vals.map(v => v.toUpperCase())).size / vals.length) : 0;
    const avgLen = vals.length ? vals.reduce((a, b) => a + b.length, 0) / vals.length : 0;

    for (const f of fields) {
      let score = 0;
      const syns = headerSynonyms[f] || [];
      for (const s of syns) {
        if (hu === s) { score += 100; break; }
        if (hu.includes(s)) { score += 60; break; }
      }
      // Content-based scoring when headers are unfamiliar
      if (f === 'name' && !isNumericCol && avgLen >= 5 && uniqRatio >= 0.6) score += 25;
      if (f === 'sku' && vals.length > 0 && vals.every(v => /^[A-Z0-9\-_\/]{2,20}$/i.test(v)) && uniqRatio >= 0.7) score += 20;
      if (f === 'category' && !isNumericCol && uniqRatio <= 0.55 && avgLen <= 24) score += 20;
      if (f === 'unit' && !isNumericCol && vals.some(v => /^(pcs|pc|adet|set|box|kutu|kg|m|pair|unit)$/i.test(v))) score += 40;
      if (f === 'stock_qty' && isNumericCol && numVals.every(n => Number.isInteger(n) && n >= 0 && n <= 5000)) score += 18;
      if ((f === 'sale_price' || f === 'cost_price') && isNumericCol && avgNum >= 100) score += 18;
      if (score > 0) scores.push({ field: f, header: h, score, avgNum, isNumericCol });
    }
  }

  scores.sort((a, b) => b.score - a.score);
  const mapping = {};
  const usedHeaders = new Set();
  for (const s of scores) {
    if (mapping[s.field] || usedHeaders.has(s.header)) continue;
    mapping[s.field] = s.header;
    usedHeaders.add(s.header);
  }

  // If both cost_price and sale_price are numeric, ensure higher average goes to sale_price unless header explicitly says cost/sale
  if (mapping.cost_price && mapping.sale_price) {
    const cInfo = scores.find(s => s.field === 'cost_price' && s.header === mapping.cost_price);
    const sInfo = scores.find(s => s.field === 'sale_price' && s.header === mapping.sale_price);
    if (cInfo && sInfo && cInfo.score < 60 && sInfo.score < 60 && cInfo.avgNum > sInfo.avgNum) {
      const tmp = mapping.cost_price;
      mapping.cost_price = mapping.sale_price;
      mapping.sale_price = tmp;
    }
  }
  return mapping;
}

app.post('/api/stock/import-preview', async (req, res) => {
  try {
    const fileBase64 = req.body && req.body.fileBase64 ? String(req.body.fileBase64) : '';
    const fileName = String((req.body && req.body.fileName) || '').trim();
    if (!fileBase64) return res.status(400).json({ error: 'No file data provided.' });
    const { headers, rows } = await parseStockSpreadsheetBuffer(fileBase64, fileName);
    const mapping = smartGuessStockMapping(headers, rows);
    res.json({
      ok: true,
      headers,
      mapping,
      sampleRows: rows.slice(0, 4),
      totalRows: rows.length
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/stock/import', async (req, res) => {
  try {
    const fileBase64 = req.body && req.body.fileBase64 ? String(req.body.fileBase64) : '';
    const fileName = String((req.body && req.body.fileName) || '').toLowerCase();
    if (!fileBase64) return res.status(400).json({ error: 'No file data provided.' });

    const { headers, rows: parsedRows } = await parseStockSpreadsheetBuffer(fileBase64, fileName);
    const mapping = (req.body && req.body.mapping && typeof req.body.mapping === 'object')
      ? req.body.mapping
      : smartGuessStockMapping(headers, parsedRows);

    const getCol = (row, field) => {
      const h = mapping[field];
      return (h && row[h] !== undefined) ? String(row[h]).trim() : '';
    };
    const parseNum = (v) => {
      const clean = String(v || '').replace(/[^\d.,-]/g, '').replace(/\./g, '').replace(',', '.');
      return parseFloat(clean) || 0;
    };

    let added = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of parsedRows) {
      const name = getCol(row, 'name');
      if (!name || name.toUpperCase() === 'TOTAL' || name.toUpperCase() === 'TOPLAM') {
        skipped++;
        continue;
      }
      const rawSku = getCol(row, 'sku').toUpperCase();
      const category = (getCol(row, 'category') || 'OTHERS').toUpperCase();
      const costPrice = parseNum(getCol(row, 'cost_price'));
      const salePrice = parseNum(getCol(row, 'sale_price'));
      const stockQty = Math.max(0, Math.round(parseNum(getCol(row, 'stock_qty'))));
      const minStock = Math.max(0, Math.round(parseNum(getCol(row, 'min_stock')) || 3));
      const unit = getCol(row, 'unit') || 'Pcs';
      const notes = getCol(row, 'notes');

      if (category) {
        db.prepare("INSERT OR IGNORE INTO custom_options (kind, name) VALUES ('product_category', ?)").run(category);
      }

      const existing = rawSku
        ? db.prepare('SELECT id FROM products WHERE UPPER(sku) = ? AND active = 1').get(rawSku)
        : db.prepare('SELECT id FROM products WHERE UPPER(name) = ? AND active = 1').get(name.toUpperCase());

      if (existing) {
        db.prepare(`
          UPDATE products SET name = ?, category = ?, cost_price = ?, sale_price = ?, stock_qty = ?, min_stock = ?, unit = ?, notes = ?, updated_at = datetime('now')
          WHERE id = ?
        `).run(name, category, costPrice, salePrice, stockQty, minStock, unit, notes, existing.id);
        updated++;
      } else {
        const sku = rawSku || generateNextSku();
        db.prepare(`
          INSERT INTO products (sku, name, category, cost_price, sale_price, stock_qty, min_stock, unit, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(sku, name, category, costPrice, salePrice, stockQty, minStock, unit, notes);
        added++;
      }
    }

    broadcast('STOCK_UPDATED', { imported: added + updated });
    res.json({ ok: true, added, updated, skipped });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/stock', (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Product name is required' });
    const sku = String(req.body.sku || '').trim().toUpperCase() || generateNextSku();
    const category = String(req.body.category || 'GENERAL').trim().toUpperCase() || 'GENERAL';
    const cost_price = parseFloat(req.body.cost_price) || 0;
    const sale_price = parseFloat(req.body.sale_price) || 0;
    const stock_qty = Math.max(0, parseInt(req.body.stock_qty, 10) || 0);
    const min_stock = Math.max(0, parseInt(req.body.min_stock, 10) || 3);
    const unit = String(req.body.unit || 'Adet').trim() || 'Adet';
    const notes = String(req.body.notes || '').trim();
    const image_data = sanitizeImageDataUrl(req.body.image_data);

    const dup = db.prepare('SELECT id FROM products WHERE UPPER(sku) = ?').get(sku);
    if (dup) return res.status(409).json({ error: `SKU "${sku}" already exists.` });

    // Ensure category exists in custom_options
    try {
      const maxOrder = db.prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM custom_options WHERE kind = 'product_category'").get().m;
      db.prepare("INSERT OR IGNORE INTO custom_options (kind, name, active, sort_order) VALUES ('product_category', ?, 1, ?)").run(category, maxOrder + 1);
    } catch (e) {}

    const info = db.prepare(`
      INSERT INTO products (sku, name, category, cost_price, sale_price, stock_qty, min_stock, unit, notes, image_data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sku, name, category, cost_price, sale_price, stock_qty, min_stock, unit, notes, image_data);

    const created = db.prepare(`SELECT ${STOCK_SELECT_COLS} FROM products WHERE id = ?`).get(info.lastInsertRowid);
    if (stock_qty > 0) {
      db.prepare(`
        INSERT INTO stock_movements (product_id, product_name, movement_type, qty_change, balance_after, ref_no, note)
        VALUES (?, ?, 'IN', ?, ?, ?, ?)
      `).run(created.id, created.name, stock_qty, stock_qty, sku, 'Initial stock');
    }

    broadcast('STOCK_UPDATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/stock/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    const name = String(req.body.name || existing.name).trim();
    const sku = String(req.body.sku || existing.sku).trim().toUpperCase();
    const category = String(req.body.category || existing.category).trim().toUpperCase();
    const cost_price = req.body.cost_price !== undefined ? (parseFloat(req.body.cost_price) || 0) : existing.cost_price;
    const sale_price = req.body.sale_price !== undefined ? (parseFloat(req.body.sale_price) || 0) : existing.sale_price;
    const stock_qty = req.body.stock_qty !== undefined ? Math.max(0, parseInt(req.body.stock_qty, 10) || 0) : existing.stock_qty;
    const min_stock = req.body.min_stock !== undefined ? Math.max(0, parseInt(req.body.min_stock, 10) || 0) : existing.min_stock;
    const unit = String(req.body.unit || existing.unit || 'Adet').trim();
    const notes = req.body.notes !== undefined ? String(req.body.notes).trim() : existing.notes;
    const image_data = req.body.image_data !== undefined ? sanitizeImageDataUrl(req.body.image_data) : (existing.image_data || '');

    const dup = db.prepare('SELECT id FROM products WHERE UPPER(sku) = ? AND id != ?').get(sku, id);
    if (dup) return res.status(409).json({ error: `SKU "${sku}" already exists.` });

    const diff = stock_qty - (parseInt(existing.stock_qty, 10) || 0);
    db.prepare(`
      UPDATE products
      SET sku = ?, name = ?, category = ?, cost_price = ?, sale_price = ?, stock_qty = ?, min_stock = ?, unit = ?, notes = ?, image_data = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(sku, name, category, cost_price, sale_price, stock_qty, min_stock, unit, notes, image_data, id);

    if (diff !== 0) {
      db.prepare(`
        INSERT INTO stock_movements (product_id, product_name, movement_type, qty_change, balance_after, ref_no, note)
        VALUES (?, ?, 'ADJUST', ?, ?, ?, ?)
      `).run(id, name, diff, stock_qty, sku, 'Manual edit');
    }

    const updated = db.prepare(`SELECT ${STOCK_SELECT_COLS} FROM products WHERE id = ?`).get(id);
    broadcast('STOCK_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Lazy-load product & sale-item images on demand
app.get('/api/stock/:id/image', (req, res) => {
  try {
    const row = db.prepare('SELECT id, image_data FROM products WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Product not found' });
    res.set('Cache-Control', 'private, max-age=120');
    res.json({ ok: true, id: row.id, has_image: Boolean(row.image_data), image_data: row.image_data || '' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stock/:id/image-raw', (req, res) => {
  try {
    const row = db.prepare('SELECT image_data FROM products WHERE id = ?').get(req.params.id);
    if (!row || !row.image_data) return res.status(404).end();
    const m = String(row.image_data).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!m) return res.status(404).end();
    res.set('Content-Type', m[1]);
    res.set('Cache-Control', 'private, max-age=300');
    res.send(Buffer.from(m[2], 'base64'));
  } catch (err) {
    res.status(500).end();
  }
});

app.get('/api/sale-items/:id/image', (req, res) => {
  try {
    const row = db.prepare('SELECT id, image_data FROM sale_items WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Sale item not found' });
    res.set('Cache-Control', 'private, max-age=120');
    res.json({ ok: true, id: row.id, has_image: Boolean(row.image_data), image_data: row.image_data || '' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.post('/api/stock/:id/adjust', (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    const delta = parseInt(req.body.delta, 10) || 0;
    const note = String(req.body.note || '').trim();
    const mType = delta >= 0 ? 'IN' : 'OUT';
    const nextQty = Math.max(0, (parseInt(existing.stock_qty, 10) || 0) + delta);

    db.prepare("UPDATE products SET stock_qty = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(nextQty, id);
    db.prepare(`
      INSERT INTO stock_movements (product_id, product_name, movement_type, qty_change, balance_after, ref_no, note)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, existing.name, mType, delta, nextQty, existing.sku || '', note || (delta >= 0 ? 'Stock in' : 'Stock out'));

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    broadcast('STOCK_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.get('/api/stock/:id/movements', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM stock_movements WHERE product_id = ? ORDER BY id DESC LIMIT 30').all(req.params.id);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/stock/:id', (req, res) => {
  try {
    const id = req.params.id;
    db.prepare('DELETE FROM stock_movements WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    broadcast('STOCK_UPDATED', { id, deleted: true });
    res.json({ success: true, id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ============================================================
// AUTO-UPDATE SYSTEM (GitHub Releases — Zero Data Loss)
// ============================================================
function getAppPackageMeta() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8');
    const pkg = JSON.parse(raw);
    return {
      version: String(pkg.version || '1.2.0').replace(/^v/i, ''),
      updateRepo: String(pkg.updateRepo || 'AliKarazeybek/aykarlite').trim()
    };
  } catch (e) {
    return { version: '1.2.0', updateRepo: 'AliKarazeybek/aykarlite' };
  }
}

function compareSemver(a, b) {
  const pa = String(a || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function httpsGetJson(url, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: {
        'User-Agent': 'AykarLite-Updater/1.2',
        'Accept': 'application/vnd.github+json'
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return httpsGetJson(res.headers.location, timeoutMs).then(resolve, reject);
      }
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Request timeout'));
    });
  });
}

function httpsFinalUrl(url, timeoutMs = 8000, redirectsLeft = 6) {
  return new Promise((resolve, reject) => {
    let parsed;
    try { parsed = new URL(url); } catch (err) { return reject(err); }
    const client = parsed.protocol === 'http:' ? http : https;
    const req = client.request(parsed, {
      method: 'HEAD',
      headers: { 'User-Agent': 'AykarLite-Updater/1.2' }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirectsLeft <= 0) return reject(new Error('Too many redirects'));
        const next = new URL(res.headers.location, parsed).href;
        return httpsFinalUrl(next, timeoutMs, redirectsLeft - 1).then(resolve, reject);
      }
      res.resume();
      if (res.statusCode && res.statusCode >= 400) return reject(new Error(`HTTP ${res.statusCode}`));
      resolve(parsed.href);
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Request timeout')));
    req.end();
  });
}

async function fetchLatestRelease(repo) {
  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
  try {
    return await httpsGetJson(apiUrl, 6000);
  } catch (err) {
    const finalUrl = await httpsFinalUrl(`https://github.com/${repo}/releases/latest`, 8000);
    const match = String(finalUrl).match(/\/releases\/tag\/(v?\d+(?:\.\d+)*)\/?$/i);
    if (!match) throw err;
    const tag = /^v/i.test(match[1]) ? match[1] : `v${match[1]}`;
    return {
      tag_name: tag,
      name: `AykarLite ${tag}`,
      body: '',
      html_url: finalUrl,
      published_at: null,
      assets: [{
        name: 'AykarLite_Update.zip',
        browser_download_url: `https://github.com/${repo}/releases/download/${tag}/AykarLite_Update.zip`
      }]
    };
  }
}

function httpsDownloadFile(url, destPath, redirectsLeft = 6) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('http://') ? http : https;
    const req = client.get(url, {
      headers: { 'User-Agent': 'AykarLite-Updater/1.2' }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirectsLeft <= 0) return reject(new Error('Too many redirects'));
        return httpsDownloadFile(res.headers.location, destPath, redirectsLeft - 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`Download failed with HTTP ${res.statusCode}`));
      }
      const file = fs.createWriteStream(destPath);
      res.pipe(file);
      file.on('finish', () => file.close(() => resolve(destPath)));
      file.on('error', (err) => {
        try { fs.unlinkSync(destPath); } catch (e) {}
        reject(err);
      });
    });
    req.on('error', reject);
    req.setTimeout(60000, () => {
      req.destroy(new Error('Download timeout'));
    });
  });
}

function copyUpdateFilesSafe(srcDir, destDir) {
  // Never clobber live store data or per-store branding artifacts.
  // Overwriting custom icons + keeping an old .brand_stamp caused other shops
  // (e.g. Furniture City) to wake up after update looking like default AykarLite.
  const skipNames = new Set([
    'aykarlite.db', 'aykarlite.db-wal', 'aykarlite.db-shm',
    'turco_store.db', 'turco_store.db-wal', 'turco_store.db-shm',
    'node_modules',
    'backups',
    'dist',
    '.brand_stamp',
    'app_icon_custom.ico',
    'app_icon_aykar.ico'
  ]);
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (skipNames.has(entry.name)) continue;
    if (entry.name.endsWith('.db') || entry.name.endsWith('.db-wal') || entry.name.endsWith('.db-shm') || entry.name.endsWith('.bak')) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      if (!fs.existsSync(destPath)) fs.mkdirSync(destPath, { recursive: true });
      copyUpdateFilesSafe(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/** After every version bump: restore THIS shop brand from DB (never leave AykarLite defaults). */
function syncInstalledAppVersionAndBrand(forceBrand) {
  const meta = getAppPackageMeta();
  const verRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('installed_app_version');
  const prev = String(verRow && verRow.value || '').trim();
  const cur = String(meta.version || '').trim();
  const versionChanged = !prev || prev !== cur;
  if (versionChanged) {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('installed_app_version', cur);
  }
  const deskAykar = process.env.USERPROFILE
    ? path.join(process.env.USERPROFILE, 'Desktop', 'AykarLite.lnk')
    : '';
  const nameRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
  const storeName = String(nameRow && nameRow.value || '').trim();
  const leftoverDefaultShortcut = !!(deskAykar && fs.existsSync(deskAykar) && storeName && !/^aykar\s*lite$/i.test(storeName));
  const mustForce = Boolean(forceBrand || versionChanged || leftoverDefaultShortcut);
  return brandService.applyInstalledBrandFromDb(db, mustForce ? { force: true } : undefined)
    .then((branded) => ({ branded, versionChanged, prev, cur, mustForce }));
}

function assertLocalDatabaseIntact(dbFile, beforeStat, backupPath) {
  if (!fs.existsSync(dbFile)) {
    if (backupPath && fs.existsSync(backupPath)) {
      fs.copyFileSync(backupPath, dbFile);
      console.error('[AutoUpdate] CRITICAL: DB missing after file copy — restored from pre-update backup.');
      return;
    }
    throw new Error('CRITICAL: local database missing after update. Aborted without destroying shop data backup.');
  }
  if (beforeStat && Number(beforeStat.size) > 0) {
    const after = fs.statSync(dbFile);
    if (Number(after.size) < Math.floor(Number(beforeStat.size) * 0.5)) {
      if (backupPath && fs.existsSync(backupPath)) {
        fs.copyFileSync(backupPath, dbFile);
        console.error('[AutoUpdate] CRITICAL: DB shrank after update — restored from pre-update backup.');
        return;
      }
      throw new Error('CRITICAL: local database looks damaged after update.');
    }
  }
}

let updateCheckCache = { ts: 0, data: null };
let updateInProgress = false;

app.get('/api/system/check-update', async (req, res) => {
  const meta = getAppPackageMeta();
  const force = req.query.force === '1' || req.query.force === 'true';
  if (!force && updateCheckCache.data && (Date.now() - updateCheckCache.ts) < 10 * 60 * 1000) {
    return res.json(updateCheckCache.data);
  }
  try {
    const release = await fetchLatestRelease(meta.updateRepo);
    const latestVersion = String(release.tag_name || release.name || '').replace(/^v/i, '').trim();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const updateAsset =
      assets.find(a => /update\.zip$/i.test(a.name)) ||
      assets.find(a => /setup.*\.zip$/i.test(a.name)) ||
      assets.find(a => /\.zip$/i.test(a.name));
    const updateAvailable = Boolean(latestVersion && compareSemver(latestVersion, meta.version) > 0 && updateAsset);

    const payload = {
      currentVersion: meta.version,
      latestVersion: latestVersion || meta.version,
      updateAvailable,
      releaseName: release.name || `v${latestVersion}`,
      releaseNotes: String(release.body || '').trim(),
      publishedAt: release.published_at || null,
      downloadUrl: updateAsset ? updateAsset.browser_download_url : null,
      assetName: updateAsset ? updateAsset.name : null,
      releaseUrl: release.html_url || `https://github.com/${meta.updateRepo}/releases`,
      repo: meta.updateRepo,
      offline: false,
      checkedAt: new Date().toISOString()
    };
    updateCheckCache = { ts: Date.now(), data: payload };
    res.json(payload);
  } catch (err) {
    res.json({
      currentVersion: meta.version,
      latestVersion: meta.version,
      updateAvailable: false,
      offline: true,
      error: err.message,
      repo: meta.updateRepo,
      checkedAt: new Date().toISOString()
    });
  }
});

app.post('/api/system/apply-update', async (req, res) => {
  if (updateInProgress) {
    return res.status(409).json({ ok: false, error: 'Update already in progress' });
  }
  updateInProgress = true;
  const meta = getAppPackageMeta();
  const tmpBase = path.join(os.tmpdir(), `aykarlite_update_${Date.now()}`);
  const zipFile = path.join(tmpBase, 'update.zip');
  const extractDir = path.join(tmpBase, 'extracted');

  try {
    // 1. Always fetch fresh release metadata from our configured GitHub repo (never trust arbitrary URLs)
    const release = await fetchLatestRelease(meta.updateRepo);
    const latestVersion = String(release.tag_name || release.name || '').replace(/^v/i, '').trim();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const updateAsset =
      assets.find(a => /update\.zip$/i.test(a.name)) ||
      assets.find(a => /setup.*\.zip$/i.test(a.name)) ||
      assets.find(a => /\.zip$/i.test(a.name));

    if (!updateAsset || !updateAsset.browser_download_url) {
      throw new Error('No update ZIP asset found in latest release.');
    }

    // 2. Safety backup of local SQLite database BEFORE updating any files
    try { runAutoBackup(true); } catch (e) {}
    const dbFile = db.dbFilePath || path.join(__dirname, 'aykarlite.db');
    let dbBeforeStat = null;
    let safeBak = '';
    if (fs.existsSync(dbFile)) {
      try { db.exec('PRAGMA wal_checkpoint(TRUNCATE);'); } catch (_) {}
      dbBeforeStat = fs.statSync(dbFile);
      safeBak = path.join(__dirname, `aykarlite.pre_update_v${meta.version}.bak`);
      fs.copyFileSync(dbFile, safeBak);
    } else {
      throw new Error('Local database not found — refusing to update (protecting shop from empty install).');
    }

    // 3. Download and extract update ZIP
    fs.mkdirSync(extractDir, { recursive: true });
    await httpsDownloadFile(updateAsset.browser_download_url, zipFile);
    const escZip = zipFile.replace(/'/g, "''");
    const escExt = extractDir.replace(/'/g, "''");
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [System.IO.Compression.ZipFile]::OpenRead('${escZip}'); try { foreach ($e in $z.Entries) { $rel = $e.FullName -replace '/', '\\'; if (-not $rel -or $rel.EndsWith('\\')) { continue }; $dest = Join-Path '${escExt}' $rel; $dir = Split-Path -Parent $dest; if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }; [System.IO.Compression.ZipFileExtensions]::ExtractToFile($e, $dest, $true) } } finally { $z.Dispose() }`
    ], { stdio: 'ignore', timeout: 60000 });

    // Support both flat update ZIP (server.js at root) and full setup ZIP (app/server.js)
    const sourceAppDir = fs.existsSync(path.join(extractDir, 'app', 'server.js'))
      ? path.join(extractDir, 'app')
      : extractDir;

    if (!fs.existsSync(path.join(sourceAppDir, 'server.js'))) {
      throw new Error('Invalid update package: server.js not found.');
    }
    // Belt-and-suspenders: never allow a packaged DB to sit in the extract tree as a footgun
    for (const dangerous of ['aykarlite.db', 'turco_store.db']) {
      const p = path.join(sourceAppDir, dangerous);
      if (fs.existsSync(p)) {
        try { fs.unlinkSync(p); } catch (_) {}
      }
    }

    // 4. Copy application files safely (never touches DB / custom brand icons)
    copyUpdateFilesSafe(sourceAppDir, __dirname);
    assertLocalDatabaseIntact(dbFile, dbBeforeStat, safeBak);

    // 5. Always restore THIS shop brand from DB after code update
    try {
      const stampPath = path.join(__dirname, '.brand_stamp');
      if (fs.existsSync(stampPath)) fs.unlinkSync(stampPath);
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('installed_app_version', String(latestVersion || meta.version));
      await brandService.applyInstalledBrandFromDb(db, { force: true });
    } catch (brandErr) {
      console.warn('[AutoUpdate] Brand re-apply after update failed:', brandErr && brandErr.message ? brandErr.message : brandErr);
    }

    // Cleanup temp folder
    try { fs.rmSync(tmpBase, { recursive: true, force: true }); } catch (e) {}

    updateCheckCache = { ts: 0, data: null };
    broadcast('APP_UPDATING', { version: latestVersion });
    res.json({ ok: true, version: latestVersion, message: 'Update installed. Restarting server...' });

    // 5. Gracefully release port and spawn updated server.js
    setTimeout(() => {
      try {
        const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
          cwd: __dirname,
          detached: true,
          stdio: 'ignore',
          windowsHide: true
        });
        child.unref();
      } catch (e) {
        console.error('Failed to spawn updated server:', e);
      }
      try { server.close(() => process.exit(0)); } catch (e) { process.exit(0); }
      setTimeout(() => process.exit(0), 1000);
    }, 500);
  } catch (err) {
    updateInProgress = false;
    try { fs.rmSync(tmpBase, { recursive: true, force: true }); } catch (e) {}
    console.error('[AutoUpdate] Error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ============================================================
// OPERATIONS -> DELIVERY & BALANCE (Carry-Over + Follow-up Messages)
// ============================================================
function parseDmyDate(str) {
  const parts = String(str || '').trim().split(/[./-]/);
  if (parts.length !== 3) return null;
  let d = parseInt(parts[0], 10);
  let m = parseInt(parts[1], 10) - 1;
  let y = parseInt(parts[2], 10);
  if (parts[0].length === 4) {
    y = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10) - 1;
    d = parseInt(parts[2], 10);
  }
  if (!y || isNaN(m) || isNaN(d)) return null;
  const maxDay = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d, maxDay));
}

function formatDmyDate(dt) {
  if (!dt || isNaN(dt.getTime())) return '-';
  return `${String(dt.getDate()).padStart(2, '0')}.${String(dt.getMonth() + 1).padStart(2, '0')}.${dt.getFullYear()}`;
}

function buildDeliveryBalanceRows() {
  const sales = db.prepare(`
    SELECT * FROM sales
    ORDER BY (substr(date, 7, 4) || substr(date, 4, 2) || substr(date, 1, 2)) ASC, id ASC
  `).all();

  const deliveredSet = new Set();
  try {
    db.prepare(`
      SELECT receipt_no, status FROM deliveries
      WHERE receipt_no IS NOT NULL AND TRIM(receipt_no) != ''
    `).all().forEach(d => {
      const st = String(d.status || '').toUpperCase();
      if ((st.includes('DELIVER') || st.includes('GİTTİ') || st.includes('GITTI') || st.includes('TESLİM') || st.includes('TESLIM'))
          && !st.includes('PARTIAL') && !st.includes('PARÇA')) {
        deliveredSet.add(String(d.receipt_no).trim().toUpperCase());
      }
    });
  } catch (_) {}

  let allFollowups = [];
  try {
    allFollowups = db.prepare('SELECT * FROM sale_followups ORDER BY id ASC').all();
  } catch (_) {}
  const followupsBySale = new Map();
  allFollowups.forEach(f => {
    const key = String(f.receipt_no || '').trim().toUpperCase();
    if (!followupsBySale.has(key)) followupsBySale.set(key, []);
    followupsBySale.get(key).push(f);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const rows = [];
  sales.forEach(s => {
    const recKey = String(s.receipt_no || '').trim().toUpperCase();
    const stUp = String(s.status || '').trim().toUpperCase();
    const isCancelled = Number(s.is_cancelled) === 1 || ['CANCELLED', 'İPTAL', 'IPTAL'].includes(stUp);
    const isSaleDelivered = ['DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ'].includes(stUp) || deliveredSet.has(recKey);
    const bal = parseFloat(s.balance) || 0;
    if (!isCancelled && isSaleDelivered && bal <= 0) return;

    let delivDateStr = (s.promised_delivery_date || '').trim();
    let delivDt = parseDmyDate(delivDateStr);
    if (!delivDt) {
      const orderDt = parseDmyDate(s.date);
      if (orderDt) {
        delivDt = new Date(orderDt.getTime() + 30 * 24 * 60 * 60 * 1000);
        delivDateStr = formatDmyDate(delivDt);
      } else {
        delivDateStr = '-';
      }
    }
    const dayBalance = delivDt ? Math.ceil((delivDt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : 0;
    const fList = followupsBySale.get(recKey) || [];
    const byType = (t) => fList.filter(f => f.msg_type === t);

    const itemLocRows = db.prepare("SELECT DISTINCT TRIM(location) AS loc FROM sale_items WHERE sale_id = ? AND TRIM(COALESCE(location, '')) != ''").all(s.id);
    const itemLocations = itemLocRows.map(x => String(x.loc || '').trim().toUpperCase()).filter(Boolean);

    rows.push({
      id: s.id,
      receipt_no: s.receipt_no,
      date: s.date,
      customer_name: s.customer_name || '',
      phone: s.phone || '',
      sales_staff: s.sales_staff || '',
      total_amount: parseFloat(s.total_amount) || 0,
      paid_amount: parseFloat(s.paid_amount) || 0,
      balance: bal,
      status: s.status || '',
      item_locations: itemLocations,
      is_delivered: isSaleDelivered,
      is_cancelled: isCancelled,
      delivery_date: delivDateStr,
      promised_delivery_date: s.promised_delivery_date || '',
      day_balance: dayBalance,
      items: s.items || '',
      agreement_note: s.agreement_note || '',
      followups: fList,
      delivery_msgs: byType('DELIVERY'),
      balance_msgs: byType('BALANCE'),
      storage_msgs: byType('STORAGE'),
      cancel_msgs: byType('CANCEL'),
      promo_msgs: byType('PROMO'),
      notes_msgs: byType('NOTE')
    });
  });

  return rows;
}

app.get('/api/delivery-balance', (req, res) => {
  try {
    res.json(buildDeliveryBalanceRows());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sale-followups', (req, res) => {
  try {
    const { sale_id, receipt_no, msg_type, sent_date, note, staff } = req.body;
    const rec = String(receipt_no || '').trim().toUpperCase();
    const saleIdNum = parseInt(sale_id, 10) || 0;
    if (!rec && !saleIdNum) return res.status(400).json({ error: 'Sale ID or receipt_no required' });
    const type = String(msg_type || 'NOTE').toUpperCase();
    const dateStr = (sent_date || '').trim() || getTodayStr();
    const info = db.prepare(`
      INSERT INTO sale_followups (sale_id, receipt_no, msg_type, sent_date, note, staff)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(saleIdNum, rec, type, dateStr, String(note || '').trim(), String(staff || '').trim());
    const created = db.prepare('SELECT * FROM sale_followups WHERE id = ?').get(info.lastInsertRowid);
    broadcast('SALE_UPDATED', { id: saleIdNum });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/sale-followups/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM sale_followups WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Follow-up not found' });
    const msg_type = String((req.body && req.body.msg_type) || existing.msg_type || 'NOTE').toUpperCase();
    const sent_date = String((req.body && req.body.sent_date) || existing.sent_date || '').trim() || getTodayStr();
    const note = String((req.body && req.body.note) != null ? req.body.note : existing.note || '').trim();
    const staff = String((req.body && req.body.staff) != null ? req.body.staff : existing.staff || '').trim();
    if (!note) return res.status(400).json({ error: 'Note cannot be empty' });
    db.prepare(`
      UPDATE sale_followups
      SET msg_type = ?, sent_date = ?, note = ?, staff = ?
      WHERE id = ?
    `).run(msg_type, sent_date, note, staff, id);
    const updated = db.prepare('SELECT * FROM sale_followups WHERE id = ?').get(id);
    broadcast('SALE_UPDATED', { id: existing.sale_id });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/sale-followups/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    db.prepare('DELETE FROM sale_followups WHERE id = ?').run(id);
    broadcast('SALE_UPDATED', {});
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/sales/:id/delivery-tracking', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { promised_delivery_date, agreement_note } = req.body;
    db.prepare(`
      UPDATE sales SET
        promised_delivery_date = COALESCE(?, promised_delivery_date),
        agreement_note = COALESCE(?, agreement_note)
      WHERE id = ?
    `).run(promised_delivery_date !== undefined ? String(promised_delivery_date).trim() : null,
           agreement_note !== undefined ? String(agreement_note).trim() : null, id);
    const updated = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
    broadcast('SALE_UPDATED', updated || { id });
    res.json(updated || { success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/sales/:id/cancel-toggle', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
    if (!sale) return res.status(404).json({ error: 'Sale not found' });
    const cancel = !!(req.body && req.body.cancel);
    if (cancel) {
      const prev = sale.status && !['CANCELLED', 'İPTAL', 'IPTAL'].includes(String(sale.status).toUpperCase())
        ? sale.status
        : (sale.prev_status || 'PENDING');
      db.prepare(`UPDATE sales SET is_cancelled = 1, prev_status = ?, status = 'CANCELLED' WHERE id = ?`).run(prev, id);
    } else {
      const restoredStatus = sale.prev_status || 'PENDING';
      db.prepare(`UPDATE sales SET is_cancelled = 0, status = ? WHERE id = ?`).run(restoredStatus, id);
    }
    const updated = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
    try {
      const resRec = warehouseFormService.syncSaleToReservation(db, updated);
      if (resRec) broadcast('RESERVATIONS_UPDATED', { id: resRec.id, sale_id: updated.id });
      const prodRec = warehouseFormService.syncSaleToProduction(db, updated);
      if (prodRec) broadcast('PRODUCTION_UPDATED', { id: prodRec.id, sale_id: updated.id });
    } catch (_) {}
    try {
      const fuSync = syncSaleToCustomerFollowup(attachSaleLineItems(updated));
      if (fuSync) broadcast('CUSTOMER_FOLLOWUP_UPDATED', fuSync.row || { sale_id: updated.id, action: fuSync.action });
    } catch (_) {}
    broadcast('SALE_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.get('/api/delivery-balance/excel', async (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const rows = buildDeliveryBalanceRows();
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeRow ? storeRow.value : 'AykarLite';

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Delivery & Balance', { pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1 } });

    ws.mergeCells('A1:T1');
    const titleCell = ws.getCell('A1');
    titleCell.value = isTr ? `${storeName} — TESLİMAT & BAKİYE TAKİP LİSTESİ (DELIVERY & BALANCE)` : `${storeName} — DELIVERY & BALANCE TRACKING`;
    titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 26;

    const headers = [
      'S/N', 'RECEIPT NO', 'DATE', 'NAME', 'PHONE', 'STAFF',
      'TOTAL', 'PAYMENT', 'BALANCE', 'STATU', 'DELIVERY DATE', 'DAY BALANCE',
      'ITEMS', 'DELIVERY MESSAGE', 'BALANCE MESSAGE', 'STORAGE FEE MESSAGE',
      'ITEM CANCELLATION MESSAGE', 'PROMO CALL/MSG', 'DESCRIPTION', 'AGREEMENTS'
    ];
    const hdrRow = ws.addRow(headers);
    hdrRow.height = 22;
    hdrRow.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    });

    const cleanItems = (s) => String(s || '').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
    const joinDates = (arr) => arr.map(x => x.sent_date).join('\n');
    const joinNotes = (arr) => arr.map(x => {
      const n = String(x.note || x.msg_type || '').trim();
      return /^\d{1,2}[./-]\d{1,2}(?:[./-]\s*\d{2,4})?/.test(n) ? n : `${x.sent_date}: ${n}`;
    }).join('\n');

    rows.forEach((r, idx) => {
      const row = ws.addRow([
        idx + 1, r.receipt_no, r.date, r.customer_name, r.phone, r.sales_staff,
        r.total_amount, r.paid_amount, r.balance, r.status, r.delivery_date, r.day_balance,
        cleanItems(r.items), joinDates(r.delivery_msgs), joinDates(r.balance_msgs), joinDates(r.storage_msgs),
        joinDates(r.cancel_msgs), joinDates(r.promo_msgs), joinNotes(r.notes_msgs), r.agreement_note || ''
      ]);
      [7, 8, 9].forEach(c => { row.getCell(c).numFmt = '#,##0'; });
      row.eachCell(cell => { cell.alignment = { vertical: 'top', wrapText: true }; });
    });

    ws.columns.forEach((col, i) => { col.width = [5, 11, 12, 22, 14, 12, 14, 14, 14, 15, 13, 11, 32, 16, 16, 16, 16, 16, 38, 22][i] || 15; });

    const buf = await wb.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, buildExportFileName([
      'AykarLite',
      'Delivery Balance',
      formatExportDate(new Date().toISOString().slice(0, 10))
    ], 'xlsx'));
    res.send(Buffer.from(buf));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/delivery-balance/print-html', (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const autoPrint = req.query.autoprint !== '0';
    const rows = buildDeliveryBalanceRows();
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = storeRow ? storeRow.value : 'AykarLite';
    const esc = (v) => String(v || '-').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const fmtN = (n) => '₦ ' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const totalAmt = rows.reduce((s, r) => s + r.total_amount, 0);
    const totalPaid = rows.reduce((s, r) => s + r.paid_amount, 0);
    const totalBal = rows.reduce((s, r) => s + r.balance, 0);

    const bodyRows = rows.map((r, i) => {
      const cleanItems = String(r.items || '-').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
      const msgs = [
        r.delivery_msgs.length ? `D:${r.delivery_msgs.slice(-1)[0].sent_date}` : '',
        r.balance_msgs.length ? `B:${r.balance_msgs.slice(-1)[0].sent_date}` : '',
        r.storage_msgs.length ? `S:${r.storage_msgs.slice(-1)[0].sent_date}` : '',
        r.cancel_msgs.length ? `C:${r.cancel_msgs.slice(-1)[0].sent_date}` : ''
      ].filter(Boolean).join('<br>');
      return `<tr>
        <td style="text-align:center;">${i + 1}</td>
        <td><strong>${esc(r.receipt_no)}</strong><div style="font-size:9px;color:#64748b;">${esc(r.date)}</div></td>
        <td><strong>${esc(r.customer_name)}</strong><div style="font-size:9px;color:#64748b;">${esc(r.phone)}</div></td>
        <td style="font-size:9.5px;">${esc(cleanItems)}</td>
        <td style="text-align:right;">${fmtN(r.total_amount)}</td>
        <td style="text-align:right;color:#15803d;">${fmtN(r.paid_amount)}</td>
        <td style="text-align:right;font-weight:800;color:${r.balance > 0 ? '#dc2626' : '#15803d'};">${fmtN(r.balance)}</td>
        <td style="text-align:center;">${esc(r.status)}</td>
        <td style="text-align:center;">${esc(r.delivery_date)}<div style="font-weight:800;color:${r.day_balance < 0 ? '#dc2626' : '#059669'};">${r.day_balance}d</div></td>
        <td style="font-size:9px;">${msgs || '-'}</td>
      </tr>`;
    }).join('');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Delivery & Balance</title>
    <style>@page{size:A4 landscape;margin:8mm;}body{font-family:'Segoe UI',Arial,sans-serif;font-size:10.5px;color:#0f172a;}
    h1{font-size:15px;margin-bottom:4px;} .sub{font-size:11px;color:#475569;margin-bottom:10px;}
    table{width:100%;border-collapse:collapse;} th{background:#0f172a;color:#fff;padding:6px 5px;font-size:9.5px;text-align:left;}
    td{border-bottom:1px solid #e2e8f0;padding:5px;vertical-align:top;} tr:nth-child(even){background:#f8fafc;}
    </style></head><body>
    <h1>${esc(storeName)} — ${isTr ? 'TESLİMAT & BAKİYE TAKİP RAPORU' : 'DELIVERY & BALANCE TRACKING REPORT'}</h1>
    <div class="sub">${isTr ? 'Toplam Kayıt:' : 'Total Records:'} <b>${rows.length}</b> &nbsp;|&nbsp; ${isTr ? 'Toplam:' : 'Total:'} <b>${fmtN(totalAmt)}</b> &nbsp;|&nbsp; ${isTr ? 'Ödenen:' : 'Paid:'} <b>${fmtN(totalPaid)}</b> &nbsp;|&nbsp; ${isTr ? 'Kalan Bakiye:' : 'Balance:'} <b style="color:#dc2626;">${fmtN(totalBal)}</b></div>
    <table><thead><tr><th>#</th><th>Receipt</th><th>Customer</th><th>Items</th><th style="text-align:right;">Total</th><th style="text-align:right;">Paid</th><th style="text-align:right;">Balance</th><th style="text-align:center;">Status</th><th style="text-align:center;">Deliv / Days</th><th>Messages</th></tr></thead>
    <tbody>${bodyRows}</tbody></table>
    ${autoPrint ? '<script>window.onload=function(){setTimeout(function(){window.print();},250);}</script>' : ''}
    </body></html>`);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// =========================================================================
// WAREHOUSE CHECK LIST (NO-PRICE PENDING ITEMS FOR ANY STORE / LOCATION)
// =========================================================================
function extractLocationTokens(statusStr, itemLocations) {
  const set = new Set();
  const pushFrom = (raw) => {
    const s = String(raw || '').trim();
    if (!s || warehouseFormService.isServiceFeeLocation(s)) return;
    s.split(/[\/,&|+]+/)
      .map(t => t.trim().toUpperCase())
      .filter(t => t && !warehouseFormService.isServiceFeeLocation(t))
      .forEach(t => set.add(t));
  };
  pushFrom(statusStr);
  (itemLocations || []).forEach(pushFrom);
  return Array.from(set);
}

function buildWarehouseCheckRows(locationFilter, searchFilter) {
  const locUp = String(locationFilter || 'ALL').trim().toUpperCase();
  const q = String(searchFilter || '').trim().toLowerCase();
  const baseRows = buildDeliveryBalanceRows().filter(r => !r.is_cancelled && !r.is_delivered);

  const allDelivs = db.prepare('SELECT receipt_no, delivery_date, feedback, status FROM deliveries ORDER BY id DESC').all();
  const delivByRec = new Map();
  for (const d of allDelivs) {
    const key = String(d.receipt_no || '').trim().toUpperCase();
    if (key && !delivByRec.has(key)) delivByRec.set(key, d);
  }

  const out = [];
  for (const r of baseRows) {
    const tokens = extractLocationTokens(r.status, r.item_locations);
    if (locUp && locUp !== 'ALL') {
      const matched = tokens.some(t => t === locUp || t.includes(locUp)) ||
        String(r.status || '').toUpperCase().includes(locUp);
      if (!matched) continue;
    }

    // Build clean NO-PRICE items list (from sale_items if present, else sales.items stripped of @price)
    const siRows = db.prepare('SELECT name, qty, location FROM sale_items WHERE sale_id = ? ORDER BY sort_order ASC, id ASC')
      .all(r.id)
      .filter(it => !warehouseFormService.isNonPhysicalChargeLine(it.name, it.location));
    let itemsText = '';
    if (siRows.length > 0) {
      itemsText = siRows.map(it => {
        const nm = String(it.name || '').trim();
        const qt = Number(it.qty) || 1;
        return qt > 1 ? `${qt}x ${nm}` : nm;
      }).filter(Boolean).join(', ');
    } else {
      itemsText = String(r.items || '')
        .replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    const recKey = String(r.receipt_no || '').trim().toUpperCase();
    const deliv = delivByRec.get(recKey);
    const delivDate = (r.promised_delivery_date || '').trim() || (deliv && String(deliv.delivery_date || '').trim()) || '';
    const extraNote = (deliv && String(deliv.feedback || '').trim()) || (r.agreement_note || '').trim() || '';

    // Combine items + optional partial delivery note (strictly NO prices)
    let balanceItemsText = itemsText;
    if (extraNote && !itemsText.toLowerCase().includes(extraNote.toLowerCase())) {
      balanceItemsText = balanceItemsText ? `${balanceItemsText} — ${extraNote}` : extraNote;
    }

    const stateDisplay = locUp && locUp !== 'ALL' && tokens.includes(locUp)
      ? locUp
      : (String(r.status || '').trim() || (r.item_locations && r.item_locations.join('/')) || '');

    if (q) {
      const hay = `${r.receipt_no} ${r.customer_name} ${r.phone} ${balanceItemsText} ${stateDisplay}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    out.push({
      receipt_no: r.receipt_no || '',
      date: r.date || '',
      customer_name: r.customer_name || '',
      phone: r.phone || '',
      state: stateDisplay,
      delivery_date: delivDate,
      items_text: balanceItemsText
    });
  }
  return out;
}

function formatWarehouseItemsHtml(text, escFn) {
  const raw = String(text || '');
  // Highlight partial delivery segments: DELIVERED in green, NOT YET DELIVERED / PENDING in red
  if (/DELIVERED\s+ON|NOT\s+YET\s+DELIVERED/i.test(raw)) {
    return raw.split(/\s*\/\s*/).map(seg => {
      const s = seg.trim();
      if (!s) return '';
      if (/NOT\s+YET\s+DELIVERED|PENDING/i.test(s)) {
        return `<span style="color:#dc2626;font-weight:700;">${escFn(s)}</span>`;
      }
      if (/DELIVERED/i.test(s)) {
        return `<span style="color:#059669;font-weight:700;">${escFn(s)}</span>`;
      }
      return escFn(s);
    }).filter(Boolean).join(' / ');
  }
  return escFn(raw);
}

function buildWarehouseCheckHtml(rows, storeName, locationLabel, lang) {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const isTr = lang === 'tr';
  const todayStr = new Date().toLocaleDateString('tr-TR');
  const locTitle = locationLabel && locationLabel !== 'ALL' ? `${locationLabel} ` : '';
  const docTitle = isTr
    ? `${storeName} — ${locTitle}DEPO ÜRÜN KONTROL LİSTESİ`
    : `${storeName} — ${locTitle}WAREHOUSE STOCK CHECK LIST`;

  const bodyRows = rows.length === 0
    ? `<tr><td colspan="8" style="text-align:center;padding:18px;color:#64748b;">${isTr ? 'Bekleyen ürün bulunamadı.' : 'No pending warehouse items found.'}</td></tr>`
    : rows.map((r, i) => {
      const stUp = String(r.state || '').toUpperCase();
      const isHighlightState = /PRE-?ORDER|PRODUCTION/i.test(stUp);
      const stateBg = isHighlightState ? 'background:#ffff00;font-weight:700;' : '';
      return `<tr>
        <td style="text-align:center;font-weight:700;">${i + 1}</td>
        <td style="font-weight:700;white-space:nowrap;">${esc(r.receipt_no)}</td>
        <td style="white-space:nowrap;">${esc(r.date)}</td>
        <td style="font-weight:600;">${esc(r.customer_name)}</td>
        <td style="white-space:nowrap;">${esc(r.phone)}</td>
        <td style="text-align:center;${stateBg}">${esc(r.state)}</td>
        <td style="text-align:center;white-space:nowrap;">${esc(r.delivery_date)}</td>
        <td style="line-height:1.35;">${formatWarehouseItemsHtml(r.items_text, esc)}</td>
      </tr>`;
    }).join('');

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(docTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 7mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Times New Roman', Georgia, Arial, sans-serif; font-size: 10.5px; color: #111827; margin: 0; }
    .hdr { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 2px solid #b48400; }
    .hdr h1 { font-size: 14px; margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #111827; letter-spacing: 0.3px; }
    .hdr .meta { font-size: 10px; font-family: 'Segoe UI', Arial, sans-serif; color: #475569; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th { background: #b48400; color: #111827; font-family: 'Segoe UI', Arial, sans-serif; font-size: 9px; font-weight: 800; text-transform: uppercase; border: 1px solid #374151; padding: 6px 5px; text-align: center; }
    td { border: 1px solid #4b5563; padding: 5px 6px; vertical-align: middle; word-wrap: break-word; overflow-wrap: break-word; }
    tr { page-break-inside: avoid; }
  </style></head><body>
  <div class="hdr">
    <h1>${esc(docTitle)}</h1>
    <div class="meta">${isTr ? 'Tarih' : 'Date'}: ${esc(todayStr)} &nbsp;|&nbsp; ${isTr ? 'Toplam Sipariş' : 'Total Orders'}: ${rows.length}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width: 4%;">S/N</th>
        <th style="width: 8%;">RECEIPT NO</th>
        <th style="width: 8.5%;">DATE</th>
        <th style="width: 17%;">NAME</th>
        <th style="width: 10%;">PHONE</th>
        <th style="width: 9%;">STATE</th>
        <th style="width: 9.5%;">DELIVERY DATE</th>
        <th style="width: 34%;">DELIVERY DAY BALANCE</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>
  </body></html>`;
}

function getStoreNameSafe() {
  try {
    const r = db.prepare("SELECT value FROM settings WHERE key IN ('store_name', 'name') ORDER BY CASE WHEN key = 'store_name' THEN 0 ELSE 1 END LIMIT 1").get();
    return String((r && r.value) || 'Showroom').trim() || 'Showroom';
  } catch (_) {
    return 'Showroom';
  }
}

app.get('/api/warehouse-check/pdf', (req, res) => {
  try {
    const location = String(req.query.location || 'ALL').trim().toUpperCase();
    const search = String(req.query.search || '').trim();
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const rows = buildWarehouseCheckRows(location, search);
    const storeName = getStoreNameSafe().toUpperCase();
    const html = buildWarehouseCheckHtml(rows, storeName, location, lang);
    const safeStore = getStoreNameSafe().replace(/[^a-zA-Z0-9_-]+/g, '_');
    const safeLoc = location && location !== 'ALL' ? `_${location.replace(/[^a-zA-Z0-9_-]+/g, '_')}` : '';
    const stamp = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
    const fileName = `${safeStore}${safeLoc}_Warehouse_Check_${stamp}.pdf`;
    const { pdfPath } = pdfClipboardService.renderHtmlToPdfFile(html, fileName);
    res.download(pdfPath, fileName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/warehouse-check/copy-pdf', (req, res) => {
  try {
    const b = req.body || {};
    const location = String(b.location || req.query.location || 'ALL').trim().toUpperCase();
    const search = String(b.search || req.query.search || '').trim();
    const lang = (b.lang || req.query.lang) === 'tr' ? 'tr' : 'en';
    const rows = buildWarehouseCheckRows(location, search);
    const storeName = getStoreNameSafe().toUpperCase();
    const html = buildWarehouseCheckHtml(rows, storeName, location, lang);
    const safeStore = getStoreNameSafe().replace(/[^a-zA-Z0-9_-]+/g, '_');
    const safeLoc = location && location !== 'ALL' ? `_${location.replace(/[^a-zA-Z0-9_-]+/g, '_')}` : '';
    const stamp = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
    const targetName = `${safeStore}${safeLoc}_Warehouse_Check_${stamp}.pdf`;
    const { pdfPath, fileName } = pdfClipboardService.renderHtmlToPdfFile(html, targetName);
    const copiedToClipboard = isLocalClientReq(req) ? pdfClipboardService.copyFileToWindowsClipboard(pdfPath) : false;
    res.json({
      success: true,
      fileName,
      copiedToClipboard,
      downloadUrl: `/api/warehouse-check/pdf?location=${encodeURIComponent(location)}&search=${encodeURIComponent(search)}&lang=${lang}`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/warehouse-check/excel', async (req, res) => {
  try {
    const location = String(req.query.location || 'ALL').trim().toUpperCase();
    const search = String(req.query.search || '').trim();
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const rows = buildWarehouseCheckRows(location, search);
    const storeName = getStoreNameSafe().toUpperCase();
    const locTitle = location && location !== 'ALL' ? `${location} ` : '';

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Warehouse Check', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    ws.columns = [
      { key: 'sn', width: 6 },
      { key: 'receipt', width: 13 },
      { key: 'date', width: 13 },
      { key: 'name', width: 26 },
      { key: 'phone', width: 15 },
      { key: 'state', width: 15 },
      { key: 'deliv', width: 14 },
      { key: 'items', width: 52 }
    ];

    ws.mergeCells('A1:H1');
    const titleCell = ws.getCell('A1');
    titleCell.value = `${storeName} — ${locTitle}${lang === 'tr' ? 'DEPO ÜRÜN KONTROL LİSTESİ' : 'WAREHOUSE STOCK CHECK LIST'} (${new Date().toLocaleDateString('tr-TR')})`;
    titleCell.font = { bold: true, size: 12, color: { argb: 'FF111827' } };
    titleCell.alignment = { horizontal: 'left', vertical: 'middle' };
    ws.getRow(1).height = 24;

    const hdrRow = ws.addRow(['S/N', 'RECEIPT NO', 'DATE', 'NAME', 'PHONE', 'STATE', 'DELIVERY DATE', 'DELIVERY DAY BALANCE']);
    hdrRow.height = 22;
    hdrRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB48400' } };
      cell.font = { bold: true, size: 10, color: { argb: 'FF111827' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
    });

    rows.forEach((r, idx) => {
      const row = ws.addRow([idx + 1, r.receipt_no, r.date, r.customer_name, r.phone, r.state, r.delivery_date, r.items_text]);
      row.eachCell((cell, colNum) => {
        cell.font = { size: 10, name: 'Times New Roman', bold: colNum === 1 || colNum === 2 };
        cell.alignment = {
          horizontal: (colNum === 1 || colNum === 6 || colNum === 7) ? 'center' : 'left',
          vertical: 'middle',
          wrapText: true
        };
        cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
        if (colNum === 6 && /PRE-?ORDER|PRODUCTION/i.test(String(r.state || ''))) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
          cell.font = { size: 10, name: 'Times New Roman', bold: true };
        }
      });
    });

    const safeStore = getStoreNameSafe().replace(/[^a-zA-Z0-9_-]+/g, '_');
    const safeLoc = location && location !== 'ALL' ? `_${location.replace(/[^a-zA-Z0-9_-]+/g, '_')}` : '';
    const stamp = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${safeStore}${safeLoc}_Warehouse_Check_${stamp}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// =========================================================================
// PR & CUSTOMER OUTREACH ENDPOINTS
// =========================================================================
app.get('/api/pr', (req, res) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || 'ALL').toUpperCase();
    let rows = db.prepare('SELECT * FROM pr_logs ORDER BY id ASC').all();
    if (status && status !== 'ALL') {
      rows = rows.filter(r => String(r.status || 'PENDING').toUpperCase() === status);
    }
    if (search) {
      rows = rows.filter(r =>
        String(r.client_name || '').toLowerCase().includes(search) ||
        String(r.phone || '').toLowerCase().includes(search) ||
        String(r.staff_note || '').toLowerCase().includes(search) ||
        String(r.customer_feedback || '').toLowerCase().includes(search) ||
        String(r.staff_name || '').toLowerCase().includes(search)
      );
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/pr', (req, res) => {
  try {
    const b = req.body || {};
    const clientName = String(b.client_name || '').trim();
    if (!clientName) return res.status(400).json({ error: 'Client name is required' });
    const hasContact = !!(String(b.calling_date || '').trim() || String(b.whatsapp_date || '').trim() || String(b.voice_date || '').trim());
    const hasVisit = !!String(b.visit_info || '').trim();
    const autoStatus = b.status || (hasVisit ? 'VISITED' : (hasContact ? 'CONTACTED' : 'PENDING'));
    const info = db.prepare(`
      INSERT INTO pr_logs (client_name, phone, calling_date, whatsapp_date, voice_date, visit_info, staff_note, customer_feedback, staff_name, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      clientName,
      String(b.phone || '').trim(),
      String(b.calling_date || '').trim(),
      String(b.whatsapp_date || '').trim(),
      String(b.voice_date || '').trim(),
      String(b.visit_info || '').trim(),
      String(b.staff_note || '').trim(),
      String(b.customer_feedback || '').trim(),
      String(b.staff_name || '').trim(),
      autoStatus
    );
    const created = db.prepare('SELECT * FROM pr_logs WHERE id = ?').get(info.lastInsertRowid);
    broadcast('PR_UPDATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/pr/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM pr_logs WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Record not found' });
    const b = req.body || {};
    const callingDate = b.calling_date !== undefined ? String(b.calling_date || '').trim() : existing.calling_date;
    const whatsappDate = b.whatsapp_date !== undefined ? String(b.whatsapp_date || '').trim() : existing.whatsapp_date;
    const voiceDate = b.voice_date !== undefined ? String(b.voice_date || '').trim() : existing.voice_date;
    const visitInfo = b.visit_info !== undefined ? String(b.visit_info || '').trim() : existing.visit_info;
    const autoStatus = b.status || (visitInfo ? 'VISITED' : ((callingDate || whatsappDate || voiceDate) ? 'CONTACTED' : 'PENDING'));

    db.prepare(`
      UPDATE pr_logs SET
        client_name = ?, phone = ?, calling_date = ?, whatsapp_date = ?, voice_date = ?,
        visit_info = ?, staff_note = ?, customer_feedback = ?, staff_name = ?, status = ?
      WHERE id = ?
    `).run(
      b.client_name !== undefined ? String(b.client_name || '').trim() : existing.client_name,
      b.phone !== undefined ? String(b.phone || '').trim() : existing.phone,
      callingDate, whatsappDate, voiceDate, visitInfo,
      b.staff_note !== undefined ? String(b.staff_note || '').trim() : existing.staff_note,
      b.customer_feedback !== undefined ? String(b.customer_feedback || '').trim() : existing.customer_feedback,
      b.staff_name !== undefined ? String(b.staff_name || '').trim() : existing.staff_name,
      autoStatus,
      id
    );
    const updated = db.prepare('SELECT * FROM pr_logs WHERE id = ?').get(id);
    broadcast('PR_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/pr/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    db.prepare('DELETE FROM pr_logs WHERE id = ?').run(id);
    broadcast('PR_UPDATED', { id });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/pr/excel', async (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const rows = db.prepare('SELECT * FROM pr_logs ORDER BY id ASC').all();
    const ExcelJS = require('exceljs');
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('PR');
    ws.columns = [
      { header: 'NO', key: 'no', width: 6 },
      { header: isTr ? 'MÜŞTERİ ADI' : 'NAME OF THE CLIENT', key: 'client_name', width: 28 },
      { header: isTr ? 'TELEFON' : 'PHONE NUMBER', key: 'phone', width: 18 },
      { header: isTr ? 'ARAMA TARİHİ' : 'CALLING DATE', key: 'calling_date', width: 15 },
      { header: isTr ? 'WHATSAPP MESAJ' : 'WHATSAPP MESSAGE', key: 'whatsapp_date', width: 17 },
      { header: isTr ? 'SESLİ MESAJ' : 'VOICE MESSAGE', key: 'voice_date', width: 15 },
      { header: isTr ? 'ZİYARET BİLGİSİ' : 'VISIT INFORMATION', key: 'visit_info', width: 22 },
      { header: isTr ? 'PERSONEL NOTU' : 'NOTE OF THE STAFF', key: 'staff_note', width: 42 },
      { header: isTr ? 'MÜŞTERİ GERİ BİLDİRİMİ' : 'CUSTOMERS FEEDBACK', key: 'customer_feedback', width: 32 },
      { header: isTr ? 'TEMSİLCİ' : 'STAFF', key: 'staff_name', width: 14 },
      { header: isTr ? 'DURUM' : 'STATUS', key: 'status', width: 14 }
    ];
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    rows.forEach((r, idx) => {
      ws.addRow({
        no: idx + 1,
        client_name: r.client_name,
        phone: r.phone,
        calling_date: r.calling_date,
        whatsapp_date: r.whatsapp_date,
        voice_date: r.voice_date,
        visit_info: r.visit_info,
        staff_note: r.staff_note,
        customer_feedback: r.customer_feedback,
        staff_name: r.staff_name,
        status: r.status
      });
    });
    const buf = await wb.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, buildExportFileName([
      'AykarLite',
      'PR Outreach',
      formatExportDate(new Date().toISOString().slice(0, 10))
    ], 'xlsx'));
    res.send(Buffer.from(buf));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// =========================================================================
// STAFF MONTHLY EVALUATION (PERSONEL DEGERLENDIRME) ENDPOINTS
// =========================================================================
function buildStaffEvaluationData(query = {}) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const monthStartIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  const defaultMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;

  let startIso = /^\d{4}-\d{2}-\d{2}$/.test(String(query.startDate || '')) ? String(query.startDate) : '';
  let endIso = /^\d{4}-\d{2}-\d{2}$/.test(String(query.endDate || '')) ? String(query.endDate) : '';
  if (!startIso && !endIso && /^\d{4}-\d{2}$/.test(String(query.month || ''))) {
    const [my, mm] = String(query.month).split('-');
    const lastD = new Date(parseInt(my, 10), parseInt(mm, 10), 0).getDate() || 30;
    startIso = `${my}-${mm}-01`;
    endIso = `${my}-${mm}-${pad(lastD)}`;
  }
  if (!startIso) startIso = monthStartIso;
  if (!endIso) endIso = todayIso;
  if (startIso > endIso) { const t = startIso; startIso = endIso; endIso = t; }

  const monthKey = endIso.slice(0, 7);
  const [yr, mo] = monthKey.split('-');

  // Enumerate YYYY-MM keys touched by startIso..endIso
  const monthKeys = [];
  const curM = new Date(`${startIso.slice(0, 7)}-01T12:00:00`);
  const endM = new Date(`${endIso.slice(0, 7)}-01T12:00:00`);
  for (let d = new Date(curM); d <= endM && monthKeys.length < 36; d.setMonth(d.getMonth() + 1)) {
    monthKeys.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  }

  const isoDateSql = `(CASE WHEN length(date) >= 10 AND substr(date,3,1)='.' AND substr(date,6,1)='.' THEN substr(date,7,4)||'-'||substr(date,4,2)||'-'||substr(date,1,2) ELSE substr(date,1,10) END)`;

  const salesRows = db.prepare(`
    SELECT id, receipt_no, date, customer_name, UPPER(TRIM(sales_staff)) as sales_staff, total_amount
    FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0 AND ${isoDateSql} BETWEEN ? AND ? AND sales_staff IS NOT NULL AND TRIM(sales_staff) != ''
    ORDER BY CAST(substr(receipt_no, instr(receipt_no, '/') + 1) AS INTEGER) ASC, id ASC
  `).all(startIso, endIso);

  const metricsRows = monthKeys.length
    ? db.prepare(`SELECT staff_name, SUM(COALESCE(attended_customers, 0)) as attended_customers, MAX(COALESCE(manager_note, '')) as manager_note FROM staff_monthly_metrics WHERE month_key IN (${monthKeys.map(() => '?').join(',')}) GROUP BY UPPER(TRIM(staff_name))`).all(...monthKeys)
    : [];

  const activeStaff = db.prepare(`SELECT name, role FROM staff WHERE active = 1`).all();

  const map = new Map();
  const ensure = (name) => {
    const key = String(name || '').trim().toUpperCase();
    if (!key) return null;
    if (!map.has(key)) {
      map.set(key, {
        staff_name: key,
        sales_count: 0,
        sales_total: 0,
        attended_customers: 0,
        manager_note: '',
        receipts: []
      });
    }
    return map.get(key);
  };

  activeStaff.forEach(s => {
    const r = (s.role || '').toUpperCase();
    const n = (s.name || '').trim().toUpperCase();
    if (!n) return;
    if (r.includes('MANAGER') || r.includes('MÜDÜR') || r.includes('ASISTANT') || r.includes('ASİSTAN') ||
        r.includes('KASİYER') || r.includes('CASHIER') || r.includes('SERVİS') || r.includes('SERVICE') ||
        r.includes('MONTAJ') || r.includes('ASSEMBLY') || r.includes('CLEANER') || r.includes('TEMİZLİK') ||
        r.includes('TEMIZLIK') || r.includes('INSTALLER') || r.includes('KURULUM') || r.includes('DRIVER') ||
        r.includes('ŞOFÖR') || r.includes('SOFOR') || r.includes('SECURITY') || r.includes('GÜVENLİK') ||
        r.includes('GUVENLIK') || r.includes('WAREHOUSE') || r.includes('DEPO') ||
        n.includes('MÜDÜR') || n.includes('MANAGER')) {
      return;
    }
    ensure(n);
  });

  salesRows.forEach(s => {
    const entry = ensure(s.sales_staff);
    if (!entry) return;
    entry.sales_count += 1;
    entry.sales_total += (parseFloat(s.total_amount) || 0);
    entry.receipts.push({
      receipt_no: s.receipt_no,
      date: s.date,
      customer_name: s.customer_name,
      total_amount: parseFloat(s.total_amount) || 0
    });
  });

  metricsRows.forEach(m => {
    const entry = ensure(m.staff_name);
    if (!entry) return;
    entry.attended_customers = parseInt(m.attended_customers, 10) || 0;
    entry.manager_note = m.manager_note || '';
  });

  const followupRows = db.prepare(`
    SELECT UPPER(TRIM(sales_staff)) as sales_staff,
           COUNT(*) as followup_total,
           SUM(CASE WHEN UPPER(TRIM(sales_status)) = 'SOLD' THEN 1 ELSE 0 END) as followup_sold
    FROM customer_followups
    WHERE ${isoDateSql} BETWEEN ? AND ? AND sales_staff IS NOT NULL AND TRIM(sales_staff) != ''
    GROUP BY UPPER(TRIM(sales_staff))
  `).all(startIso, endIso);

  followupRows.forEach(f => {
    const entry = ensure(f.sales_staff);
    if (!entry) return;
    entry.followup_total = f.followup_total || 0;
    entry.followup_sold = f.followup_sold || 0;
    entry.attended_customers = Math.max(entry.followup_total, entry.attended_customers, entry.sales_count);
  });

  for (const entry of map.values()) {
    if (entry.sales_count > 0 && entry.attended_customers < entry.sales_count) {
      entry.attended_customers = entry.sales_count;
    }
    if (entry.followup_total === undefined) entry.followup_total = 0;
    if (entry.followup_sold === undefined) entry.followup_sold = 0;
  }

  const list = Array.from(map.values());
  const totalSalesCount = list.reduce((sum, x) => sum + x.sales_count, 0);
  const storeSalesTotal = list.reduce((sum, x) => sum + x.sales_total, 0);
  const totalAttended = list.reduce((sum, x) => sum + x.attended_customers, 0);

  let monthlyStoreTarget = 0;
  try {
    const tRow = db.prepare("SELECT value FROM settings WHERE key IN ('monthly_sales_target', 'store_monthly_target') AND CAST(value AS REAL) > 0 LIMIT 1").get();
    monthlyStoreTarget = parseFloat(tRow && tRow.value) || 0;
  } catch (_) {}
  const daysInMonth = new Date(parseInt(yr, 10), parseInt(mo, 10), 0).getDate() || 30;
  const isCurrentMonth = (monthKey === defaultMonth);
  const paceRatio = isCurrentMonth ? Math.min(1, Math.max(1, now.getDate()) / daysInMonth) : 1;
  const perRepMonthlyQuota = (monthlyStoreTarget > 0 && list.length > 0) ? (monthlyStoreTarget / list.length) : 0;
  const perRepExpectedPace = perRepMonthlyQuota * paceRatio;

  const staffEvaluations = list.map(item => {
    const attendedSharePct = totalAttended > 0 ? (item.attended_customers / totalAttended) * 100 : 0;
    const storeSuccessPct = totalSalesCount > 0 ? (item.sales_count / totalSalesCount) * 100 : 0;
    const personalConversionPct = item.attended_customers > 0 ? (item.sales_count / item.attended_customers) * 100 : 0;
    const revenueSharePct = storeSalesTotal > 0 ? (item.sales_total / storeSalesTotal) * 100 : 0;
    const expectedAmount = perRepExpectedPace > 0
      ? perRepExpectedPace
      : (totalAttended > 0
          ? storeSalesTotal * (item.attended_customers / totalAttended)
          : (totalSalesCount > 0 ? storeSalesTotal * (item.sales_count / totalSalesCount) : 0));
    const profitLossAmount = item.sales_total - expectedAmount;
    const profitLossPct = expectedAmount > 0 ? (profitLossAmount / expectedAmount) * 100 : 0;

    return {
      staff_name: item.staff_name,
      sales_count: item.sales_count,
      attended_customers: item.attended_customers,
      followup_total: item.followup_total || 0,
      followup_sold: item.followup_sold || 0,
      attended_share_pct: Number(attendedSharePct.toFixed(1)),
      store_success_pct: Number(storeSuccessPct.toFixed(2)),
      personal_conversion_pct: Number(personalConversionPct.toFixed(2)),
      sales_total: item.sales_total,
      revenue_share_pct: Number(revenueSharePct.toFixed(2)),
      expected_amount: Math.round(expectedAmount),
      profit_loss_amount: Math.round(profitLossAmount),
      profit_loss_pct: Number(profitLossPct.toFixed(0)),
      manager_note: item.manager_note,
      receipts: item.receipts
    };
  }).sort((a, b) => b.sales_total - a.sales_total || b.attended_customers - a.attended_customers || a.staff_name.localeCompare(b.staff_name));

  return {
    startDate: startIso,
    endDate: endIso,
    month_key: monthKey,
    summary: {
      totalSalesCount,
      storeSalesTotal,
      totalAttended,
      overallConversionPct: totalAttended > 0 ? Number(((totalSalesCount / totalAttended) * 100).toFixed(2)) : 0
    },
    staffEvaluations
  };
}

app.get('/api/staff/evaluation', (req, res) => {
  try {
    res.json(buildStaffEvaluationData(req.query));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// STAFF PROFILE & PERFORMANCE REPORT CARD (HOST PC ONLY)
// =========================================================================
function parseHhMmToMins(hhmm) {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function minsToHhMm(totalMins) {
  if (!Number.isFinite(totalMins)) return '-';
  const rounded = Math.round(totalMins);
  const h = Math.floor(rounded / 60) % 24;
  const m = rounded % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function enumerateMonthKeys(startIso, endIso) {
  const out = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !/^\d{4}-\d{2}-\d{2}$/.test(endIso)) return out;
  let [y, m] = startIso.slice(0, 7).split('-').map(Number);
  const [ey, em] = endIso.slice(0, 7).split('-').map(Number);
  let guard = 0;
  while ((y < ey || (y === ey && m <= em)) && guard < 120) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
    guard += 1;
  }
  return out;
}

function resolveStaffDetailPeriod(reqQuery) {
  const q = reqQuery || {};
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const rawPeriod = String(q.period || '1m').trim().toLowerCase();

  let startIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  let endIso = todayIso;
  let code = '1m';

  if (rawPeriod === 'custom' && /^\d{4}-\d{2}-\d{2}$/.test(String(q.startDate || '')) && /^\d{4}-\d{2}-\d{2}$/.test(String(q.endDate || ''))) {
    startIso = String(q.startDate);
    endIso = String(q.endDate);
    if (startIso > endIso) { const t = startIso; startIso = endIso; endIso = t; }
    code = 'custom';
  } else if (rawPeriod === '3m' || rawPeriod === '6m' || rawPeriod === '12m') {
    const monthsBack = rawPeriod === '3m' ? 2 : (rawPeriod === '6m' ? 5 : 11);
    const d = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
    startIso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
    endIso = todayIso;
    code = rawPeriod;
  } else if (rawPeriod === 'all') {
    code = 'all';
    const candidates = [];
    const checkMin = (sql) => {
      try {
        const r = db.prepare(sql).get();
        if (r && r.d && /^\d{4}-\d{2}-\d{2}$/.test(r.d)) candidates.push(r.d);
      } catch (_) {}
    };
    checkMin("SELECT MIN(substr(date,7,4)||'-'||substr(date,4,2)||'-'||substr(date,1,2)) AS d FROM sales WHERE length(date) = 10");
    checkMin("SELECT MIN(substr(date,7,4)||'-'||substr(date,4,2)||'-'||substr(date,1,2)) AS d FROM customer_followups WHERE length(date) = 10");
    checkMin("SELECT MIN(punch_date) AS d FROM attendance_logs WHERE length(punch_date) = 10");
    if (candidates.length) {
      candidates.sort();
      startIso = `${candidates[0].slice(0, 7)}-01`;
    }
    endIso = todayIso;
  } else {
    // Default: current / latest month (1m)
    code = '1m';
    startIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
    endIso = todayIso;
  }

  return {
    code,
    startIso,
    endIso,
    startDmy: isoToDmyServer(startIso),
    endDmy: isoToDmyServer(endIso),
    monthKeys: enumerateMonthKeys(startIso, endIso)
  };
}

function classifyFollowupLostTheme(notSoldReason, explanation) {
  const rawReason = String(notSoldReason || '').trim();
  const rawExpl = String(explanation || '').trim();
  const combined = `${rawReason} ${rawExpl}`.toLowerCase();
  if (!combined.trim()) return null;

  const isReturnPromise = /\b(will be back|come back|coming back|get back|call back|tomorrow|next week|next tomorrow|on monday|on tuesday|on wednesday|on thursday|on friday|on saturday|dönecek|gelecek|yarın)\b/i.test(rawExpl);

  if (/\b(budget|price|expensive|cost|discount|money|afford|too high|high price|fiyat|bütçe|pahalı|indirim)\b/i.test(combined)) {
    return { key: 'budget_price', label_tr: 'Fiyat / Bütçe İtirazı', label_en: 'Price / Budget Objection', isReturnPromise };
  }
  if (/\b(wife|husband|spouse|family|children|kids|partner|boss|manager|architect|mother|father|sister|brother|eş|aile|çocuk|danış)\b/i.test(combined)) {
    return { key: 'family_approval', label_tr: 'Eş / Aile / Karar Ortağı Onayı', label_en: 'Spouse / Family / Partner Approval', isReturnPromise };
  }
  if (/\b(production|factory|delivery|lead time|color|colour|fabric|size|measure|custom|stock|available|üretim|fabrika|teslimat|renk|ölçü|stok)\b/i.test(combined)) {
    return { key: 'production_delivery', label_tr: 'Üretim / Teslimat / Özel Sipariş', label_en: 'Production / Delivery / Custom Spec', isReturnPromise };
  }
  if (/\b(construction|building|house|renovation|site|not ready|moving|inşaat|ev hazır)\b/i.test(combined)) {
    return { key: 'construction', label_tr: 'İnşaat / Ev Hazır Değil', label_en: 'Construction / Home Not Ready', isReturnPromise };
  }
  if (isReturnPromise) {
    return { key: 'return_visit', label_tr: 'Tekrar Gelecek / Geri Dönecek', label_en: 'Promised Return / Callback', isReturnPromise: true };
  }
  if (/\b(just looking|looking around|browsing|window|survey|bakınıyor|sadece bak)\b/i.test(combined)) {
    return { key: 'just_looking', label_tr: 'Sadece İnceleme / Gezme', label_en: 'Just Browsing / Looking Around', isReturnPromise: false };
  }
  if (/\b(undecided|thinking|think about|compare|decide|kararsız|düşün)\b/i.test(combined)) {
    return { key: 'undecided', label_tr: 'Kararsız / Düşünüyor', label_en: 'Undecided / Comparing Options', isReturnPromise: false };
  }
  if (rawReason && !/^other[-\s]*specify/i.test(rawReason)) {
    return { key: `raw:${rawReason.toLowerCase()}`, label_tr: rawReason, label_en: rawReason, isReturnPromise };
  }
  return { key: 'other_note', label_tr: 'Diğer (Açıklamalı Not)', label_en: 'Other (With Custom Note)', isReturnPromise };
}

function buildStaffSystemAssessment(ctx) {
  const {
    profile, period, kpis, attendance, reasons, monthlyTrend, outreachStats, postSaleFeedback
  } = ctx;

  const fmtN = (v) => `₦ ${Math.round(Number(v) || 0).toLocaleString('en-US')}`;
  const cards = [];
  const narrTr = [];
  const narrEn = [];

  // Weighted score components (normalized cleanly to 0..100 even when attendance data is missing)
  let scoreNum = 0;
  let scoreDen = 0;

  // 1. Sales & Conversion Assessment (weight: 35)
  const att = kpis.attended_customers || 0;
  const sc = kpis.sales_count || 0;
  const conv = Number(kpis.conversion_pct) || 0;
  const storeConv = Number(kpis.store_conversion_pct) || 0;
  const convDiff = Number((conv - storeConv).toFixed(1));
  const attShare = Number(kpis.attended_share_pct) || 0;

  if (att === 0 && sc === 0) {
    cards.push({
      id: 'conversion',
      status: 'info',
      title_tr: 'Satış & Müşteri Dönüşümü',
      title_en: 'Sales & Customer Conversion',
      body_tr: 'Bu dönemde henüz kayıtlı müşteri ziyareti veya satış verisi bulunmuyor.',
      body_en: 'No customer visits or sales recorded yet for this selected period.'
    });
    narrTr.push(`${profile.name} için seçili dönemde (${period.startDmy} – ${period.endDmy}) henüz kayıtlı müşteri veya satış verisi bulunmuyor.`);
    narrEn.push(`No customer visits or sales have been recorded for ${profile.name} during ${period.startDmy} – ${period.endDmy}.`);
  } else {
    let convPts = 70;
    if (conv >= Math.max(35, storeConv + 3)) convPts = 95;
    else if (conv >= Math.max(28, storeConv - 1)) convPts = 82;
    else if (conv >= Math.max(20, storeConv - 6)) convPts = 64;
    else convPts = 42;
    scoreNum += convPts * 35;
    scoreDen += 35;

    let status = 'good';
    let commentTr = '';
    let commentEn = '';
    if (conv >= Math.max(30, storeConv)) {
      status = 'good';
      commentTr = `Dönüşüm performansı mağaza ortalamasının (%${storeConv}) ${convDiff >= 0 ? `+${convDiff} puan üzerinde` : 'seviyesinde'} — güçlü kapanış becerisi gösteriyor.`;
      commentEn = `Conversion is ${convDiff >= 0 ? `+${convDiff} pts above` : 'aligned with'} the store average (${storeConv}%) — showing strong closing ability.`;
    } else if (attShare >= 25 && conv < storeConv - 3) {
      status = 'bad';
      commentTr = `Mağaza trafiğinin büyük kısmıyla (%${attShare}) ilgilenmesine rağmen dönüşüm oranı mağaza ortalamasının (%${storeConv}) ${Math.abs(convDiff)} puan gerisinde. İtiraz karşılama ve satış kapama odaklı koçluk yüksek ek ciro getirir.`;
      commentEn = `Handles a high share of store traffic (${attShare}%), yet conversion trails the store average (${storeConv}%) by ${Math.abs(convDiff)} pts. Focused closing and objection-handling coaching offers strong revenue upside.`;
    } else {
      status = 'warn';
      commentTr = `Dönüşüm oranı mağaza ortalamasının (%${storeConv}) ${Math.abs(convDiff)} puan altında. Takip aramaları ve müşteri ihtiyaç analizinin güçlendirilmesi önerilir.`;
      commentEn = `Conversion is ${Math.abs(convDiff)} pts below the store average (${storeConv}%). Strengthening needs discovery and post-visit follow-up is recommended.`;
    }

    cards.push({
      id: 'conversion',
      status,
      title_tr: 'Satış & Müşteri Dönüşümü',
      title_en: 'Sales & Customer Conversion',
      body_tr: `Seçili dönemde ${att} müşteriyle ilgilendi (mağaza payı %${attShare}) ve ${sc} satışı kapatarak %${conv} dönüşüm yakaladı. ${commentTr}`,
      body_en: `Attended ${att} customers (${attShare}% store share) and closed ${sc} sales for a ${conv}% conversion rate. ${commentEn}`
    });

    const rev = Number(kpis.sales_total) || 0;
    const revShare = Number(kpis.revenue_share_pct) || 0;
    narrTr.push(`${profile.name} seçili dönemde ${att} müşteriyle ilgilenip ${sc} satışı (%${conv} dönüşüm; mağaza ort. %${storeConv}) kapattı ve ${fmtN(rev)} ciro (%${revShare} mağaza payı) üretti.`);
    narrEn.push(`During this period, ${profile.name} attended ${att} customers, closed ${sc} sales (${conv}% conversion vs. ${storeConv}% store average), and generated ${fmtN(rev)} in revenue (${revShare}% store share).`);
  }

  // 2. Revenue & Average Ticket Assessment (weight: 25)
  const rev = Number(kpis.sales_total) || 0;
  const revShare = Number(kpis.revenue_share_pct) || 0;
  const avgTicket = Number(kpis.avg_ticket) || 0;
  const storeAvgTicket = Number(kpis.store_avg_ticket) || 0;
  const ticketDiffPct = storeAvgTicket > 0 ? Math.round(((avgTicket - storeAvgTicket) / storeAvgTicket) * 100) : 0;

  if (sc > 0) {
    let revPts = 72;
    if (ticketDiffPct >= 15) revPts = 95;
    else if (ticketDiffPct >= -5) revPts = 80;
    else if (ticketDiffPct >= -25) revPts = 65;
    else revPts = 52;
    scoreNum += revPts * 25;
    scoreDen += 25;

    let status = ticketDiffPct >= 5 ? 'good' : (ticketDiffPct <= -20 ? 'warn' : 'info');
    let noteTr = '';
    let noteEn = '';
    if (ticketDiffPct >= 10) {
      noteTr = `Satış başına ortalama sepeti (${fmtN(avgTicket)}) mağaza ortalamasının (${fmtN(storeAvgTicket)}) %${ticketDiffPct} üzerinde — yüksek tutarlı/komple set satışlarında başarılı.`;
      noteEn = `Average ticket (${fmtN(avgTicket)}) is ${ticketDiffPct}% above the store average (${fmtN(storeAvgTicket)}) — excels at high-value and full-set orders.`;
      narrTr.push(`Satış başına ${fmtN(avgTicket)} ortalama sepet tutarıyla mağaza ortalamasının %${ticketDiffPct} üzerinde yüksek tutarlı satışlar yapıyor.`);
      narrEn.push(`With an average ticket of ${fmtN(avgTicket)} (+${ticketDiffPct}% above store average), ${profile.name} performs strongly on high-value orders.`);
    } else if (ticketDiffPct <= -15) {
      noteTr = `Ortalama satış fişi (${fmtN(avgTicket)}) mağaza ortalamasının (${fmtN(storeAvgTicket)}) %${Math.abs(ticketDiffPct)} altında. Ek ürün / set tamamlama (upsell) odaklı yönlendirme ile ciro ciddi oranda artırılabilir.`;
      noteEn = `Average ticket (${fmtN(avgTicket)}) is ${Math.abs(ticketDiffPct)}% below the store average (${fmtN(storeAvgTicket)}). Cross-selling and full-set upselling can significantly boost revenue.`;
      narrTr.push(`Ortalama sepet tutarı (${fmtN(avgTicket)}) mağaza ortalamasının %${Math.abs(ticketDiffPct)} altında kaldığı için ek ürün ve komple set önerileriyle ciro büyütülebilir.`);
      narrEn.push(`Because the average ticket (${fmtN(avgTicket)}) is ${Math.abs(ticketDiffPct)}% below store average, cross-selling and full-set upselling offer clear revenue upside.`);
    } else {
      noteTr = `Ortalama satış tutarı (${fmtN(avgTicket)}) mağaza ortalamasına (${fmtN(storeAvgTicket)}) paralel seyrediyor.`;
      noteEn = `Average order value (${fmtN(avgTicket)}) is in line with the store average (${fmtN(storeAvgTicket)}).`;
    }
    cards.push({
      id: 'revenue',
      status,
      title_tr: 'Ciro & Ortalama Sepet Gücü',
      title_en: 'Revenue & Average Ticket Strength',
      body_tr: `Toplam ${fmtN(rev)} ciro üretti (mağaza cirosunun %${revShare}'i). ${noteTr}`,
      body_en: `Generated ${fmtN(rev)} in total revenue (${revShare}% of store revenue). ${noteEn}`
    });
  }

  // 3. Follow-up Discipline & Deep Explanation Theme Analysis (weight: 20)
  const fuTot = kpis.followup_total || 0;
  const fuNotSold = kpis.followup_not_sold || 0;
  const fuQual = Number(kpis.followup_quality_pct) || 0;
  const topTheme = (reasons && reasons.lost_themes && reasons.lost_themes[0]) || null;
  const secondTheme = (reasons && reasons.lost_themes && reasons.lost_themes[1]) || null;
  const returnPromises = (reasons && reasons.return_promises_count) || 0;

  if (fuTot > 0 || sc > 0) {
    let fuPts = 70;
    let status = 'good';
    let detailTr = '';
    let detailEn = '';

    if (fuTot === 0 && sc > 0) {
      fuPts = 40;
      status = 'bad';
      detailTr = `Bu dönemde ${sc} satış olmasına rağmen hiç Daily Follow-up kaydı girilmemiş. Ziyaretçi takibinin düzenli işlenmesi gerekiyor.`;
      detailEn = `${sc} sales recorded but zero Daily Follow-up logs entered. Consistent walk-in logging is required.`;
    } else if (sc >= 4 && fuNotSold === 0) {
      fuPts = 55;
      status = 'warn';
      detailTr = `Sadece satış olan müşteriler kayıtlı, hiç 'Not Sold' walk-in kaydı yok. Satın almayan ziyaretçilerin de Daily Follow-up'a düzenli kaydedilmesi gerekiyor.`;
      detailEn = `Only sold clients are logged with zero 'Not Sold' walk-ins. Unconverted visitors should also be logged consistently in Daily Follow-up.`;
    } else {
      if (fuQual >= 80) { fuPts = 92; status = 'good'; }
      else if (fuQual >= 55) { fuPts = 74; status = 'info'; }
      else { fuPts = 55; status = 'warn'; }

      detailTr = `Toplam ${fuTot} takip kaydında (${fuNotSold} satılmayan) detay/açıklama doldurma disiplini %${fuQual}.`;
      detailEn = `Documentation completeness across ${fuTot} follow-up entries (${fuNotSold} not sold) is ${fuQual}%.`;
      if (topTheme) {
        detailTr += ` Yazılan açıklamalar ve nedenler incelendiğinde en sık kayıp teması: "${topTheme.label_tr}" (${topTheme.count} kez / %${topTheme.pct})${secondTheme ? `, ardından "${secondTheme.label_tr}" (${secondTheme.count} kez)` : ''}.`;
        detailEn += ` Analysis of written notes and reasons shows "${topTheme.label_en}" as the top lost-sale theme (${topTheme.count}x / ${topTheme.pct}%)${secondTheme ? `, followed by "${secondTheme.label_en}" (${secondTheme.count}x)` : ''}.`;
        narrTr.push(`Follow-up açıklamalarına göre kaybedilen müşterilerde en sık neden "${topTheme.label_tr}" (%${topTheme.pct})${returnPromises > 0 ? `; ayrıca "geri döneceğim" diyen ${returnPromises} sıcak müşteri takip edilmeli` : ''}.`);
        narrEn.push(`Follow-up notes highlight "${topTheme.label_en}" (${topTheme.pct}%) as the main lost-deal reason${returnPromises > 0 ? `, with ${returnPromises} warm lead(s) promising a return visit that should be called back` : ''}.`);
      }
      if (returnPromises > 0) {
        detailTr += ` Ayrıca ${returnPromises} müşteri açıklamada "tekrar geleceğim / geri döneceğim" belirtmiş — bu sıcak müşterilere geri arama yapılmalı.`;
        detailEn += ` Also, ${returnPromises} client note(s) explicitly mention returning or getting back — warm callback follow-up is recommended.`;
      }
    }
    scoreNum += fuPts * 20;
    scoreDen += 20;
    cards.push({
      id: 'followup',
      status,
      title_tr: 'Follow-up Disiplini & Yazılan Not Analizi',
      title_en: 'Follow-up Discipline & Written Note Analysis',
      body_tr: detailTr,
      body_en: detailEn
    });
  }

  // 4. Quotes / Offers Callbacks & PR Customer Outreach
  const os = outreachStats || { open_offers: 0, total_offers: 0, overdue_offers: [], pr_contacted: 0, pr_pending: 0, sale_followup_calls: 0 };
  const overdueCnt = (os.overdue_offers || []).length;
  if (os.total_offers > 0 || os.pr_contacted > 0 || os.pr_pending > 0 || os.sale_followup_calls > 0 || overdueCnt > 0) {
    const status = overdueCnt > 0 ? 'warn' : ((os.pr_contacted + os.sale_followup_calls) > 0 ? 'good' : 'info');
    const overdueNames = (os.overdue_offers || []).slice(0, 3).map((x) => `${x.customer_name} (${x.call_date})`).join(', ');
    let tr = `Dönemde ${os.total_offers} teklif (${os.open_offers} açık), ${os.pr_contacted} PR geri araması ve ${os.sale_followup_calls} satış sonrası takip kaydı bulunuyor.`;
    let en = `Logged ${os.total_offers} quote(s) (${os.open_offers} open), ${os.pr_contacted} PR outreach contact(s), and ${os.sale_followup_calls} post-sale follow-up(s) in this period.`;
    if (overdueCnt > 0) {
      tr += ` Dikkat: Arama tarihi geçmiş ${overdueCnt} açık teklif bekliyor: ${overdueNames}.`;
      en += ` Attention: ${overdueCnt} open quote(s) have overdue callback dates: ${overdueNames}.`;
      narrTr.push(`Teklif tarafında arama tarihi geçmiş ${overdueCnt} açık müşteri (${overdueNames}) bekliyor.`);
      narrEn.push(`In Quotes, ${overdueCnt} open quote(s) have overdue callback dates (${overdueNames}).`);
    }
    cards.push({
      id: 'outreach',
      status,
      title_tr: 'Teklifler & Müşteri Geri Arama Takibi',
      title_en: 'Quotes & Customer Callback Follow-up',
      body_tr: tr,
      body_en: en
    });
  } else if (fuNotSold >= 5) {
    cards.push({
      id: 'outreach',
      status: 'warn',
      title_tr: 'Teklifler & Müşteri Geri Arama Takibi',
      title_en: 'Quotes & Customer Callback Follow-up',
      body_tr: `${fuNotSold} satılmayan walk-in müşteriye rağmen bu dönemde hiç Teklif (Offer) veya PR geri arama kaydı işlenmemiş. Kararsız müşterilerin teklif/PR takibine alınması dönüşümü artırır.`,
      body_en: `Despite ${fuNotSold} unconverted walk-ins, zero Quotes or PR callback entries were logged in this period. Adding undecided clients to quote/PR follow-up will lift conversion.`
    });
  }

  // 5. Post-Sale Customer Feedback & Complaints (Deliveries + Complaints)
  const psf = postSaleFeedback || { delivery_count: 0, negative_notes: [], positive_count: 0, complaints: [] };
  const negCnt = (psf.negative_notes || []).length;
  const compCnt = (psf.complaints || []).length;
  if (negCnt > 0 || compCnt > 0 || psf.positive_count > 0) {
    const status = (negCnt > 0 || compCnt > 0) ? 'warn' : 'good';
    const sampleIssues = [
      ...(psf.negative_notes || []).slice(0, 2).map((x) => `${x.receipt_no}: ${String(x.text || '').slice(0, 75)}`),
      ...(psf.complaints || []).slice(0, 2).map((x) => `${x.receipt_no || x.customer_name}: ${String(x.complaint || '').slice(0, 75)}`)
    ].slice(0, 3);
    let tr = '';
    let en = '';
    if (negCnt > 0 || compCnt > 0) {
      tr = `Satış/teslimat sonrası ${negCnt + compCnt} adet müşteri şikayeti veya aksaklık notu tespit edildi (${sampleIssues.join(' | ')}). Sipariş detay/renk kontrolüne özen gösterilmeli.`;
      en = `${negCnt + compCnt} post-sale customer issue/complaint record(s) detected (${sampleIssues.join(' | ')}). Extra care on order specifications and delivery coordination is advised.`;
      narrTr.push(`Teslimat/şikayet kayıtlarında satış sonrası ${negCnt + compCnt} aksaklık notu bulunuyor — sipariş teyit detaylarına dikkat edilmeli.`);
      narrEn.push(`Post-sale logs show ${negCnt + compCnt} delivery/complaint issue(s) requiring closer order verification.`);
    } else {
      tr = `Teslimat kayıtlarında ${psf.positive_count} olumlu müşteri geri bildirimi bulunuyor; hiç şikayet kaydı yok.`;
      en = `Deliveries show ${psf.positive_count} positive customer feedback note(s) with zero complaints.`;
    }
    cards.push({
      id: 'feedback',
      status,
      title_tr: 'Satış Sonrası Müşteri Geri Bildirimi',
      title_en: 'Post-Sale Customer Feedback & Complaints',
      body_tr: tr,
      body_en: en
    });
  }

  // 6. Attendance & Punctuality (Hikvision) (weight: 20 when data exists)
  if (attendance && attendance.has_data && (attendance.present_days > 0 || attendance.absent_days > 0)) {
    const pres = attendance.present_days || 0;
    const lateD = attendance.late_days || 0;
    const lateM = attendance.late_mins || 0;
    const absD = attendance.absent_days || 0;
    const onTimePct = Number(attendance.on_time_pct) || 0;
    const avgIn = attendance.avg_in_time || '-';
    const avgOut = attendance.avg_out_time || '-';

    let attPts = 95;
    if (onTimePct >= 90 && absD <= 1) attPts = 96;
    else if (onTimePct >= 75 && absD <= 2) attPts = 80;
    else if (onTimePct >= 55 && absD <= 4) attPts = 62;
    else attPts = 42;
    scoreNum += attPts * 20;
    scoreDen += 20;

    const status = (onTimePct >= 85 && absD <= 1) ? 'good' : ((onTimePct >= 65 && absD <= 3) ? 'warn' : 'bad');
    let bodyTr = `${pres} iş gününde giriş yaptı; zamanında gelme oranı %${onTimePct} (${lateD} gün geç, toplam ${lateM} dk · ${absD} gün devamsız). Ortalama giriş: ${avgIn}, ortalama çıkış: ${avgOut}.`;
    let bodyEn = `Present ${pres} workdays with ${onTimePct}% on-time rate (${lateD} late days / ${lateM} mins total · ${absD} absent days). Avg check-in: ${avgIn}, avg check-out: ${avgOut}.`;
    if (attendance.missing_out_days >= 3) {
      bodyTr += ` Dikkat: ${attendance.missing_out_days} gün çıkış parmak izi okutulmamış.`;
      bodyEn += ` Note: ${attendance.missing_out_days} day(s) missing check-out scan.`;
    }
    cards.push({
      id: 'attendance',
      status,
      title_tr: 'İşe Giriş / Çıkış & Devamlılık',
      title_en: 'Attendance, Check-In/Out & Punctuality',
      body_tr: bodyTr,
      body_en: bodyEn
    });
    narrTr.push(`Parmak izi kayıtlarına göre ${pres} günde %${onTimePct} zamanında giriş yaptı (ort. ${avgIn} – ${avgOut}${lateD > 0 ? `, ${lateD} gün geç` : ''}${absD > 0 ? `, ${absD} gün devamsız` : ''}).`);
    narrEn.push(`Biometric attendance records ${onTimePct}% on-time arrival across ${pres} workdays (avg. ${avgIn} – ${avgOut}${lateD > 0 ? `, ${lateD} late` : ''}${absD > 0 ? `, ${absD} absent` : ''}).`);
  } else {
    cards.push({
      id: 'attendance',
      status: 'info',
      title_tr: 'İşe Giriş / Çıkış & Devamlılık',
      title_en: 'Attendance, Check-In/Out & Punctuality',
      body_tr: 'Seçili dönem için bu personele ait biyometrik devam kaydı bulunmuyor.',
      body_en: 'No biometric attendance records found for this staff member in the selected period.'
    });
  }

  // 7. Multi-month Trend (when >= 2 active months exist in monthlyTrend)
  const activeMonths = (monthlyTrend || []).filter((m) => m.sales_count > 0 || m.attended > 0);
  if (activeMonths.length >= 2) {
    const prevM = activeMonths[activeMonths.length - 2];
    const lastM = activeMonths[activeMonths.length - 1];
    const revDelta = lastM.sales_total - prevM.sales_total;
    const revPct = prevM.sales_total > 0 ? Math.round((revDelta / prevM.sales_total) * 100) : 0;
    const convDelta = Number((lastM.conversion_pct - prevM.conversion_pct).toFixed(1));
    const status = (revDelta >= 0 && convDelta >= -2) ? 'good' : (revDelta < 0 && convDelta < -5 ? 'bad' : 'warn');
    cards.push({
      id: 'trend',
      status,
      title_tr: 'Aylık Gelişim Trendi',
      title_en: 'Month-over-Month Trend',
      body_tr: `${prevM.month_key} → ${lastM.month_key} karşılaştırmasında ciro ${fmtN(prevM.sales_total)} → ${fmtN(lastM.sales_total)} (${revDelta >= 0 ? '+' : ''}${revPct}%), dönüşüm %${prevM.conversion_pct} → %${lastM.conversion_pct} (${convDelta >= 0 ? '+' : ''}${convDelta} puan) değişti.`,
      body_en: `From ${prevM.month_key} to ${lastM.month_key}, revenue moved ${fmtN(prevM.sales_total)} → ${fmtN(lastM.sales_total)} (${revDelta >= 0 ? '+' : ''}${revPct}%) and conversion moved ${prevM.conversion_pct}% → ${lastM.conversion_pct}% (${convDelta >= 0 ? '+' : ''}${convDelta} pts).`
    });
  }

  // 8. Actionable Coaching Focus
  const focusTr = [];
  const focusEn = [];
  if (att > 0 && conv < storeConv - 3) {
    focusTr.push('müşteri itiraz yönetimi ve satış kapama pratiği');
    focusEn.push('objection handling and closing technique coaching');
  }
  if (sc > 0 && ticketDiffPct <= -15) {
    focusTr.push('komple set / tamamlayıcı ürün (upsell) önerileri');
    focusEn.push('full-set and complementary item upselling');
  }
  if (topTheme && topTheme.key === 'budget_price' && topTheme.pct >= 35) {
    focusTr.push('fiyat/bütçe itirazlarında ürün kalitesi ve alternatif sunumu');
    focusEn.push('value framing and alternative options for price/budget objections');
  }
  if (overdueCnt > 0 || returnPromises >= 2) {
    focusTr.push('geciken teklifler ve "geri döneceğim" diyen sıcak müşterilerin aranması');
    focusEn.push('calling back overdue quotes and warm returning leads');
  }
  if (fuTot > 0 && fuQual < 70) {
    focusTr.push('Daily Follow-up kayıtlarında sebep & ürün detaylarının eksiksiz girilmesi');
    focusEn.push('more thorough Daily Follow-up notes and lost-reason logging');
  }
  if (attendance && attendance.has_data && (attendance.late_days >= 3 || attendance.absent_days >= 2)) {
    focusTr.push('mesai başlangıç dakikliğinin iyileştirilmesi');
    focusEn.push('improving morning check-in punctuality');
  }
  if (negCnt > 0 || compCnt > 0) {
    focusTr.push('sipariş renk/detay teyidinde daha dikkatli kontrol');
    focusEn.push('tighter verification of order specs and colors before dispatch');
  }

  const finalScore = scoreDen > 0 ? Math.round(scoreNum / scoreDen) : 0;
  let gradeTr = 'Veri Bekleniyor';
  let gradeEn = 'Insufficient Data';
  let gradeColor = '#64748b';
  if (scoreDen > 0) {
    if (finalScore >= 86) { gradeTr = 'Çok Güçlü'; gradeEn = 'Excellent'; gradeColor = '#16a34a'; }
    else if (finalScore >= 74) { gradeTr = 'İyi / Dengeli'; gradeEn = 'Strong'; gradeColor = '#2563eb'; }
    else if (finalScore >= 60) { gradeTr = 'Geliştirilebilir'; gradeEn = 'Needs Coaching'; gradeColor = '#d97706'; }
    else { gradeTr = 'Yakın Takip Gerekli'; gradeEn = 'Needs Attention'; gradeColor = '#dc2626'; }
  }

  if (scoreDen > 0) {
    cards.push({
      id: 'action',
      status: focusTr.length === 0 ? 'good' : 'info',
      title_tr: 'Sistem Yönetici Özeti & Öneri',
      title_en: 'System Summary & Coaching Focus',
      body_tr: focusTr.length > 0
        ? `Öncelikli gelişim alanları: ${focusTr.join('; ')}.`
        : `${profile.name} seçili dönemde satış dönüşümü, sepet tutarı ve operasyon disiplininde dengeli ve güçlü bir performans sergiliyor — mevcut standardın korunması önerilir.`,
      body_en: focusEn.length > 0
        ? `Priority coaching focus: ${focusEn.join('; ')}.`
        : `${profile.name} demonstrates balanced, strong performance across conversion, ticket size, and operational discipline — maintain current standard.`
    });
  }

  return {
    score: finalScore,
    has_score: scoreDen > 0,
    grade_tr: gradeTr,
    grade_en: gradeEn,
    grade_color: gradeColor,
    narrative_tr: narrTr.join(' '),
    narrative_en: narrEn.join(' '),
    cards
  };
}

function buildStaffProfileDetail(staffNameRaw, reqQuery) {
  const targetRaw = String(staffNameRaw || '').trim();
  const targetUpper = targetRaw.toUpperCase();
  if (!targetUpper) throw new Error('Staff name is required');

  const period = resolveStaffDetailPeriod(reqQuery);
  const { startIso, endIso, monthKeys } = period;

  const staffRow = db.prepare('SELECT * FROM staff WHERE UPPER(TRIM(name)) = ? LIMIT 1').get(targetUpper);
  const allStaffRows = db.prepare('SELECT id, name, role, active FROM staff ORDER BY active DESC, id ASC').all();

  const profile = staffRow
    ? {
        id: staffRow.id,
        name: staffRow.name,
        role: staffRow.role || 'Sales Representative',
        active: Number(staffRow.active) === 1,
        phone: staffRow.phone || '',
        email: staffRow.email || '',
        address: staffRow.address || '',
        start_date: staffRow.start_date || '',
        avatar: staffRow.avatar || '',
        hik_employee_no: staffRow.hik_employee_no || '',
        off_day: (staffRow.off_day !== null && staffRow.off_day !== undefined && staffRow.off_day !== '') ? Number(staffRow.off_day) : null
      }
    : {
        id: null,
        name: targetRaw,
        role: 'Sales Representative',
        active: true,
        phone: '',
        email: '',
        address: '',
        start_date: '',
        avatar: '',
        hik_employee_no: '',
        off_day: null
      };

  // Store-wide totals in the selected period for fair benchmarking
  const storeEval = buildStaffEvaluationData({ startDate: startIso, endDate: endIso });
  const storeSummary = storeEval.summary || { totalSalesCount: 0, storeSalesTotal: 0, totalAttended: 0, overallConversionPct: 0 };
  const storeAvgTicket = storeSummary.totalSalesCount > 0
    ? Math.round(storeSummary.storeSalesTotal / storeSummary.totalSalesCount)
    : 0;
  const selfEval = (storeEval.staffEvaluations || []).find(
    (x) => String(x.staff_name || '').trim().toUpperCase() === targetUpper
  );

  // Sales for this rep in period
  const allSalesRaw = db.prepare(`
    SELECT * FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0
      AND UPPER(TRIM(COALESCE(status, ''))) NOT IN ('CANCELLED', 'İPTAL', 'IPTAL')
      AND UPPER(TRIM(COALESCE(sales_staff, ''))) = ?
    ORDER BY id DESC
  `).all(targetUpper);
  const salesList = allSalesRaw.filter((s) => {
    const iso = toIsoDateStr(s.date);
    return iso >= startIso && iso <= endIso;
  });

  const salesCount = salesList.length;
  const salesTotal = salesList.reduce((sum, s) => sum + (parseFloat(s.total_amount) || 0), 0);
  const pendingBalanceTotal = salesList.reduce((sum, s) => sum + Math.max(0, parseFloat(s.balance) || 0), 0);
  const avgTicket = salesCount > 0 ? Math.round(salesTotal / salesCount) : 0;

  // Daily Customer Follow-ups for this rep in period
  const allFuRaw = db.prepare(`
    SELECT * FROM customer_followups
    WHERE UPPER(TRIM(COALESCE(sales_staff, ''))) = ?
    ORDER BY id DESC
  `).all(targetUpper);
  const followupsList = allFuRaw.filter((f) => {
    const iso = toIsoDateStr(f.date);
    return iso >= startIso && iso <= endIso;
  });

  let fuSold = 0;
  let fuNotSold = 0;
  let fuWellDocumented = 0;
  let returnPromisesCount = 0;
  const soldReasonCounts = new Map();
  const notSoldReasonCounts = new Map();
  const lostThemeMap = new Map();

  for (const f of followupsList) {
    const isSold = String(f.sales_status || '').trim().toUpperCase() === 'SOLD';
    const hasProducts = String(f.products || '').trim().length > 0;
    const hasExpl = String(f.explanation || '').trim().length >= 3;
    const sr = String(f.sold_reason || '').trim();
    const nsr = String(f.not_sold_reason || '').trim();
    if (isSold) {
      fuSold += 1;
      if (f.sale_id || hasProducts || (Number(f.baffi_price) || 0) > 0 || sr || hasExpl) fuWellDocumented += 1;
      if (sr) soldReasonCounts.set(sr, (soldReasonCounts.get(sr) || 0) + 1);
    } else {
      fuNotSold += 1;
      if ((nsr || hasExpl) && (hasProducts || (Number(f.customer_price) || 0) > 0 || hasExpl)) fuWellDocumented += 1;
      if (nsr) notSoldReasonCounts.set(nsr, (notSoldReasonCounts.get(nsr) || 0) + 1);
      const theme = classifyFollowupLostTheme(nsr, f.explanation);
      if (theme) {
        if (theme.isReturnPromise) returnPromisesCount += 1;
        if (!lostThemeMap.has(theme.key)) {
          lostThemeMap.set(theme.key, { key: theme.key, label_tr: theme.label_tr, label_en: theme.label_en, count: 0 });
        }
        lostThemeMap.get(theme.key).count += 1;
      }
    }
  }

  const formatReasons = (map, denom) => Array.from(map.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      pct: denom > 0 ? Math.round((count / denom) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const lostThemes = Array.from(lostThemeMap.values())
    .map((t) => ({ ...t, pct: fuNotSold > 0 ? Math.round((t.count / fuNotSold) * 100) : 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const reasons = {
    sold_reasons: formatReasons(soldReasonCounts, fuSold || 1),
    not_sold_reasons: formatReasons(notSoldReasonCounts, fuNotSold || 1),
    lost_themes: lostThemes,
    return_promises_count: returnPromisesCount
  };

  // Offers & Quotes for this rep in period (+ overdue callback detection!)
  const todayIsoNow = toIsoDateStr(getTodayStr());
  const allOffersRaw = db.prepare(`
    SELECT * FROM offers
    WHERE UPPER(TRIM(COALESCE(sales_staff, ''))) = ?
    ORDER BY id DESC
  `).all(targetUpper);
  const offersList = allOffersRaw.filter((o) => {
    const iso = toIsoDateStr(o.date);
    return iso >= startIso && iso <= endIso;
  });
  const isOfferOpen = (o) => {
    const st = String(o.status || '').toUpperCase();
    return !st.includes('SOLD') && !st.includes('SATIL') && !st.includes('CANCEL') && !st.includes('İPTAL') && !st.includes('LOST');
  };
  const openOffersCount = offersList.filter(isOfferOpen).length;
  const overdueOffers = allOffersRaw
    .filter((o) => {
      if (!isOfferOpen(o)) return false;
      const callIso = toIsoDateStr(o.call_date);
      return /^\d{4}-\d{2}-\d{2}$/.test(callIso) && callIso < todayIsoNow;
    })
    .slice(0, 8)
    .map((o) => ({
      id: o.id,
      customer_name: o.customer_name,
      call_date: o.call_date,
      status: o.status,
      items: o.items || ''
    }));

  // PR Outreach & Post-sale Follow-up Calls
  let prContacted = 0;
  let prPending = 0;
  try {
    const prRows = db.prepare(`
      SELECT * FROM pr_logs
      WHERE UPPER(TRIM(COALESCE(staff_name, ''))) = ?
    `).all(targetUpper);
    for (const pr of prRows) {
      const refIso = toIsoDateStr(pr.calling_date || pr.whatsapp_date || pr.voice_date || String(pr.created_at || '').slice(0, 10));
      if (refIso && (refIso < startIso || refIso > endIso)) continue;
      const hasContact = Boolean(
        String(pr.calling_date || '').trim() ||
        String(pr.whatsapp_date || '').trim() ||
        String(pr.voice_date || '').trim() ||
        String(pr.staff_note || '').trim() ||
        String(pr.customer_feedback || '').trim()
      );
      if (hasContact) prContacted += 1;
      else prPending += 1;
    }
  } catch (_) {}

  let saleFollowupCalls = 0;
  try {
    const repSaleIdSet = new Set(allSalesRaw.map((s) => s.id));
    const sfRows = db.prepare('SELECT sale_id, sent_date, staff, created_at FROM sale_followups').all();
    for (const sf of sfRows) {
      const belongs = String(sf.staff || '').trim().toUpperCase() === targetUpper || repSaleIdSet.has(sf.sale_id);
      if (!belongs) continue;
      const sfIso = toIsoDateStr(sf.sent_date || String(sf.created_at || '').slice(0, 10));
      if (sfIso && sfIso >= startIso && sfIso <= endIso) saleFollowupCalls += 1;
    }
  } catch (_) {}

  const outreachStats = {
    total_offers: offersList.length,
    open_offers: openOffersCount,
    overdue_offers: overdueOffers,
    pr_contacted: prContacted,
    pr_pending: prPending,
    sale_followup_calls: saleFollowupCalls
  };

  // Post-Sale Delivery Customer Feedback & Complaints linked to this rep's sales
  const repReceiptSet = new Set(allSalesRaw.map((s) => String(s.receipt_no || '').trim().toUpperCase()).filter(Boolean));
  const negativeNotes = [];
  let positiveFeedbackCount = 0;
  let deliveryCount = 0;
  try {
    const delivRows = db.prepare('SELECT receipt_no, delivery_date, sales_staff, feedback, customer_feedback, created_at FROM deliveries ORDER BY id DESC').all();
    for (const d of delivRows) {
      const rcptU = String(d.receipt_no || '').trim().toUpperCase();
      const belongs = String(d.sales_staff || '').trim().toUpperCase() === targetUpper || (rcptU && repReceiptSet.has(rcptU));
      if (!belongs) continue;
      const dIso = toIsoDateStr(d.delivery_date || String(d.created_at || '').slice(0, 10));
      if (dIso && (dIso < startIso || dIso > endIso)) continue;
      deliveryCount += 1;
      const fbText = [d.customer_feedback, d.feedback].map((x) => String(x || '').trim()).filter(Boolean).join(' — ');
      if (!fbText) continue;
      if (/\b(complain|not happy|unhappy|wrong|damage|broken|delay|late|issue|problem|bad|poor|defect|missing|şikayet|yanlış|hasar|gecik|memnun değil)\b/i.test(fbText)) {
        negativeNotes.push({ receipt_no: d.receipt_no || '-', date: d.delivery_date || '', text: fbText });
      } else if (/\b(happy|satisfied|good|great|thank|love|excellent|awesome|perfect|memnun|teşekkür|harika)\b/i.test(fbText)) {
        positiveFeedbackCount += 1;
      }
    }
  } catch (_) {}

  const linkedComplaints = [];
  try {
    const compRows = db.prepare('SELECT receipt_no, customer_name, item_name, complaint, status, complain_date, created_at FROM complaints ORDER BY id DESC').all();
    for (const c of compRows) {
      const rcptU = String(c.receipt_no || '').trim().toUpperCase();
      if (!rcptU || !repReceiptSet.has(rcptU)) continue;
      const cIso = toIsoDateStr(c.complain_date || String(c.created_at || '').slice(0, 10));
      if (cIso && (cIso < startIso || cIso > endIso)) continue;
      linkedComplaints.push({
        receipt_no: c.receipt_no || '',
        customer_name: c.customer_name || '',
        item_name: c.item_name || '',
        complaint: c.complaint || '',
        status: c.status || ''
      });
    }
  } catch (_) {}

  const postSaleFeedback = {
    delivery_count: deliveryCount,
    negative_notes: negativeNotes.slice(0, 8),
    positive_count: positiveFeedbackCount,
    complaints: linkedComplaints.slice(0, 8)
  };

  // Top products sold by this rep in period
  const prodMap = new Map();
  for (const sale of salesList) {
    let lines = getSaleLineItems(sale.id);
    if (!lines || !lines.length) {
      lines = sale.items ? parseLegacySaleItemsText(sale.items) : [];
    }
    const enriched = lines.map((ln) => ({
      name: ln.name,
      qty: Math.max(1, parseInt(ln.qty, 10) || 1),
      unit_price: Math.max(0, parseFloat(ln.unit_price) || 0),
      isGift: /\b(GIFT|HED[Iİ]YE)\b/i.test(String(ln.name || ''))
    }));
    const pricedSum = enriched.reduce((s, ln) => s + (ln.unit_price > 0 ? ln.qty * ln.unit_price : 0), 0);
    const unpriced = enriched.filter((ln) => ln.unit_price <= 0 && !ln.isGift);
    const saleTotalVal = Math.max(0, parseFloat(sale.total_amount) || 0);
    const rem = Math.max(0, saleTotalVal - pricedSum);
    const unpricedQty = unpriced.reduce((s, ln) => s + ln.qty, 0);
    if (rem > 0 && unpricedQty > 0) {
      const perUnit = rem / unpricedQty;
      unpriced.forEach((ln) => { ln.unit_price = perUnit; });
    }
    for (const ln of enriched) {
      const canon = canonicalizeDemandProductName(ln.name);
      if (!canon) continue;
      if (!prodMap.has(canon)) prodMap.set(canon, { name: canon, qty: 0, revenue: 0 });
      const entry = prodMap.get(canon);
      entry.qty += ln.qty;
      entry.revenue += ln.qty * ln.unit_price;
    }
  }
  const topProducts = Array.from(prodMap.values())
    .map((p) => ({
      name: p.name,
      qty: p.qty,
      revenue: Math.round(p.revenue),
      avg_price: p.qty > 0 ? Math.round(p.revenue / p.qty) : 0
    }))
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 10);

  // Manager notes history across all months for this rep
  const managerNotesHistory = db.prepare(`
    SELECT month_key, attended_customers, manager_note, updated_at
    FROM staff_monthly_metrics
    WHERE UPPER(TRIM(staff_name)) = ?
    ORDER BY month_key DESC
  `).all(targetUpper);
  const managerNoteByMonth = new Map();
  const manualAttendedByMonth = new Map();
  for (const m of managerNotesHistory) {
    managerNoteByMonth.set(m.month_key, m.manager_note || '');
    manualAttendedByMonth.set(m.month_key, parseInt(m.attended_customers, 10) || 0);
  }

  // Attendance summary via Hikvision engine (clamped to earliest attendance_log & staff start_date!)
  let attendance = {
    has_data: false,
    window_start: startIso,
    window_end: endIso,
    present_days: 0,
    on_time_days: 0,
    late_days: 0,
    late_mins: 0,
    absent_days: 0,
    off_days: 0,
    total_hours: 0,
    on_time_pct: 0,
    avg_in_time: '-',
    avg_out_time: '-',
    avg_work_hours: 0,
    missing_out_days: 0,
    recent_days: []
  };
  const attMonthMap = new Map();
  try {
    const minAttRow = db.prepare("SELECT MIN(punch_date) AS d FROM attendance_logs WHERE length(punch_date) = 10").get();
    const minAttIso = minAttRow && minAttRow.d ? minAttRow.d : '';
    let attStart = startIso;
    if (minAttIso && minAttIso > attStart) attStart = minAttIso;
    const staffStartIso = profile.start_date ? toIsoDateStr(profile.start_date) : '';
    if (staffStartIso && /^\d{4}-\d{2}-\d{2}$/.test(staffStartIso) && staffStartIso > attStart) {
      attStart = staffStartIso;
    }
    if (minAttIso && attStart <= endIso) {
      const cfg = hikvisionService.getHikConfig(db);
      const rep = hikvisionService.buildAttendanceReport(db, attStart, endIso, cfg);
      const matchEmp = (row) => {
        if (profile.id && row.staffId && Number(row.staffId) === Number(profile.id)) return true;
        if (profile.hik_employee_no && row.empNo && String(row.empNo).trim() === String(profile.hik_employee_no).trim()) return true;
        return String(row.name || '').trim().toUpperCase() === targetUpper;
      };
      const sumRow = (rep.summary || []).find(matchEmp);
      const empDaily = (rep.daily || []).filter(matchEmp);
      const hasAnyPunches = empDaily.some((d) => (d.punchCount || 0) > 0 || (d.status && !['ABSENT', 'DAY_OFF'].includes(d.status)));
      if (sumRow && hasAnyPunches) {
        let inSum = 0, inCnt = 0, outSum = 0, outCnt = 0, missingOut = 0;
        for (const d of empDaily) {
          const mk = String(d.date || '').slice(0, 7);
          if (!attMonthMap.has(mk)) attMonthMap.set(mk, { present: 0, late: 0, absent: 0 });
          const am = attMonthMap.get(mk);
          if (d.status === 'ABSENT') am.absent += 1;
          else if (!['DAY_OFF', 'HOLIDAY', 'ANNUAL_LEAVE', 'SICK_LEAVE'].includes(d.status)) am.present += 1;
          if (d.status === 'LATE' || (d.lateMins || 0) > 0) am.late += 1;
          if (d.status === 'NO_OUT') missingOut += 1;

          const im = parseHhMmToMins(d.firstIn);
          if (im !== null) { inSum += im; inCnt += 1; }
          const om = parseHhMmToMins(d.lastOut);
          if (om !== null) { outSum += om; outCnt += 1; }
        }
        const presentDays = sumRow.presentDays || 0;
        const onTimeDays = sumRow.onTimeDays || 0;
        attendance = {
          has_data: true,
          window_start: attStart,
          window_end: endIso,
          present_days: presentDays,
          on_time_days: onTimeDays,
          late_days: sumRow.lateDays || 0,
          late_mins: sumRow.lateMins || 0,
          absent_days: sumRow.absentDays || 0,
          off_days: sumRow.offDays || 0,
          total_hours: sumRow.totalHours || 0,
          on_time_pct: presentDays > 0 ? Number(((onTimeDays / presentDays) * 100).toFixed(1)) : 0,
          avg_in_time: inCnt > 0 ? minsToHhMm(inSum / inCnt) : '-',
          avg_out_time: outCnt > 0 ? minsToHhMm(outSum / outCnt) : '-',
          avg_work_hours: presentDays > 0 ? Number(((sumRow.totalHours || 0) / presentDays).toFixed(1)) : 0,
          missing_out_days: missingOut,
          recent_days: empDaily.slice(0, 40)
        };
      }
    }
  } catch (attErr) {
    console.warn('[StaffProfileDetail] attendance warning:', attErr.message);
  }

  // Monthly breakdown across monthKeys (if 1m selected, also check previous month for trend if available)
  const monthlyTrend = monthKeys.map((mk) => {
    const mSales = salesList.filter((s) => toIsoDateStr(s.date).startsWith(mk));
    const mFu = followupsList.filter((f) => toIsoDateStr(f.date).startsWith(mk));
    const mSalesCnt = mSales.length;
    const mSalesTot = mSales.reduce((acc, s) => acc + (parseFloat(s.total_amount) || 0), 0);
    const mManualAtt = manualAttendedByMonth.get(mk) || 0;
    const mAttended = Math.max(mFu.length, mManualAtt, mSalesCnt);
    const mAtt = attMonthMap.get(mk) || { present: 0, late: 0, absent: 0 };
    return {
      month_key: mk,
      attended: mAttended,
      sales_count: mSalesCnt,
      conversion_pct: mAttended > 0 ? Number(((mSalesCnt / mAttended) * 100).toFixed(2)) : 0,
      sales_total: Math.round(mSalesTot),
      avg_ticket: mSalesCnt > 0 ? Math.round(mSalesTot / mSalesCnt) : 0,
      present_days: mAtt.present,
      late_days: mAtt.late,
      absent_days: mAtt.absent,
      manager_note: managerNoteByMonth.get(mk) || ''
    };
  });

  const attendedCustomers = selfEval
    ? selfEval.attended_customers
    : Math.max(followupsList.length, salesCount);
  const attendedSharePct = storeSummary.totalAttended > 0
    ? Number(((attendedCustomers / storeSummary.totalAttended) * 100).toFixed(1))
    : 0;
  const salesCountSharePct = storeSummary.totalSalesCount > 0
    ? Number(((salesCount / storeSummary.totalSalesCount) * 100).toFixed(2))
    : 0;
  const revenueSharePct = storeSummary.storeSalesTotal > 0
    ? Number(((salesTotal / storeSummary.storeSalesTotal) * 100).toFixed(2))
    : 0;
  const conversionPct = attendedCustomers > 0
    ? Number(((salesCount / attendedCustomers) * 100).toFixed(2))
    : 0;

  const kpis = {
    attended_customers: attendedCustomers,
    attended_share_pct: attendedSharePct,
    sales_count: salesCount,
    sales_count_share_pct: salesCountSharePct,
    sales_total: Math.round(salesTotal),
    revenue_share_pct: revenueSharePct,
    avg_ticket: avgTicket,
    store_avg_ticket: storeAvgTicket,
    avg_ticket_diff_pct: storeAvgTicket > 0 ? Math.round(((avgTicket - storeAvgTicket) / storeAvgTicket) * 100) : 0,
    conversion_pct: conversionPct,
    store_conversion_pct: storeSummary.overallConversionPct || 0,
    conversion_diff_pts: Number((conversionPct - (storeSummary.overallConversionPct || 0)).toFixed(2)),
    followup_total: followupsList.length,
    followup_sold: fuSold,
    followup_not_sold: fuNotSold,
    followup_quality_pct: followupsList.length > 0 ? Math.round((fuWellDocumented / followupsList.length) * 100) : 0,
    open_offers_count: openOffersCount,
    total_offers_count: offersList.length,
    pending_balance_total: Math.round(pendingBalanceTotal)
  };

  const systemAssessment = buildStaffSystemAssessment({
    profile,
    period,
    kpis,
    attendance,
    reasons,
    monthlyTrend,
    outreachStats,
    postSaleFeedback
  });

  // Switcher options: ONLY active sales reps (exclude inactive/former staff, Admin, Manager/Assistant, non-sales roles)
  const isActiveSalesRepRow = (s) => {
    if (!s || Number(s.active) !== 1) return false;
    const r = String(s.role || '').toUpperCase();
    const n = String(s.name || '').trim().toUpperCase();
    if (!n || n === 'ADMIN' || n.includes('MÜDÜR') || n.includes('MANAGER')) return false;
    if (r.includes('MANAGER') || r.includes('MÜDÜR') || r.includes('ADMIN') ||
        r.includes('ASISTANT') || r.includes('ASSISTANT') || r.includes('ASİSTAN') ||
        r.includes('KASİYER') || r.includes('CASHIER') || r.includes('SERVİS') || r.includes('SERVICE') ||
        r.includes('MONTAJ') || r.includes('ASSEMBLY') || r.includes('CLEANER') || r.includes('TEMİZLİK') ||
        r.includes('TEMIZLIK') || r.includes('INSTALLER') || r.includes('KURULUM') || r.includes('DRIVER') ||
        r.includes('ŞOFÖR') || r.includes('SOFOR') || r.includes('SECURITY') || r.includes('GÜVENLİK') ||
        r.includes('GUVENLIK') || r.includes('WAREHOUSE') || r.includes('DEPO')) {
      return false;
    }
    return true;
  };
  const activeSalesRepList = allStaffRows.filter(isActiveSalesRepRow).map((s) => s.name);
  const staffSwitcher = activeSalesRepList.length > 0 ? activeSalesRepList : [profile.name];

  return {
    profile,
    staffSwitcher,
    period,
    kpis,
    attendance,
    monthlyTrend,
    reasons,
    outreachStats,
    postSaleFeedback,
    topProducts,
    systemAssessment,
    salesList: salesList.slice(0, 120).map((s) => ({
      id: s.id,
      receipt_no: s.receipt_no,
      date: s.date,
      customer_name: s.customer_name,
      phone: s.phone || '',
      items: s.items || '',
      total_amount: parseFloat(s.total_amount) || 0,
      paid_amount: parseFloat(s.paid_amount) || 0,
      balance: parseFloat(s.balance) || 0,
      status: s.status || ''
    })),
    followupsList: followupsList.slice(0, 150),
    offersList: offersList.slice(0, 80),
    managerNotesHistory: managerNotesHistory.filter((m) => String(m.manager_note || '').trim() !== '')
  };
}

app.get('/api/staff/profile-detail', (req, res) => {
  try {
    if (!isLocalClientReq(req)) {
      return res.status(403).json({
        error: 'Personel detay karnesi yalnızca Ana Terminal PC üzerinden görüntülenebilir. / Staff performance profile is restricted to the Main Terminal PC.',
        hostOnly: true
      });
    }
    const name = String(req.query.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Staff name is required' });
    res.json(buildStaffProfileDetail(name, req.query));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/staff/profile-detail/pdf', (req, res) => {
  try {
    if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
    const name = String(req.query.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Staff name is required' });
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const data = buildStaffProfileDetail(name, req.query);
    const storeName = getStoreNameSafe().toUpperCase();
    const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const fmtN = (v) => '₦ ' + Math.round(Number(v) || 0).toLocaleString('en-US');

    const p = data.profile;
    const k = data.kpis;
    const a = data.attendance;
    const sa = data.systemAssessment;
    const statusBorder = { good: '#16a34a', warn: '#d97706', bad: '#dc2626', info: '#2563eb' };

    const assessmentHtml = (sa.cards || []).map((c) => `
      <div style="border-left:3.5px solid ${statusBorder[c.status] || '#2563eb'}; background:#f8fafc; padding:6px 10px; border-radius:4px; margin-bottom:6px;">
        <div style="font-weight:800; font-size:10px; color:#0f172a;">${esc(isTr ? c.title_tr : c.title_en)}</div>
        <div style="font-size:9.5px; color:#334155; margin-top:2px; line-height:1.4;">${esc(isTr ? c.body_tr : c.body_en)}</div>
      </div>
    `).join('');

    const trendRowsHtml = (data.monthlyTrend || []).map((m) => `
      <tr>
        <td style="font-weight:700;">${esc(m.month_key)}</td>
        <td style="text-align:center;">${m.attended}</td>
        <td style="text-align:center; font-weight:700; color:#2563eb;">${m.sales_count}</td>
        <td style="text-align:center; font-weight:700;">${m.conversion_pct}%</td>
        <td style="text-align:right; font-weight:700;">${fmtN(m.sales_total)}</td>
        <td style="text-align:right;">${fmtN(m.avg_ticket)}</td>
        <td style="text-align:center;">${m.late_days} / ${m.absent_days}</td>
        <td>${esc(m.manager_note || '-')}</td>
      </tr>
    `).join('');

    const prodRowsHtml = (data.topProducts || []).slice(0, 8).map((pr, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td style="font-weight:700;">${esc(pr.name)}</td>
        <td style="text-align:center; font-weight:700;">${pr.qty}</td>
        <td style="text-align:right; font-weight:700;">${fmtN(pr.revenue)}</td>
      </tr>
    `).join('') || `<tr><td colspan="4" style="text-align:center;color:#64748b;">-</td></tr>`;

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(p.name)} - Report Card</title>
    <style>
      @page { size: A4 portrait; margin: 9mm; }
      * { box-sizing: border-box; }
      body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10px; color: #0f172a; margin: 0; }
      .hdr { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1e3a8a; padding-bottom:8px; margin-bottom:10px; }
      .hdr h1 { margin:0; font-size:14px; }
      .sub { color:#475569; font-size:9.5px; margin-top:2px; }
      .profile { display:flex; justify-content:space-between; align-items:center; background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:10px 12px; margin-bottom:10px; }
      .kpis { display:grid; grid-template-columns:repeat(5,1fr); gap:8px; margin-bottom:10px; }
      .kpi { background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:7px 8px; }
      .kpi .lbl { font-size:8px; font-weight:700; color:#64748b; text-transform:uppercase; }
      .kpi .val { font-size:12px; font-weight:800; margin-top:2px; }
      .kpi .sm { font-size:8.5px; color:#475569; margin-top:1px; }
      h2 { font-size:11px; margin:10px 0 6px; color:#1e3a8a; border-bottom:1px solid #e2e8f0; padding-bottom:3px; }
      table { width:100%; border-collapse:collapse; margin-bottom:8px; }
      th { background:#0f172a; color:#fff; padding:5px 6px; font-size:8.5px; text-transform:uppercase; border:1px solid #1e293b; }
      td { border:1px solid #e2e8f0; padding:4px 6px; font-size:9px; }
      tr:nth-child(even) td { background:#f8fafc; }
    </style></head><body>
    <div class="hdr">
      <div>
        <h1>${esc(storeName)} — ${isTr ? 'PERSONEL PERFORMANS KARNESİ' : 'STAFF PERFORMANCE REPORT CARD'}</h1>
        <div class="sub">${isTr ? 'Dönem' : 'Period'}: ${esc(data.period.startDmy)} – ${esc(data.period.endDmy)}</div>
      </div>
      <div style="text-align:right;">
        <div style="display:inline-block; padding:4px 10px; border-radius:6px; background:${sa.grade_color}; color:#fff; font-weight:800; font-size:11px;">
          ${sa.has_score ? `${sa.score}/100 · ${esc(isTr ? sa.grade_tr : sa.grade_en)}` : esc(isTr ? sa.grade_tr : sa.grade_en)}
        </div>
        <div class="sub">${esc(new Date().toLocaleDateString('tr-TR'))}</div>
      </div>
    </div>

    <div class="profile">
      <div>
        <div style="font-size:14px; font-weight:800;">${esc(p.name)} <span style="font-size:10px; font-weight:700; color:#2563eb;">(${esc(p.role)})</span></div>
        <div class="sub">ID: #${esc(p.id || '-')}${p.hik_employee_no ? ` · ${isTr ? 'Cihaz ID' : 'Device ID'}: ${esc(p.hik_employee_no)}` : ''}${p.phone ? ` · Tel: ${esc(p.phone)}` : ''}${p.start_date ? ` · ${isTr ? 'Başlangıç' : 'Start'}: ${esc(p.start_date)}` : ''}</div>
      </div>
      <div style="font-weight:800; color:${p.active ? '#16a34a' : '#dc2626'};">${p.active ? (isTr ? '● AKTİF' : '● ACTIVE') : (isTr ? '● PASİF' : '● INACTIVE')}</div>
    </div>

    <div class="kpis">
      <div class="kpi"><div class="lbl">${isTr ? 'TOPLAM CİRO' : 'REVENUE'}</div><div class="val" style="color:#059669;">${fmtN(k.sales_total)}</div><div class="sm">${isTr ? 'Pay' : 'Share'}: ${k.revenue_share_pct}%</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'SATIŞ / ORT. SEPET' : 'SALES / AVG TICKET'}</div><div class="val" style="color:#2563eb;">${k.sales_count}</div><div class="sm">${fmtN(k.avg_ticket)}</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'DÖNÜŞÜM %' : 'CONVERSION'}</div><div class="val" style="color:#7c3aed;">${k.conversion_pct}%</div><div class="sm">${isTr ? 'Mağaza' : 'Store'}: ${k.store_conversion_pct}%</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'MÜŞTERİ / TAKİP' : 'ATTENDED / FU'}</div><div class="val">${k.attended_customers}</div><div class="sm">${isTr ? 'Kalite' : 'Quality'}: ${k.followup_quality_pct}%</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'DEVAM / DAKİKLİK' : 'ATTENDANCE'}</div><div class="val">${a.has_data ? `${a.on_time_pct}%` : '-'}</div><div class="sm">${a.has_data ? `${a.avg_in_time} – ${a.avg_out_time}` : (isTr ? 'Kayıt yok' : 'No data')}</div></div>
    </div>

    <h2>🤖 ${isTr ? 'OTOMATİK SİSTEM DEĞERLENDİRME NOTU' : 'SYSTEM AUTOMATIC PERFORMANCE ASSESSMENT'}</h2>
    ${(isTr ? sa.narrative_tr : sa.narrative_en) ? `<div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:6px; padding:8px 10px; margin-bottom:8px; font-size:9.5px; line-height:1.45; color:#1e3a8a; font-weight:600;">${esc(isTr ? sa.narrative_tr : sa.narrative_en)}</div>` : ''}
    ${assessmentHtml}

    <h2>📅 ${isTr ? 'AYLIK PERFORMANS ÖZETİ' : 'MONTHLY PERFORMANCE BREAKDOWN'}</h2>
    <table>
      <thead>
        <tr>
          <th style="text-align:left;">${isTr ? 'AY' : 'MONTH'}</th>
          <th>${isTr ? 'MÜŞTERİ' : 'ATTENDED'}</th>
          <th>${isTr ? 'SATIŞ' : 'SALES'}</th>
          <th>${isTr ? 'DÖNÜŞÜM' : 'CONV %'}</th>
          <th style="text-align:right;">${isTr ? 'CİRO' : 'REVENUE'}</th>
          <th style="text-align:right;">${isTr ? 'ORT. SEPET' : 'AVG TICKET'}</th>
          <th>${isTr ? 'GEÇ / DEVAMSIZ' : 'LATE / ABS'}</th>
          <th style="text-align:left;">${isTr ? 'YÖNETİCİ NOTU' : 'MANAGER NOTE'}</th>
        </tr>
      </thead>
      <tbody>${trendRowsHtml}</tbody>
    </table>

    <h2>🏆 ${isTr ? 'EN ÇOK SATTIĞI ÜRÜNLER' : 'TOP SOLD PRODUCTS'}</h2>
    <table>
      <thead><tr><th style="width:6%;">#</th><th style="text-align:left;">${isTr ? 'ÜRÜN / MODEL' : 'PRODUCT'}</th><th style="width:14%;">${isTr ? 'ADET' : 'QTY'}</th><th style="text-align:right;width:24%;">${isTr ? 'CİRO' : 'REVENUE'}</th></tr></thead>
      <tbody>${prodRowsHtml}</tbody>
    </table>
    </body></html>`;

    const safeName = cleanExportPart(p.name).replace(/\s+/g, '_');
    const fileName = `${getStoreNameSafe().replace(/[^a-zA-Z0-9_-]+/g, '_')}_${safeName}_ReportCard_${data.period.code}.pdf`;
    const { pdfPath } = pdfClipboardService.renderHtmlToPdfFile(html, fileName);
    res.download(pdfPath, fileName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/staff/evaluation/excel', async (req, res) => {
  try {
    const data = buildStaffEvaluationData(req.query);
    const isTr = String(req.query.lang || 'en').toLowerCase() === 'tr';
    const storeRow = db.prepare("SELECT value FROM settings WHERE key = 'store_name'").get();
    const storeName = (storeRow && storeRow.value) || 'AykarLite';
    const ExcelJS = require('exceljs');
    const wb = new ExcelJS.Workbook();
    wb.creator = storeName;
    wb.created = new Date();

    const thinBorder = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };
    const estimateRowHeight = (texts, colWidths, minH = 20) => {
      let maxLines = 1;
      texts.forEach((txt, i) => {
        const s = String(txt || '');
        if (!s) return;
        const w = Math.max(10, (colWidths[i] || 20) - 2);
        const lines = s.split('\n').reduce((acc, part) => acc + Math.max(1, Math.ceil(part.length / w)), 0);
        if (lines > maxLines) maxLines = lines;
      });
      return Math.min(220, Math.max(minH, maxLines * 14.5 + 8));
    };
    const safeSheetName = (raw, usedSet) => {
      let base = String(raw || 'Staff').replace(/[\\/?*\[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || 'Staff';
      let name = base;
      let idx = 2;
      while (usedSet.has(name.toUpperCase())) {
        name = `${base.slice(0, 25)} ${idx++}`;
      }
      usedSet.add(name.toUpperCase());
      return name;
    };

    const staffList = data.staffEvaluations || [];
    const detailByStaff = new Map();
    for (const s of staffList) {
      try {
        const det = buildStaffProfileDetail(s.staff_name, {
          period: 'custom',
          startDate: data.startDate,
          endDate: data.endDate
        });
        detailByStaff.set(String(s.staff_name || '').trim().toUpperCase(), det);
      } catch (_) {}
    }

    const usedSheetNames = new Set();
    const overviewTabName = safeSheetName(isTr ? 'GENEL OZET' : 'OVERVIEW', usedSheetNames);
    const ws = wb.addWorksheet(overviewTabName, {
      views: [{ state: 'frozen', ySplit: 4 }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    const ovWidths = [18, 12, 13, 11, 13, 13, 18, 13, 17, 13, 14, 13, 14, 48, 34];
    ws.columns = ovWidths.map((width) => ({ width }));

    // Row 1: Executive Title Banner
    ws.mergeCells('A1:O1');
    const cTitle = ws.getCell('A1');
    cTitle.value = `${storeName.toUpperCase()} — ${isTr ? 'PERSONEL PERFORMANS & KPI DEĞERLENDİRME RAPORU (GENEL + DETAY)' : 'STAFF PERFORMANCE & KPI EVALUATION REPORT (OVERVIEW + DETAILS)'}`;
    cTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    cTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(1).height = 28;

    // Row 2: Period & Store KPIs Strip
    const sum = data.summary || {};
    const storeAvgTicket = (sum.totalSalesCount || 0) > 0 ? Math.round((sum.storeSalesTotal || 0) / sum.totalSalesCount) : 0;
    ws.mergeCells('A2:O2');
    const cSub = ws.getCell('A2');
    cSub.value = isTr
      ? `Dönem: ${isoToDmyServer(data.startDate)} – ${isoToDmyServer(data.endDate)}   |   Toplam Müşteri: ${sum.totalAttended || 0}   |   Toplam Satış: ${sum.totalSalesCount || 0}   |   Genel Dönüşüm: %${sum.overallConversionPct || 0}   |   Toplam Ciro: ₦ ${Math.round(sum.storeSalesTotal || 0).toLocaleString('en-US')}   |   Mağaza Ort. Sepet: ₦ ${storeAvgTicket.toLocaleString('en-US')}`
      : `Period: ${isoToDmyServer(data.startDate)} – ${isoToDmyServer(data.endDate)}   |   Total Attended: ${sum.totalAttended || 0}   |   Total Sales: ${sum.totalSalesCount || 0}   |   Overall Conversion: ${sum.overallConversionPct || 0}%   |   Total Revenue: ₦ ${Math.round(sum.storeSalesTotal || 0).toLocaleString('en-US')}   |   Store Avg Ticket: ₦ ${storeAvgTicket.toLocaleString('en-US')}`;
    cSub.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E3A8A' } };
    cSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
    cSub.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(2).height = 22;

    ws.getRow(3).height = 8;

    // Row 4: Overview Table Headers
    const ovHeaders = isTr
      ? ['SATIŞ TEMSİLCİSİ', 'MÜŞTERİ', 'MÜŞTERİ PAYI', 'SATIŞ ADEDİ', 'DÖNÜŞÜM %', 'SATIŞ PAYI', 'CİRO (₦)', 'CİRO PAYI', 'ORT. SEPET (₦)', 'FU KALİTE %', 'ZAMANINDA %', 'GEÇ / YOK', 'SİSTEM PUANI', 'OTOMATİK SİSTEM DEĞERLENDİRMESİ', 'YÖNETİCİ NOTU']
      : ['SALES REP', 'ATTENDED', 'CUST. SHARE', 'SALES CNT', 'CONV. %', 'SALES SHARE', 'REVENUE (₦)', 'REV. SHARE', 'AVG TICKET (₦)', 'FU QUALITY', 'ON-TIME %', 'LATE / ABS', 'SYSTEM SCORE', 'SYSTEM AUTOMATIC ASSESSMENT', 'MANAGER NOTE'];
    const hdr = ws.getRow(4);
    ovHeaders.forEach((t, i) => { hdr.getCell(i + 1).value = t; });
    hdr.height = 26;
    hdr.eachCell((c) => {
      c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      c.border = thinBorder;
    });

    // Overview Data Rows
    staffList.forEach((s, idx) => {
      const det = detailByStaff.get(String(s.staff_name || '').trim().toUpperCase());
      const dk = (det && det.kpis) || {};
      const da = (det && det.attendance) || {};
      const dsa = (det && det.systemAssessment) || {};
      const avgT = s.sales_count > 0 ? Math.round((s.sales_total || 0) / s.sales_count) : 0;
      const sysScoreText = dsa.has_score ? `${dsa.score}/100 (${isTr ? dsa.grade_tr : dsa.grade_en})` : '-';
      const sysNote = (isTr ? dsa.narrative_tr : dsa.narrative_en) || '';
      const lateAbs = da.has_data ? `${da.late_days || 0} / ${da.absent_days || 0}` : '-';

      const rowVals = [
        s.staff_name,
        s.attended_customers || 0,
        (s.attended_share_pct || 0) / 100,
        s.sales_count || 0,
        (s.personal_conversion_pct || 0) / 100,
        (s.store_success_pct || 0) / 100,
        Math.round(s.sales_total || 0),
        (s.revenue_share_pct || 0) / 100,
        avgT,
        (dk.followup_quality_pct || 0) / 100,
        da.has_data ? ((da.on_time_pct || 0) / 100) : '-',
        lateAbs,
        sysScoreText,
        sysNote,
        s.manager_note || ''
      ];
      const r = ws.addRow(rowVals);
      r.height = estimateRowHeight([s.staff_name, '', '', '', '', '', '', '', '', '', '', '', sysScoreText, sysNote, s.manager_note || ''], ovWidths, 28);
      r.eachCell((c, colNum) => {
        c.font = { name: 'Calibri', size: 9.5, bold: [1, 7, 13].includes(colNum) };
        c.border = thinBorder;
        c.alignment = {
          vertical: 'middle',
          horizontal: [1, 14, 15].includes(colNum) ? 'left' : ([7, 9].includes(colNum) ? 'right' : 'center'),
          wrapText: [13, 14, 15].includes(colNum)
        };
        if (idx % 2 === 1) {
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });
      r.getCell(2).numFmt = '0';
      r.getCell(3).numFmt = '0.0%';
      r.getCell(4).numFmt = '0';
      r.getCell(5).numFmt = '0.0%';
      r.getCell(6).numFmt = '0.0%';
      r.getCell(7).numFmt = '₦#,##0';
      r.getCell(8).numFmt = '0.0%';
      r.getCell(9).numFmt = '₦#,##0';
      r.getCell(10).numFmt = '0%';
      if (da.has_data) r.getCell(11).numFmt = '0.0%';
      if (dsa.has_score) {
        const scColor = dsa.score >= 86 ? 'FF16A34A' : (dsa.score >= 74 ? 'FF2563EB' : (dsa.score >= 60 ? 'FFD97706' : 'FFDC2626'));
        r.getCell(13).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: scColor } };
      }
    });

    // Overview Total Row
    const tot = ws.addRow([
      isTr ? 'TOPLAM / MAĞAZA ORT.' : 'TOTAL / STORE AVG',
      sum.totalAttended || 0,
      1,
      sum.totalSalesCount || 0,
      (sum.overallConversionPct || 0) / 100,
      1,
      Math.round(sum.storeSalesTotal || 0),
      1,
      storeAvgTicket,
      '', '', '', '',
      isTr ? 'Her personelin ayrıntılı karnesi kendi sekmesinde yer alır.' : 'See individual staff tabs for full deep-dive report cards.',
      ''
    ]);
    tot.height = 24;
    tot.eachCell((c, colNum) => {
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      c.border = thinBorder;
      c.alignment = {
        vertical: 'middle',
        horizontal: [1, 14, 15].includes(colNum) ? 'left' : ([7, 9].includes(colNum) ? 'right' : 'center')
      };
    });
    tot.getCell(2).numFmt = '0';
    tot.getCell(3).numFmt = '0.0%';
    tot.getCell(4).numFmt = '0';
    tot.getCell(5).numFmt = '0.0%';
    tot.getCell(6).numFmt = '0.0%';
    tot.getCell(7).numFmt = '₦#,##0';
    tot.getCell(8).numFmt = '0.0%';
    tot.getCell(9).numFmt = '₦#,##0';

    // =========================================================================
    // INDIVIDUAL PER-STAFF DEEP-DIVE TABS (ONE SHEET PER SALES REP)
    // =========================================================================
    const addSectionHeader = (sheet, titleText, colCount = 8) => {
      const r = sheet.addRow([titleText]);
      sheet.mergeCells(r.number, 1, r.number, colCount);
      const cell = r.getCell(1);
      cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      r.height = 22;
      return r;
    };

    const addTableHeader = (sheet, cols) => {
      const r = sheet.addRow(cols);
      r.height = 21;
      r.eachCell((c) => {
        c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
        c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        c.border = thinBorder;
      });
      return r;
    };

    const statusFillMap = {
      good: 'FFF0FDF4',
      warn: 'FFFFFBEB',
      bad:  'FFFEF2F2',
      info: 'FFEFF6FF'
    };

    for (const s of staffList) {
      const det = detailByStaff.get(String(s.staff_name || '').trim().toUpperCase());
      if (!det) continue;
      const p = det.profile || {};
      const k = det.kpis || {};
      const a = det.attendance || {};
      const sa = det.systemAssessment || { cards: [] };

      const tabName = safeSheetName(p.name || s.staff_name, usedSheetNames);
      const sws = wb.addWorksheet(tabName, {
        pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
      });
      const colW = [14, 18, 22, 26, 22, 16, 16, 20];
      sws.columns = colW.map((width) => ({ width }));

      // Banner
      sws.mergeCells('A1:F1');
      const b1 = sws.getCell('A1');
      b1.value = `${storeName.toUpperCase()} — ${p.name} (${p.role || 'Sales Rep'}) · ${isTr ? 'PERSONEL PERFORMANS KARNESİ' : 'STAFF PERFORMANCE REPORT CARD'}`;
      b1.font = { name: 'Calibri', size: 12.5, bold: true, color: { argb: 'FFFFFFFF' } };
      b1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      b1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      sws.mergeCells('G1:H1');
      const bScore = sws.getCell('G1');
      const scoreHex = sa.has_score
        ? (sa.score >= 86 ? 'FF16A34A' : (sa.score >= 74 ? 'FF2563EB' : (sa.score >= 60 ? 'FFD97706' : 'FFDC2626')))
        : 'FF475569';
      bScore.value = sa.has_score
        ? `${isTr ? 'SİSTEM PUANI' : 'SCORE'}: ${sa.score}/100 (${isTr ? sa.grade_tr : sa.grade_en})`
        : (isTr ? 'VERİ BEKLENİYOR' : 'INSUFFICIENT DATA');
      bScore.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
      bScore.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: scoreHex } };
      bScore.alignment = { vertical: 'middle', horizontal: 'center' };
      sws.getRow(1).height = 28;

      // Profile Info Line
      sws.mergeCells('A2:H2');
      const pInfo = sws.getCell('A2');
      pInfo.value = [
        `ID: #${p.id || '-'}`,
        p.hik_employee_no ? `${isTr ? 'Cihaz ID' : 'Device ID'}: ${p.hik_employee_no}` : '',
        p.phone ? `${isTr ? 'Tel' : 'Phone'}: ${p.phone}` : '',
        p.email ? `E-mail: ${p.email}` : '',
        p.start_date ? `${isTr ? 'Başlangıç' : 'Start'}: ${p.start_date}` : '',
        `${isTr ? 'Dönem' : 'Period'}: ${det.period.startDmy} – ${det.period.endDmy}`
      ].filter(Boolean).join('   |   ');
      pInfo.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E3A8A' } };
      pInfo.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
      pInfo.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      sws.getRow(2).height = 21;

      sws.addRow([]);

      // KPI Summary Block
      addSectionHeader(sws, isTr ? '1. TEMEL PERFORMANS GÖSTERGELERİ (KPI)' : '1. KEY PERFORMANCE INDICATORS (KPI)');
      addTableHeader(sws, isTr
        ? ['TOPLAM CİRO', 'CİRO PAYI', 'SATIŞ ADEDİ', 'ORT. SEPET', 'İLGİLENİLEN MÜŞTERİ', 'DÖNÜŞÜM % (MAĞAZA)', 'FOLLOW-UP KALİTE', 'DEVAM / GİRİŞ-ÇIKIŞ']
        : ['REVENUE', 'REV. SHARE', 'SALES COUNT', 'AVG TICKET', 'ATTENDED CLIENTS', 'CONVERSION (STORE)', 'FOLLOW-UP QUALITY', 'ATTENDANCE / HOURS']
      );
      const kpiRow = sws.addRow([
        Math.round(k.sales_total || 0),
        (k.revenue_share_pct || 0) / 100,
        `${k.sales_count || 0} (${k.sales_count_share_pct || 0}%)`,
        Math.round(k.avg_ticket || 0),
        `${k.attended_customers || 0} (${k.attended_share_pct || 0}%)`,
        `${k.conversion_pct || 0}% (${isTr ? 'Ort' : 'Avg'}: ${k.store_conversion_pct || 0}%)`,
        `${k.followup_quality_pct || 0}%`,
        a.has_data ? `${a.on_time_pct}% (${a.avg_in_time}-${a.avg_out_time})` : (isTr ? 'Kayıt yok' : 'No data')
      ]);
      kpiRow.height = 24;
      kpiRow.eachCell((c) => {
        c.font = { name: 'Calibri', size: 10, bold: true };
        c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        c.border = thinBorder;
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      });
      kpiRow.getCell(1).numFmt = '₦#,##0';
      kpiRow.getCell(2).numFmt = '0.0%';
      kpiRow.getCell(4).numFmt = '₦#,##0';

      sws.addRow([]);

      // System Automatic Assessment Section
      addSectionHeader(sws, isTr ? '2. OTOMATİK SİSTEM DEĞERLENDİRMESİ & YÖNETİCİ NOTU' : '2. SYSTEM AUTOMATIC ASSESSMENT & MANAGER NOTE');
      const narrTxt = isTr ? (sa.narrative_tr || '') : (sa.narrative_en || '');
      if (narrTxt) {
        const nr = sws.addRow([`${isTr ? 'Yönetici Özeti' : 'Executive Summary'}: ${narrTxt}`]);
        sws.mergeCells(nr.number, 1, nr.number, 8);
        nr.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E3A8A' } };
        nr.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
        nr.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        nr.getCell(1).border = thinBorder;
        nr.height = estimateRowHeight([narrTxt], [138], 30);
      }
      for (const card of (sa.cards || [])) {
        const title = isTr ? card.title_tr : card.title_en;
        const body = isTr ? card.body_tr : card.body_en;
        const cr = sws.addRow([title, '', body]);
        sws.mergeCells(cr.number, 1, cr.number, 2);
        sws.mergeCells(cr.number, 3, cr.number, 8);
        const bg = statusFillMap[card.status] || 'FFF8FAFC';
        cr.getCell(1).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
        cr.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cr.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        cr.getCell(1).border = thinBorder;
        cr.getCell(3).font = { name: 'Calibri', size: 9.5, color: { argb: 'FF1E293B' } };
        cr.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cr.getCell(3).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        cr.getCell(3).border = thinBorder;
        cr.height = estimateRowHeight([title, body], [30, 108], 24);
      }
      if (s.manager_note) {
        const mr = sws.addRow([isTr ? 'Yönetici Notu' : 'Manager Note', '', s.manager_note]);
        sws.mergeCells(mr.number, 1, mr.number, 2);
        sws.mergeCells(mr.number, 3, mr.number, 8);
        mr.getCell(1).font = { name: 'Calibri', size: 9.5, bold: true };
        mr.getCell(1).border = thinBorder;
        mr.getCell(3).font = { name: 'Calibri', size: 9.5 };
        mr.getCell(3).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        mr.getCell(3).border = thinBorder;
        mr.height = estimateRowHeight([s.manager_note], [108], 22);
      }

      sws.addRow([]);

      // Lost-Sale Themes & Top Sold Products
      const themes = (det.reasons && det.reasons.lost_themes) || [];
      if (themes.length > 0) {
        addSectionHeader(sws, isTr ? '3. SATILMAMA NEDENLERİ ANALİZİ (YAZILAN FOLLOW-UP NOTLARINDAN)' : '3. LOST-SALE THEMES ANALYSIS (FROM WRITTEN FOLLOW-UP NOTES)');
        addTableHeader(sws, isTr ? ['TEMA / NEDEN', '', '', 'ADET', 'ORAN %', '', '', ''] : ['THEME / REASON', '', '', 'COUNT', 'SHARE %', '', '', '']);
        for (const t of themes) {
          const tr = sws.addRow([isTr ? t.label_tr : t.label_en, '', '', t.count, (t.pct || 0) / 100]);
          sws.mergeCells(tr.number, 1, tr.number, 3);
          tr.getCell(1).border = thinBorder;
          tr.getCell(1).font = { name: 'Calibri', size: 9.5, bold: true };
          tr.getCell(4).border = thinBorder;
          tr.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
          tr.getCell(5).border = thinBorder;
          tr.getCell(5).numFmt = '0%';
          tr.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
          tr.height = 19;
        }
        sws.addRow([]);
      }

      const topProds = det.topProducts || [];
      if (topProds.length > 0) {
        addSectionHeader(sws, isTr ? '4. EN ÇOK SATTIĞI ÜRÜNLER' : '4. TOP SOLD PRODUCTS');
        addTableHeader(sws, isTr ? ['#', 'ÜRÜN / MODEL', '', '', 'SATILAN ADET', 'TOPLAM CİRO (₦)', 'ORT. FİYAT (₦)', ''] : ['#', 'PRODUCT / MODEL', '', '', 'QTY SOLD', 'REVENUE (₦)', 'AVG PRICE (₦)', '']);
        topProds.forEach((pr, idx) => {
          const prRow = sws.addRow([idx + 1, pr.name, '', '', pr.qty, pr.revenue, pr.avg_price]);
          sws.mergeCells(prRow.number, 2, prRow.number, 4);
          [1, 2, 5, 6, 7].forEach((ci) => { prRow.getCell(ci).border = thinBorder; });
          prRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
          prRow.getCell(2).font = { name: 'Calibri', size: 9.5, bold: true };
          prRow.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
          prRow.getCell(6).numFmt = '₦#,##0';
          prRow.getCell(7).numFmt = '₦#,##0';
          prRow.height = 19;
        });
        sws.addRow([]);
      }

      // Sales Receipts Table
      const sList = det.salesList || [];
      addSectionHeader(sws, `${isTr ? '5. SATIŞ MAKBUZLARI' : '5. SALES RECEIPTS'} (${sList.length})`);
      addTableHeader(sws, isTr
        ? ['TARİH', 'MAKBUZ NO', 'MÜŞTERİ', 'ÜRÜNLER', 'DURUM', 'TOPLAM (₦)', 'ÖDENEN (₦)', 'KALAN (₦)']
        : ['DATE', 'RECEIPT NO', 'CUSTOMER', 'ITEMS', 'STATUS', 'TOTAL (₦)', 'PAID (₦)', 'BALANCE (₦)']
      );
      if (sList.length === 0) {
        const er = sws.addRow([isTr ? 'Bu dönemde satış yok.' : 'No sales in this period.']);
        sws.mergeCells(er.number, 1, er.number, 8);
      } else {
        sList.forEach((sl, idx) => {
          const cleanItems = String(sl.items || '').replace(/@\s*[\d.,]+/g, '').trim();
          const sr = sws.addRow([sl.date, sl.receipt_no, sl.customer_name, cleanItems, sl.status || '-', sl.total_amount, sl.paid_amount, sl.balance]);
          sr.height = estimateRowHeight([sl.date, sl.receipt_no, sl.customer_name, cleanItems, sl.status || '', '', '', ''], colW, 20);
          sr.eachCell((c, ci) => {
            c.font = { name: 'Calibri', size: 9 };
            c.border = thinBorder;
            c.alignment = { vertical: 'middle', horizontal: [6, 7, 8].includes(ci) ? 'right' : ([1, 2, 5].includes(ci) ? 'center' : 'left'), wrapText: [3, 4].includes(ci) };
            if (idx % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          });
          sr.getCell(6).numFmt = '₦#,##0';
          sr.getCell(7).numFmt = '₦#,##0';
          sr.getCell(8).numFmt = '₦#,##0';
        });
      }

      sws.addRow([]);

      // Daily Follow-ups Table
      const fuList = det.followupsList || [];
      addSectionHeader(sws, `${isTr ? '6. GÜNLÜK MÜŞTERİ TAKİP KAYITLARI (DAILY FOLLOW-UP)' : '6. DAILY CUSTOMER FOLLOW-UP RECORDS'} (${fuList.length})`);
      addTableHeader(sws, isTr
        ? ['TARİH', 'MÜŞTERİ', 'DURUM', 'SEBEP', 'AÇIKLAMA', 'ÜRÜNLER', 'BAFFI FİYAT', 'MÜŞTERİ TEKLİF']
        : ['DATE', 'CUSTOMER', 'STATUS', 'REASON', 'EXPLANATION', 'PRODUCTS', 'BAFFI PRICE', 'CUST. PRICE']
      );
      if (fuList.length === 0) {
        const er = sws.addRow([isTr ? 'Bu dönemde takip kaydı yok.' : 'No follow-up records in this period.']);
        sws.mergeCells(er.number, 1, er.number, 8);
      } else {
        fuList.forEach((f, idx) => {
          const isSold = String(f.sales_status || '').toUpperCase() === 'SOLD';
          const reason = isSold ? (f.sold_reason || '') : (f.not_sold_reason || '');
          const fr = sws.addRow([f.date, f.customer_name, f.sales_status, reason, f.explanation || '', f.products || '', Number(f.baffi_price) || null, Number(f.customer_price) || null]);
          fr.height = estimateRowHeight([f.date, f.customer_name, f.sales_status, reason, f.explanation || '', f.products || '', '', ''], colW, 20);
          fr.eachCell((c, ci) => {
            c.font = { name: 'Calibri', size: 9 };
            c.border = thinBorder;
            c.alignment = { vertical: 'middle', horizontal: [7, 8].includes(ci) ? 'right' : ([1, 3].includes(ci) ? 'center' : 'left'), wrapText: [2, 4, 5, 6].includes(ci) };
            if (idx % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          });
          fr.getCell(3).font = { name: 'Calibri', size: 9, bold: true, color: { argb: isSold ? 'FF16A34A' : 'FFDC2626' } };
          if (fr.getCell(7).value != null) fr.getCell(7).numFmt = '₦#,##0';
          if (fr.getCell(8).value != null) fr.getCell(8).numFmt = '₦#,##0';
        });
      }

      // Attendance Table (if available)
      const attDays = (a.has_data && Array.isArray(a.recent_days)) ? a.recent_days : [];
      if (attDays.length > 0) {
        sws.addRow([]);
        addSectionHeader(sws, `${isTr ? '7. GİRİŞ / ÇIKIŞ & DEVAM KAYITLARI' : '7. ATTENDANCE & CHECK-IN / OUT LOGS'} (${a.present_days} ${isTr ? 'gün' : 'days'} · ${a.on_time_pct}% ${isTr ? 'zamanında' : 'on-time'})`);
        addTableHeader(sws, isTr
          ? ['TARİH', 'GİRİŞ', 'ÇIKIŞ', 'ÇALIŞMA (SAAT)', 'GEÇ KALMA (DK)', 'DURUM', 'NOT', '']
          : ['DATE', 'CHECK-IN', 'CHECK-OUT', 'HOURS', 'LATE (MIN)', 'STATUS', 'NOTE', '']
        );
        attDays.forEach((ad, idx) => {
          const ar = sws.addRow([isoToDmyServer(ad.date), ad.firstIn || '-', ad.lastOut || '-', ad.workHours || 0, ad.lateMins || 0, ad.status || '-', ad.overrideNote || '']);
          sws.mergeCells(ar.number, 7, ar.number, 8);
          ar.eachCell((c, ci) => {
            c.font = { name: 'Calibri', size: 9 };
            c.border = thinBorder;
            c.alignment = { vertical: 'middle', horizontal: ci === 7 ? 'left' : 'center' };
            if (idx % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          });
          ar.height = 19;
        });
      }
    }

    const buf = await wb.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, buildExportFileName([storeName, isTr ? 'Personel Performans KPI' : 'Staff KPI Evaluation', formatExportDateRange(data.startDate, data.endDate)], 'xlsx'));
    res.send(Buffer.from(buf));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// PRODUCT DEMAND (Host Terminal): sold products + daily follow-up interest
// =========================================================================
function normalizeDemandProductName(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/\(\s*(GIFT|HEDİYE|HEDIYE|PAID|PRODUCTION)[^)]*\)/gi, ' ')
    .replace(/\b(GIFT|HEDİYE|HEDIYE|PRODUCTION|REFURBISHMENT)\b/gi, ' ')
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Collapse SET / 3.3.1.1 / 3 3 1 1 spelling variants into one model key.
 *  Keeps distinct piece sales (SINGLES, TEKLI, 3 SEATER, ARMCHAIR, COMBO, BED, …). */
function canonicalizeDemandProductName(raw) {
  let s = normalizeDemandProductName(raw);
  if (!s) return '';

  // Common typo: "SOFA ET" / "BED ET" meant SET
  s = s.replace(/\b(SOFA|BED|TABLE|DINING)\s+ET\b/g, '$1 SET');

  let prev = '';
  while (s !== prev) {
    prev = s;
    // Strip SET anywhere (FLORANSA SOFA SET → FLORANSA SOFA)
    s = s.replace(/\bSET\b/g, ' ').replace(/\s+/g, ' ').trim();
    // Strip trailing seating layout codes: 3.3.1.1 → 3 3 1 1, or "SET 3"
    s = s.replace(/(?:\s+\d{1,2})+$/g, '').trim();
  }

  // Do not merge clearly different piece types into the sofa model
  // (SINGLES / TEKLI / ARMCHAIR / CHAIR stay as typed after SET strip)
  return s;
}

function splitDemandProductTokens(raw) {
  return String(raw || '')
    .split(/(?:[,+/|\n]+|\s+&\s+|\s+AND\s+)/i)
    .map((p) => canonicalizeDemandProductName(p))
    .filter((p) => p && p.length >= 2);
}

function shiftMonthKey(monthKey, deltaMonths) {
  const [y, m] = String(monthKey).split('-').map((x) => parseInt(x, 10));
  const d = new Date(y, (m - 1) + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function aggregateSoldProductsForMonth(monthKey) {
  const [yr, mo] = String(monthKey).split('-');
  const pattern = `%.${mo}.${yr}`;
  const map = new Map();
  const bump = (nameRaw, qty, unitPrice) => {
    const name = canonicalizeDemandProductName(nameRaw);
    if (!name) return;
    const q = Math.max(1, parseInt(qty, 10) || 1);
    const price = Math.max(0, parseFloat(unitPrice) || 0);
    if (!map.has(name)) {
      map.set(name, {
        name,
        sold_qty: 0,
        sold_revenue: 0,
        priced_qty: 0,
        priced_revenue: 0,
        sale_lines: 0
      });
    }
    const e = map.get(name);
    e.sold_qty += q;
    e.sold_revenue += q * price;
    e.sale_lines += 1;
    if (price > 0) {
      e.priced_qty += q;
      e.priced_revenue += q * price;
    }
  };

  const sales = db.prepare(`
    SELECT id, items, total_amount FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0 AND date LIKE ?
  `).all(pattern);

  for (const sale of sales) {
    let lines = getSaleLineItems(sale.id);
    if (!lines || !lines.length) {
      lines = sale.items ? parseLegacySaleItemsText(sale.items) : [];
    }
    if (!lines.length) continue;

    // Fill missing @ unit prices from remaining sale total (common for older receipts)
    const enriched = lines.map((ln) => ({
      name: ln.name,
      qty: Math.max(1, parseInt(ln.qty, 10) || 1),
      unit_price: Math.max(0, parseFloat(ln.unit_price) || 0),
      isGift: /\b(GIFT|HED[Iİ]YE)\b/i.test(String(ln.name || ''))
    }));
    const pricedSum = enriched.reduce((s, ln) => s + (ln.unit_price > 0 ? ln.qty * ln.unit_price : 0), 0);
    const unpriced = enriched.filter((ln) => ln.unit_price <= 0 && !ln.isGift);
    const saleTotal = Math.max(0, parseFloat(sale.total_amount) || 0);
    const remainder = Math.max(0, saleTotal - pricedSum);
    const unpricedQty = unpriced.reduce((s, ln) => s + ln.qty, 0);
    if (remainder > 0 && unpricedQty > 0) {
      const perUnit = remainder / unpricedQty;
      unpriced.forEach((ln) => { ln.unit_price = perUnit; });
    }

    enriched.forEach((ln) => bump(ln.name, ln.qty, ln.unit_price));
  }
  return map;
}

function aggregateFollowupProductsForMonth(monthKey) {
  const [yr, mo] = String(monthKey).split('-');
  const pattern = `%.${mo}.${yr}`;
  const map = new Map();
  // Count ONLY unsold walk-in interest so sold items are never double-counted
  const rows = db.prepare(`
    SELECT products FROM customer_followups
    WHERE date LIKE ?
      AND TRIM(COALESCE(products, '')) != ''
      AND sale_id IS NULL
      AND UPPER(TRIM(COALESCE(sales_status, ''))) != 'SOLD'
  `).all(pattern);
  rows.forEach((r) => {
    splitDemandProductTokens(r.products).forEach((name) => {
      map.set(name, (map.get(name) || 0) + 1);
    });
  });
  return map;
}

function buildProductDemandPayload(monthKey) {
  const prevKey = shiftMonthKey(monthKey, -1);
  const sold = aggregateSoldProductsForMonth(monthKey);
  const prevSold = aggregateSoldProductsForMonth(prevKey);
  const fu = aggregateFollowupProductsForMonth(monthKey);
  const prevFu = aggregateFollowupProductsForMonth(prevKey);

  // Show only products that actually sold in this month, enriched with unsold Follow-up interest
  const names = new Set([...sold.keys()]);
  const products = Array.from(names).map((name) => {
    const cur = sold.get(name) || { sold_qty: 0, sold_revenue: 0, priced_qty: 0, priced_revenue: 0, sale_lines: 0 };
    const prev = prevSold.get(name) || { sold_qty: 0, sold_revenue: 0, priced_qty: 0, priced_revenue: 0, sale_lines: 0 };
    const followup_mentions = fu.get(name) || 0;
    const prev_followup_mentions = prevFu.get(name) || 0;
    const avg_unit_price = cur.priced_qty > 0 ? Math.round(cur.priced_revenue / cur.priced_qty) : 0;
    const prev_avg_unit_price = prev.priced_qty > 0 ? Math.round(prev.priced_revenue / prev.priced_qty) : 0;
    return {
      name,
      sold_qty: cur.sold_qty,
      sold_revenue: Math.round(cur.sold_revenue),
      avg_unit_price,
      sale_lines: cur.sale_lines,
      followup_mentions,
      prev_sold_qty: prev.sold_qty,
      prev_sold_revenue: Math.round(prev.sold_revenue),
      prev_avg_unit_price,
      prev_followup_mentions,
      demand_score: cur.sold_qty + followup_mentions
    };
  }).filter((p) => p.sold_qty > 0)
    .sort((a, b) => b.demand_score - a.demand_score || b.sold_qty - a.sold_qty || b.sold_revenue - a.sold_revenue || a.name.localeCompare(b.name));

  const totalSoldQty = products.reduce((s, p) => s + p.sold_qty, 0);
  const totalRevenue = products.reduce((s, p) => s + p.sold_revenue, 0);
  const totalFollowups = products.reduce((s, p) => s + p.followup_mentions, 0);
  const top = products[0] || null;

  // Available months from current calendar month + sales + follow-ups
  const curNow = new Date();
  const curMonthKey = `${curNow.getFullYear()}-${String(curNow.getMonth() + 1).padStart(2, '0')}`;
  const monthSet = new Set([curMonthKey, monthKey, prevKey]);
  db.prepare(`
    SELECT DISTINCT (substr(date, 7, 4) || '-' || substr(date, 4, 2)) as mk
    FROM sales WHERE COALESCE(is_cancelled, 0) = 0 AND length(date) >= 10
  `).all().forEach((r) => { if (r.mk && /^\d{4}-\d{2}$/.test(r.mk)) monthSet.add(r.mk); });
  db.prepare(`
    SELECT DISTINCT (substr(date, 7, 4) || '-' || substr(date, 4, 2)) as mk
    FROM customer_followups WHERE length(date) >= 10
  `).all().forEach((r) => { if (r.mk && /^\d{4}-\d{2}$/.test(r.mk)) monthSet.add(r.mk); });

  return {
    month_key: monthKey,
    prev_month_key: prevKey,
    availableMonths: Array.from(monthSet).sort().reverse(),
    summary: {
      unique_products: products.filter((p) => p.sold_qty > 0 || p.followup_mentions > 0).length,
      sold_qty: totalSoldQty,
      sold_revenue: totalRevenue,
      followup_mentions: totalFollowups,
      top_product: top ? top.name : '',
      top_sold_qty: top ? top.sold_qty : 0
    },
    products
  };
}

app.get('/api/product-demand', (req, res) => {
  try {
    if (!isLocalClientReq(req)) {
      return res.status(403).json({
        error: 'Ürün talep analizi yalnızca Ana Terminal PC üzerinden görüntülenebilir. / Product demand is restricted to the Main Terminal PC.',
        hostOnly: true
      });
    }
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthKey = /^\d{4}-\d{2}$/.test(String(req.query.month || '')) ? String(req.query.month) : defaultMonth;
    res.json(buildProductDemandPayload(monthKey));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function getFilteredProductDemandData(reqQuery) {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthKey = /^\d{4}-\d{2}$/.test(String(reqQuery.month || '')) ? String(reqQuery.month) : defaultMonth;
  const search = String(reqQuery.search || '').trim().toLowerCase();
  const sort = String(reqQuery.sort || 'demand').trim().toLowerCase();
  const payload = buildProductDemandPayload(monthKey);
  let rows = Array.isArray(payload.products) ? payload.products.slice() : [];
  if (search) rows = rows.filter(r => String(r.name || '').toLowerCase().includes(search));
  rows.sort((a, b) => {
    if (sort === 'qty') return (b.sold_qty || 0) - (a.sold_qty || 0) || (b.sold_revenue || 0) - (a.sold_revenue || 0);
    if (sort === 'revenue') return (b.sold_revenue || 0) - (a.sold_revenue || 0) || (b.sold_qty || 0) - (a.sold_qty || 0);
    if (sort === 'followup') return (b.followup_mentions || 0) - (a.followup_mentions || 0) || (b.sold_qty || 0) - (a.sold_qty || 0);
    return (b.demand_score || 0) - (a.demand_score || 0) || (b.sold_qty || 0) - (a.sold_qty || 0);
  });
  return { monthKey, payload, rows };
}

app.get('/api/product-demand/pdf', (req, res) => {
  try {
    if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const { monthKey, payload, rows } = getFilteredProductDemandData(req.query);
    const storeName = getStoreNameSafe().toUpperCase();
    const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const fmtN = (v) => (Number(v) || 0) > 0 ? '₦ ' + Math.round(Number(v)).toLocaleString('en-US') : '-';
    const sum = payload.summary || {};
    const totQty = rows.reduce((a, r) => a + (Number(r.sold_qty) || 0), 0);
    const totRev = rows.reduce((a, r) => a + (Number(r.sold_revenue) || 0), 0);
    const totFu = rows.reduce((a, r) => a + (Number(r.followup_mentions) || 0), 0);
    const totPrevQty = rows.reduce((a, r) => a + (Number(r.prev_sold_qty) || 0), 0);

    const bodyRows = rows.length === 0
      ? `<tr><td colspan="9" style="text-align:center;padding:18px;color:#64748b;">${isTr ? 'Veri bulunamadı.' : 'No product data found.'}</td></tr>`
      : rows.map((r, i) => {
        const delta = (Number(r.sold_qty) || 0) - (Number(r.prev_sold_qty) || 0);
        let trend = '•', trendCol = '#64748b';
        if (delta > 0) { trend = `▲ +${delta}`; trendCol = '#059669'; }
        else if (delta < 0) { trend = `▼ ${delta}`; trendCol = '#dc2626'; }
        else if ((Number(r.sold_qty) || 0) > 0 || (Number(r.prev_sold_qty) || 0) > 0) { trend = '▬ 0'; }
        return `<tr>
          <td style="text-align:center;color:#64748b;font-weight:700;">${i + 1}</td>
          <td style="font-weight:700;">${esc(r.name)}</td>
          <td style="text-align:center;font-weight:700;color:${(r.sold_qty || 0) > 0 ? '#059669' : '#64748b'};">${r.sold_qty || 0}</td>
          <td style="text-align:right;font-weight:700;">${(r.sold_revenue || 0) > 0 ? '₦ ' + Math.round(r.sold_revenue).toLocaleString('en-US') : '₦ 0'}</td>
          <td style="text-align:right;color:#334155;">${fmtN(r.avg_unit_price)}</td>
          <td style="text-align:center;font-weight:700;color:${(r.followup_mentions || 0) > 0 ? '#d97706' : '#64748b'};">${r.followup_mentions || 0}</td>
          <td style="text-align:center;color:#475569;">${r.prev_sold_qty || 0}</td>
          <td style="text-align:right;color:#475569;">${fmtN(r.prev_avg_unit_price)}</td>
          <td style="text-align:center;font-weight:700;color:${trendCol};">${trend}</td>
        </tr>`;
      }).join('');

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(storeName)} - Product Demand (${esc(monthKey)})</title>
    <style>
      @page { size: A4 landscape; margin: 8mm; }
      * { box-sizing: border-box; }
      body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10px; color: #0f172a; margin: 0; }
      .hdr { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #1e3a8a; padding-bottom: 6px; margin-bottom: 8px; }
      .hdr h1 { font-size: 14px; margin: 0; color: #0f172a; }
      .hdr .meta { font-size: 10px; color: #475569; font-weight: 600; }
      .kpis { display: flex; gap: 10px; margin-bottom: 10px; }
      .kpi { flex: 1; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; }
      .kpi .lbl { font-size: 8.5px; color: #64748b; font-weight: 700; text-transform: uppercase; }
      .kpi .val { font-size: 13px; font-weight: 800; color: #0f172a; margin-top: 2px; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #0f172a; color: #ffffff; padding: 6px 6px; font-size: 9px; font-weight: 700; text-transform: uppercase; border: 1px solid #1e293b; }
      td { border: 1px solid #e2e8f0; padding: 5px 6px; }
      tr:nth-child(even) td { background: #f8fafc; }
      tr.tot-row td { background: #eff6ff !important; font-weight: 800; border-top: 2px solid #1e3a8a; }
      tr { page-break-inside: avoid; }
    </style></head><body>
    <div class="hdr">
      <h1>${esc(storeName)} — ${isTr ? 'ÜRÜN TALEBİ & SATIŞ ANALİZİ' : 'PRODUCT DEMAND & SALES ANALYSIS'} (${esc(monthKey)})</h1>
      <div class="meta">${isTr ? 'Tarih' : 'Generated'}: ${esc(new Date().toLocaleDateString('tr-TR'))}</div>
    </div>
    <div class="kpis">
      <div class="kpi"><div class="lbl">${isTr ? 'SATILAN ADET' : 'UNITS SOLD'}</div><div class="val" style="color:#059669;">${totQty}</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'SATIŞ CİROSU' : 'SALES REVENUE'}</div><div class="val" style="color:#059669;">₦ ${Math.round(totRev).toLocaleString('en-US')}</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'ÜRÜN ÇEŞİDİ' : 'PRODUCT MODELS'}</div><div class="val" style="color:#2563eb;">${rows.length}</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'FOLLOW-UP TALEP' : 'FOLLOW-UP INTEREST'}</div><div class="val" style="color:#d97706;">${totFu}</div></div>
      <div class="kpi"><div class="lbl">${isTr ? 'EN ÇOK TALEP' : 'TOP DEMAND'}</div><div class="val" style="color:#7c3aed;font-size:11px;">${esc(sum.top_product || (rows[0] && rows[0].name) || '-')}</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:4%;">#</th>
          <th style="text-align:left;width:28%;">${isTr ? 'ÜRÜN / MODEL' : 'PRODUCT / MODEL'}</th>
          <th style="width:9%;">${isTr ? 'BU AY ADET' : 'THIS MONTH QTY'}</th>
          <th style="text-align:right;width:13%;">${isTr ? 'BU AY CİRO' : 'THIS MONTH REVENUE'}</th>
          <th style="text-align:right;width:12%;">${isTr ? 'ORT. FİYAT' : 'AVG PRICE'}</th>
          <th style="width:8%;">FOLLOW-UP</th>
          <th style="width:9%;">${isTr ? 'GEÇEN AY ADET' : 'LAST MONTH QTY'}</th>
          <th style="text-align:right;width:11%;">${isTr ? 'GEÇEN AY ORT.' : 'LAST MONTH AVG'}</th>
          <th style="width:6%;">TREND</th>
        </tr>
      </thead>
      <tbody>
        ${bodyRows}
        <tr class="tot-row">
          <td></td>
          <td>${isTr ? 'TOPLAM' : 'TOTAL'} (${rows.length})</td>
          <td style="text-align:center;">${totQty}</td>
          <td style="text-align:right;">₦ ${Math.round(totRev).toLocaleString('en-US')}</td>
          <td></td>
          <td style="text-align:center;">${totFu}</td>
          <td style="text-align:center;">${totPrevQty}</td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
    </body></html>`;

    const safeStore = getStoreNameSafe().replace(/[^a-zA-Z0-9_-]+/g, '_');
    const fileName = `${safeStore}_Product_Demand_${monthKey}.pdf`;
    const { pdfPath } = pdfClipboardService.renderHtmlToPdfFile(html, fileName);
    res.download(pdfPath, fileName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/product-demand/excel', async (req, res) => {
  try {
    if (!isLocalClientReq(req)) return res.status(403).json({ error: 'Host PC only' });
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const { monthKey, rows } = getFilteredProductDemandData(req.query);
    const storeName = getStoreNameSafe().toUpperCase();

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Product Demand', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    ws.columns = [
      { width: 6 }, { width: 34 }, { width: 14 }, { width: 18 },
      { width: 16 }, { width: 12 }, { width: 15 }, { width: 16 }, { width: 11 }
    ];
    const thin = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };

    ws.mergeCells('A1:I1');
    ws.getCell('A1').value = `${storeName} — ${isTr ? 'ÜRÜN TALEBİ & SATIŞ ANALİZİ' : 'PRODUCT DEMAND & SALES ANALYSIS'} (${monthKey})`;
    ws.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FF0F172A' } };
    ws.getRow(1).height = 24;

    const headers = isTr
      ? ['#', 'ÜRÜN / MODEL', 'BU AY ADET', 'BU AY CİRO', 'ORT. FİYAT', 'FOLLOW-UP', 'GEÇEN AY ADET', 'GEÇEN AY ORT.', 'TREND']
      : ['#', 'PRODUCT / MODEL', 'THIS MONTH QTY', 'THIS MONTH REVENUE', 'AVG PRICE', 'FOLLOW-UP', 'LAST MONTH QTY', 'LAST MONTH AVG', 'TREND'];
    const hdr = ws.addRow(headers);
    hdr.height = 22;
    hdr.eachCell(cell => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = thin;
    });

    let totQty = 0, totRev = 0, totFu = 0, totPrevQty = 0;
    rows.forEach((r, idx) => {
      const qty = Number(r.sold_qty) || 0;
      const rev = Number(r.sold_revenue) || 0;
      const avg = Number(r.avg_unit_price) || 0;
      const fu = Number(r.followup_mentions) || 0;
      const pQty = Number(r.prev_sold_qty) || 0;
      const pAvg = Number(r.prev_avg_unit_price) || 0;
      totQty += qty; totRev += rev; totFu += fu; totPrevQty += pQty;
      const delta = qty - pQty;
      const trend = delta > 0 ? `+${delta}` : (delta < 0 ? `${delta}` : (qty > 0 || pQty > 0 ? '0' : '-'));

      const row = ws.addRow([idx + 1, r.name || '', qty, rev, avg || null, fu, pQty, pAvg || null, trend]);
      row.eachCell((cell, colNum) => {
        cell.border = thin;
        cell.font = { size: 10, bold: colNum === 2 || colNum === 4 };
        cell.alignment = {
          horizontal: colNum === 2 ? 'left' : ([4, 5, 8].includes(colNum) ? 'right' : 'center'),
          vertical: 'middle'
        };
        if ([4, 5, 8].includes(colNum) && cell.value != null) cell.numFmt = '₦#,##0';
        if (colNum === 9) {
          cell.font = { size: 10, bold: true, color: { argb: delta > 0 ? 'FF059669' : (delta < 0 ? 'FFDC2626' : 'FF64748B') } };
        }
      });
    });

    const totRow = ws.addRow(['', `${isTr ? 'TOPLAM' : 'TOTAL'} (${rows.length})`, totQty, totRev, '', totFu, totPrevQty, '', '']);
    totRow.height = 22;
    totRow.eachCell((cell, colNum) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
      cell.font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
      cell.border = thin;
      cell.alignment = { horizontal: colNum === 2 ? 'left' : (colNum === 4 ? 'right' : 'center'), vertical: 'middle' };
      if (colNum === 4) cell.numFmt = '₦#,##0';
    });

    const safeStore = getStoreNameSafe().replace(/[^a-zA-Z0-9_-]+/g, '_');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${safeStore}_Product_Demand_${monthKey}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



app.post('/api/staff/evaluation', (req, res) => {
  try {
    const b = req.body || {};
    const monthKey = String(b.month_key || '').trim();
    const staffName = String(b.staff_name || '').trim().toUpperCase();
    if (!/^\d{4}-\d{2}$/.test(monthKey) || !staffName) {
      return res.status(400).json({ error: 'Valid month_key (YYYY-MM) and staff_name are required' });
    }
    const existing = db.prepare('SELECT * FROM staff_monthly_metrics WHERE month_key = ? AND staff_name = ?').get(monthKey, staffName);
    const attended = b.attended_customers !== undefined
      ? Math.max(0, parseInt(b.attended_customers, 10) || 0)
      : (existing ? existing.attended_customers : 0);
    const note = b.manager_note !== undefined
      ? String(b.manager_note || '').trim()
      : (existing ? existing.manager_note : '');

    db.prepare(`
      INSERT INTO staff_monthly_metrics (month_key, staff_name, attended_customers, manager_note, updated_at)
      VALUES (?, ?, ?, ?, datetime('now', 'localtime'))
      ON CONFLICT(month_key, staff_name) DO UPDATE SET
        attended_customers = excluded.attended_customers,
        manager_note = excluded.manager_note,
        updated_at = datetime('now', 'localtime')
    `).run(monthKey, staffName, attended, note);

    broadcast('STAFF_UPDATED', { month_key: monthKey, staff_name: staffName });
    res.json({ success: true, month_key: monthKey, staff_name: staffName, attended_customers: attended, manager_note: note });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// =========================================================================
// DAILY CUSTOMER FOLLOW-UP FORM (WALK-IN & OFFER TRACKING)
// =========================================================================
function toIsoDateStr(ddmmyyyy) {
  const s = String(ddmmyyyy || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const p = s.split(/[./-]/);
  if (p.length === 3 && p[2].length === 4) {
    return `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
  }
  return s;
}

function isoToDmyServer(iso) {
  const s = String(iso || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}.${m}.${y}`;
  }
  return s;
}

function normalizeFollowupPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 7) return '';
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

const FOLLOWUP_NAME_HONORIFICS = new Set([
  'MR', 'MRS', 'MS', 'MISS', 'DR', 'PROF', 'ENGR', 'ENG', 'BARR', 'CHIEF',
  'ALH', 'ALHAJI', 'HAJIA', 'HAJIYA', 'PASTOR', 'REV', 'HON', 'SIR', 'MADAM',
  'LADY', 'PRINCE', 'PRINCESS', 'ARC', 'CAPT', 'COL', 'GEN', 'SEN', 'GOV',
  'BAY', 'BAYAN', 'SN', 'SAYIN'
]);

function normalizeFollowupCustomerKey(name) {
  return String(name || '')
    .trim()
    .replace(/[İı]/g, 'I')
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

function getFollowupMeaningfulTokens(name) {
  const cleaned = normalizeFollowupCustomerKey(name)
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned.split(' ').filter((t) => t.length >= 2 && !FOLLOWUP_NAME_HONORIFICS.has(t));
}

/**
 * Smart customer name match for same-day duplicate prevention & morning->afternoon walk-in sync:
 * - Exact normalized match (MR MENDOR PAUL === MR MENDOR PAUL)
 * - Honorific-insensitive match (MR ANASTASIA BIBINU === MRS ANASTASIA BIBINU)
 * - Partial/subset name match (MR MENDOR or MENDOR matches MR MENDOR PAUL),
 *   while allowing genuinely different people (MR MENDOR JAMES != MR MENDOR PAUL, AHMED MUSA != AHMED IBRAHIM).
 */
function isSameCustomerNameMatch(nameA, nameB) {
  const keyA = normalizeFollowupCustomerKey(nameA);
  const keyB = normalizeFollowupCustomerKey(nameB);
  if (!keyA || !keyB) return false;
  if (keyA === keyB) return true;

  const tokA = getFollowupMeaningfulTokens(nameA);
  const tokB = getFollowupMeaningfulTokens(nameB);
  if (!tokA.length || !tokB.length) return false;

  const [shorter, longer] = tokA.length <= tokB.length ? [tokA, tokB] : [tokB, tokA];
  const longerSet = new Set(longer);
  const allMatched = shorter.every((t) => longerSet.has(t));
  if (!allMatched) return false;
  // Require at least one matched meaningful token >= 3 chars (prevents 2-letter initials colliding)
  return shorter.some((t) => t.length >= 3);
}

/** Live mid-typing prefix match (e.g. typing "MR MEND" warns about "MR MENDOR PAUL"). */
function isPrefixCustomerNameHint(typedName, existingName) {
  const tokTyped = getFollowupMeaningfulTokens(typedName);
  const tokExist = getFollowupMeaningfulTokens(existingName);
  if (!tokTyped.length || !tokExist.length) return false;
  return tokTyped.every((t, idx) => {
    if (tokExist.includes(t)) return true;
    const isLast = idx === tokTyped.length - 1;
    return isLast && t.length >= 4 && tokExist.some((e) => e.startsWith(t));
  });
}

function countMatchingMeaningfulTokens(nameA, nameB) {
  const tokA = getFollowupMeaningfulTokens(nameA);
  const tokB = getFollowupMeaningfulTokens(nameB);
  if (!tokA.length || !tokB.length) return 0;
  const setB = new Set(tokB);
  return tokA.filter((t) => setB.has(t)).length;
}

/**
 * Decisive customer identity match combining Phone + Name:
 * - Both have valid phones (7+ digits): equal -> definite match; different -> definite DIFFERENT person!
 * - Missing phone on either side: fall back to smart name match.
 */
function evaluateCustomerPair(nameA, phoneA, nameB, phoneB) {
  const pA = normalizeFollowupPhone(phoneA);
  const pB = normalizeFollowupPhone(phoneB);
  if (pA && pB) {
    if (pA === pB) return { match: true, byPhone: true, differentPhone: false };
    return { match: false, byPhone: false, differentPhone: true };
  }
  const byName = isSameCustomerNameMatch(nameA, nameB);
  return { match: byName, byPhone: false, differentPhone: false };
}

/**
 * Showroom Ownership Lookup (last 60 days):
 * Finds the FIRST sales rep who attended this customer (across Daily Follow-up, Offers, and Sales)
 * and checks whether that rep is still actively employed (active = 1).
 */
function findPreviousCustomerOwner(currentDateVal, customerName, phoneVal, options = {}) {
  const includeSameDay = Boolean(options.includeSameDay);
  const lookbackDays = Number(options.lookbackDays) || 60;
  const targetIso = toIsoDateStr(currentDateVal || getTodayStr());
  const pQuery = normalizeFollowupPhone(phoneVal);
  const keyQuery = normalizeFollowupCustomerKey(customerName);
  const tokQuery = getFollowupMeaningfulTokens(customerName);

  // Require either a valid phone (7+ digits) OR a full name (2+ meaningful tokens, or exact single-word >= 4 chars)
  if (!pQuery && (!keyQuery || tokQuery.length === 0)) return { found: false };

  let minIso = '';
  try {
    const baseDt = /^\d{4}-\d{2}-\d{2}$/.test(targetIso) ? new Date(`${targetIso}T12:00:00`) : new Date();
    const minDt = new Date(baseDt.getTime() - lookbackDays * 86400000);
    minIso = `${minDt.getFullYear()}-${String(minDt.getMonth() + 1).padStart(2, '0')}-${String(minDt.getDate()).padStart(2, '0')}`;
  } catch (_) {}

  const matchesHistoryRecord = (recName, recPhone) => {
    const pRec = normalizeFollowupPhone(recPhone);
    if (pQuery && pRec) return pQuery === pRec;
    if (pQuery && !pRec && !keyQuery) return false;
    if (!keyQuery) return false;
    // Without phone match, avoid false-positive ownership alerts on 1-word common names (e.g. "MR JOHN")
    const keyRec = normalizeFollowupCustomerKey(recName);
    if (keyQuery === keyRec && tokQuery.length >= 2) return true;
    if (tokQuery.length >= 2 && isSameCustomerNameMatch(customerName, recName) && countMatchingMeaningfulTokens(customerName, recName) >= 2) {
      return true;
    }
    return false;
  };

  const candidates = [];
  const inWindow = (dateStr) => {
    const iso = toIsoDateStr(dateStr);
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    if (minIso && iso < minIso) return false;
    if (targetIso && /^\d{4}-\d{2}-\d{2}$/.test(targetIso)) {
      if (includeSameDay ? iso > targetIso : iso >= targetIso) return false;
    }
    return true;
  };

  // 1. Daily Customer Follow-ups
  const fuRows = db.prepare(`
    SELECT id, date, customer_name, phone, sales_staff, sales_status, products
    FROM customer_followups
    WHERE TRIM(COALESCE(sales_staff, '')) != ''
    ORDER BY id ASC
  `).all();
  for (const r of fuRows) {
    if (!inWindow(r.date)) continue;
    if (!matchesHistoryRecord(r.customer_name, r.phone)) continue;
    candidates.push({
      iso: toIsoDateStr(r.date),
      date: r.date,
      source: 'follow_up',
      id: r.id,
      customer_name: r.customer_name,
      phone: r.phone || '',
      sales_staff: String(r.sales_staff || '').trim(),
      status: r.sales_status || '',
      products: r.products || '',
      byPhone: Boolean(pQuery && normalizeFollowupPhone(r.phone) === pQuery)
    });
  }

  // 2. Offers & Quotes
  const offerRows = db.prepare(`
    SELECT id, date, customer_name, phone, sales_staff, status, items
    FROM offers
    WHERE TRIM(COALESCE(sales_staff, '')) != ''
    ORDER BY id ASC
  `).all();
  for (const r of offerRows) {
    if (!inWindow(r.date)) continue;
    if (!matchesHistoryRecord(r.customer_name, r.phone)) continue;
    candidates.push({
      iso: toIsoDateStr(r.date),
      date: r.date,
      source: 'offer',
      id: r.id,
      customer_name: r.customer_name,
      phone: r.phone || '',
      sales_staff: String(r.sales_staff || '').trim(),
      status: r.status || 'OFFER',
      products: r.items || '',
      byPhone: Boolean(pQuery && normalizeFollowupPhone(r.phone) === pQuery)
    });
  }

  // 3. Previous Sales (non-cancelled)
  const saleRows = db.prepare(`
    SELECT id, date, receipt_no, customer_name, phone, sales_staff, status, items
    FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0
      AND UPPER(TRIM(COALESCE(status, ''))) NOT IN ('CANCELLED', 'İPTAL', 'IPTAL')
      AND TRIM(COALESCE(sales_staff, '')) != ''
    ORDER BY id ASC
  `).all();
  for (const r of saleRows) {
    if (!inWindow(r.date)) continue;
    if (!matchesHistoryRecord(r.customer_name, r.phone)) continue;
    candidates.push({
      iso: toIsoDateStr(r.date),
      date: r.date,
      source: 'sale',
      id: r.id,
      receipt_no: r.receipt_no || '',
      customer_name: r.customer_name,
      phone: r.phone || '',
      sales_staff: String(r.sales_staff || '').trim(),
      status: 'Sold',
      products: r.items ? String(r.items).replace(/@\s*[\d.,]+/g, '').trim() : '',
      byPhone: Boolean(pQuery && normalizeFollowupPhone(r.phone) === pQuery)
    });
  }

  if (!candidates.length) return { found: false };

  // Prefer phone matches if any exist, then earliest (first) attendance date!
  const pool = candidates.some((c) => c.byPhone) ? candidates.filter((c) => c.byPhone) : candidates;
  pool.sort((a, b) => a.iso.localeCompare(b.iso) || a.id - b.id);
  const first = pool[0];

  const staffRow = db.prepare('SELECT id, name, role, active FROM staff WHERE UPPER(TRIM(name)) = UPPER(TRIM(?)) LIMIT 1').get(first.sales_staff);
  const staffActive = staffRow ? Number(staffRow.active) === 1 : true;
  const canonicalStaff = staffRow ? staffRow.name : first.sales_staff;

  return {
    found: true,
    byPhone: first.byPhone,
    sales_staff: canonicalStaff,
    staff_active: staffActive,
    staff_role: staffRow ? staffRow.role : '',
    first_date: first.date,
    source: first.source,
    receipt_no: first.receipt_no || '',
    customer_name: first.customer_name,
    phone: first.phone || '',
    status: first.status || '',
    products: first.products || '',
    visit_count: pool.length
  };
}

function formatSaleProductsForFollowup(sale) {
  if (!sale) return '';
  let lines = Array.isArray(sale.line_items) && sale.line_items.length
    ? sale.line_items
    : (sale.id ? getSaleLineItems(sale.id) : []);
  if (!lines || !lines.length) {
    lines = sale.items ? parseLegacySaleItemsText(sale.items) : [];
  }
  if (lines && lines.length) {
    return lines.map((it) => {
      const nm = String(it.name || '').trim();
      if (!nm) return '';
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      return qty > 1 ? `${qty}x ${nm}` : nm;
    }).filter(Boolean).join(', ');
  }
  return String(sale.items || '')
    .replace(/@\s*[\d.,]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function findFollowupDuplicatesForDate(dateVal, customerName, phoneVal = '', excludeFollowupId = null, includePrefixHints = false) {
  const targetIso = toIsoDateStr(dateVal || getTodayStr());
  const targetDmy = isoToDmyServer(targetIso);
  const targetKey = normalizeFollowupCustomerKey(customerName);
  const targetPhone = normalizeFollowupPhone(phoneVal);
  if (!targetIso || (!targetKey && !targetPhone)) {
    return { exists: false, phoneMatch: false, similar: false, sales: [], followups: [], similarSales: [], similarFollowups: [] };
  }

  const allSales = db.prepare(`
    SELECT id, receipt_no, date, customer_name, phone, sales_staff, total_amount, items
    FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0
      AND UPPER(TRIM(COALESCE(status, ''))) NOT IN ('CANCELLED', 'İPTAL', 'IPTAL')
    ORDER BY id DESC
  `).all().filter((s) => toIsoDateStr(s.date) === targetIso);

  let phoneMatch = false;
  const sales = allSales.filter((s) => {
    const ev = evaluateCustomerPair(customerName, phoneVal, s.customer_name, s.phone);
    if (ev.byPhone) phoneMatch = true;
    return ev.match;
  });

  const exId = excludeFollowupId ? parseInt(excludeFollowupId, 10) : null;
  const allFollowups = db.prepare(`
    SELECT id, date, customer_name, phone, sales_staff, sales_status, products, baffi_price, customer_price, sale_id, auto_created
    FROM customer_followups
    ORDER BY id DESC
  `).all().filter((f) => (!exId || f.id !== exId) && toIsoDateStr(f.date) === targetIso);

  const followups = allFollowups.filter((f) => {
    const ev = evaluateCustomerPair(customerName, phoneVal, f.customer_name, f.phone);
    if (ev.byPhone) phoneMatch = true;
    return ev.match;
  });

  let similarSales = [];
  let similarFollowups = [];
  if (includePrefixHints && sales.length === 0 && followups.length === 0 && targetKey) {
    similarSales = allSales.filter((s) => {
      const ev = evaluateCustomerPair(customerName, phoneVal, s.customer_name, s.phone);
      if (ev.differentPhone) return false;
      return isPrefixCustomerNameHint(customerName, s.customer_name);
    });
    similarFollowups = allFollowups.filter((f) => {
      const ev = evaluateCustomerPair(customerName, phoneVal, f.customer_name, f.phone);
      if (ev.differentPhone) return false;
      return isPrefixCustomerNameHint(customerName, f.customer_name);
    });
  }

  return {
    exists: sales.length > 0 || followups.length > 0,
    phoneMatch,
    similar: similarSales.length > 0 || similarFollowups.length > 0,
    sales,
    followups,
    similarSales,
    similarFollowups
  };
}

function syncSaleToCustomerFollowup(sale) {
  if (!sale || !sale.id) return null;
  const saleId = parseInt(sale.id, 10);
  if (!saleId) return null;

  const isCancelled = Number(sale.is_cancelled) === 1 ||
    ['CANCELLED', 'İPTAL', 'IPTAL'].includes(String(sale.status || '').toUpperCase().trim());

  const linked = db.prepare('SELECT * FROM customer_followups WHERE sale_id = ?').get(saleId);

  if (isCancelled) {
    if (!linked) return null;
    if (Number(linked.auto_created) === 1) {
      db.prepare('DELETE FROM customer_followups WHERE id = ?').run(linked.id);
      return { action: 'deleted', id: linked.id, sale_id: saleId };
    }
    db.prepare(`
      UPDATE customer_followups
      SET sales_status = 'Not Sold', sale_id = NULL
      WHERE id = ?
    `).run(linked.id);
    const reverted = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(linked.id);
    return { action: 'reverted', row: reverted, sale_id: saleId };
  }

  const saleDate = String(sale.date || getTodayStr()).trim();
  const customerName = String(sale.customer_name || '').trim();
  if (!customerName) return null;
  const salePhone = String(sale.phone || '').trim();
  const normSalePhone = normalizeFollowupPhone(salePhone);
  const salesStaff = String(sale.sales_staff || '').trim();
  const productsText = formatSaleProductsForFollowup(sale);
  const totalPrice = parseFloat(sale.total_amount) || 0;

  // Case A: Already linked to this sale (edit / SALES UPGRADE / SALES DOWNGRADE)
  if (linked) {
    db.prepare(`
      UPDATE customer_followups SET
        date = ?,
        customer_name = ?,
        phone = ?,
        sales_staff = ?,
        sales_status = 'Sold',
        not_sold_reason = '',
        products = ?,
        baffi_price = ?
      WHERE id = ?
    `).run(saleDate, customerName, salePhone || linked.phone || '', salesStaff, productsText, totalPrice, linked.id);
    const updatedRow = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(linked.id);
    return { action: 'updated', row: updatedRow, sale_id: saleId };
  }

  // Case B: Morning walk-in on the same date (unlinked sale_id IS NULL) -> convert to Sold
  const targetIso = toIsoDateStr(saleDate);
  const targetKey = normalizeFollowupCustomerKey(customerName);
  const sameDayUnlinked = db.prepare(`
    SELECT * FROM customer_followups
    WHERE sale_id IS NULL
    ORDER BY CASE WHEN UPPER(TRIM(COALESCE(sales_status, ''))) != 'SOLD' THEN 0 ELSE 1 END ASC, id DESC
  `).all().filter((r) => toIsoDateStr(r.date) === targetIso);

  const normStaff = normalizeFollowupCustomerKey(salesStaff);
  // Exclude walk-ins that explicitly belong to a DIFFERENT phone number!
  const compatibleWalkins = sameDayUnlinked.filter((r) => {
    const rPhone = normalizeFollowupPhone(r.phone);
    if (normSalePhone && rPhone && normSalePhone !== rPhone) return false;
    return true;
  });

  const matchWalkin =
    (normSalePhone && compatibleWalkins.find((r) => normalizeFollowupPhone(r.phone) === normSalePhone)) ||
    compatibleWalkins.find((r) => normalizeFollowupCustomerKey(r.customer_name) === targetKey) ||
    compatibleWalkins.find((r) => isSameCustomerNameMatch(customerName, r.customer_name) && normStaff && normalizeFollowupCustomerKey(r.sales_staff) === normStaff) ||
    compatibleWalkins.find((r) => isSameCustomerNameMatch(customerName, r.customer_name) && countMatchingMeaningfulTokens(customerName, r.customer_name) >= 2);
  if (matchWalkin) {
    db.prepare(`
      UPDATE customer_followups SET
        date = ?,
        customer_name = ?,
        phone = ?,
        sales_staff = ?,
        sales_status = 'Sold',
        not_sold_reason = '',
        products = ?,
        baffi_price = ?,
        sale_id = ?
      WHERE id = ?
    `).run(
      saleDate,
      customerName,
      salePhone || matchWalkin.phone || '',
      salesStaff || matchWalkin.sales_staff || '',
      productsText || matchWalkin.products || '',
      totalPrice,
      saleId,
      matchWalkin.id
    );
    const convertedRow = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(matchWalkin.id);
    return { action: 'converted', row: convertedRow, sale_id: saleId };
  }

  // Case C: Brand new walk-in sale (or 2nd separate receipt same day) -> auto-insert Sold row
  const info = db.prepare(`
    INSERT INTO customer_followups (
      date, customer_name, phone, sales_staff, sales_status,
      sold_reason, not_sold_reason, explanation,
      products, baffi_price, customer_price,
      sale_id, auto_created
    ) VALUES (?, ?, ?, ?, 'Sold', '', '', '', ?, ?, 0, ?, 1)
  `).run(saleDate, customerName, salePhone, salesStaff, productsText, totalPrice, saleId);
  const createdRow = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(info.lastInsertRowid);
  return { action: 'created', row: createdRow, sale_id: saleId };
}

function removeOrRevertFollowupForDeletedSale(saleIdRaw) {
  const saleId = parseInt(saleIdRaw, 10);
  if (!saleId) return null;
  const linked = db.prepare('SELECT * FROM customer_followups WHERE sale_id = ?').get(saleId);
  if (!linked) return null;
  if (Number(linked.auto_created) === 1) {
    db.prepare('DELETE FROM customer_followups WHERE id = ?').run(linked.id);
    return { action: 'deleted', id: linked.id, sale_id: saleId };
  }
  db.prepare(`
    UPDATE customer_followups
    SET sales_status = 'Not Sold', sale_id = NULL
    WHERE id = ?
  `).run(linked.id);
  const reverted = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(linked.id);
  return { action: 'reverted', row: reverted, sale_id: saleId };
}

function queryCustomerFollowups(reqQuery) {
  const q = reqQuery || {};
  const todayStr = getTodayStr();
  const startRaw = String(q.startDate || todayStr).trim();
  const endRaw = String(q.endDate || startRaw).trim();
  const startIso = toIsoDateStr(startRaw);
  const endIso = toIsoDateStr(endRaw);
  const lo = startIso <= endIso ? startIso : endIso;
  const hi = startIso <= endIso ? endIso : startIso;

  const staff = String(q.staff || 'ALL').trim().toUpperCase();
  const status = String(q.status || 'ALL').trim().toUpperCase();
  const search = String(q.search || '').trim().toLowerCase();

  let rows = db.prepare(`SELECT * FROM customer_followups ORDER BY id ASC`).all();
  rows = rows.filter(r => {
    const iso = toIsoDateStr(r.date);
    return iso >= lo && iso <= hi;
  });

  if (staff && staff !== 'ALL') {
    rows = rows.filter(r => String(r.sales_staff || '').trim().toUpperCase() === staff);
  }
  if (status && status !== 'ALL') {
    if (status === 'WITH_OFFER') {
      rows = rows.filter(r => String(r.products || '').trim() !== '' || (Number(r.baffi_price) || 0) > 0 || (Number(r.customer_price) || 0) > 0);
    } else {
      rows = rows.filter(r => String(r.sales_status || '').trim().toUpperCase() === status);
    }
  }
  if (search) {
    rows = rows.filter(r =>
      String(r.customer_name || '').toLowerCase().includes(search) ||
      String(r.phone || '').toLowerCase().includes(search) ||
      String(r.sales_staff || '').toLowerCase().includes(search) ||
      String(r.products || '').toLowerCase().includes(search) ||
      String(r.explanation || '').toLowerCase().includes(search) ||
      String(r.sold_reason || '').toLowerCase().includes(search) ||
      String(r.not_sold_reason || '').toLowerCase().includes(search)
    );
  }
  return { rows, startDate: startRaw, endDate: endRaw };
}

app.get('/api/customer-followups', (req, res) => {
  try {
    const result = queryCustomerFollowups(req.query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/customer-ownership/lookup', (req, res) => {
  try {
    const dateVal = String(req.query.date || getTodayStr()).trim();
    const customerName = String(req.query.customer_name || '').trim();
    const phoneVal = String(req.query.phone || '').trim();
    const includeSameDay = req.query.includeSameDay === '1' || req.query.includeSameDay === 'true';
    const owner = findPreviousCustomerOwner(dateVal, customerName, phoneVal, { includeSameDay });
    res.json(owner);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/customer-followups/check-duplicate', (req, res) => {
  try {
    const dateVal = String(req.query.date || getTodayStr()).trim();
    const customerName = String(req.query.customer_name || '').trim();
    const phoneVal = String(req.query.phone || '').trim();
    const excludeId = req.query.excludeId ? parseInt(req.query.excludeId, 10) : null;
    if ((!customerName || customerName.length < 2) && normalizeFollowupPhone(phoneVal).length < 7) {
      return res.json({ exists: false, phoneMatch: false, similar: false, sales: [], followups: [], similarSales: [], similarFollowups: [], previousOwner: { found: false } });
    }
    const dup = findFollowupDuplicatesForDate(dateVal, customerName, phoneVal, excludeId, true);
    const previousOwner = findPreviousCustomerOwner(dateVal, customerName, phoneVal, { includeSameDay: false });
    res.json({ ...dup, previousOwner });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customer-followups', (req, res) => {
  try {
    const b = req.body || {};
    const customerName = String(b.customer_name || '').trim();
    if (!customerName) return res.status(400).json({ error: 'Customer name is required' });
    const dateVal = String(b.date || getTodayStr()).trim();
    const phoneVal = String(b.phone || '').trim();
    const staffVal = String(b.sales_staff || '').trim();
    const productsVal = String(b.products || '').trim();
    const confirmDifferentClient = Boolean(b.confirm_different_client);

    const dupCheck = findFollowupDuplicatesForDate(dateVal, customerName, phoneVal);
    if (dupCheck.exists && (dupCheck.phoneMatch || !confirmDifferentClient)) {
      if (dupCheck.sales.length > 0) {
        const s = dupCheck.sales[0];
        return res.status(409).json({
          code: dupCheck.phoneMatch ? 'DUPLICATE_PHONE_SALE' : 'DUPLICATE_SALE_EXISTS',
          phoneMatch: dupCheck.phoneMatch,
          existingSale: s,
          existingFollowup: dupCheck.followups[0] || null,
          error: dupCheck.phoneMatch
            ? `Bu telefon numarası (${phoneVal}) ile bu tarihte zaten satış yapılmış (${s.receipt_no} · ${s.customer_name}). Tekrar kayıt girilemez! / A sale already exists with this phone number on ${dateVal} (${s.receipt_no}).`
            : `Bu müşteri (${customerName}) için bu tarihte zaten satış yapılmış (${s.receipt_no}${s.sales_staff ? ' · ' + s.sales_staff : ''}) ve takip listesine aktarılmıştır. Tekrar kayıt girilemez! / A sale already exists for ${customerName} on ${dateVal} (${s.receipt_no}).`
        });
      }
      if (dupCheck.followups.length > 0) {
        const f = dupCheck.followups[0];
        return res.status(409).json({
          code: dupCheck.phoneMatch ? 'DUPLICATE_PHONE_FOLLOWUP' : 'DUPLICATE_FOLLOWUP',
          phoneMatch: dupCheck.phoneMatch,
          existingFollowup: f,
          error: dupCheck.phoneMatch
            ? `Bu telefon numarası (${phoneVal}) ile bu tarihte zaten takip kaydı var (${f.customer_name} · ${f.sales_status}). Tekrar kayıt açılamaz! / A follow-up record already exists with this phone number on ${dateVal}.`
            : `Bu müşteri (${customerName}) için bu tarihte zaten kayıt girilmiş (${f.sales_status}${f.sales_staff ? ' · ' + f.sales_staff : ''}). Tekrar kayıt açılamaz! / A follow-up record already exists for ${customerName} on ${dateVal} (${f.sales_status}).`
        });
      }
    }

    const info = db.prepare(`
      INSERT INTO customer_followups (date, customer_name, phone, sales_staff, sales_status, sold_reason, not_sold_reason, explanation, products, baffi_price, customer_price, sale_id, auto_created)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0)
    `).run(
      dateVal,
      customerName,
      phoneVal,
      staffVal,
      String(b.sales_status || 'Not Sold').trim(),
      String(b.sold_reason || '').trim(),
      String(b.not_sold_reason || '').trim(),
      String(b.explanation || '').trim(),
      productsVal,
      parseFloat(b.baffi_price) || 0,
      parseFloat(b.customer_price) || 0
    );
    const created = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(info.lastInsertRowid);
    broadcast('CUSTOMER_FOLLOWUP_UPDATED', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/customer-followups/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Record not found' });
    const b = req.body || {};
    db.prepare(`
      UPDATE customer_followups SET
        date = ?, customer_name = ?, phone = ?, sales_staff = ?, sales_status = ?,
        sold_reason = ?, not_sold_reason = ?, explanation = ?,
        products = ?, baffi_price = ?, customer_price = ?
      WHERE id = ?
    `).run(
      b.date !== undefined ? String(b.date || '').trim() : existing.date,
      b.customer_name !== undefined ? String(b.customer_name || '').trim() : existing.customer_name,
      b.phone !== undefined ? String(b.phone || '').trim() : (existing.phone || ''),
      b.sales_staff !== undefined ? String(b.sales_staff || '').trim() : existing.sales_staff,
      b.sales_status !== undefined ? String(b.sales_status || 'Not Sold').trim() : existing.sales_status,
      b.sold_reason !== undefined ? String(b.sold_reason || '').trim() : existing.sold_reason,
      b.not_sold_reason !== undefined ? String(b.not_sold_reason || '').trim() : existing.not_sold_reason,
      b.explanation !== undefined ? String(b.explanation || '').trim() : existing.explanation,
      b.products !== undefined ? String(b.products || '').trim() : existing.products,
      b.baffi_price !== undefined ? (parseFloat(b.baffi_price) || 0) : existing.baffi_price,
      b.customer_price !== undefined ? (parseFloat(b.customer_price) || 0) : existing.customer_price,
      id
    );
    const updated = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(id);
    broadcast('CUSTOMER_FOLLOWUP_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.delete('/api/customer-followups/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    db.prepare('DELETE FROM customer_followups WHERE id = ?').run(id);
    broadcast('CUSTOMER_FOLLOWUP_UPDATED', { id });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/customer-followups/excel', async (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const isTr = lang === 'tr';
    const { rows, startDate, endDate } = queryCustomerFollowups(req.query);
    const ExcelJS = require('exceljs');
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Daily Follow-up');

    ws.mergeCells('A1:G1');
    ws.getCell('A1').value = isTr ? `Günlük Müşteri Takip Formu (${startDate}${endDate !== startDate ? ' - ' + endDate : ''})` : `Daily Customer Follow-up Form (${startDate}${endDate !== startDate ? ' - ' + endDate : ''})`;
    ws.getCell('A1').font = { bold: true, size: 12 };
    ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF59E0B' } };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('H1:J1');
    ws.getCell('H1').value = isTr ? 'TEKLİFLER' : 'OFFERS';
    ws.getCell('H1').font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    ws.getCell('H1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0284C7' } };
    ws.getCell('H1').alignment = { horizontal: 'center', vertical: 'middle' };

    const headers = isTr
      ? ['#', 'Müşteri Adı', 'Satış Personeli', 'Satış Durumu', 'Satış Nedeni', 'Satılmama Nedeni', 'Açıklama', 'Ürünler', 'Mağaza Fiyatı', 'Müşteri Teklifi']
      : ['#', 'Customer Name', 'Sales Staff', 'Sales Status', 'Sold Reason', 'Not Sold Reason', 'Explanation', 'Products', 'Store Price', 'Customer Price'];
    ws.addRow(headers);
    ws.getRow(2).font = { bold: true };
    ws.getColumn(1).width = 5;
    ws.getColumn(2).width = 22;
    ws.getColumn(3).width = 16;
    ws.getColumn(4).width = 13;
    ws.getColumn(5).width = 22;
    ws.getColumn(6).width = 26;
    ws.getColumn(7).width = 28;
    ws.getColumn(8).width = 26;
    ws.getColumn(9).width = 15;
    ws.getColumn(10).width = 15;

    rows.forEach((r, idx) => {
      const row = ws.addRow([
        idx + 1, r.customer_name, r.sales_staff, r.sales_status,
        r.sold_reason, r.not_sold_reason, r.explanation,
        r.products, r.baffi_price || '', r.customer_price || ''
      ]);
      const isSold = String(r.sales_status || '').toUpperCase() === 'SOLD';
      row.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isSold ? 'FF16A34A' : 'FFDC2626' } };
      row.getCell(4).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      if (r.baffi_price) row.getCell(9).numFmt = '#,##0';
      if (r.customer_price) row.getCell(10).numFmt = '#,##0';
    });

    const buf = await wb.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const storeRowFu = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    setDownloadFilename(res, buildExportFileName([
      (storeRowFu && storeRowFu.value) || 'AykarLite',
      isTr ? 'Musteri Takip' : 'Customer FollowUp',
      formatExportDateRange(startDate, endDate)
    ], 'xlsx'));
    res.send(Buffer.from(buf));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

function buildCustomerFollowupPrintHtml(reqQuery, lang = 'en', autoPrint = true) {
  const isTr = lang === 'tr';
  const { rows, startDate, endDate } = queryCustomerFollowups(reqQuery);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const fmt = (n) => Number(n) > 0 ? Number(n).toLocaleString('en-US') : '';

  const bodyRows = rows.map((r, i) => {
    const isSold = String(r.sales_status || '').toUpperCase() === 'SOLD';
    const statusClass = isSold ? 'status-sold' : 'status-not-sold';
    return `<tr>
      <td style="text-align:center;">${i + 1}</td>
      <td style="font-style:italic;font-weight:700;">${esc(r.customer_name)}</td>
      <td style="text-align:center;font-style:italic;">${esc(r.sales_staff)}</td>
      <td class="${statusClass}">${esc(r.sales_status)}</td>
      <td>${esc(r.sold_reason)}</td>
      <td>${esc(r.not_sold_reason)}</td>
      <td>${esc(r.explanation)}</td>
      <td>${esc(r.products)}</td>
      <td style="text-align:right;">${fmt(r.baffi_price)}</td>
      <td style="text-align:right;">${fmt(r.customer_price)}</td>
    </tr>`;
  }).join('');

  const pageTitle = isTr ? 'Günlük Müşteri Takip' : 'Daily Customer Follow-up';
  const sheetTitle = isTr
    ? `TURCO MÜŞTERİ TAKİP — ${esc(startDate)}${endDate !== startDate ? ' - ' + esc(endDate) : ''}`
    : `TURCO CUSTOMER FOLLOW-UP — ${esc(startDate)}${endDate !== startDate ? ' - ' + esc(endDate) : ''}`;
  const hdrForm = isTr ? 'Günlük Müşteri Takip Formu' : 'Daily Customer Follow-up Form';
  const hdrOffers = isTr ? 'TEKLİFLER' : 'OFFERS';
  const colHeaders = isTr
    ? ['#', 'Müşteri Adı', 'Satış Personeli', 'Satış Durumu', 'Satış Nedeni', 'Satılmama Nedeni', 'Açıklama', 'Ürünler', 'Mağaza Fiyatı', 'Müşteri Teklifi']
    : ['#', 'Customer Name', 'Sales Staff', 'Sales Status', 'Sold Reason', 'Not Sold Reason', 'Explanation', 'Products', 'Store Price', 'Customer Price'];

  return `<!DOCTYPE html><html lang="${isTr ? 'tr' : 'en'}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${pageTitle}</title>
  <style>
    @page{size:A4 landscape;margin:8mm;}
    *,*::before,*::after{box-sizing:border-box;}
    html,body{width:100%;height:100%;margin:0;padding:0;
      -webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important;}
    body{font-family:'Segoe UI',Arial,sans-serif;font-size:10px;color:#0f172a;background:#fff;}
    .sheet{width:100%;max-width:none;padding:12px 14px;}
    .title{font-weight:800;font-size:13px;margin:0 0 8px;}
    table{width:100%!important;border-collapse:collapse;table-layout:fixed;}
    col.c-num{width:2.5%;} col.c-cust{width:13%;} col.c-staff{width:7.5%;} col.c-status{width:6.5%;}
    col.c-sold{width:10%;} col.c-nsold{width:10%;} col.c-expl{width:19.5%;}
    col.c-prod{width:16%;} col.c-bp{width:7.5%;} col.c-cp{width:7.5%;}
    th,td{border:1px solid #334155;padding:5px 5px;vertical-align:middle;word-break:normal;overflow-wrap:break-word;
      -webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    tbody td:nth-child(1),tbody td:nth-child(3),tbody td:nth-child(4),tbody td:nth-child(9),tbody td:nth-child(10){white-space:nowrap;}
    th{background-clip:padding-box;}
    .status-sold{text-align:center;font-weight:800;color:#fff!important;background:#16a34a!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    .status-not-sold{text-align:center;font-weight:800;color:#fff!important;background:#dc2626!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    .hdr-form{background:#f59e0b!important;color:#0f172a!important;text-align:center;font-size:11px;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    .hdr-offers{background:#0284c7!important;color:#fff!important;text-align:center;font-size:11px;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    .hdr-row{background:#f1f5f9!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    .hdr-sold{background:#16a34a!important;color:#fff!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    .hdr-not-sold{background:#dc2626!important;color:#fff!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    /* Screen preview: fill the whole window (not a tiny print strip on the left) */
    @media screen{
      html,body{width:100vw!important;min-width:100vw!important;max-width:100vw!important;overflow-x:hidden;}
      body{background:#e2e8f0;padding:12px;min-height:100vh;}
      .sheet{display:block;width:100%!important;max-width:none!important;min-width:0;background:#fff;min-height:calc(100vh - 24px);border-radius:8px;box-shadow:0 2px 14px rgba(15,23,42,.08);padding:14px 16px;}
      table{width:100%!important;min-width:100%!important;table-layout:fixed!important;font-size:11px;}
      th,td{padding:6px 7px;}
    }
    @media print{
      body{background:#fff;padding:0;}
      .sheet{padding:0;min-height:0;box-shadow:none;border-radius:0;width:100%;}
      table{table-layout:fixed!important;font-size:9.5px;}
    }
  </style></head><body>
  <div class="sheet">
  <div class="title">${sheetTitle}</div>
  <table>
    <colgroup>
      <col class="c-num"><col class="c-cust"><col class="c-staff"><col class="c-status">
      <col class="c-sold"><col class="c-nsold"><col class="c-expl">
      <col class="c-prod"><col class="c-bp"><col class="c-cp">
    </colgroup>
    <thead>
      <tr>
        <th colspan="7" class="hdr-form">${hdrForm}</th>
        <th colspan="3" class="hdr-offers">${hdrOffers}</th>
      </tr>
      <tr class="hdr-row">
        <th>${colHeaders[0]}</th>
        <th>${colHeaders[1]}</th>
        <th>${colHeaders[2]}</th>
        <th>${colHeaders[3]}</th>
        <th class="hdr-sold">${colHeaders[4]}</th>
        <th class="hdr-not-sold">${colHeaders[5]}</th>
        <th>${colHeaders[6]}</th>
        <th>${colHeaders[7]}</th>
        <th>${colHeaders[8]}</th>
        <th>${colHeaders[9]}</th>
      </tr>
    </thead>
    <tbody>${bodyRows || `<tr><td colspan="10" style="text-align:center;padding:16px;">${isTr ? 'Bu tarih için kayıt yok.' : 'No records for this date.'}</td></tr>`}</tbody>
  </table>
  </div>
  ${autoPrint ? '<script>window.onload=function(){setTimeout(function(){window.print();},250);}</script>' : ''}
  </body></html>`;
}

app.get('/api/customer-followups/print-html', (req, res) => {
  try {
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const autoPrint = req.query.autoprint !== '0';
    const sD = req.query.startDate || getTodayStr();
    const eD = req.query.endDate || sD;
    if (normDispatchDate(sD) === normDispatchDate(eD) && req.query.notrack !== '1') {
      markReportDispatched(sD, 'followup', autoPrint ? 'PRINT' : 'DOWNLOAD_PDF', isLocalClientReq(req) ? 'Main Terminal' : 'Remote PC');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(buildCustomerFollowupPrintHtml(req.query, lang, autoPrint));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/customer-followups/copy-pdf', async (req, res) => {
  try {
    const b = req.body || {};
    const lang = b.lang === 'tr' ? 'tr' : 'en';
    const html = buildCustomerFollowupPrintHtml(b, lang, false);
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const targetName = buildExportFileName([
      (storeRow && storeRow.value) || 'AykarLite',
      lang === 'tr' ? 'Musteri Takip' : 'Customer FollowUp',
      formatExportDate(b.startDate || getTodayStr())
    ], 'pdf');

    const { pdfPath, fileName } = await pdfClipboardService.renderHtmlToPdfFileAsync(html, targetName, 'followup');
    const copiedToClipboard = isLocalClientReq(req)
      ? await pdfClipboardService.copyFilesToWindowsClipboardAsync([pdfPath])
      : false;
    const sD = b.startDate || getTodayStr();
    const eD = b.endDate || sD;
    if (normDispatchDate(sD) === normDispatchDate(eD)) {
      markReportDispatched(sD, 'followup', 'COPY_PDF', isLocalClientReq(req) ? 'Main Terminal' : 'Remote PC');
    }
    res.json({
      success: true,
      fileName,
      copiedToClipboard,
      downloadUrl: `/api/pdf-file/${encodeURIComponent(fileName)}`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// DAILY REPORTS REMINDER SETTINGS, DISPATCH STATUS & MULTI-PDF COPY
// (100% Dynamic 7-Day Weekly Schedule + attendance_special_days Sync)
// ============================================================
const DEFAULT_WEEKLY_SCHEDULE = {
  '0': { open: true, start: '12:00', end: '17:00' }, // Sunday
  '1': { open: true, start: '08:00', end: '19:00' }, // Monday
  '2': { open: true, start: '08:00', end: '19:00' }, // Tuesday
  '3': { open: true, start: '08:00', end: '19:00' }, // Wednesday
  '4': { open: true, start: '08:00', end: '19:00' }, // Thursday
  '5': { open: true, start: '08:00', end: '19:00' }, // Friday
  '6': { open: true, start: '08:00', end: '19:00' }  // Saturday
};

function validTimeOr(t, fb) {
  return /^\d{2}:\d{2}$/.test(String(t || '').trim()) ? String(t).trim() : fb;
}

function normalizeWeeklySchedule(raw, fallbackStart = '08:00', fallbackEnd = '19:00') {
  let obj = raw;
  if (typeof raw === 'string') {
    try { obj = JSON.parse(raw); } catch (_) { obj = null; }
  }
  const out = {};
  for (let d = 0; d <= 6; d++) {
    const k = String(d);
    const def = DEFAULT_WEEKLY_SCHEDULE[k];
    const row = (obj && typeof obj === 'object' && obj[k]) ? obj[k] : null;
    out[k] = {
      open: row ? Boolean(row.open !== false && row.open !== 0 && row.open !== 'false') : def.open,
      start: validTimeOr(row && row.start, d === 0 ? def.start : fallbackStart),
      end: validTimeOr(row && row.end, d === 0 ? def.end : fallbackEnd)
    };
  }
  return out;
}

function readReminderSettings() {
  const keys = [
    'report_remind_enabled',
    'report_open_time',
    'report_close_time',
    'report_remind_before_mins',
    'report_morning_deadline',
    'report_remind_scope',
    'report_weekly_schedule',
    'report_sync_special_days',
    'wa_sale_share_mode'
  ];
  const map = {};
  keys.forEach(k => {
    const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(k);
    if (r) map[k] = r.value;
  });
  const openTime = validTimeOr(map.report_open_time, '08:00');
  const closeTime = validTimeOr(map.report_close_time, '19:00');
  const weeklySchedule = normalizeWeeklySchedule(map.report_weekly_schedule, openTime, closeTime);
  const waShareMode = ['off', 'copy', 'open'].includes(map.wa_sale_share_mode) ? map.wa_sale_share_mode : 'copy';
  return {
    enabled: map.report_remind_enabled !== 'off',
    open_time: weeklySchedule['1'].start,
    close_time: weeklySchedule['1'].end,
    remind_before_mins: Number.isFinite(parseInt(map.report_remind_before_mins, 10)) ? parseInt(map.report_remind_before_mins, 10) : 15,
    morning_deadline: validTimeOr(map.report_morning_deadline, '10:00'),
    scope: map.report_remind_scope === 'all' ? 'all' : 'host',
    sync_special_days: map.report_sync_special_days !== 'off',
    weekly_schedule: weeklySchedule,
    wa_sale_share_mode: waShareMode
  };
}

function dateObjToDmy(dt) {
  return `${String(dt.getDate()).padStart(2, '0')}.${String(dt.getMonth() + 1).padStart(2, '0')}.${dt.getFullYear()}`;
}

function dateObjToIso(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function resolveStoreScheduleForDate(dateObj, cfg) {
  const settings = cfg || readReminderSettings();
  const iso = dateObjToIso(dateObj);
  if (settings.sync_special_days) {
    try {
      const sp = db.prepare('SELECT * FROM attendance_special_days WHERE special_date = ? LIMIT 1').get(iso);
      if (sp) {
        const dt = String(sp.day_type || '').toUpperCase();
        if (dt === 'FULL_HOLIDAY' || dt === 'CLOSED') {
          return { isOpen: false, start: '', end: '', source: 'full_holiday', note: sp.note || 'Holiday' };
        }
        if (dt === 'HOLIDAY_SHIFT') {
          return {
            isOpen: true,
            start: validTimeOr(sp.shift_start, '12:00'),
            end: validTimeOr(sp.shift_end, '17:00'),
            source: 'holiday_shift',
            note: sp.note || 'Special Hours'
          };
        }
      }
    } catch (_) {}
  }
  const dayCfg = (settings.weekly_schedule && settings.weekly_schedule[String(dateObj.getDay())]) || DEFAULT_WEEKLY_SCHEDULE[String(dateObj.getDay())];
  if (!dayCfg || !dayCfg.open) {
    return { isOpen: false, start: '', end: '', source: 'weekly_closed', note: '' };
  }
  return { isOpen: true, start: dayCfg.start, end: dayCfg.end, source: 'weekly', note: '' };
}

function findLastOpenBusinessDay(cfg, maxLookback = 7) {
  for (let i = 1; i <= maxLookback; i++) {
    const dt = new Date();
    dt.setHours(12, 0, 0, 0);
    dt.setDate(dt.getDate() - i);
    const sch = resolveStoreScheduleForDate(dt, cfg);
    if (sch.isOpen) {
      return { dateStr: dateObjToDmy(dt), schedule: sch, daysAgo: i };
    }
  }
  return null;
}

app.get('/api/daily-reports/reminder-settings', (req, res) => {
  try {
    res.json(readReminderSettings());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/daily-reports/reminder-settings', (req, res) => {
  try {
    const b = req.body || {};
    const enabled = b.enabled === false || b.enabled === 'off' ? 'off' : 'on';
    const fallbackOpen = validTimeOr(b.open_time, '08:00');
    const fallbackClose = validTimeOr(b.close_time, '19:00');
    const weeklySchedule = normalizeWeeklySchedule(b.weekly_schedule, fallbackOpen, fallbackClose);
    const mins = Math.max(0, Math.min(120, Number.isFinite(parseInt(b.remind_before_mins, 10)) ? parseInt(b.remind_before_mins, 10) : 15));
    const morningDeadline = validTimeOr(b.morning_deadline, '10:00');
    const scope = b.scope === 'all' ? 'all' : 'host';
    const syncSpecial = b.sync_special_days === false || b.sync_special_days === 'off' ? 'off' : 'on';

    const put = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    put.run('report_remind_enabled', enabled);
    put.run('report_open_time', weeklySchedule['1'].start);
    put.run('report_close_time', weeklySchedule['1'].end);
    put.run('report_remind_before_mins', String(mins));
    put.run('report_morning_deadline', morningDeadline);
    put.run('report_remind_scope', scope);
    put.run('report_sync_special_days', syncSpecial);
    put.run('report_weekly_schedule', JSON.stringify(weeklySchedule));
    if (b.wa_sale_share_mode !== undefined && ['off', 'copy', 'open'].includes(b.wa_sale_share_mode)) {
      put.run('wa_sale_share_mode', b.wa_sale_share_mode);
    }

    const payload = readReminderSettings();
    broadcast('REPORT_REMINDER_SETTINGS_UPDATED', payload);
    res.json({ ok: true, settings: payload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/daily-reports/dispatch-status', (req, res) => {
  try {
    const cfg = readReminderSettings();
    const todayDt = new Date();
    todayDt.setHours(12, 0, 0, 0);
    const todayStr = dateObjToDmy(todayDt);
    const yesterdayStr = getYesterdayStr();
    const targetDate = req.query.date ? normDispatchDate(req.query.date) : todayStr;
    const todaySchedule = resolveStoreScheduleForDate(todayDt, cfg);
    const lastOpenInfo = findLastOpenBusinessDay(cfg, 7);
    res.json({
      date: targetDate,
      today: getDispatchRow(todayStr),
      todaySchedule,
      yesterday: getDispatchRow(yesterdayStr),
      lastOpenDate: lastOpenInfo ? lastOpenInfo.dateStr : null,
      lastOpenSchedule: lastOpenInfo ? lastOpenInfo.schedule : null,
      lastOpen: lastOpenInfo ? getDispatchRow(lastOpenInfo.dateStr) : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/daily-reports/copy-both-pdf', async (req, res) => {
  try {
    const b = req.body || {};
    const reportDate = normDispatchDate(b.date || getTodayStr());
    const lang = b.lang === 'tr' ? 'tr' : 'en';
    const includeClosing = b.includeClosing !== false;
    const includeFollowup = b.includeFollowup !== false;
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const storeName = (storeRow && storeRow.value) || 'AykarLite';

    const tasks = [];
    if (includeClosing) {
      const data = dailyReportService.getDailyReportData(db, reportDate, null);
      const html = dailyReportService.generateReportPrintHtml(data, lang, false);
      const targetName = buildExportFileName([
        storeName,
        lang === 'tr' ? 'Gun Sonu Raporu' : 'Daily Closing Report',
        formatExportDate(reportDate)
      ], 'pdf');
      tasks.push(
        pdfClipboardService.renderHtmlToPdfFileAsync(html, targetName, 'closing')
          .then(r => ({ kind: 'closing', ...r }))
      );
    }

    if (includeFollowup) {
      const html = buildCustomerFollowupPrintHtml({ startDate: reportDate, endDate: reportDate, staff: 'ALL', status: 'ALL', lang }, lang, false);
      const targetName = buildExportFileName([
        storeName,
        lang === 'tr' ? 'Musteri Takip' : 'Customer FollowUp',
        formatExportDate(reportDate)
      ], 'pdf');
      tasks.push(
        pdfClipboardService.renderHtmlToPdfFileAsync(html, targetName, 'followup')
          .then(r => ({ kind: 'followup', ...r }))
      );
    }

    const rendered = await Promise.all(tasks);
    const pdfPaths = rendered.map(r => r.pdfPath);
    const files = rendered.map(r => ({ kind: r.kind, fileName: r.fileName }));
    const downloadUrls = rendered.map(r => `/api/pdf-file/${encodeURIComponent(r.fileName)}`);

    const copiedToClipboard = isLocalClientReq(req)
      ? await pdfClipboardService.copyFilesToWindowsClipboardAsync(pdfPaths)
      : false;
    res.json({
      success: true,
      date: reportDate,
      copiedToClipboard,
      files,
      downloadUrls
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/daily-reports/mark-sent', (req, res) => {
  try {
    const b = req.body || {};
    const dateStr = normDispatchDate(b.date || getTodayStr());
    const kind = ['closing', 'followup', 'both'].includes(b.kind) ? b.kind : 'both';
    const actor = String(b.actor || (isLocalClientReq(req) ? 'Main Terminal' : 'Remote PC')).trim();
    const updated = markReportDispatched(dateStr, kind, b.method || 'MANUAL_DONE', actor);
    res.json({ ok: true, dispatch: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/monthly-report/excel', async (req, res) => {
  try {
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthKey = /^\d{4}-\d{2}$/.test(String(req.query.month || '')) ? String(req.query.month) : defaultMonth;
    const startDate = req.query.startDate ? String(req.query.startDate).trim() : null;
    const endDate = req.query.endDate ? String(req.query.endDate).trim() : null;
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const buf = await monthlyReportService.generateMonthlyReportWorkbook(db, monthKey, lang, startDate, endDate);
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const excelFileName = buildExportFileName([
      (storeRow && storeRow.value) || 'AykarLite',
      lang === 'tr' ? 'Aylik Rapor' : 'Monthly Report',
      formatExportDateRange(startDate, endDate) || monthKey
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelFileName);
    res.send(buf);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// =========================================================================
// HIKVISION BIOMETRIC ATTENDANCE & STAFF SYNC ENDPOINTS
// =========================================================================
app.get('/api/hikvision/config', (req, res) => {
  try {
    const cfg = hikvisionService.getHikConfig(db);
    res.json({
      ip: cfg.ip,
      user: cfg.user,
      hasPassword: Boolean(cfg.pass),
      shiftStart: cfg.shiftStart,
      shiftEnd: cfg.shiftEnd,
      sunStart: cfg.sunStart,
      sunEnd: cfg.sunEnd,
      graceMins: cfg.graceMins,
      lastSync: cfg.lastSync,
      isHostPc: isLocalClientReq(req)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/hikvision/config', (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Biometric device settings can only be changed on the Main Terminal PC.' });
  }
  try {
    const cfg = hikvisionService.saveHikConfig(db, req.body || {});
    res.json({
      ok: true,
      ip: cfg.ip,
      user: cfg.user,
      hasPassword: Boolean(cfg.pass),
      shiftStart: cfg.shiftStart,
      shiftEnd: cfg.shiftEnd,
      sunStart: cfg.sunStart,
      sunEnd: cfg.sunEnd,
      graceMins: cfg.graceMins
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/hikvision/test', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const saved = hikvisionService.getHikConfig(db);
    const b = req.body || {};
    const cfg = {
      ip: hikvisionService.sanitizeDeviceIp(b.ip || saved.ip || ''),
      user: String(b.user || saved.user || 'admin').trim(),
      pass: (b.pass && String(b.pass).trim() !== '' && b.pass !== '********') ? String(b.pass) : saved.pass
    };
    const info = await hikvisionService.testConnection(cfg);
    if (info && info.ok && cfg.ip && cfg.pass) {
      hikvisionService.saveHikConfig(db, { ip: cfg.ip, user: cfg.user, pass: cfg.pass });
    }
    res.json(info);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/hikvision/sync-time', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const cfg = hikvisionService.getHikConfig(db);
    const out = await hikvisionService.syncDeviceTime(cfg);
    res.json(out);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/hikvision/push-staff', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const cfg = hikvisionService.getHikConfig(db);
    const out = await hikvisionService.pushStaffToDevice(cfg, db);
    broadcast('ATTENDANCE_UPDATED', out);
    res.json(out);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/hikvision/enroll-fingerprint', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const { staffId, fingerNo } = req.body || {};
    if (!staffId) return res.status(400).json({ ok: false, error: 'staffId is required.' });
    const cfg = hikvisionService.getHikConfig(db);
    const out = await hikvisionService.captureAndEnrollFingerprint(cfg, db, staffId, fingerNo || 1);
    broadcast('ATTENDANCE_UPDATED', out);
    res.json(out);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/hikvision/enroll-face', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const { staffId } = req.body || {};
    if (!staffId) return res.status(400).json({ ok: false, error: 'staffId is required.' });
    const cfg = hikvisionService.getHikConfig(db);
    const out = await hikvisionService.captureAndEnrollFace(cfg, db, staffId);
    broadcast('ATTENDANCE_UPDATED', out);
    res.json(out);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/hikvision/discover', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const cfg = hikvisionService.getHikConfig(db);
    const devices = await hikvisionService.discoverNetworkDevices(cfg.ip);
    res.json({ ok: true, devices });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/attendance/import', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const { fileName, fileBase64 } = req.body || {};
    if (!fileBase64) return res.status(400).json({ ok: false, error: 'No file data provided.' });
    const clean = String(fileBase64).replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(clean, 'base64');
    const out = await hikvisionService.importAttendanceFile(db, buf, fileName || 'attendance.xlsx');
    broadcast('ATTENDANCE_UPDATED', out);
    res.json(out);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/attendance/sync', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const cfg = hikvisionService.getHikConfig(db);
    if (!cfg.ip || !cfg.pass) {
      return res.status(400).json({ error: 'Biometric device IP or password is not configured.' });
    }
    const days = Math.min(90, Math.max(1, parseInt((req.body && req.body.days) || 31, 10) || 31));
    const out = await hikvisionService.pullAttendanceEvents(cfg, db, days);
    broadcast('ATTENDANCE_UPDATED', out);
    res.json(out);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/attendance', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const defStart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
    const defEnd = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const startIso = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.startDate || '')) ? String(req.query.startDate) : defStart;
    const endIso = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.endDate || '')) ? String(req.query.endDate) : defEnd;
    const cfg = hikvisionService.getHikConfig(db);
    const report = hikvisionService.buildAttendanceReport(db, startIso, endIso, cfg);
    const credMap = await hikvisionService.fetchDeviceCredentialsMap(cfg);
    report.summary = (report.summary || []).map((row) => {
      const cred = credMap.get(String(row.empNo || '').trim()) || { fpCount: 0, faceCount: 0 };
      return { ...row, fpCount: cred.fpCount, faceCount: cred.faceCount };
    });
    res.json({
      ...report,
      config: {
        ip: cfg.ip,
        shiftStart: cfg.shiftStart,
        shiftEnd: cfg.shiftEnd,
        sunStart: cfg.sunStart,
        sunEnd: cfg.sunEnd,
        graceMins: cfg.graceMins,
        lastSync: cfg.lastSync
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendance/override', (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.', hostOnly: true });
  }
  if (hasAnyOverridePin()) {
    const suppliedPin = String(req.headers['x-manager-pin'] || '').trim();
    const actor = suppliedPin ? resolvePinActor(suppliedPin) : null;
    if (!actor) {
      return res.status(403).json({
        error: suppliedPin ? 'Incorrect Manager PIN!' : 'Manager PIN authorization is required.',
        hostOnly: true,
        pinRequired: true,
        invalidPin: Boolean(suppliedPin)
      });
    }
    req._pinActor = actor;
  }
  const authorizer = (req._pinActor && req._pinActor.name) || 'Admin';
  try {
    const b = req.body || {};
    const staffId = b.staffId ? parseInt(b.staffId, 10) : null;
    const empNo = String(b.empNo || (staffId || '')).trim();
    const staffName = String(b.staffName || '').trim();
    const startIso = String(b.startDate || '').trim();
    const endIso = String(b.endDate || startIso).trim();
    const status = String(b.status || '').trim().toUpperCase();
    const note = String(b.note || '').trim();
    const rawOutTime = String(b.manualOutTime || '').trim();
    const manualOutTime = /^\d{2}:\d{2}$/.test(rawOutTime) ? rawOutTime : '';
    if (!empNo || !/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !/^\d{4}-\d{2}-\d{2}$/.test(endIso)) {
      return res.status(400).json({ error: 'Valid staff and date range (YYYY-MM-DD) required.' });
    }
    const allowed = new Set(['AUTO', 'DAY_OFF', 'HOLIDAY', 'OFFICIAL_DUTY', 'ANNUAL_LEAVE', 'SICK_LEAVE', 'EXCUSED', 'MANUAL_OUT']);
    if (!allowed.has(status)) {
      return res.status(400).json({ error: 'Invalid override status.' });
    }
    if (status === 'MANUAL_OUT' && !manualOutTime) {
      return res.status(400).json({ error: 'Please enter a valid Check-Out time (HH:MM).' });
    }
    const d0 = new Date(`${startIso <= endIso ? startIso : endIso}T00:00:00`);
    const d1 = new Date(`${startIso <= endIso ? endIso : startIso}T00:00:00`);
    const dates = [];
    for (let cur = new Date(d0); cur <= d1 && dates.length < 62; cur.setDate(cur.getDate() + 1)) {
      const p = (n) => String(n).padStart(2, '0');
      dates.push(`${cur.getFullYear()}-${p(cur.getMonth() + 1)}-${p(cur.getDate())}`);
    }
    if (status === 'AUTO') {
      const del = db.prepare('DELETE FROM attendance_overrides WHERE (emp_no = ? OR (staff_id IS NOT NULL AND staff_id = ?)) AND override_date = ?');
      dates.forEach((d) => del.run(empNo, staffId || -1, d));
    } else {
      const ups = db.prepare(`
        INSERT INTO attendance_overrides (staff_id, emp_no, staff_name, override_date, status, note, manual_out_time, authorized_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(emp_no, override_date) DO UPDATE SET
          staff_id = excluded.staff_id,
          staff_name = excluded.staff_name,
          status = excluded.status,
          note = excluded.note,
          manual_out_time = excluded.manual_out_time,
          authorized_by = excluded.authorized_by,
          created_at = datetime('now', 'localtime')
      `);
      dates.forEach((d) => ups.run(staffId, empNo, staffName, d, status, note, manualOutTime, authorizer));
    }
    try {
      db.prepare('INSERT INTO audit_log (action, module, target_id, details, user_name) VALUES (?, ?, ?, ?, ?)').run(
        status === 'AUTO' ? 'DELETE' : 'UPDATE',
        'Attendance Override',
        empNo,
        `${staffName || empNo}: ${startIso} -> ${endIso} | ${status}${manualOutTime ? ` @ ${manualOutTime}` : ''}${note ? ` (${note})` : ''}`,
        authorizer
      );
    } catch (_) {}
    broadcast('ATTENDANCE_UPDATED', { empNo, startIso, endIso, status });
    res.json({ ok: true, count: dates.length, status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/attendance/special-days', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM attendance_special_days ORDER BY special_date DESC LIMIT 100').all();
    res.json({ ok: true, items: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendance/special-days', (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const b = req.body || {};
    const specialDate = String(b.specialDate || '').trim();
    const dayType = String(b.dayType || 'HOLIDAY_SHIFT').trim().toUpperCase();
    const shiftStart = /^\d{2}:\d{2}$/.test(String(b.shiftStart || '').trim()) ? String(b.shiftStart).trim() : '12:00';
    const shiftEnd = /^\d{2}:\d{2}$/.test(String(b.shiftEnd || '').trim()) ? String(b.shiftEnd).trim() : '17:00';
    const graceMins = Math.max(0, Math.min(120, parseInt(b.graceMins, 10) || 0));
    const note = String(b.note || '').trim();
    const clearOverrides = Boolean(b.clearOverrides);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(specialDate)) {
      return res.status(400).json({ error: 'Valid date (YYYY-MM-DD) required.' });
    }
    if (!['FULL_HOLIDAY', 'HOLIDAY_SHIFT'].includes(dayType)) {
      return res.status(400).json({ error: 'Invalid special day type.' });
    }
    db.prepare(`
      INSERT INTO attendance_special_days (special_date, day_type, shift_start, shift_end, grace_mins, note)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(special_date) DO UPDATE SET
        day_type = excluded.day_type,
        shift_start = excluded.shift_start,
        shift_end = excluded.shift_end,
        grace_mins = excluded.grace_mins,
        note = excluded.note,
        created_at = datetime('now', 'localtime')
    `).run(specialDate, dayType, shiftStart, shiftEnd, graceMins, note);

    if (clearOverrides) {
      db.prepare('DELETE FROM attendance_overrides WHERE override_date = ?').run(specialDate);
    }

    try {
      db.prepare('INSERT INTO audit_log (action, module, target_id, details, user_name) VALUES (?, ?, ?, ?, ?)').run(
        'UPDATE',
        'Attendance Special Day',
        specialDate,
        `${specialDate} | ${dayType}${dayType === 'HOLIDAY_SHIFT' ? ` (${shiftStart}-${shiftEnd}, +${graceMins}m)` : ''}${note ? ` — ${note}` : ''}`,
        'Admin'
      );
    } catch (_) {}

    broadcast('ATTENDANCE_UPDATED', { specialDate, dayType });
    res.json({ ok: true, specialDate, dayType });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/attendance/special-days/:date', (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const specialDate = String(req.params.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(specialDate)) {
      return res.status(400).json({ error: 'Invalid date.' });
    }
    db.prepare('DELETE FROM attendance_special_days WHERE special_date = ?').run(specialDate);
    broadcast('ATTENDANCE_UPDATED', { specialDate, deleted: true });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/attendance/excel', async (req, res) => {
  if (!isLocalClientReq(req)) {
    return res.status(403).json({ error: 'Restricted to Main Terminal PC.' });
  }
  try {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const defStart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
    const defEnd = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const startIso = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.startDate || '')) ? String(req.query.startDate) : defStart;
    const endIso = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.endDate || '')) ? String(req.query.endDate) : defEnd;
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const cfg = hikvisionService.getHikConfig(db);
    const buf = await hikvisionService.generateAttendanceExcel(db, startIso, endIso, cfg, lang);
    const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const excelFileName = buildExportFileName([
      (storeRow && storeRow.value) || 'AykarLite',
      lang === 'tr' ? 'Personel Devam Takip' : 'Staff Attendance',
      formatExportDateRange(startIso, endIso)
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelFileName);
    res.send(buf);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Background auto-sync from Hikvision every 3 minutes
setTimeout(() => {
  const runHikSync = () => {
    try {
      const cfg = hikvisionService.getHikConfig(db);
      if (cfg.ip && cfg.pass) {
        hikvisionService.pullAttendanceEvents(cfg, db, 7).then((r) => {
          if (r && r.inserted > 0) broadcast('ATTENDANCE_UPDATED', r);
        }).catch(() => {});
      }
    } catch (_) {}
  };
  runHikSync();
  setInterval(runHikSync, 30 * 1000);
}, 6000);

// =========================================================================
// WAREHOUSE ITEM RESERVATION FORMS (ÜRÜN AYIRMA FORMU — NO PRICES, WITH PHOTOS)
// =========================================================================
warehouseFormService.backfillReservationsFromSales(db);
warehouseFormService.backfillProductionFormsFromSales(db);

function formatSentStamp() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()} ${hh}:${mi}`;
}

function splitReservationStatusTokens(rawStatus) {
  return Array.from(new Set(
    String(rawStatus || '')
      .split(/[,/&+;|]+/)
      .map((part) => part.trim().replace(/\.+$/, '').replace(/\s+/g, ' ').toUpperCase())
      .map((tok) => {
        if (tok === 'PROD' || tok === 'IN PRODUCTION' || tok === 'ORDER PRODUCTION') return 'PRODUCTION';
        return tok;
      })
      .filter(Boolean)
  ));
}

app.get('/api/reservations', (req, res) => {
  try {
    warehouseFormService.backfillReservationsFromSales(db);
    const q = String(req.query.q || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || '').trim().toUpperCase();
    const sentFilter = String(req.query.sent || '').trim().toUpperCase();
    let rows = db.prepare(`
      SELECT id, sale_id, receipt_no, agr_date, customer_name, address, phone,
             product_status, delivery_date, order_note, items_json, photos_json, sent_at, updated_at
      FROM warehouse_reservations
      ORDER BY COALESCE(sale_id, id) DESC, id DESC
    `).all();

    rows = rows.map(r => {
      let items = [];
      let photos = [];
      try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
      try { photos = JSON.parse(r.photos_json || '[]'); } catch (_) {}
      return {
        id: r.id,
        sale_id: r.sale_id,
        receipt_no: r.receipt_no,
        agr_date: r.agr_date,
        customer_name: r.customer_name,
        address: r.address,
        phone: r.phone,
        product_status: r.product_status,
        delivery_date: r.delivery_date,
        order_note: r.order_note,
        items,
        photo_count: Array.isArray(photos) ? photos.length : 0,
        first_photo: Array.isArray(photos) && photos.length > 0 ? photos[0] : '',
        sent_at: r.sent_at || '',
        updated_at: r.updated_at
      };
    });

    if (statusFilter && statusFilter !== 'ALL') {
      const targetTokens = splitReservationStatusTokens(statusFilter);
      rows = rows.filter(r => {
        const rowTokens = splitReservationStatusTokens(r.product_status);
        return targetTokens.some(t => rowTokens.includes(t)) || String(r.product_status || '').trim().toUpperCase() === statusFilter;
      });
    }
    if (sentFilter === 'SENT') rows = rows.filter(r => Boolean(r.sent_at));
    else if (sentFilter === 'PENDING') rows = rows.filter(r => !r.sent_at);
    if (q) {
      rows = rows.filter(r => {
        const itemsText = (r.items || []).map(i => `${i.name || ''} ${i.color || ''} ${i.location || ''}`).join(' ');
        const hay = `${r.receipt_no} ${r.customer_name} ${r.phone} ${r.address} ${r.product_status} ${r.order_note} ${itemsText}`.toLowerCase();
        return hay.includes(q);
      });
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reservations/:id', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Reservation record not found.' });
    let items = [];
    let photos = [];
    try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
    try { photos = JSON.parse(r.photos_json || '[]'); } catch (_) {}
    res.json({
      ...r,
      items: Array.isArray(items) ? items : [],
      photos: Array.isArray(photos) ? photos : []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/reservations/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Reservation record not found.' });

    const b = req.body || {};
    const address = b.address !== undefined ? String(b.address).trim() : (existing.address || '');
    const phone = b.phone !== undefined ? String(b.phone).trim() : (existing.phone || '');
    const product_status = b.product_status !== undefined ? String(b.product_status).trim() : (existing.product_status || '');
    const delivery_date = b.delivery_date !== undefined ? String(b.delivery_date).trim() : (existing.delivery_date || '');
    const order_note = b.order_note !== undefined ? String(b.order_note).trim() : (existing.order_note || '');

    const cleanItems = Array.isArray(b.items)
      ? b.items
          .map(it => ({
            name: String((it && it.name) || '').trim(),
            qty: Math.max(1, parseInt((it && it.qty) || 1, 10) || 1),
            color: String((it && it.color) || '').trim(),
            location: String((it && it.location) || '').trim(),
            delivery_date: String((it && it.delivery_date) || '').trim(),
            store_officer: String((it && it.store_officer) || '').trim(),
            warehouse_officer: String((it && it.warehouse_officer) || '').trim(),
            check_date: String((it && it.check_date) || '').trim()
          }))
          .filter(it => it.name)
      : JSON.parse(existing.items_json || '[]');

    const cleanPhotos = Array.isArray(b.photos)
      ? b.photos.filter(p => typeof p === 'string' && p.startsWith('data:image/')).slice(0, 4)
      : JSON.parse(existing.photos_json || '[]');

    db.prepare(`
      UPDATE warehouse_reservations
      SET address = ?, phone = ?, product_status = ?, delivery_date = ?, order_note = ?,
          items_json = ?, photos_json = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      address, phone, product_status, delivery_date, order_note,
      JSON.stringify(cleanItems), JSON.stringify(cleanPhotos), id
    );

    const updated = db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(id);
    broadcast('RESERVATIONS_UPDATED', { id });
    res.json({
      ...updated,
      items: cleanItems,
      photos: cleanPhotos
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reservations/:id/excel', async (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).send('Reservation record not found.');
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const buf = await warehouseFormService.generateReservationExcel(db, r, lang);
    const stamp = formatSentStamp();
    db.prepare('UPDATE warehouse_reservations SET sent_at = ? WHERE id = ?').run(stamp, r.id);
    broadcast('RESERVATIONS_UPDATED', { id: r.id, sent_at: stamp });
    const excelName = buildExportFileName([
      lang === 'tr' ? 'Urun Ayirma' : 'Item Reservation',
      cleanExportPart(String(r.receipt_no || r.id).replace(/\//g, '-'))
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelName);
    res.send(buf);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/reservations/:id/print-html', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).send('Reservation record not found.');
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const autoPrint = req.query.autoprint === '1';
    const html = warehouseFormService.generateReservationPrintHtml(db, r, lang, autoPrint);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/reservations/:id/mark-sent', (req, res) => {
  try {
    const r = db.prepare('SELECT id, sent_at FROM warehouse_reservations WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Not found' });
    const clear = req.body && req.body.clear === true;
    const nextStamp = clear ? '' : formatSentStamp();
    db.prepare('UPDATE warehouse_reservations SET sent_at = ? WHERE id = ?').run(nextStamp, r.id);
    broadcast('RESERVATIONS_UPDATED', { id: r.id, sent_at: nextStamp });
    res.json({ success: true, sent_at: nextStamp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reservations/:id/copy-pdf', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Reservation record not found.' });
    const lang = ((req.body && req.body.lang) || req.query.lang) === 'tr' ? 'tr' : 'en';
    const html = warehouseFormService.generateReservationPrintHtml(db, r, lang, false);
    const targetName = buildExportFileName([
      lang === 'tr' ? 'Urun Ayirma' : 'Item Reservation',
      cleanExportPart(String(r.receipt_no || r.id).replace(/\//g, '-'))
    ], 'pdf');
    const { pdfPath, fileName } = pdfClipboardService.renderHtmlToPdfFile(html, targetName);
    const copiedToClipboard = isLocalClientReq(req) ? pdfClipboardService.copyFileToWindowsClipboard(pdfPath) : false;
    const stamp = formatSentStamp();
    db.prepare('UPDATE warehouse_reservations SET sent_at = ? WHERE id = ?').run(stamp, r.id);
    broadcast('RESERVATIONS_UPDATED', { id: r.id, sent_at: stamp });
    res.json({ success: true, fileName, copiedToClipboard, sent_at: stamp, downloadUrl: `/api/pdf-file/${encodeURIComponent(fileName)}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// PRODUCTION ORDER FORMS (ÜRETİM FORMU — AUTO FOR PRODUCTION/FACTORY SALES)
// =========================================================================
app.get('/api/production-forms', (req, res) => {
  try {
    warehouseFormService.backfillProductionFormsFromSales(db);
    const q = String(req.query.q || '').trim().toLowerCase();
    const sentFilter = String(req.query.sent || '').trim().toUpperCase();
    let rows = db.prepare(`
      SELECT * FROM production_forms
      ORDER BY COALESCE(sale_id, id) DESC, id DESC
    `).all().map(r => {
      let items = [];
      let photos = [];
      try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
      try { photos = JSON.parse(r.photos_json || '[]'); } catch (_) {}
      return {
        ...r,
        items: Array.isArray(items) ? items : [],
        photo_count: Array.isArray(photos) ? photos.length : 0,
        first_photo: Array.isArray(photos) && photos.length > 0 ? photos[0] : ''
      };
    });
    if (sentFilter === 'SENT') rows = rows.filter(r => Boolean(r.sent_at));
    else if (sentFilter === 'PENDING') rows = rows.filter(r => !r.sent_at);
    if (q) {
      rows = rows.filter(r => {
        const itTxt = (r.items || []).map(i => `${i.name || ''} ${i.color || ''}`).join(' ');
        return `${r.receipt_no} ${r.customer_name} ${r.phone} ${r.address} ${r.status} ${r.description} ${itTxt}`.toLowerCase().includes(q);
      });
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/production-forms/:id', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Production form not found.' });
    let items = [], photos = [];
    try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
    try { photos = JSON.parse(r.photos_json || '[]'); } catch (_) {}
    res.json({ ...r, items: Array.isArray(items) ? items : [], photos: Array.isArray(photos) ? photos : [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/production-forms', (req, res) => {
  try {
    const b = req.body || {};
    const cleanItems = Array.isArray(b.items)
      ? b.items.map(it => ({
          name: String((it && it.name) || '').trim(),
          spec: String((it && it.spec) || '').trim(),
          seat: String((it && it.seat) || '').trim(),
          back: String((it && it.back) || '').trim(),
          arm: String((it && it.arm) || '').trim(),
          body: String((it && it.body) || '').trim(),
          leg: String((it && it.leg) || '').trim(),
          color: String((it && it.color) || '').trim()
        })).filter(it => it.name)
      : [];
    const cleanPhotos = Array.isArray(b.photos)
      ? b.photos.filter(p => typeof p === 'string' && p.startsWith('data:image/')).slice(0, 2)
      : [];
    const info = db.prepare(`
      INSERT INTO production_forms
        (sale_id, receipt_no, sale_date, customer_name, address, phone, delivery_date, factory_delivery_date, status, description, items_json, photos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      b.sale_id || null,
      String(b.receipt_no || '').trim(),
      String(b.sale_date || '').trim(),
      String(b.customer_name || '').trim(),
      String(b.address || '').trim(),
      String(b.phone || '').trim(),
      String(b.delivery_date || '').trim(),
      String(b.factory_delivery_date || '').trim(),
      String(b.status || 'PRODUCTION').trim(),
      String(b.description || '').trim(),
      JSON.stringify(cleanItems),
      JSON.stringify(cleanPhotos)
    );
    const created = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(info.lastInsertRowid);
    broadcast('PRODUCTION_UPDATED', { id: created.id });
    res.status(201).json({ ...created, items: cleanItems, photos: cleanPhotos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/production-forms/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Production form not found.' });
    const b = req.body || {};
    const cleanItems = Array.isArray(b.items)
      ? b.items.map(it => ({
          name: String((it && it.name) || '').trim(),
          spec: String((it && it.spec) || '').trim(),
          seat: String((it && it.seat) || '').trim(),
          back: String((it && it.back) || '').trim(),
          arm: String((it && it.arm) || '').trim(),
          body: String((it && it.body) || '').trim(),
          leg: String((it && it.leg) || '').trim(),
          color: String((it && it.color) || '').trim()
        })).filter(it => it.name)
      : JSON.parse(existing.items_json || '[]');
    const cleanPhotos = Array.isArray(b.photos)
      ? b.photos.filter(p => typeof p === 'string' && p.startsWith('data:image/')).slice(0, 2)
      : JSON.parse(existing.photos_json || '[]');

    db.prepare(`
      UPDATE production_forms
      SET receipt_no = ?, sale_date = ?, customer_name = ?, address = ?, phone = ?,
          delivery_date = ?, factory_delivery_date = ?, status = ?, description = ?,
          items_json = ?, photos_json = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      b.receipt_no !== undefined ? String(b.receipt_no).trim() : existing.receipt_no,
      b.sale_date !== undefined ? String(b.sale_date).trim() : existing.sale_date,
      b.customer_name !== undefined ? String(b.customer_name).trim() : existing.customer_name,
      b.address !== undefined ? String(b.address).trim() : existing.address,
      b.phone !== undefined ? String(b.phone).trim() : existing.phone,
      b.delivery_date !== undefined ? String(b.delivery_date).trim() : existing.delivery_date,
      b.factory_delivery_date !== undefined ? String(b.factory_delivery_date).trim() : existing.factory_delivery_date,
      b.status !== undefined ? String(b.status).trim() : existing.status,
      b.description !== undefined ? String(b.description).trim() : existing.description,
      JSON.stringify(cleanItems),
      JSON.stringify(cleanPhotos),
      id
    );
    const updated = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(id);
    // Sync production form delivery_date back to linked sale.promised_delivery_date if empty or previously synced
    try {
      const nextFormDate = normalizePromisedDateStr(updated && updated.delivery_date);
      const prevFormDate = normalizePromisedDateStr(existing && existing.delivery_date);
      if (nextFormDate && updated.sale_id) {
        const linkedSale = db.prepare('SELECT id, promised_delivery_date FROM sales WHERE id = ?').get(updated.sale_id);
        const curPromised = normalizePromisedDateStr(linkedSale && linkedSale.promised_delivery_date);
        if (linkedSale && (!curPromised || curPromised === prevFormDate)) {
          db.prepare('UPDATE sales SET promised_delivery_date = ? WHERE id = ?').run(nextFormDate, linkedSale.id);
          broadcast('SALE_UPDATED', { id: linkedSale.id, promised_delivery_date: nextFormDate });
        }
      }
    } catch (_) {}
    broadcast('PRODUCTION_UPDATED', { id });
    res.json({ ...updated, items: cleanItems, photos: cleanPhotos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/production-forms/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM production_forms WHERE id = ?').run(req.params.id);
    broadcast('PRODUCTION_UPDATED', { deleted: req.params.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/production-forms/:id/mark-sent', (req, res) => {
  try {
    const r = db.prepare('SELECT id FROM production_forms WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Not found' });
    const nextStamp = (req.body && req.body.clear === true) ? '' : formatSentStamp();
    db.prepare('UPDATE production_forms SET sent_at = ? WHERE id = ?').run(nextStamp, r.id);
    broadcast('PRODUCTION_UPDATED', { id: r.id, sent_at: nextStamp });
    res.json({ success: true, sent_at: nextStamp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/production-forms/:id/excel', async (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).send('Production form not found.');
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const buf = await warehouseFormService.generateProductionExcel(db, r, lang);
    const stamp = formatSentStamp();
    db.prepare('UPDATE production_forms SET sent_at = ? WHERE id = ?').run(stamp, r.id);
    broadcast('PRODUCTION_UPDATED', { id: r.id, sent_at: stamp });
    const excelName = buildExportFileName([
      lang === 'tr' ? 'Uretim Formu' : 'Production Form',
      cleanExportPart(String(r.receipt_no || r.id).replace(/\//g, '-'))
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelName);
    res.send(buf);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/production-forms/:id/print-html', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).send('Production form not found.');
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const autoPrint = req.query.autoprint === '1';
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(warehouseFormService.generateProductionPrintHtml(db, r, lang, autoPrint));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/production-forms/:id/copy-pdf', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM production_forms WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Production form not found.' });
    const lang = ((req.body && req.body.lang) || req.query.lang) === 'tr' ? 'tr' : 'en';
    const html = warehouseFormService.generateProductionPrintHtml(db, r, lang, false);
    const targetName = buildExportFileName([
      lang === 'tr' ? 'Uretim Formu' : 'Production Form',
      cleanExportPart(String(r.receipt_no || r.id).replace(/\//g, '-'))
    ], 'pdf');
    const { pdfPath, fileName } = pdfClipboardService.renderHtmlToPdfFile(html, targetName);
    const copiedToClipboard = isLocalClientReq(req) ? pdfClipboardService.copyFileToWindowsClipboard(pdfPath) : false;
    const stamp = formatSentStamp();
    db.prepare('UPDATE production_forms SET sent_at = ? WHERE id = ?').run(stamp, r.id);
    broadcast('PRODUCTION_UPDATED', { id: r.id, sent_at: stamp });
    res.json({ success: true, fileName, copiedToClipboard, sent_at: stamp, downloadUrl: `/api/pdf-file/${encodeURIComponent(fileName)}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// ITEMS REQUEST FORMS (ÜRÜN TALEP FORMU — PORTRAIT A4)
// =========================================================================
function getNextItemRequestNo() {
  const rows = db.prepare('SELECT request_no FROM item_requests').all();
  let maxNum = 0;
  for (const r of rows) {
    const m = String(r.request_no || '').match(/(\d+)\s*$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `REQ-${String(maxNum + 1).padStart(3, '0')}`;
}

app.get('/api/item-requests/next-no', (req, res) => {
  try {
    res.json({ request_no: getNextItemRequestNo() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/item-requests', (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const sentFilter = String(req.query.sent || '').trim().toUpperCase();
    const period = String(req.query.period || '').trim().toLowerCase();
    const startDate = String(req.query.startDate || '').trim();
    const endDate = String(req.query.endDate || '').trim();
    const date = String(req.query.date || '').trim();

    const toIso = (dmy) => {
      const p = String(dmy || '').split('.');
      if (p.length !== 3) return '';
      return `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
    };

    let rows = db.prepare('SELECT * FROM item_requests ORDER BY id DESC').all().map(r => {
      let items = [];
      try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
      return { ...r, items: Array.isArray(items) ? items : [] };
    });

    if (period === 'today' || date) {
      const target = date || getTodayStr();
      rows = rows.filter(r => String(r.request_date || '').trim() === target);
    } else if (period === 'custom' && startDate && endDate) {
      const s = toIso(startDate);
      const e = toIso(endDate);
      rows = rows.filter(r => {
        const iso = toIso(r.request_date);
        return iso && iso >= s && iso <= e;
      });
    } else if (period === 'month') {
      const now = new Date();
      const pat = `.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
      rows = rows.filter(r => String(r.request_date || '').includes(pat));
    }

    if (sentFilter === 'SENT') rows = rows.filter(r => Boolean(r.sent_at));
    else if (sentFilter === 'PENDING') rows = rows.filter(r => !r.sent_at);
    if (q) {
      rows = rows.filter(r => {
        const itTxt = (r.items || []).map(i => `${i.description || ''} ${i.waybill_no || ''} ${i.explanation || ''}`).join(' ');
        return `${r.request_no} ${r.showroom_name} ${r.requested_by} ${r.request_date} ${itTxt}`.toLowerCase().includes(q);
      });
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/item-requests/:id', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Item request not found.' });
    let items = [];
    try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
    res.json({ ...r, items: Array.isArray(items) ? items : [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/item-requests', (req, res) => {
  try {
    const b = req.body || {};
    const cleanItems = Array.isArray(b.items)
      ? b.items.map(it => ({
          description: String((it && it.description) || '').trim(),
          qty: String((it && it.qty) || '').trim(),
          waybill_no: String((it && it.waybill_no) || '').trim(),
          explanation: String((it && it.explanation) || '').trim()
        })).filter(it => it.description)
      : [];
    const reqNo = String(b.request_no || getNextItemRequestNo()).trim().toUpperCase();
    const dup = db.prepare('SELECT id, request_no FROM item_requests WHERE UPPER(TRIM(request_no)) = ?').get(reqNo);
    if (dup) {
      return res.status(409).json({
        code: 'DUPLICATE_REQUEST_NO',
        error: `Bu talep numarası (${dup.request_no}) zaten kayıtlı! Mükerrer giriş engellendi. / Request number ${dup.request_no} already exists!`
      });
    }
    const info = db.prepare(`
      INSERT INTO item_requests (request_no, showroom_name, requested_by, request_date, items_json)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      reqNo,
      String(b.showroom_name || '').trim(),
      String(b.requested_by || '').trim(),
      String(b.request_date || '').trim(),
      JSON.stringify(cleanItems)
    );
    const created = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(info.lastInsertRowid);
    broadcast('ITEM_REQUESTS_UPDATED', { id: created.id });
    res.status(201).json({ ...created, items: cleanItems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/item-requests/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Item request not found.' });
    const b = req.body || {};
    const reqNo = b.request_no !== undefined ? String(b.request_no).trim().toUpperCase() : existing.request_no;
    if (reqNo) {
      const dup = db.prepare('SELECT id, request_no FROM item_requests WHERE UPPER(TRIM(request_no)) = ? AND id != ?').get(reqNo, id);
      if (dup) {
        return res.status(409).json({
          code: 'DUPLICATE_REQUEST_NO',
          error: `Bu talep numarası (${dup.request_no}) zaten kayıtlı! / Request number ${dup.request_no} already exists!`
        });
      }
    }
    const cleanItems = Array.isArray(b.items)
      ? b.items.map(it => ({
          description: String((it && it.description) || '').trim(),
          qty: String((it && it.qty) || '').trim(),
          waybill_no: String((it && it.waybill_no) || '').trim(),
          explanation: String((it && it.explanation) || '').trim()
        })).filter(it => it.description)
      : JSON.parse(existing.items_json || '[]');
    db.prepare(`
      UPDATE item_requests
      SET request_no = ?, showroom_name = ?, requested_by = ?, request_date = ?, items_json = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      reqNo || existing.request_no,
      b.showroom_name !== undefined ? String(b.showroom_name).trim() : existing.showroom_name,
      b.requested_by !== undefined ? String(b.requested_by).trim() : existing.requested_by,
      b.request_date !== undefined ? String(b.request_date).trim() : existing.request_date,
      JSON.stringify(cleanItems),
      id
    );
    const updated = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(id);
    broadcast('ITEM_REQUESTS_UPDATED', { id });
    res.json({ ...updated, items: cleanItems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/item-requests/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM item_requests WHERE id = ?').run(req.params.id);
    broadcast('ITEM_REQUESTS_UPDATED', { deleted: req.params.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/item-requests/:id/mark-sent', (req, res) => {
  try {
    const r = db.prepare('SELECT id FROM item_requests WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Not found' });
    const nextStamp = (req.body && req.body.clear === true) ? '' : formatSentStamp();
    db.prepare('UPDATE item_requests SET sent_at = ? WHERE id = ?').run(nextStamp, r.id);
    broadcast('ITEM_REQUESTS_UPDATED', { id: r.id, sent_at: nextStamp });
    res.json({ success: true, sent_at: nextStamp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/item-requests/:id/excel', async (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).send('Item request not found.');
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const buf = await warehouseFormService.generateItemRequestExcel(db, r, lang);
    const stamp = formatSentStamp();
    db.prepare('UPDATE item_requests SET sent_at = ? WHERE id = ?').run(stamp, r.id);
    broadcast('ITEM_REQUESTS_UPDATED', { id: r.id, sent_at: stamp });
    const excelName = buildExportFileName([
      lang === 'tr' ? 'Urun Talep' : 'Items Request',
      cleanExportPart(String(r.request_no || r.id).replace(/\//g, '-'))
    ], 'xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    setDownloadFilename(res, excelName);
    res.send(buf);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/item-requests/:id/print-html', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).send('Item request not found.');
    const lang = req.query.lang === 'tr' ? 'tr' : 'en';
    const autoPrint = req.query.autoprint === '1';
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(warehouseFormService.generateItemRequestPrintHtml(db, r, lang, autoPrint));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/item-requests/:id/copy-pdf', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM item_requests WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Item request not found.' });
    const lang = ((req.body && req.body.lang) || req.query.lang) === 'tr' ? 'tr' : 'en';
    const html = warehouseFormService.generateItemRequestPrintHtml(db, r, lang, false);
    const targetName = buildExportFileName([
      lang === 'tr' ? 'Urun Talep' : 'Items Request',
      cleanExportPart(String(r.request_no || r.id).replace(/\//g, '-'))
    ], 'pdf');
    const { pdfPath, fileName } = pdfClipboardService.renderHtmlToPdfFile(html, targetName);
    const copiedToClipboard = isLocalClientReq(req) ? pdfClipboardService.copyFileToWindowsClipboard(pdfPath) : false;
    const stamp = formatSentStamp();
    db.prepare('UPDATE item_requests SET sent_at = ? WHERE id = ?').run(stamp, r.id);
    broadcast('ITEM_REQUESTS_UPDATED', { id: r.id, sent_at: stamp });
    res.json({ success: true, fileName, copiedToClipboard, sent_at: stamp, downloadUrl: `/api/pdf-file/${encodeURIComponent(fileName)}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback to index.html for SPA
app.use((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile('index.html', { root: path.join(__dirname, 'public') });
});

let listenRetries = 0;
server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE' && listenRetries < 12) {
    listenRetries++;
    setTimeout(() => {
      server.listen(PORT, '0.0.0.0');
    }, 400);
  } else {
    console.error('Server listen error:', err);
    process.exit(1);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const localIp = getLocalIp();
  const meta = getAppPackageMeta();
  console.log('==================================================');
  console.log(`🚀 AykarLite Software v${meta.version} Başlatıldı!`);
  console.log(`📍 Bu Bilgisayardan Giriş:   http://localhost:${PORT}`);
  console.log(`📡 Mağaza İçi Diğer PC'ler: http://${localIp}:${PORT}`);
  console.log('==================================================');

  // Brand/icon PowerShell must NOT block first HTTP responses (was ~20–30s white screen).
  // Every version change forces brand restore from THIS shop DB — so tomorrow's update
  // cannot leave Furniture City / Elba / Yeditepe as "AykarLite" again.
  setTimeout(() => {
    Promise.resolve()
      .then(() => syncInstalledAppVersionAndBrand(false))
      .then((result) => {
        const branded = result && result.branded;
        if (result && result.versionChanged) {
          console.log(`[Brand] Version ${result.prev || '?'} → ${result.cur}: forced restore for this shop`);
        }
        if (branded && branded.skipped) console.log(`[Brand] Cached: ${branded.name} / ${branded.logo}`);
        else if (branded) console.log(`[Brand] Synced: ${branded.name} / ${branded.logo}`);
      })
      .catch((brandErr) => {
        console.error('[Brand] Startup sync error:', brandErr && brandErr.message ? brandErr.message : brandErr);
      });
  }, 25);
});


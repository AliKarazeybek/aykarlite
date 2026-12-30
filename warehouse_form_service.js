const ExcelJS = require('exceljs');

const PROD_ITEM_RE = /\b(PRODUCTION|PRODUCE|PRODUCED|ÜRETİM|URETIM|REFURBISHMENT|REFURBISH|CUSTOM\s*MADE)\b/i;
const SERVICE_FEE_LOC_RE = /^(SERVICE\s*\/\s*FEE|SERVICE|FEE|CHARGE|CHARGES|NO\s*RESERVE|HİZMET|HIZMET|ÜCRET|UCRET)$/i;
const NON_PHYSICAL_ITEM_RE = /\b(WAREHOUSE\s+CHARGES?|STORAGE\s+(?:FEE|CHARGES?)|DELIVERY\s+(?:FEE|CHARGES?)|TRANSPORT(?:ATION)?\s*(?:FEE|CHARGES?)?|SHIPPING\s+(?:FEE|CHARGES?)|INSTALLATION\s+(?:FEE|CHARGES?)|ASSEMBLY\s+(?:FEE|CHARGES?)|HANDLING\s+(?:FEE|CHARGES?)|SERVICE\s+(?:FEE|CHARGES?)|LOGISTICS?\s+(?:FEE|CHARGES?)|WAYBILL\s+(?:FEE|CHARGES?)|OFFLOADING\s*(?:FEE|CHARGES?)?|CARRIAGE\s*(?:FEE|CHARGES?)?|NAKL[İI]YE(?:\s+[ÜU]CRET[İI])?|DEPOLAMA\s+[ÜU]CRET[İI]|MONTAJ\s+[ÜU]CRET[İI]|H[İI]ZMET\s+BEDEL[İI])\b/i;

function isServiceFeeLocation(loc) {
  return SERVICE_FEE_LOC_RE.test(String(loc || '').trim());
}

function isNonPhysicalChargeLine(name, location = '') {
  if (isServiceFeeLocation(location)) return true;
  const n = String(name || '').trim();
  if (!n) return false;
  return NON_PHYSICAL_ITEM_RE.test(n);
}

function escHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isProdText(v) {
  return PROD_ITEM_RE.test(String(v || ''));
}

function localizeProductLocation(loc, isTr) {
  const s = String(loc || '').trim();
  if (!s) return '';
  if (s.includes('/')) {
    return s.split('/').map(p => {
      const t = p.trim();
      if (!t) return '';
      return isProdText(t) ? (isTr ? 'ÜRETİM' : 'PRODUCTION') : t;
    }).filter(Boolean).join('/');
  }
  if (isProdText(s)) return isTr ? 'ÜRETİM' : 'PRODUCTION';
  return s;
}

// Per-item ÜRÜN DURUMU (where product is): sale status / warehouse, or PRODUCTION for prod lines
function resolveItemReservationLocation(itemName, saleStatus, prodNameSet) {
  const st = String(saleStatus || '').trim();
  const isProdItem = isProdText(itemName) || (prodNameSet && prodNameSet.has(itemName));
  if (isProdItem) {
    if (st.includes('/') && isProdText(st)) {
      const parts = st.split('/').map(x => x.trim()).filter(Boolean);
      return parts.find(x => isProdText(x)) || 'PRODUCTION';
    }
    if (isProdText(st)) return st || 'PRODUCTION';
    return 'PRODUCTION';
  }
  if (!st) return '';
  if (st.includes('/') && isProdText(st)) {
    const parts = st.split('/').map(x => x.trim()).filter(Boolean);
    return parts.find(x => !isProdText(x)) || st;
  }
  return st;
}

function detectProductionItemNames(rawRows, saleStatus, notesStr) {
  const prodNameSet = new Set();
  const locStr = String(saleStatus || '').trim();
  const notesUp = String(notesStr || '').toUpperCase();
  const saleIsProd = isProdText(locStr) || isProdText(notesUp);

  rawRows.forEach(r => {
    if (isProdText(r.name)) prodNameSet.add(r.name);
  });

  if (saleIsProd && rawRows.length === 1) {
    prodNameSet.add(rawRows[0].name);
  }

  if (isProdText(notesUp) && rawRows.length > 1) {
    const kws = notesUp
      .replace(/[^A-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !/^(PRODUCTION|PRODUCE|PRODUCED|URETIM|WILL|WITH|FROM|GIFT|PAID|THIS|THAT|THANK|ONLY|ITEM|ITEMS|COLOR|COLOUR|PLEASE|SHOULD|THANK|YOU)$/.test(w));
    rawRows.forEach(r => {
      if (kws.some(kw => r.name.toUpperCase().includes(kw))) prodNameSet.add(r.name);
    });
  }

  // Mixed status FACTORY/PRODUCTION with no name/note match → leave only named prod items
  if (locStr.includes('/') && isProdText(locStr) && prodNameSet.size === 0 && rawRows.length > 0) {
    // nothing auto-marked; normal lines keep warehouse part
  }

  // Whole-sale production status (not mixed): all lines are production locations
  if (isProdText(locStr) && !locStr.includes('/') && rawRows.length > 0) {
    rawRows.forEach(r => prodNameSet.add(r.name));
  }

  return prodNameSet;
}

function parseRawItemParts(rawItemsStr) {
  const parts = String(rawItemsStr || '')
    .split(/[,\n]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const rawRows = [];
  for (const part of parts) {
    let clean = part.replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
    let qty = 1;
    const mParen = clean.match(/\((\d+)\s*(?:pcs?\.?|adet|units?|sets?)?\)/i);
    if (mParen) {
      qty = Math.max(1, parseInt(mParen[1], 10) || 1);
      clean = clean.replace(mParen[0], '').trim();
    } else {
      const mTrail = clean.match(/(?:\bx\s*(\d+)|(\d+)\s*(?:pcs?\.?|adet|units?))\s*\.?$/i);
      if (mTrail) {
        qty = Math.max(1, parseInt(mTrail[1] || mTrail[2], 10) || 1);
        clean = clean.replace(mTrail[0], '').trim();
      }
    }
    clean = clean.replace(/[\s.,;-]+$/, '').trim();
    if (!clean) continue;
    rawRows.push({ name: clean, qty });
  }
  return rawRows;
}

function loadSaleLineRows(db, sale) {
  if (Array.isArray(sale && sale.line_items) && sale.line_items.length) {
    return sale.line_items
      .map(l => ({
        name: String((l && l.name) || '').trim(),
        qty: Math.max(1, parseInt(l && l.qty, 10) || 1),
        location: String((l && (l.location ?? l.loc)) || '').trim()
      }))
      .filter(r => r.name);
  }
  if (db && sale && sale.id) {
    try {
      const rows = db.prepare(
        'SELECT name, qty, location FROM sale_items WHERE sale_id = ? ORDER BY sort_order ASC, id ASC'
      ).all(sale.id);
      if (rows.length) {
        return rows
          .map(r => ({
            name: String(r.name || '').trim(),
            qty: Math.max(1, parseInt(r.qty, 10) || 1),
            location: String(r.location || '').trim()
          }))
          .filter(r => r.name);
      }
    } catch (_) {}
  }
  return parseRawItemParts((sale && sale.items) || '');
}

// Parse comma/newline-separated sales.items into clean warehouse rows (ZERO prices!)
function parseSaleItemsForReservation(rawItemsStr, defaultLocation = '', notesStr = '') {
  const rawRows = parseRawItemParts(rawItemsStr).filter(r => !isNonPhysicalChargeLine(r.name, ''));
  const locStr = String(defaultLocation || '').trim();
  const prodNameSet = detectProductionItemNames(rawRows, locStr, notesStr);
  return rawRows.map(r => ({
    name: r.name,
    qty: r.qty,
    color: '',
    location: resolveItemReservationLocation(r.name, locStr, prodNameSet),
    delivery_date: '',
    store_officer: '',
    warehouse_officer: '',
    check_date: ''
  }));
}

function buildReservationItemsFromSale(db, sale) {
  const rawRows = loadSaleLineRows(db, sale).filter(r => !isNonPhysicalChargeLine(r.name, r.location));
  const locStr = String((sale && sale.status) || '').trim();
  const notesStr = String((sale && (sale.notes || sale.agreement_note)) || '').trim();
  const prodNameSet = detectProductionItemNames(rawRows, locStr, notesStr);
  const hasPerLineLoc = rawRows.some(r => Boolean(r.location));
  return rawRows.map(r => ({
    name: r.name,
    qty: r.qty,
    color: '',
    location: r.location || (hasPerLineLoc ? '' : resolveItemReservationLocation(r.name, locStr, prodNameSet)),
    delivery_date: String((sale && sale.promised_delivery_date) || '').trim(),
    store_officer: '',
    warehouse_officer: '',
    check_date: ''
  }));
}

function mergeReservationItems(existingItems, freshItems) {
  const old = Array.isArray(existingItems) ? existingItems : [];
  return (freshItems || []).map(f => {
    const prev = old.find(e => String(e.name || '').trim().toUpperCase() === String(f.name || '').trim().toUpperCase());
    if (!prev) return f;
    return {
      ...f,
      color: prev.color || f.color || '',
      delivery_date: prev.delivery_date || f.delivery_date || '',
      store_officer: prev.store_officer || f.store_officer || '',
      warehouse_officer: prev.warehouse_officer || f.warehouse_officer || '',
      check_date: prev.check_date || f.check_date || '',
      location: f.location || prev.location || ''
    };
  });
}

function safeParseJsonArray(str) {
  try {
    const parsed = JSON.parse(str || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

// Automatically create or sync a warehouse_reservations record for a sale
function syncSaleToReservation(db, sale) {
  if (!sale || !sale.id) return null;
  if (Number(sale.is_cancelled) === 1) return null;

  const existing = db.prepare('SELECT * FROM warehouse_reservations WHERE sale_id = ?').get(sale.id);
  const parsedItems = buildReservationItemsFromSale(db, sale);

  if (!existing) {
    if (!parsedItems.length) return null;
    const deliveryDate = String(sale.promised_delivery_date || '').trim();
    const orderNote = String(sale.notes || sale.agreement_note || '').trim();
    const res = db.prepare(`
      INSERT INTO warehouse_reservations
        (sale_id, receipt_no, agr_date, customer_name, address, phone, product_status, delivery_date, order_note, items_json, photos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      sale.id,
      String(sale.receipt_no || '').trim(),
      String(sale.date || '').trim(),
      String(sale.customer_name || '').trim(),
      '',
      String(sale.phone || '').trim(),
      String(sale.status || '').trim(),
      deliveryDate,
      orderNote,
      JSON.stringify(parsedItems),
      '[]'
    );
    return db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(res.lastInsertRowid);
  }

  // Refresh product rows + location from sale; keep user color/officers/dates by matching name
  const existingItems = safeParseJsonArray(existing.items_json);
  const mergedItems = mergeReservationItems(existingItems, parsedItems);
  const nextDeliveryDate = existing.delivery_date || String(sale.promised_delivery_date || '').trim();
  const nextOrderNote = existing.order_note || String(sale.notes || sale.agreement_note || '').trim();

  db.prepare(`
    UPDATE warehouse_reservations
    SET receipt_no = ?, agr_date = ?, customer_name = ?, phone = ?, product_status = ?,
        delivery_date = ?, order_note = ?, items_json = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(
    String(sale.receipt_no || existing.receipt_no || '').trim(),
    String(sale.date || existing.agr_date || '').trim(),
    String(sale.customer_name || existing.customer_name || '').trim(),
    String(sale.phone || existing.phone || '').trim(),
    String(sale.status || existing.product_status || '').trim(),
    nextDeliveryDate,
    nextOrderNote,
    JSON.stringify(mergedItems),
    existing.id
  );
  return db.prepare('SELECT * FROM warehouse_reservations WHERE id = ?').get(existing.id);
}

// Backfill all existing active sales that don't yet have a warehouse_reservations record
function backfillReservationsFromSales(db) {
  try {
    const missingSales = db.prepare(`
      SELECT s.*
      FROM sales s
      LEFT JOIN warehouse_reservations wr ON wr.sale_id = s.id
      WHERE COALESCE(s.is_cancelled, 0) = 0 AND wr.id IS NULL
      ORDER BY s.id ASC
    `).all();
    for (const s of missingSales) {
      try { syncSaleToReservation(db, s); } catch (_) {}
    }
    return missingSales.length;
  } catch (e) {
    console.warn('[Reservations] backfill warning:', e.message);
    return 0;
  }
}

function getStoreHeaderName(db) {
  try {
    const sn = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
    const ss = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_sub');
    const name = String((sn && sn.value) || 'AYKARLITE').trim();
    const sub = String((ss && ss.value) || '').trim();
    if (sub && !name.toLowerCase().includes(sub.toLowerCase()) && sub.toLowerCase() !== 'software') {
      return `${name} ${sub}`.toUpperCase();
    }
    return name.toUpperCase();
  } catch (_) {
    return 'AYKARLITE SHOWROOM';
  }
}

function parseDataUrlImage(dataUrl) {
  const m = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!m) return null;
  let ext = m[1].toLowerCase();
  if (ext === 'jpg') ext = 'jpeg';
  if (ext === 'webp') ext = 'png'; // ExcelJS supports png/jpeg
  return { extension: ext, base64: m[2] };
}

function applyThinBorder(cell, style = 'thin') {
  cell.border = {
    top: { style, color: { argb: 'FF1E293B' } },
    left: { style, color: { argb: 'FF1E293B' } },
    bottom: { style, color: { argb: 'FF1E293B' } },
    right: { style, color: { argb: 'FF1E293B' } }
  };
}

// Generate exact Landscape A4 Excel (.xlsx) Warehouse Item Reservation Form (ZERO prices, embedded photos!)
async function generateReservationExcel(db, row, lang = 'en') {
  const isTr = lang === 'tr';
  const storeTitle = getStoreHeaderName(db);
  const items = safeParseJsonArray(row.items_json);
  const photos = safeParseJsonArray(row.photos_json);

  const wb = new ExcelJS.Workbook();
  wb.creator = storeTitle;
  wb.created = new Date();

  const ws = wb.addWorksheet(isTr ? 'URUN AYIRMA FORMU' : 'ITEM RESERVATION', {
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.1, footer: 0.1 }
    }
  });

  // 9 columns matching exact warehouse form proportions
  ws.columns = [
    { width: 11 }, // A: NO / Labels
    { width: 34 }, // B: ITEM LIST
    { width: 8 },  // C: QTY
    { width: 15 }, // D: COLOR
    { width: 13 }, // E: WAREHOUSE / LOCATION
    { width: 16 }, // F: ITEM DELIVERY DATE
    { width: 17 }, // G: STORE OFFICER
    { width: 17 }, // H: WAREHOUSE OFFICER
    { width: 16 }  // I: CHECK DATE
  ];

  const BLUE_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } };
  const PEACH_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8CBAD' } };
  const GRAY_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
  const WHITE_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

  // Row heights for Header Block (Rows 1..4)
  ws.getRow(1).height = 24;
  ws.getRow(2).height = 21;
  ws.getRow(3).height = 21;
  ws.getRow(4).height = 21;

  // Store Title (A1:D1)
  ws.mergeCells('A1:D1');
  const titleCell = ws.getCell('A1');
  titleCell.value = storeTitle;
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.fill = BLUE_FILL;

  // AGR. NO (E1 label, F1 value)
  ws.getCell('E1').value = isTr ? 'AGR. NO' : 'AGR. NO';
  ws.getCell('E1').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('E1').alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getCell('E1').fill = WHITE_FILL;

  ws.getCell('F1').value = row.receipt_no || '';
  ws.getCell('F1').font = { name: 'Calibri', size: 10.5, bold: true };
  ws.getCell('F1').alignment = { horizontal: 'right', vertical: 'middle' };
  ws.getCell('F1').fill = WHITE_FILL;

  // AGR. DATE (G1 label, H1:I1 value)
  ws.getCell('G1').value = isTr ? 'AGR. TARİH' : 'AGR. DATE';
  ws.getCell('G1').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('G1').alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getCell('G1').fill = WHITE_FILL;

  ws.mergeCells('H1:I1');
  ws.getCell('H1').value = row.agr_date || '';
  ws.getCell('H1').font = { name: 'Calibri', size: 10.5, bold: true };
  ws.getCell('H1').alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getCell('H1').fill = WHITE_FILL;

  // Row 2: Customer Name | Product Status | Order Note Header
  ws.getCell('A2').value = isTr ? 'M. ADI :' : 'CUSTOMER :';
  ws.getCell('A2').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('A2').alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getCell('A2').fill = BLUE_FILL;

  ws.mergeCells('B2:D2');
  ws.getCell('B2').value = row.customer_name || '';
  ws.getCell('B2').font = { name: 'Calibri', size: 10.5, bold: true };
  ws.getCell('B2').alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getCell('B2').fill = BLUE_FILL;

  ws.mergeCells('E2:E3');
  ws.getCell('E2').value = isTr ? 'ÜRÜN\nDURUMU' : 'PRODUCT\nSTATUS';
  ws.getCell('E2').font = { name: 'Calibri', size: 9.5, bold: true };
  ws.getCell('E2').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  ws.getCell('E2').fill = BLUE_FILL;

  ws.mergeCells('F2:F3');
  ws.getCell('F2').value = row.product_status || '';
  ws.getCell('F2').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('F2').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  ws.getCell('F2').fill = BLUE_FILL;

  ws.mergeCells('G2:I2');
  ws.getCell('G2').value = isTr ? 'SİPARİŞ NOTU' : 'ORDER NOTE';
  ws.getCell('G2').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('G2').alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getCell('G2').fill = BLUE_FILL;

  // Row 3: Address | Order Note Value (G3:I4 peach box!)
  ws.getCell('A3').value = isTr ? 'ADRES :' : 'ADDRESS :';
  ws.getCell('A3').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('A3').alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getCell('A3').fill = BLUE_FILL;

  ws.mergeCells('B3:D3');
  ws.getCell('B3').value = row.address || '';
  ws.getCell('B3').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('B3').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  ws.getCell('B3').fill = BLUE_FILL;

  ws.mergeCells('G3:I4');
  ws.getCell('G3').value = row.order_note || '';
  ws.getCell('G3').font = { name: 'Calibri', size: 10, bold: false };
  ws.getCell('G3').alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
  ws.getCell('G3').fill = PEACH_FILL;

  // Row 4: Phone | Delivery Date
  ws.getCell('A4').value = isTr ? 'TELEFON :' : 'PHONE :';
  ws.getCell('A4').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('A4').alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getCell('A4').fill = BLUE_FILL;

  ws.mergeCells('B4:C4');
  ws.getCell('B4').value = row.phone || '';
  ws.getCell('B4').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('B4').alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getCell('B4').fill = BLUE_FILL;

  ws.mergeCells('D4:E4');
  ws.getCell('D4').value = isTr ? 'TESLİMAT TARİHİ' : 'DELIVERY DATE';
  ws.getCell('D4').font = { name: 'Calibri', size: 9.5, bold: true };
  ws.getCell('D4').alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getCell('D4').fill = BLUE_FILL;

  ws.getCell('F4').value = row.delivery_date || '';
  ws.getCell('F4').font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell('F4').alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getCell('F4').fill = BLUE_FILL;

  // Borders on header block (rows 1..4, cols 1..9)
  for (let r = 1; r <= 4; r++) {
    for (let c = 1; c <= 9; c++) {
      applyThinBorder(ws.getRow(r).getCell(c), 'thin');
    }
  }

  // Row 5: Table Column Headers
  const headers = isTr
    ? ['NO', 'ÜRÜN LİSTESİ', 'ADET', 'RENK', 'ÜRÜN DURUMU', 'ÜRÜN TES. TARİH', 'MAĞAZA YETKİLİSİ', 'DEPO YETKİLİSİ', 'KONTROL TARİHİ']
    : ['NO', 'ITEM LIST', 'QTY', 'COLOR', 'PRODUCT STATUS', 'DELIVERY DATE', 'STORE OFFICER', 'WAREHOUSE OFFICER', 'CHECK DATE'];
  const r5 = ws.getRow(5);
  r5.height = 23;
  headers.forEach((h, idx) => {
    const cell = r5.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = GRAY_FILL;
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    applyThinBorder(cell, 'thin');
  });

  // Rows 6..20 (15 rows minimum, or more if >15 items)
  const totalRows = Math.max(15, items.length);
  for (let i = 0; i < totalRows; i++) {
    const it = items[i] || null;
    const r = ws.getRow(6 + i);
    r.height = 21;
    const vals = [
      i + 1,
      it ? (it.name || '') : '',
      it ? (it.qty || 1) : '',
      it ? (it.color || '') : '',
      it ? localizeProductLocation(it.location, isTr) : '',
      it ? (it.delivery_date || '') : '',
      it ? (it.store_officer || '') : '',
      it ? (it.warehouse_officer || '') : '',
      it ? (it.check_date || '') : ''
    ];
    vals.forEach((v, ci) => {
      const cell = r.getCell(ci + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10, bold: ci === 0 };
      cell.alignment = {
        horizontal: ci === 1 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      applyThinBorder(cell, 'thin');
    });
  }

  // Embed uploaded product photos cleanly right below the filled item rows!
  const validPhotos = photos.map(parseDataUrlImage).filter(Boolean).slice(0, 3);
  if (validPhotos.length > 0) {
    const startRowZeroBased = Math.min(totalRows + 4, Math.max(6, 5 + items.length + 1)); // 0-indexed row
    const endRowZeroBased = Math.max(startRowZeroBased + 8, 19.6);
    const slots = validPhotos.length === 1
      ? [{ tlCol: 1.15, brCol: 3.85 }]
      : validPhotos.length === 2
        ? [{ tlCol: 1.1, brCol: 3.3 }, { tlCol: 3.5, brCol: 6.2 }]
        : [{ tlCol: 1.05, brCol: 2.85 }, { tlCol: 3.05, brCol: 5.55 }, { tlCol: 5.75, brCol: 8.65 }];

    validPhotos.forEach((img, idx) => {
      try {
        const imgId = wb.addImage({ base64: img.base64, extension: img.extension });
        const slot = slots[idx];
        ws.addImage(imgId, {
          tl: { col: slot.tlCol, row: startRowZeroBased },
          br: { col: slot.brCol, row: endRowZeroBased },
          editAs: 'oneCell'
        });
      } catch (e) {
        console.warn('[ReservationExcel] image embed skipped:', e.message);
      }
    });
  }

  return wb.xlsx.writeBuffer();
}

// Generate Landscape A4 Printable HTML / PDF Warehouse Item Reservation Form (ZERO prices!)
function generateReservationPrintHtml(db, row, lang = 'en', autoPrint = false) {
  const isTr = lang === 'tr';
  const storeTitle = getStoreHeaderName(db);
  const items = safeParseJsonArray(row.items_json);
  const photos = safeParseJsonArray(row.photos_json).slice(0, 4);
  const totalRows = Math.max(15, items.length);

  const labels = isTr
    ? {
        docTitle: `Ürün Ayırma Formu — ${row.receipt_no || ''}`,
        agrNo: 'AGR. NO',
        agrDate: 'AGR. TARİH',
        customer: 'M. ADI :',
        address: 'ADRES :',
        phone: 'TELEFON :',
        status: 'ÜRÜN<br>DURUMU',
        deliveryDate: 'TESLİMAT TARİHİ',
        orderNote: 'SİPARİŞ NOTU',
        cols: ['NO', 'ÜRÜN LİSTESİ', 'ADET', 'RENK', 'ÜRÜN DURUMU', 'ÜRÜN TES. TARİH', 'MAĞAZA YETKİLİSİ', 'DEPO YETKİLİSİ', 'KONTROL TARİHİ']
      }
    : {
        docTitle: `Item Reservation Form — ${row.receipt_no || ''}`,
        agrNo: 'AGR. NO',
        agrDate: 'AGR. DATE',
        customer: 'CUSTOMER :',
        address: 'ADDRESS :',
        phone: 'PHONE :',
        status: 'PRODUCT<br>STATUS',
        deliveryDate: 'DELIVERY DATE',
        orderNote: 'ORDER NOTE',
        cols: ['NO', 'ITEM LIST', 'QTY', 'COLOR', 'PRODUCT STATUS', 'DELIVERY DATE', 'STORE OFFICER', 'WAREHOUSE OFFICER', 'CHECK DATE']
      };

  let itemRowsHtml = '';
  for (let i = 0; i < totalRows; i++) {
    const it = items[i] || null;
    itemRowsHtml += `
      <tr>
        <td class="c bold">${i + 1}</td>
        <td class="l">${it ? escHtml(it.name) : ''}</td>
        <td class="c">${it ? escHtml(it.qty || 1) : ''}</td>
        <td class="c">${it ? escHtml(it.color) : ''}</td>
        <td class="c">${it ? escHtml(localizeProductLocation(it.location, isTr)) : ''}</td>
        <td class="c">${it ? escHtml(it.delivery_date) : ''}</td>
        <td class="c">${it ? escHtml(it.store_officer) : ''}</td>
        <td class="c">${it ? escHtml(it.warehouse_officer) : ''}</td>
        <td class="c">${it ? escHtml(it.check_date) : ''}</td>
      </tr>
    `;
  }

  // Position product photos neatly over the empty lower area of the table (exact match to user's form!)
  const photoTopPx = Math.min(340, 145 + Math.max(1, items.length) * 24 + 10);
  const photosOverlayHtml = photos.length > 0 ? `
    <div class="photo-overlay" style="top: ${photoTopPx}px;">
      ${photos.map(src => `<div class="photo-card"><img src="${src}" alt="Product"></div>`).join('')}
    </div>
  ` : '';

  return `<!DOCTYPE html>
<html lang="${isTr ? 'tr' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>${escHtml(labels.docTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 9mm 10mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Calibri, "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      position: relative;
      width: 100%;
    }
    table.form-grid {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 11px;
    }
    table.form-grid td, table.form-grid th {
      border: 1px solid #1e293b;
      padding: 4px 6px;
      vertical-align: middle;
      height: 24px;
      overflow: hidden;
      word-wrap: break-word;
    }
    .hdr-blue { background: #d9e1f2; }
    .hdr-peach { background: #f8cbad; vertical-align: top !important; text-align: left; }
    .hdr-gray { background: #d9d9d9; font-weight: 700; text-align: center; font-size: 10px; }
    .store-title { font-size: 17px; font-weight: 800; text-align: center; letter-spacing: 0.4px; }
    .lbl { font-weight: 700; text-align: left; font-size: 10.5px; }
    .val { font-weight: 700; text-align: center; font-size: 11px; }
    .c { text-align: center; }
    .l { text-align: left; }
    .r { text-align: right; }
    .bold { font-weight: 700; }
    .photo-overlay {
      position: absolute;
      left: 8%;
      right: 12%;
      display: flex;
      gap: 12px;
      align-items: flex-start;
      pointer-events: none;
    }
    .photo-card {
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 4px;
      padding: 3px;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.12);
      max-height: 255px;
      overflow: hidden;
    }
    .photo-card img {
      display: block;
      max-height: 245px;
      max-width: 310px;
      width: auto;
      height: auto;
      object-fit: contain;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <table class="form-grid">
      <colgroup>
        <col style="width: 7.5%;">
        <col style="width: 24.5%;">
        <col style="width: 5.5%;">
        <col style="width: 10.5%;">
        <col style="width: 9.5%;">
        <col style="width: 11%;">
        <col style="width: 10.5%;">
        <col style="width: 10.5%;">
        <col style="width: 10.5%;">
      </colgroup>
      <tr>
        <td colspan="4" class="hdr-blue store-title">${escHtml(storeTitle)}</td>
        <td class="lbl">${labels.agrNo}</td>
        <td class="r bold">${escHtml(row.receipt_no)}</td>
        <td class="lbl">${labels.agrDate}</td>
        <td colspan="2" class="c bold">${escHtml(row.agr_date)}</td>
      </tr>
      <tr>
        <td class="hdr-blue lbl">${labels.customer}</td>
        <td colspan="3" class="hdr-blue val">${escHtml(row.customer_name)}</td>
        <td rowspan="2" class="hdr-blue c bold" style="font-size:10px;">${labels.status}</td>
        <td rowspan="2" class="hdr-blue val">${escHtml(row.product_status)}</td>
        <td colspan="3" class="hdr-blue c bold">${labels.orderNote}</td>
      </tr>
      <tr>
        <td class="hdr-blue lbl">${labels.address}</td>
        <td colspan="3" class="hdr-blue val">${escHtml(row.address)}</td>
        <td colspan="3" rowspan="2" class="hdr-peach">${escHtml(row.order_note)}</td>
      </tr>
      <tr>
        <td class="hdr-blue lbl">${labels.phone}</td>
        <td colspan="2" class="hdr-blue val">${escHtml(row.phone)}</td>
        <td colspan="2" class="hdr-blue c bold" style="font-size:10px;">${labels.deliveryDate}</td>
        <td class="hdr-blue val">${escHtml(row.delivery_date)}</td>
      </tr>
      <tr>
        ${labels.cols.map(c => `<th class="hdr-gray">${c}</th>`).join('')}
      </tr>
      ${itemRowsHtml}
    </table>
    ${photosOverlayHtml}
  </div>
  ${autoPrint ? '<script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>' : ''}
</body>
</html>`;
}

// =========================================================================
// 2. PRODUCTION ORDER FORM (ÜRETİM FORMU — LANDSCAPE A4, FABRIC PHOTO BOX)
// =========================================================================
function isProductionSale(sale, db) {
  if (!sale || Number(sale.is_cancelled) === 1) return false;
  const rows = loadSaleLineRows(db, sale).filter(r => !isNonPhysicalChargeLine(r.name, r.location));
  if (!rows.length) return false;
  const lineText = rows.map(r => `${r.name} ${r.location || ''}`).join(' ');
  const hay = `${sale.status || ''} ${sale.notes || ''} ${sale.agreement_note || ''} ${lineText}`;
  return isProdText(hay);
}

function buildProductionItemsFromSale(db, sale) {
  const rawRows = loadSaleLineRows(db, sale).filter(r => !isNonPhysicalChargeLine(r.name, r.location));
  if (!rawRows.length) return [];
  const locStr = String((sale && sale.status) || '').trim();
  const notesStr = String((sale && (sale.notes || sale.agreement_note)) || '').trim();
  const prodNameSet = detectProductionItemNames(rawRows, locStr, notesStr);
  const hasPerLineLoc = rawRows.some(r => Boolean(r.location));

  let selected = rawRows.filter(r => isProdText(r.location) || isProdText(r.name) || (!hasPerLineLoc && prodNameSet.has(r.name)));
  // Whole-sale production / notes only (when no per-line locations are specified): all lines go to production form
  if (!selected.length && !hasPerLineLoc && (isProdText(locStr) || isProdText(notesStr))) {
    selected = rawRows;
  }

  return selected.map(it => ({
    name: it.name,
    spec: String(it.qty || 1),
    seat: '',
    back: '',
    arm: '',
    body: '',
    leg: '',
    color: ''
  }));
}

function syncSaleToProduction(db, sale) {
  if (!sale || !sale.id || !isProductionSale(sale, db)) {
    // If sale no longer looks like production, leave existing form (manual edits safe)
    return null;
  }
  const existing = db.prepare('SELECT * FROM production_forms WHERE sale_id = ?').get(sale.id);
  const parsedItems = buildProductionItemsFromSale(db, sale);
  const statusVal = isProdText(sale.status) ? String(sale.status || '').trim() : 'PRODUCTION';

  if (!existing) {
    const res = db.prepare(`
      INSERT INTO production_forms
        (sale_id, receipt_no, sale_date, customer_name, address, phone, delivery_date, factory_delivery_date, status, description, items_json, photos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      sale.id,
      String(sale.receipt_no || '').trim(),
      String(sale.date || '').trim(),
      String(sale.customer_name || '').trim(),
      '',
      String(sale.phone || '').trim(),
      String(sale.promised_delivery_date || '').trim(),
      '',
      statusVal || 'PRODUCTION',
      String(sale.notes || sale.agreement_note || '').trim(),
      JSON.stringify(parsedItems),
      '[]'
    );
    return db.prepare('SELECT * FROM production_forms WHERE id = ?').get(res.lastInsertRowid);
  }

  const existingItems = safeParseJsonArray(existing.items_json);
  let nextItems = parsedItems;
  if (existingItems.length && parsedItems.length) {
    nextItems = parsedItems.map(f => {
      const prev = existingItems.find(e => String(e.name || '').trim().toUpperCase() === String(f.name || '').trim().toUpperCase());
      if (!prev) return f;
      return {
        ...f,
        seat: prev.seat || '',
        back: prev.back || '',
        arm: prev.arm || '',
        body: prev.body || '',
        leg: prev.leg || '',
        color: prev.color || ''
      };
    });
  } else if (existingItems.length && !parsedItems.length) {
    nextItems = existingItems;
  }

  db.prepare(`
    UPDATE production_forms
    SET receipt_no = ?, sale_date = ?, customer_name = ?, phone = ?, status = ?,
        delivery_date = ?, items_json = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(
    String(sale.receipt_no || existing.receipt_no || '').trim(),
    String(sale.date || existing.sale_date || '').trim(),
    String(sale.customer_name || existing.customer_name || '').trim(),
    String(sale.phone || existing.phone || '').trim(),
    statusVal || existing.status || 'PRODUCTION',
    existing.delivery_date || String(sale.promised_delivery_date || '').trim(),
    JSON.stringify(nextItems),
    existing.id
  );
  return db.prepare('SELECT * FROM production_forms WHERE id = ?').get(existing.id);
}

function backfillProductionFormsFromSales(db) {
  try {
    const missing = db.prepare(`
      SELECT s.*
      FROM sales s
      LEFT JOIN production_forms pf ON pf.sale_id = s.id
      WHERE COALESCE(s.is_cancelled, 0) = 0 AND pf.id IS NULL
      ORDER BY s.id ASC
    `).all();
    let count = 0;
    for (const s of missing) {
      if (isProductionSale(s, db)) {
        try { syncSaleToProduction(db, s); count++; } catch (_) {}
      }
    }
    return count;
  } catch (e) {
    console.warn('[ProductionForms] backfill warning:', e.message);
    return 0;
  }
}

async function generateProductionExcel(db, row, lang = 'en') {
  const isTr = lang === 'tr';
  const storeTitle = getStoreHeaderName(db);
  const items = safeParseJsonArray(row.items_json);
  const photos = safeParseJsonArray(row.photos_json);

  const wb = new ExcelJS.Workbook();
  wb.creator = storeTitle;
  wb.created = new Date();

  const ws = wb.addWorksheet(isTr ? 'URETIM FORMU' : 'PRODUCTION FORM', {
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.3, right: 0.3, top: 0.35, bottom: 0.35, header: 0.1, footer: 0.1 }
    }
  });

  ws.columns = [
    { width: 7 },  // A: S/N
    { width: 22 }, // B: URUN ADI
    { width: 20 }, // C: SIPARIS ACIKLAMASI
    { width: 11 }, // D: OTURAK
    { width: 14 }, // E: SIRT
    { width: 10 }, // F: KOL
    { width: 11 }, // G: GOVDE
    { width: 11 }, // H: AYAK
    { width: 24 }  // I: KUMAS / RENK
  ];

  const infoRows = isTr
    ? [
        ['MÜŞTERİ ADI', row.customer_name || ''],
        ['ADRESİ', row.address || ''],
        ['TELEFON NUMARASI', row.phone || ''],
        ['SATIŞ TARİHİ', row.sale_date || ''],
        ['SİPARİŞ FİŞ NOSU', row.receipt_no || ''],
        ['TESLİM TARİHİ', row.delivery_date || ''],
        ['FAB. TESLİM TARİHİ', row.factory_delivery_date || ''],
        ['DURUMU', row.status || 'PRODUCTION']
      ]
    : [
        ['CUSTOMER NAME', row.customer_name || ''],
        ['ADDRESS', row.address || ''],
        ['PHONE NUMBER', row.phone || ''],
        ['SALE DATE', row.sale_date || ''],
        ['ORDER RECEIPT NO', row.receipt_no || ''],
        ['DELIVERY DATE', row.delivery_date || ''],
        ['FACTORY DELIVERY DATE', row.factory_delivery_date || ''],
        ['STATUS', row.status || 'PRODUCTION']
      ];

  infoRows.forEach(([lbl, val], idx) => {
    const rIdx = idx + 1;
    ws.getRow(rIdx).height = 20;
    ws.mergeCells(rIdx, 1, rIdx, 2);
    ws.mergeCells(rIdx, 3, rIdx, 5);
    const cLbl = ws.getCell(rIdx, 1);
    const cVal = ws.getCell(rIdx, 3);
    cLbl.value = lbl;
    cLbl.font = { name: 'Calibri', size: 10, bold: true };
    cLbl.alignment = { horizontal: 'left', vertical: 'middle' };
    cVal.value = val;
    cVal.font = { name: 'Calibri', size: 10.5, bold: true, italic: true };
    cVal.alignment = { horizontal: 'center', vertical: 'middle' };
    for (let c = 1; c <= 5; c++) applyThinBorder(ws.getCell(rIdx, c), 'thin');
  });

  // Top-right photo frame box (G1:I7 white box + G8:I8 soft blue accent strip)
  ws.mergeCells('G1:I7');
  ws.mergeCells('G8:I8');
  for (let r = 1; r <= 8; r++) {
    for (let c = 7; c <= 9; c++) {
      applyThinBorder(ws.getCell(r, c), 'thin');
    }
  }
  ws.getCell('G8').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9BC2E6' } };

  const validPhoto = photos.map(parseDataUrlImage).find(Boolean);
  if (validPhoto) {
    try {
      const imgId = wb.addImage({ base64: validPhoto.base64, extension: validPhoto.extension });
      ws.addImage(imgId, {
        tl: { col: 6.15, row: 0.35 },
        br: { col: 8.85, row: 6.75 },
        editAs: 'oneCell'
      });
    } catch (_) {}
  }

  ws.getRow(9).height = 10; // Spacer row

  // Table header (Row 10)
  const prodHeaders = isTr
    ? ['S / N', 'ÜRÜN ADI', 'SİPARİŞ AÇIKLAMASI', 'OTURAK', 'SIRT', 'KOL', 'GÖVDE', 'AYAK', 'KUMAŞ / RENK']
    : ['S / N', 'ITEM NAME', 'ORDER SPEC / QTY', 'SEAT', 'BACK', 'ARM', 'BODY', 'LEG', 'FABRIC / COLOR'];
  const r10 = ws.getRow(10);
  r10.height = 22;
  prodHeaders.forEach((h, i) => {
    const cell = r10.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, italic: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFACB9CA' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    applyThinBorder(cell, 'thin');
  });

  const totalRows = Math.max(5, items.length);
  for (let i = 0; i < totalRows; i++) {
    const it = items[i] || null;
    const r = ws.getRow(11 + i);
    r.height = 30;
    const vals = [
      i + 1,
      it ? (it.name || '') : '',
      it ? (it.spec || '') : '',
      it ? (it.seat || '') : '',
      it ? (it.back || '') : '',
      it ? (it.arm || '') : '',
      it ? (it.body || '') : '',
      it ? (it.leg || '') : '',
      it ? (it.color || '') : ''
    ];
    vals.forEach((v, ci) => {
      const cell = r.getCell(ci + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10, bold: ci === 0, italic: ci === 0 };
      cell.alignment = { horizontal: (ci === 1 || ci === 8) ? 'left' : 'center', vertical: 'middle', wrapText: true };
      applyThinBorder(cell, 'thin');
    });
  }

  // Bottom ACIKLAMA / DESCRIPTION box
  const descTop = 12 + totalRows;
  ws.getRow(descTop - 1).height = 10;
  ws.mergeCells(descTop, 1, descTop, 9);
  ws.getRow(descTop).height = 22;
  const dHead = ws.getCell(descTop, 1);
  dHead.value = isTr ? 'AÇIKLAMA' : 'DESCRIPTION';
  dHead.font = { name: 'Calibri', size: 12, bold: true, italic: true, underline: true, color: { argb: 'FFDC2626' } };
  dHead.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(descTop + 1, 1, descTop + 2, 9);
  ws.getRow(descTop + 1).height = 26;
  ws.getRow(descTop + 2).height = 26;
  const dBody = ws.getCell(descTop + 1, 1);
  dBody.value = row.description || '';
  dBody.font = { name: 'Calibri', size: 11, bold: true, italic: true };
  dBody.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  // Outer thick border around ACIKLAMA box
  for (let r = descTop; r <= descTop + 2; r++) {
    for (let c = 1; c <= 9; c++) {
      ws.getCell(r, c).border = {
        top: r === descTop ? { style: 'medium', color: { argb: 'FF0F172A' } } : undefined,
        bottom: r === descTop + 2 ? { style: 'medium', color: { argb: 'FF0F172A' } } : undefined,
        left: c === 1 ? { style: 'medium', color: { argb: 'FF0F172A' } } : undefined,
        right: c === 9 ? { style: 'medium', color: { argb: 'FF0F172A' } } : undefined
      };
    }
  }

  return wb.xlsx.writeBuffer();
}

function generateProductionPrintHtml(db, row, lang = 'en', autoPrint = false) {
  const isTr = lang === 'tr';
  const items = safeParseJsonArray(row.items_json);
  const photos = safeParseJsonArray(row.photos_json).slice(0, 2);
  const totalRows = Math.max(5, items.length);

  const infoRows = isTr
    ? [
        ['MÜŞTERİ ADI', row.customer_name || ''],
        ['ADRESİ', row.address || ''],
        ['TELEFON NUMARASI', row.phone || ''],
        ['SATIŞ TARİHİ', row.sale_date || ''],
        ['SİPARİŞ FİŞ NOSU', row.receipt_no || ''],
        ['TESLİM TARİHİ', row.delivery_date || ''],
        ['FAB. TESLİM TARİHİ', row.factory_delivery_date || ''],
        ['DURUMU', row.status || 'PRODUCTION']
      ]
    : [
        ['CUSTOMER NAME', row.customer_name || ''],
        ['ADDRESS', row.address || ''],
        ['PHONE NUMBER', row.phone || ''],
        ['SALE DATE', row.sale_date || ''],
        ['ORDER RECEIPT NO', row.receipt_no || ''],
        ['DELIVERY DATE', row.delivery_date || ''],
        ['FACTORY DELIVERY DATE', row.factory_delivery_date || ''],
        ['STATUS', row.status || 'PRODUCTION']
      ];

  const cols = isTr
    ? ['S / N', 'ÜRÜN ADI', 'SİPARİŞ AÇIKLAMASI', 'OTURAK', 'SIRT', 'KOL', 'GÖVDE', 'AYAK', 'KUMAŞ / RENK']
    : ['S / N', 'ITEM NAME', 'ORDER SPEC / QTY', 'SEAT', 'BACK', 'ARM', 'BODY', 'LEG', 'FABRIC / COLOR'];

  let bodyHtml = '';
  for (let i = 0; i < totalRows; i++) {
    const it = items[i] || null;
    bodyHtml += `
      <tr>
        <td class="c bold italic">${i + 1}</td>
        <td class="l">${it ? escHtml(it.name) : ''}</td>
        <td class="c">${it ? escHtml(it.spec) : ''}</td>
        <td class="c">${it ? escHtml(it.seat) : ''}</td>
        <td class="c">${it ? escHtml(it.back) : ''}</td>
        <td class="c">${it ? escHtml(it.arm) : ''}</td>
        <td class="c">${it ? escHtml(it.body) : ''}</td>
        <td class="c">${it ? escHtml(it.leg) : ''}</td>
        <td class="l">${it ? escHtml(it.color) : ''}</td>
      </tr>
    `;
  }

  return `<!DOCTYPE html>
<html lang="${isTr ? 'tr' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>${isTr ? 'Üretim Formu' : 'Production Form'} — ${escHtml(row.receipt_no || '')}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Calibri, "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .top-grid {
      display: grid;
      grid-template-columns: 56% 1fr;
      gap: 24px;
      align-items: stretch;
      margin-bottom: 14px;
    }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    table.info td {
      border: 1px solid #1e293b;
      padding: 4px 8px;
      height: 25px;
      font-size: 11px;
    }
    table.info td.lbl { width: 34%; font-weight: 700; }
    table.info td.val { text-align: center; font-weight: 700; font-style: italic; font-size: 11.5px; }
    .photo-box {
      border: 1px solid #1e293b;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 200px;
      overflow: hidden;
    }
    .photo-box-inner {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px;
    }
    .photo-box-inner img {
      max-height: 162px;
      max-width: 100%;
      object-fit: contain;
    }
    .photo-box-strip {
      height: 24px;
      background: #9bc2e6;
      border-top: 1px solid #1e293b;
    }
    table.specs th {
      border: 1px solid #1e293b;
      background: #acb9ca;
      font-weight: 700;
      font-style: italic;
      font-size: 11px;
      padding: 5px 4px;
      text-align: center;
    }
    table.specs td {
      border: 1px solid #1e293b;
      padding: 5px 6px;
      height: 36px;
      font-size: 11px;
      vertical-align: middle;
      word-wrap: break-word;
    }
    .c { text-align: center; }
    .l { text-align: left; }
    .bold { font-weight: 700; }
    .italic { font-style: italic; }
    .desc-box {
      margin-top: 12px;
      border: 2px solid #0f172a;
      padding: 10px 16px 18px;
      min-height: 82px;
      text-align: center;
    }
    .desc-title {
      color: #dc2626;
      font-weight: 800;
      font-style: italic;
      text-decoration: underline;
      font-size: 13px;
      margin-bottom: 10px;
    }
    .desc-text {
      font-size: 12px;
      font-weight: 700;
      font-style: italic;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>
  <div class="top-grid">
    <table class="info">
      ${infoRows.map(([l, v]) => `<tr><td class="lbl">${l}</td><td class="val">${escHtml(v)}</td></tr>`).join('')}
    </table>
    <div class="photo-box">
      <div class="photo-box-inner">
        ${photos.length > 0 ? photos.map(src => `<img src="${src}" alt="Fabric / Model">`).join('') : ''}
      </div>
      <div class="photo-box-strip"></div>
    </div>
  </div>

  <table class="specs">
    <colgroup>
      <col style="width: 5.5%;">
      <col style="width: 15.5%;">
      <col style="width: 14.5%;">
      <col style="width: 8%;">
      <col style="width: 10.5%;">
      <col style="width: 7.5%;">
      <col style="width: 8.5%;">
      <col style="width: 8%;">
      <col style="width: 22%;">
    </colgroup>
    <thead>
      <tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr>
    </thead>
    <tbody>
      ${bodyHtml}
    </tbody>
  </table>

  <div class="desc-box">
    <div class="desc-title">${isTr ? 'AÇIKLAMA' : 'DESCRIPTION'}</div>
    <div class="desc-text">${escHtml(row.description || '')}</div>
  </div>
  ${autoPrint ? '<script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>' : ''}
</body>
</html>`;
}

// =========================================================================
// 3. ITEMS REQUEST FORM (ÜRÜN TALEP FORMU — PORTRAIT A4)
// =========================================================================
async function generateItemRequestExcel(db, row, lang = 'en') {
  const isTr = lang === 'tr';
  const storeTitle = row.showroom_name || getStoreHeaderName(db);
  const items = safeParseJsonArray(row.items_json);

  const wb = new ExcelJS.Workbook();
  wb.creator = storeTitle;
  wb.created = new Date();

  const ws = wb.addWorksheet(isTr ? 'URUN TALEP FORMU' : 'ITEMS REQUEST FORM', {
    pageSetup: {
      paperSize: 9,
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.6, right: 0.6, top: 0.6, bottom: 0.6, header: 0.2, footer: 0.2 }
    }
  });

  ws.columns = [
    { width: 28 }, // A: ITEMS DESCRIPTION
    { width: 14 }, // B: QUANTITY
    { width: 18 }, // C: WAY BILL NO
    { width: 28 }  // D: EXPLANATION
  ];

  ws.mergeCells('A1:D1');
  ws.getRow(1).height = 28;
  ws.getCell('A1').value = isTr ? 'ÜRÜN TALEP FORMU' : 'ITEMS REQUEST FORM';
  ws.getCell('A1').font = { name: 'Calibri', size: 14, bold: true };
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.getRow(3).height = 20;
  ws.mergeCells('A3:B3');
  ws.getCell('A3').value = `${isTr ? 'Mağaza Adı' : 'Showroom Name'}:  ${storeTitle}`;
  ws.getCell('A3').font = { name: 'Calibri', size: 11, bold: true };
  ws.mergeCells('C3:D3');
  ws.getCell('C3').value = `${isTr ? 'Talep No' : 'Request No'}:  ${row.request_no || ''}`;
  ws.getCell('C3').font = { name: 'Calibri', size: 11, bold: true };
  ws.getCell('C3').alignment = { horizontal: 'right', vertical: 'middle' };

  ws.getRow(5).height = 20;
  ws.mergeCells('A5:D5');
  ws.getCell('A5').value = `${isTr ? 'Talep Eden' : 'Requested By'}:  ${row.requested_by || ''}`;
  ws.getCell('A5').font = { name: 'Calibri', size: 11, bold: true };

  ws.getRow(7).height = 20;
  ws.mergeCells('A7:D7');
  ws.getCell('A7').value = `${isTr ? 'Tarih' : 'Date'}:  ${row.request_date || ''}`;
  ws.getCell('A7').font = { name: 'Calibri', size: 11, bold: true };

  const headers = isTr
    ? ['ÜRÜN AÇIKLAMASI', 'ADET', 'İRSALİYE NO', 'AÇIKLAMA']
    : ['ITEMS DESCRIPTION', 'QUANTITY', 'WAY BILL NO', 'EXPLANATION'];
  const r9 = ws.getRow(9);
  r9.height = 28;
  headers.forEach((h, i) => {
    const cell = r9.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10.5, bold: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    applyThinBorder(cell, 'thin');
  });

  const totalRows = Math.max(12, items.length);
  for (let i = 0; i < totalRows; i++) {
    const it = items[i] || null;
    const r = ws.getRow(10 + i);
    r.height = 26;
    const vals = [
      it ? (it.description || '') : '',
      it ? (it.qty || '') : '',
      it ? (it.waybill_no || '') : '',
      it ? (it.explanation || '') : ''
    ];
    vals.forEach((v, ci) => {
      const cell = r.getCell(ci + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10.5 };
      cell.alignment = { horizontal: ci === 1 || ci === 2 ? 'center' : 'left', vertical: 'middle', wrapText: true };
      applyThinBorder(cell, 'thin');
    });
  }

  return wb.xlsx.writeBuffer();
}

function generateItemRequestPrintHtml(db, row, lang = 'en', autoPrint = false) {
  const isTr = lang === 'tr';
  const storeTitle = row.showroom_name || getStoreHeaderName(db);
  const items = safeParseJsonArray(row.items_json);
  const totalRows = Math.max(12, items.length);

  const cols = isTr
    ? ['ÜRÜN AÇIKLAMASI', 'ADET', 'İRSALİYE NO', 'AÇIKLAMA']
    : ['ITEMS DESCRIPTION', 'QUANTITY', 'WAY BILL NO', 'EXPLANATION'];

  let rowsHtml = '';
  for (let i = 0; i < totalRows; i++) {
    const it = items[i] || null;
    rowsHtml += `
      <tr>
        <td class="l">${it ? escHtml(it.description) : ''}</td>
        <td class="c">${it ? escHtml(it.qty) : ''}</td>
        <td class="c">${it ? escHtml(it.waybill_no) : ''}</td>
        <td class="l">${it ? escHtml(it.explanation) : ''}</td>
      </tr>
    `;
  }

  return `<!DOCTYPE html>
<html lang="${isTr ? 'tr' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>${isTr ? 'Ürün Talep Formu' : 'Items Request Form'} — ${escHtml(row.request_date || '')}</title>
  <style>
    @page { size: A4 portrait; margin: 18mm 18mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Calibri, "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    h1 {
      text-align: center;
      font-size: 16px;
      font-weight: 800;
      letter-spacing: 0.5px;
      margin-bottom: 24px;
    }
    .meta {
      margin-bottom: 18px;
      font-size: 12px;
      font-weight: 700;
      line-height: 2.2;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 11.5px;
    }
    th, td {
      border: 1px solid #0f172a;
      padding: 6px 8px;
      vertical-align: top;
      word-wrap: break-word;
    }
    th {
      text-align: center;
      vertical-align: middle;
      font-weight: 800;
      height: 36px;
      background: #f8fafc;
    }
    td { height: 34px; }
    .c { text-align: center; }
    .l { text-align: left; }
  </style>
</head>
<body>
  <h1>${isTr ? 'ÜRÜN TALEP FORMU' : 'ITEMS REQUEST FORM'}</h1>
  <div class="meta">
    <div style="display:flex; justify-content:space-between; gap:12px;">
      <span>${isTr ? 'Mağaza Adı' : 'Showroom Name'}: ${escHtml(storeTitle)}</span>
      <span>${isTr ? 'Talep No' : 'Request No'}: ${escHtml(row.request_no || '')}</span>
    </div>
    <div>${isTr ? 'Talep Eden' : 'Requested By'}: ${escHtml(row.requested_by || '')}</div>
    <div>${isTr ? 'Tarih' : 'Date'}: ${escHtml(row.request_date || '')}</div>
  </div>
  <table>
    <colgroup>
      <col style="width: 30%;">
      <col style="width: 18%;">
      <col style="width: 22%;">
      <col style="width: 30%;">
    </colgroup>
    <thead>
      <tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  ${autoPrint ? '<script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>' : ''}
</body>
</html>`;
}

module.exports = {
  isServiceFeeLocation,
  isNonPhysicalChargeLine,
  parseSaleItemsForReservation,
  syncSaleToReservation,
  backfillReservationsFromSales,
  generateReservationExcel,
  generateReservationPrintHtml,
  isProductionSale,
  syncSaleToProduction,
  backfillProductionFormsFromSales,
  generateProductionExcel,
  generateProductionPrintHtml,
  generateItemRequestExcel,
  generateItemRequestPrintHtml
};

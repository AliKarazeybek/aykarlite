const ExcelJS = require('exceljs');

const CURRENCY_FMT = '"₦"#,##0.00';

function borderAll(cell, color = 'FFCBD5E1') {
  cell.border = {
    top: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } }
  };
}

function addSheetBanner(ws, colCount, title, subtitle) {
  ws.mergeCells(1, 1, 1, colCount);
  const r1 = ws.getRow(1);
  r1.height = 28;
  const c1 = r1.getCell(1);
  c1.value = title;
  c1.font = { name: 'Calibri', size: 12.5, bold: true, color: { argb: 'FFFFFFFF' } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  c1.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

  ws.mergeCells(2, 1, 2, colCount);
  const r2 = ws.getRow(2);
  r2.height = 20;
  const c2 = r2.getCell(1);
  c2.value = subtitle;
  c2.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF334155' } };
  for (let col = 1; col <= colCount; col++) {
    const cell = r2.getCell(col);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.border = { bottom: { style: 'medium', color: { argb: 'FF1E3A8A' } } };
  }
  c2.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
}

function setupPrintLayout(ws, headerRowIdx) {
  if (Array.isArray(ws.views) && ws.views.length > 0) {
    ws.views = ws.views.map(v => ({ ...v, showGridLines: false }));
  } else {
    ws.views = [{ showGridLines: false }];
  }
  ws.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.35, right: 0.35, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
  };
  if (headerRowIdx >= 1) {
    ws.pageSetup.printTitlesRow = `1:${headerRowIdx}`;
  }
}

function styleHeaderRow(row, bgArgb = 'FF1E3A8A', fgArgb = 'FFFFFFFF', height = 26) {
  row.height = height;
  row.eachCell(cell => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: fgArgb } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    borderAll(cell, 'FF1E3A8A');
  });
}

function buildRedDateRichText(text) {
  const s = String(text || '');
  if (!s) return null;
  const dateRe = /(\b\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?\b)/g;
  const parts = [];
  let lastIdx = 0;
  let match;
  while ((match = dateRe.exec(s)) !== null) {
    if (match.index > lastIdx) {
      parts.push({
        text: s.slice(lastIdx, match.index),
        font: { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } }
      });
    }
    parts.push({
      text: match[0],
      font: { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFDC2626' } }
    });
    lastIdx = match.index + match[0].length;
  }
  if (!parts.length) return null;
  if (lastIdx < s.length) {
    parts.push({
      text: s.slice(lastIdx),
      font: { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } }
    });
  }
  return { richText: parts };
}

function styleDataRow(row, idx, colAligns = {}) {
  let maxLines = 1;
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    const val = cell.value == null ? '' : String(cell.value);
    const lines = Math.max(1, Math.ceil(val.length / 42));
    if (lines > maxLines) maxLines = lines;
    if (!cell.font || !cell.font.name) {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
    }
    const hAlign = colAligns[colNumber] || 'left';
    cell.alignment = { horizontal: hAlign, vertical: 'middle', wrapText: true };
    if (idx % 2 === 1 && (!cell.fill || !cell.fill.fgColor)) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    }
    borderAll(cell);
  });
  row.height = Math.max(20, Math.min(64, maxLines * 15 + 6));
}

function applySoftBadge(cell, bgArgb, fgArgb, bold = true) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
  cell.font = { name: 'Calibri', size: 10, bold, color: { argb: fgArgb } };
}

function colLetter(colIdx) {
  let n = colIdx;
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function styleSummaryTotalRow(row, colCount, labelCol, sumCols, alignments = {}) {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF1E3A8A' } },
      bottom: { style: 'double', color: { argb: 'FF1E3A8A' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };
    cell.alignment = {
      horizontal: alignments[c] || (sumCols.includes(c) ? 'right' : (c === labelCol ? 'right' : 'center')),
      vertical: 'middle'
    };
  }
}

function toIsoDate(s) {
  const str = String(s || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const p = str.split('.');
  if (p.length === 3) return `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
  return str;
}

function parseDmy(str) {
  const p = String(str || '').trim().split('.');
  if (p.length !== 3) return null;
  const d = new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10));
  return isNaN(d.getTime()) ? null : d;
}

function normalizeEvalItem(part) {
  let clean = String(part || '').trim();
  if (!clean) return null;
  clean = clean.replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
  let qty = 1;
  const mPrefix = clean.match(/^(\d+)\s*[xX×]\s+(.+)$/);
  if (mPrefix) {
    qty = Math.max(1, parseInt(mPrefix[1], 10) || 1);
    clean = mPrefix[2].trim();
  }
  const mParen = clean.match(/\((\d+)\s*(?:PCS?\.?|ADET|UNITS?|SET)?\)/i);
  if (mParen) {
    qty = Math.max(1, parseInt(mParen[1], 10) || 1);
    clean = clean.replace(mParen[0], '').trim();
  } else {
    const mTrail = clean.match(/\b(\d+)\s*(?:PCS?\.?|ADET|UNITS?)\b/i);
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
    .replace(/^[+\-,.\s]+|[+\-,.\s]+$/g, '')
    .toUpperCase();
  if (!clean || clean.length < 2) return null;
  const canon = clean.replace(/[^A-Z0-9\u00C0-\u024F]/g, '');
  return { name: clean, canon: canon || clean, qty };
}

function categorizeProduct(name) {
  const u = String(name || '').toUpperCase();
  if (/\b(DINING|CHAIR|CONSOLE)\b/.test(u)) return 'DINING';
  if (/\b(BED|MATTRESS|WARDROBE|DRESSER|DRESSAUR)\b/.test(u)) return 'BED SET';
  if (/\b(TV\s*STAND|TV\s*STNAD|BOOKSHELF|BOOK\s*SHELF|SHELF)\b/.test(u)) return 'TV STAND';
  if (/\b(COFFEE|CENTER\s*TABLE|CENTRE\s*TABLE|STOOL|PUFF|TEA\s*SET)\b/.test(u)) return 'COFFEE & STOOL';
  if (/\b(SOFA|L-SHAPE|L\s*SHAPE|COUCH|ARMCHAIR|RECLINER|CORNER)\b/.test(u)) return 'SOFA SETS';
  return 'OTHER / GIFT';
}

async function generateMonthlyReportWorkbook(db, monthKey, lang = 'en', startDateStr = null, endDateStr = null) {
  const isTr = lang === 'tr';
  const hasRange = !!(startDateStr && endDateStr);
  const startIso = hasRange ? toIsoDate(startDateStr) : '';
  const endIso = hasRange ? toIsoDate(endDateStr) : '';
  const loIso = startIso <= endIso ? startIso : endIso;
  const hiIso = startIso <= endIso ? endIso : startIso;

  const [yr, mo] = (monthKey || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`).split('-');
  const monthsTR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mIdx = Math.max(0, (parseInt(mo, 10) || 1) - 1);
  const monthLabel = hasRange
    ? `${startDateStr} → ${endDateStr}`
    : `${isTr ? monthsTR[mIdx] : monthsEN[mIdx]} ${yr}`;

  const inPeriod = (dStr) => {
    if (!hasRange) return String(dStr || '').endsWith(`.${mo}.${yr}`);
    const iso = toIsoDate(dStr);
    return iso >= loIso && iso <= hiIso;
  };

  const storeRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
  const storeName = (storeRow && storeRow.value) ? storeRow.value : 'TURCO SHOWROOM';
  const targetRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('monthly_sales_target');
  const parsedTarget = targetRow ? parseFloat(targetRow.value) : 0;
  const monthlyTarget = Number.isFinite(parsedTarget) && parsedTarget >= 0 ? parsedTarget : 0;

  const wb = new ExcelJS.Workbook();
  wb.creator = storeName;
  wb.created = new Date();

  const allActiveSales = db.prepare(`
    SELECT * FROM sales
    WHERE COALESCE(is_cancelled, 0) = 0
    ORDER BY CAST(substr(receipt_no, instr(receipt_no, '/') + 1) AS INTEGER) ASC, id ASC
  `).all();
  const monthSales = allActiveSales.filter(s => inPeriod(s.date));

  const totalSales = monthSales.reduce((s, r) => s + (parseFloat(r.total_amount) || 0), 0);
  const totalPaid = monthSales.reduce((s, r) => s + (parseFloat(r.paid_amount) || 0), 0);
  const totalBal = monthSales.reduce((s, r) => s + (parseFloat(r.balance) || 0), 0);
  const targetDiff = totalSales - monthlyTarget;
  const targetPct = monthlyTarget > 0 ? totalSales / monthlyTarget : 0;

  // =========================================================================
  // 0. EXECUTIVE DASHBOARD (First tab — clean management overview)
  // =========================================================================
  const wsDash = wb.addWorksheet(isTr ? 'YONETICI OZETI' : 'EXECUTIVE DASHBOARD', {
    views: [{ showGridLines: false }]
  });

  // =========================================================================
  // 1. MONTHLY SALES
  // =========================================================================
  const wsMonthly = wb.addWorksheet(isTr ? 'AYLIK SATISLAR' : 'MONTHLY SALES', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsMonthly.columns = [
    { width: 7 }, { width: 13 }, { width: 13 }, { width: 28 }, { width: 16 },
    { width: 19 }, { width: 19 }, { width: 19 }, { width: 24 }, { width: 18 }
  ];
  addSheetBanner(
    wsMonthly, 10,
    `${storeName.toUpperCase()} — ${isTr ? 'DÖNEM SATIŞ RAPORU' : 'MONTHLY / PERIOD SALES REPORT'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Fiş' : 'Receipts'}: ${monthSales.length}   |   ${isTr ? 'Toplam Satış' : 'Total Sales'}: ₦${Math.round(totalSales).toLocaleString()}   |   ${isTr ? 'Tahsilat' : 'Paid'}: ₦${Math.round(totalPaid).toLocaleString()}   |   ${isTr ? 'Bakiye' : 'Balance'}: ₦${Math.round(totalBal).toLocaleString()}`
  );

  const mr3 = wsMonthly.getRow(3);
  (isTr
    ? ['SIRA', 'FİŞ NO', 'TARİH', 'MÜŞTERİ ADI', 'TELEFON', 'TOPLAM TUTAR', 'ÖDENEN', 'BAKİYE', 'ÜRÜN DURUMU', 'SATIŞ PERSONELİ']
    : ['S/N', 'RECEIPT NO', 'DATE', 'CUSTOMER NAME', 'PHONE NUMBER', 'TOTAL AMOUNT', 'PAID', 'BALANCE', 'ORDER STATUS', 'SALES REP.']
  ).forEach((h, i) => { mr3.getCell(i + 1).value = h; });
  styleHeaderRow(mr3);

  const mDataStart = 4;
  monthSales.forEach((s, idx) => {
    const bal = Number(s.balance) || 0;
    const row = wsMonthly.addRow([
      idx + 1, s.receipt_no, s.date, s.customer_name, s.phone,
      Number(s.total_amount) || 0, Number(s.paid_amount) || 0, bal,
      s.status, s.sales_staff
    ]);
    row.getCell(6).numFmt = CURRENCY_FMT;
    row.getCell(7).numFmt = CURRENCY_FMT;
    row.getCell(8).numFmt = CURRENCY_FMT;
    styleDataRow(row, idx, { 1: 'center', 2: 'center', 3: 'center', 5: 'center', 6: 'right', 7: 'right', 8: 'right', 9: 'center', 10: 'center' });
    if (bal > 0) applySoftBadge(row.getCell(8), 'FFFEE2E2', 'FFDC2626', true);
    else applySoftBadge(row.getCell(8), 'FFDCFCE7', 'FF15803D', true);
  });
  const mDataEnd = mDataStart + monthSales.length - 1;
  const mTot = wsMonthly.getRow(mDataEnd + 1);
  mTot.getCell(5).value = isTr ? 'TOPLAM:' : 'TOTAL:';
  if (monthSales.length > 0) {
    mTot.getCell(6).value = { formula: `SUM(F${mDataStart}:F${mDataEnd})`, result: totalSales };
    mTot.getCell(7).value = { formula: `SUM(G${mDataStart}:G${mDataEnd})`, result: totalPaid };
    mTot.getCell(8).value = { formula: `SUM(H${mDataStart}:H${mDataEnd})`, result: totalBal };
  } else {
    mTot.getCell(6).value = 0; mTot.getCell(7).value = 0; mTot.getCell(8).value = 0;
  }
  mTot.getCell(6).numFmt = CURRENCY_FMT;
  mTot.getCell(7).numFmt = CURRENCY_FMT;
  mTot.getCell(8).numFmt = CURRENCY_FMT;
  styleSummaryTotalRow(mTot, 10, 5, [6, 7, 8]);
  mTot.getCell(7).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF15803D' } };
  mTot.getCell(8).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFDC2626' } };
  setupPrintLayout(wsMonthly, 3);

  // =========================================================================
  // 2. DELIVERY & BALANCE (20 columns)
  // =========================================================================
  const dbSales = db.prepare(`
    SELECT s.*,
      EXISTS(
        SELECT 1 FROM deliveries d
        WHERE UPPER(TRIM(d.receipt_no)) = UPPER(TRIM(s.receipt_no))
          AND UPPER(TRIM(d.status)) IN ('DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI')
      ) as is_delivered_tbl
    FROM sales s
    WHERE COALESCE(s.is_cancelled, 0) = 0
    ORDER BY id ASC
  `).all();
  const followups = db.prepare(`SELECT * FROM sale_followups ORDER BY id ASC`).all();
  const fMap = new Map();
  followups.forEach(f => {
    const arr = fMap.get(f.sale_id) || [];
    arr.push(f);
    fMap.set(f.sale_id, arr);
  });

  const todayD = new Date(); todayD.setHours(0, 0, 0, 0);
  const carryOver = dbSales.filter(s => {
    const st = String(s.status || '').toUpperCase().trim();
    const isDeliv = s.is_delivered_tbl === 1 || ['DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ'].includes(st);
    return !isDeliv || (parseFloat(s.balance) || 0) > 0;
  });

  const wsDb = wb.addWorksheet(isTr ? 'TESLIMAT VE BAKIYE' : 'DELIVERY & BALANCE', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsDb.columns = [
    { width: 6 }, { width: 12 }, { width: 12 }, { width: 24 }, { width: 15 },
    { width: 36 }, { width: 16 }, { width: 16 }, { width: 16 }, { width: 18 },
    { width: 14 }, { width: 14 }, { width: 13 }, { width: 15 }, { width: 15 },
    { width: 15 }, { width: 15 }, { width: 15 }, { width: 42 }, { width: 28 }
  ];
  const openBalSum = carryOver.reduce((a, b) => a + (Number(b.balance) || 0), 0);
  addSheetBanner(
    wsDb, 20,
    `${storeName.toUpperCase()} — ${isTr ? 'TESLİMAT BEKLEYEN & AÇIK BAKİYE TAKİBİ' : 'DELIVERY & OPEN BALANCE TRACKER'}`,
    `${isTr ? 'Dönem' : 'Report Period'}: ${monthLabel}   |   ${isTr ? 'Açık Kayıt' : 'Open Orders'}: ${carryOver.length}   |   ${isTr ? 'Toplam Açık Bakiye' : 'Total Open Balance'}: ₦${Math.round(openBalSum).toLocaleString()}`
  );
  const dbr3 = wsDb.getRow(3);
  (isTr
    ? [
        'SIRA', 'FİŞ NO', 'TARİH', 'MÜŞTERİ ADI', 'TELEFON', 'ÜRÜNLER', 'TOPLAM', 'ÖDENEN', 'BAKİYE',
        'DURUM', 'SATIŞ TEMSİLCİSİ', 'TESLİM TARİHİ', 'KALAN GÜN',
        'TESLİM MESAJI', 'BAKİYE MESAJI', 'DEPO ÜCRET MESAJI', 'İPTAL MESAJI', 'PROMO / GERİ BİLDİRİM',
        'AÇIKLAMA', 'ANLAŞMALAR'
      ]
    : [
        'S/N', 'RECEIPT NO', 'DATE', 'CUSTOMER NAME', 'PHONE', 'ITEMS', 'TOTAL', 'PAYMENT', 'BALANCE',
        'STATUS', 'SALES REP.', 'DELIVERY DATE', 'DAYS LEFT',
        'DELIVERY MESSAGE', 'BALANCE MESSAGE', 'STORAGE FEE MESSAGE', 'CANCELLATION MESSAGE', 'PROMO OR FEEDBACK',
        'DESCRIPTION', 'AGREEMENTS'
      ]
  ).forEach((h, i) => { dbr3.getCell(i + 1).value = h; });
  styleHeaderRow(dbr3);

  const dbStart = 4;
  carryOver.forEach((s, idx) => {
    let delivDate = s.promised_delivery_date || '';
    if (!delivDate) {
      const d0 = parseDmy(s.date);
      if (d0) {
        d0.setDate(d0.getDate() + 30);
        delivDate = `${String(d0.getDate()).padStart(2, '0')}.${String(d0.getMonth() + 1).padStart(2, '0')}.${d0.getFullYear()}`;
      }
    }
    const dd = parseDmy(delivDate);
    const dayBal = dd ? Math.ceil((dd.getTime() - todayD.getTime()) / 86400000) : '';
    const fList = fMap.get(s.id) || [];
    const lastDate = (t) => {
      const m = fList.filter(x => x.msg_type === t);
      return m.length ? m[m.length - 1].sent_date : '';
    };
    const desc = fList.filter(x => x.note).map(x => {
      const n = String(x.note || '').trim();
      return /^\d{1,2}[./-]\d{1,2}(?:[./-]\s*\d{2,4})?/.test(n) ? n : `${x.sent_date} ${n}`;
    }).join(' | ');
    const cleanItems = String(s.items || '').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
    const bal = Number(s.balance) || 0;

    const row = wsDb.addRow([
      idx + 1, s.receipt_no, s.date, s.customer_name, s.phone, cleanItems,
      Number(s.total_amount) || 0, Number(s.paid_amount) || 0, bal,
      s.status, s.sales_staff, delivDate, dayBal,
      lastDate('DELIVERY'), lastDate('BALANCE'), lastDate('STORAGE'), lastDate('CANCEL'), lastDate('PROMO'),
      desc, s.agreement_note || ''
    ]);
    row.getCell(7).numFmt = CURRENCY_FMT;
    row.getCell(8).numFmt = CURRENCY_FMT;
    row.getCell(9).numFmt = CURRENCY_FMT;
    styleDataRow(row, idx, { 1: 'center', 2: 'center', 3: 'center', 5: 'center', 7: 'right', 8: 'right', 9: 'right', 10: 'center', 11: 'center', 12: 'center', 13: 'center', 14: 'center', 15: 'center', 16: 'center', 17: 'center', 18: 'center' });
    if (desc) {
      const richDesc = buildRedDateRichText(desc);
      if (richDesc) row.getCell(19).value = richDesc;
    }
    if (bal > 0) applySoftBadge(row.getCell(9), 'FFFEE2E2', 'FFDC2626', true);
    if (typeof dayBal === 'number' && dayBal <= 0) applySoftBadge(row.getCell(13), 'FFFEF3C7', 'FFB45309', true);
  });
  const dbEnd = dbStart + carryOver.length - 1;
  const dbTot = wsDb.getRow(dbEnd + 1);
  dbTot.getCell(6).value = isTr ? 'TOPLAM:' : 'TOTAL:';
  if (carryOver.length > 0) {
    dbTot.getCell(7).value = { formula: `SUM(G${dbStart}:G${dbEnd})`, result: carryOver.reduce((a, b) => a + (Number(b.total_amount) || 0), 0) };
    dbTot.getCell(8).value = { formula: `SUM(H${dbStart}:H${dbEnd})`, result: carryOver.reduce((a, b) => a + (Number(b.paid_amount) || 0), 0) };
    dbTot.getCell(9).value = { formula: `SUM(I${dbStart}:I${dbEnd})`, result: openBalSum };
  }
  dbTot.getCell(7).numFmt = CURRENCY_FMT;
  dbTot.getCell(8).numFmt = CURRENCY_FMT;
  dbTot.getCell(9).numFmt = CURRENCY_FMT;
  styleSummaryTotalRow(dbTot, 20, 6, [7, 8, 9]);
  dbTot.getCell(9).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFDC2626' } };
  setupPrintLayout(wsDb, 3);

  // =========================================================================
  // 3. DELIVERIES
  // =========================================================================
  const salesRepByReceipt = new Map();
  allActiveSales.forEach(s => {
    const rk = String(s.receipt_no || '').trim().toUpperCase();
    if (rk && s.sales_staff) salesRepByReceipt.set(rk, String(s.sales_staff).trim());
  });
  const delivs = db.prepare(`SELECT * FROM deliveries ORDER BY id ASC`).all().filter(d => inPeriod(d.delivery_date));
  const wsDel = wb.addWorksheet(isTr ? 'TESLIMATLAR' : 'DELIVERIES', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsDel.columns = [
    { width: 15 }, { width: 14 }, { width: 42 }, { width: 16 },
    { width: 16 }, { width: 14 }, { width: 15 }, { width: 28 }, { width: 28 }
  ];
  addSheetBanner(
    wsDel, 9,
    `${storeName.toUpperCase()} — ${isTr ? 'TESLİM EDİLEN ÜRÜNLER' : 'DELIVERED ITEMS'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Teslimat Sayısı' : 'Total Deliveries'}: ${delivs.length}`
  );
  const dr3 = wsDel.getRow(3);
  (isTr
    ? ['FİŞ NO', 'TESLİM TARİHİ', 'TESLİM EDİLEN ÜRÜNLER', 'FOTOĞRAF YÜKLENDİ', 'TESLİMAT EKİBİ', 'SORUMLU', 'SATIŞ TEMSİLCİSİ', 'AÇIKLAMA', 'MÜŞTERİ GERİ BİLDİRİMİ']
    : ['RECEIPT NUMBER', 'DELIVERY DATE', 'ITEMS DELIVERED', 'PICTURE UPLOAD', 'DELIVERY TEAM', 'IN-CHARGE', 'SALES REP.', 'EXPLANATION', 'CUSTOMER FEEDBACK']
  ).forEach((h, i) => { dr3.getCell(i + 1).value = h; });
  styleHeaderRow(dr3);

  delivs.forEach((d, idx) => {
    const rawPic = String(d.picture_uploaded ?? '').trim().toUpperCase();
    const isPicNo = rawPic === '0' || rawPic === 'FALSE' || rawPic === 'NO' || rawPic === 'HAYIR' || rawPic === 'YOK';
    const picLabel = isPicNo ? (isTr ? 'HAYIR' : 'NO') : (isTr ? 'EVET' : 'YES');
    const rk = String(d.receipt_no || '').trim().toUpperCase();
    const rawRep = String(d.sales_staff || '').trim();
    const resolvedRep = (!rawRep || rawRep.toLowerCase() === 'store staff')
      ? (salesRepByReceipt.get(rk) || d.in_charge || '')
      : rawRep;
    const row = wsDel.addRow([
      d.receipt_no, d.delivery_date || '', d.items || '', picLabel,
      d.team || '', d.in_charge || '', resolvedRep,
      String(d.feedback || '').trim(),
      String(d.customer_feedback || '').trim()
    ]);
    styleDataRow(row, idx, { 1: 'center', 2: 'center', 4: 'center', 5: 'center', 6: 'center', 7: 'center' });
    if (isPicNo) applySoftBadge(row.getCell(4), 'FFFEF3C7', 'FFB45309', true);
    else applySoftBadge(row.getCell(4), 'FFDCFCE7', 'FF15803D', true);
  });
  setupPrintLayout(wsDel, 3);

  // =========================================================================
  // 4. STAFF EVALUATION (Side-by-side matrix + KPI + Manager Notes)
  // =========================================================================
  const metricsRows = db.prepare(`SELECT staff_name, attended_customers, manager_note FROM staff_monthly_metrics WHERE month_key = ?`).all(monthKey);
  const followupRows = db.prepare(`
    SELECT date, UPPER(TRIM(sales_staff)) as sales_staff
    FROM customer_followups WHERE sales_staff IS NOT NULL AND TRIM(sales_staff) != ''
  `).all().filter(r => inPeriod(r.date));
  const followupCountMap = new Map();
  followupRows.forEach(r => {
    followupCountMap.set(r.sales_staff, (followupCountMap.get(r.sales_staff) || 0) + 1);
  });

  const staffMap = new Map();
  const ensureStaff = (n) => {
    const k = String(n || '').trim().toUpperCase();
    if (!k) return null;
    if (!staffMap.has(k)) staffMap.set(k, { name: k, salesCount: 0, salesTotal: 0, attended: 0, note: '' });
    return staffMap.get(k);
  };
  monthSales.forEach(s => {
    const st = ensureStaff(s.sales_staff);
    if (!st) return;
    st.salesCount += 1;
    st.salesTotal += (parseFloat(s.total_amount) || 0);
  });
  metricsRows.forEach(m => {
    const st = ensureStaff(m.staff_name);
    if (!st) return;
    st.attended = parseInt(m.attended_customers, 10) || 0;
    st.note = m.manager_note || '';
  });
  for (const [staffName, cnt] of followupCountMap.entries()) {
    const st = ensureStaff(staffName);
    if (!st) continue;
    st.attended = Math.max(cnt || 0, st.attended, st.salesCount);
  }
  for (const st of staffMap.values()) {
    if (st.attended < st.salesCount) st.attended = st.salesCount;
  }
  const repList = Array.from(staffMap.values()).sort((a, b) => b.salesTotal - a.salesTotal);

  const wsStaff = wb.addWorksheet(isTr ? 'PERSONEL DEGERLENDIRME' : 'STAFF EVALUATION', { views: [{ state: 'frozen', ySplit: 3 }] });
  const kpiColStart = 5 + repList.length;
  const staffMaxCol = kpiColStart + repList.length + 1;
  addSheetBanner(
    wsStaff, staffMaxCol,
    `${storeName.toUpperCase()} — ${isTr ? 'PERSONEL PERFORMANS DEĞERLENDİRMESİ' : 'STAFF PERFORMANCE EVALUATION'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Aktif Temsilci' : 'Sales Reps'}: ${repList.length}`
  );

  const peHeaders = [isTr ? 'SIRA' : 'S/N', isTr ? 'FİŞ NO' : 'RECEIPT NUMBER', isTr ? 'TARİH' : 'DATE', ...repList.map(r => r.name)];
  const sr3 = wsStaff.getRow(3);
  peHeaders.forEach((h, i) => { sr3.getCell(i + 1).value = h; });
  styleHeaderRow(sr3);

  monthSales.forEach((s, idx) => {
    const repName = String(s.sales_staff || '').trim().toUpperCase();
    const r = wsStaff.getRow(4 + idx);
    const vals = [idx + 1, s.receipt_no, s.date, ...repList.map(rep => rep.name === repName ? (parseFloat(s.total_amount) || 0) : '')];
    vals.forEach((v, ci) => {
      const cell = r.getCell(ci + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10 };
      cell.alignment = { horizontal: ci >= 3 ? 'right' : 'center', vertical: 'middle' };
      if (ci >= 3 && v !== '') cell.numFmt = CURRENCY_FMT;
      if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      borderAll(cell);
    });
    r.height = 20;
  });

  // Live SUM total row under left receipt-by-rep matrix
  const stLeftEnd = 4 + monthSales.length - 1;
  const stLeftTot = wsStaff.getRow(4 + monthSales.length);
  stLeftTot.height = 22;
  stLeftTot.getCell(2).value = isTr ? 'TOPLAM' : 'TOTAL';
  for (let c = 1; c <= 3 + repList.length; c++) {
    const cell = stLeftTot.getCell(c);
    if (c >= 4 && monthSales.length > 0) {
      const colL = colLetter(c);
      cell.value = { formula: `SUM(${colL}4:${colL}${stLeftEnd})`, result: repList[c - 4].salesTotal };
      cell.numFmt = CURRENCY_FMT;
    }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: c >= 4 ? 'right' : 'center', vertical: 'middle' };
    borderAll(cell, 'FF1E3A8A');
  }

  const totalSalesCnt = repList.reduce((a, b) => a + b.salesCount, 0);
  const totalAtt = repList.reduce((a, b) => a + b.attended, 0);
  const storeTot = repList.reduce((a, b) => a + b.salesTotal, 0);

  const kpiHdr = wsStaff.getRow(3);
  [isTr ? 'KPI / METRİK' : 'KPI / METRIC', ...repList.map(r => r.name), isTr ? 'TOPLAM' : 'TOTAL'].forEach((h, i) => {
    const cell = kpiHdr.getCell(kpiColStart + i);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    borderAll(cell, 'FF0F172A');
  });

  const kpiMatrix = [
    [isTr ? 'TOPLAM SATIŞ ADEDİ' : 'TOTAL SALES COUNT', ...repList.map(r => r.salesCount), totalSalesCnt],
    [isTr ? 'İLGİLENİLEN MÜŞTERİ' : 'ATTENDED CUSTOMERS', ...repList.map(r => r.attended), totalAtt],
    [isTr ? 'MÜŞTERİ PAYI (%)' : 'CUSTOMER SHARE (%)', ...repList.map(r => totalAtt > 0 ? r.attended / totalAtt : 0), totalAtt > 0 ? 1 : 0],
    [isTr ? 'DÖNÜŞÜM (%)' : 'CONVERSION (%)', ...repList.map(r => r.attended > 0 ? r.salesCount / r.attended : 0), totalAtt > 0 ? totalSalesCnt / totalAtt : 0],
    [isTr ? 'SATIŞ ADEDİ PAYI (%)' : 'SALES COUNT SHARE (%)', ...repList.map(r => totalSalesCnt > 0 ? r.salesCount / totalSalesCnt : 0), totalSalesCnt > 0 ? 1 : 0],
    [isTr ? 'GERÇEKLEŞEN CİRO (₦)' : 'ACTUAL REVENUE (₦)', ...repList.map(r => r.salesTotal), storeTot],
    [isTr ? 'CİRO PAYI (%)' : 'REVENUE SHARE (%)', ...repList.map(r => storeTot > 0 ? r.salesTotal / storeTot : 0), storeTot > 0 ? 1 : 0]
  ];
  kpiMatrix.forEach((line, li) => {
    const r = wsStaff.getRow(4 + li);
    line.forEach((v, ci) => {
      const cell = r.getCell(kpiColStart + ci);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10, bold: ci === 0 || ci === line.length - 1 || li === 5 };
      cell.alignment = { horizontal: ci === 0 ? 'left' : 'right', vertical: 'middle' };
      if (ci > 0 && v !== '') {
        if ([2, 3, 4, 6].includes(li)) cell.numFmt = '0.00%';
        if (li === 5) cell.numFmt = CURRENCY_FMT;
      }
      if (li === 5) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
      else if (li % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      borderAll(cell);
    });
  });

  const noteStartRow = 4 + kpiMatrix.length + 1;
  const noteTitleCell = wsStaff.getRow(noteStartRow).getCell(kpiColStart);
  wsStaff.mergeCells(noteStartRow, kpiColStart, noteStartRow, kpiColStart + repList.length + 1);
  noteTitleCell.value = isTr ? 'YÖNETİCİ DEĞERLENDİRME NOTLARI (STAFF & KPI)' : 'MANAGER EVALUATION NOTES (FROM STAFF & KPI)';
  noteTitleCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  noteTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
  noteTitleCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsStaff.getRow(noteStartRow).height = 22;

  repList.forEach((rep, ri) => {
    const rIdx = noteStartRow + 1 + ri;
    const r = wsStaff.getRow(rIdx);
    const cName = r.getCell(kpiColStart);
    cName.value = `${rep.name}:`;
    cName.font = { name: 'Calibri', size: 10, bold: true };
    cName.alignment = { horizontal: 'left', vertical: 'middle' };
    borderAll(cName);

    wsStaff.mergeCells(rIdx, kpiColStart + 1, rIdx, kpiColStart + repList.length + 1);
    const cNote = r.getCell(kpiColStart + 1);
    cNote.value = rep.note || '-';
    cNote.font = { name: 'Calibri', size: 10, italic: !rep.note };
    cNote.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    for (let k = kpiColStart + 1; k <= kpiColStart + repList.length + 1; k++) borderAll(r.getCell(k));
    r.height = 22;
  });

  wsStaff.getColumn(1).width = 6;
  wsStaff.getColumn(2).width = 16;
  wsStaff.getColumn(3).width = 12;
  for (let c = 4; c <= 3 + repList.length; c++) wsStaff.getColumn(c).width = 16;
  wsStaff.getColumn(kpiColStart - 1).width = 3;
  wsStaff.getColumn(kpiColStart).width = 34;
  for (let c = kpiColStart + 1; c <= kpiColStart + repList.length + 1; c++) wsStaff.getColumn(c).width = 17;
  setupPrintLayout(wsStaff, 3);

  // =========================================================================
  // 5. PRODUCT EVALUATION (Unified model names — merges SET / PRODUCTION / PCS)
  // =========================================================================
  const categories = ['SOFA SETS', 'DINING', 'BED SET', 'TV STAND', 'COFFEE & STOOL', 'OTHER / GIFT'];
  const catMaps = new Map(categories.map(c => [c, new Map()]));
  monthSales.forEach(s => {
    String(s.items || '').split(/[,\n]+/).map(p => p.trim()).filter(Boolean).forEach(part => {
      const parsed = normalizeEvalItem(part);
      if (!parsed) return;
      const cat = categorizeProduct(parsed.name);
      const mp = catMaps.get(cat);
      const cur = mp.get(parsed.canon);
      if (!cur) mp.set(parsed.canon, { name: parsed.name, qty: parsed.qty });
      else {
        cur.qty += parsed.qty;
        if (parsed.name.length < cur.name.length) cur.name = parsed.name;
      }
    });
  });

  const catLists = categories.map(c =>
    Array.from(catMaps.get(c).values())
      .sort((a, b) => b.qty - a.qty)
      .map(x => [x.name, x.qty])
  );
  const maxCatRows = Math.max(1, ...catLists.map(l => l.length));

  const wsProd = wb.addWorksheet(isTr ? 'URUN DEGERLENDIRME' : 'PRODUCT EVALUATION', { views: [{ state: 'frozen', ySplit: 3 }] });
  addSheetBanner(
    wsProd, categories.length * 2,
    `${storeName.toUpperCase()} — ${isTr ? 'ÜRÜN KATEGORİ DEĞERLENDİRMESİ' : 'PRODUCT CATEGORY EVALUATION'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Toplam Satılan Adet' : 'Total Units Sold'}: ${catLists.reduce((a, l) => a + l.reduce((x, y) => x + y[1], 0), 0)}`
  );

  const prH = wsProd.getRow(3);
  prH.height = 24;
  categories.forEach((cat, ci) => {
    const colIdx = ci * 2 + 1;
    wsProd.getColumn(colIdx).width = 30;
    wsProd.getColumn(colIdx + 1).width = 8;
    const c1 = prH.getCell(colIdx);
    const c2 = prH.getCell(colIdx + 1);
    c1.value = cat;
    c2.value = isTr ? 'ADET' : 'QTY';
    [c1, c2].forEach(c => {
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      borderAll(c, 'FF1E3A8A');
    });
  });

  const pStart = 4;
  for (let ri = 0; ri < maxCatRows; ri++) {
    const r = wsProd.getRow(pStart + ri);
    r.height = 20;
    catLists.forEach((list, ci) => {
      const colIdx = ci * 2 + 1;
      const item = list[ri];
      const c1 = r.getCell(colIdx);
      const c2 = r.getCell(colIdx + 1);
      c1.value = item ? item[0] : '';
      c2.value = item ? item[1] : '';
      c1.font = { name: 'Calibri', size: 10 };
      c2.font = { name: 'Calibri', size: 10, bold: !!item };
      c1.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      c2.alignment = { horizontal: 'center', vertical: 'middle' };
      if (ri % 2 === 1) {
        c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      borderAll(c1);
      borderAll(c2);
    });
  }
  const pEnd = pStart + maxCatRows - 1;
  const prodTotRow = wsProd.getRow(pEnd + 1);
  prodTotRow.height = 24;
  categories.forEach((cat, ci) => {
    const colIdx = ci * 2 + 1;
    const sumQty = catLists[ci].reduce((a, b) => a + b[1], 0);
    const c1 = prodTotRow.getCell(colIdx);
    const c2 = prodTotRow.getCell(colIdx + 1);
    const qColL = colLetter(colIdx + 1);
    c1.value = isTr ? 'TOPLAM' : 'TOTAL';
    c2.value = { formula: `SUM(${qColL}${pStart}:${qColL}${pEnd})`, result: sumQty };
    [c1, c2].forEach(c => {
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      c.alignment = { horizontal: c === c2 ? 'center' : 'right', vertical: 'middle' };
      borderAll(c, 'FF1E3A8A');
    });
  });
  setupPrintLayout(wsProd, 3);

  // =========================================================================
  // 6. QUOTES & OFFERS
  // =========================================================================
  const translateOfferStatus = (raw) => {
    const u = String(raw || '').trim().toUpperCase();
    if (u === 'SATILDI' || u === 'SOLD' || u === 'SATIŞ' || u === 'SATIŞA DÖNDÜ') return isTr ? 'SATILDI' : 'SOLD';
    if (u === 'IPTAL' || u === 'İPTAL' || u === 'CANCELLED' || u === 'CANCELED' || u === 'LOST' || u === 'KAYBEDİLDİ') return isTr ? 'İPTAL' : 'CANCELLED';
    if (u === 'GÖRÜŞÜLÜYOR' || u === 'GORUSULUYOR' || u === 'IN DISCUSSION' || u === 'DISCUSSION' || u === 'IN TALKS') return isTr ? 'GÖRÜŞÜLÜYOR' : 'IN DISCUSSION';
    if (u === 'PAZARLIK' || u === 'PAZARLIK AŞAMASINDA' || u === 'PAZARLIKTA' || u === 'IN NEGOTIATION' || u === 'NEGOTIATION') return isTr ? 'PAZARLIK' : 'IN NEGOTIATION';
    if (u === 'SICAK TEKLİF' || u === 'HOT PROSPECT' || u === 'HOT') return isTr ? 'SICAK TEKLİF' : 'HOT PROSPECT';
    if (u === 'TAKİPTE' || u === 'FOLLOW-UP') return isTr ? 'TAKİPTE' : 'FOLLOW-UP';
    if (!u || u === 'OFFER' || u === 'TEKLİF' || u === 'TEKLIF' || u === 'PENDING' || u === 'BEKLİYOR' || u === 'BEKLEMEDE' || u === 'İNCELENİYOR') return isTr ? 'TEKLİF' : 'OFFER';
    return String(raw).trim();
  };
  const isOfferClosed = (raw) => {
    const u = String(raw || '').trim().toUpperCase();
    return u.includes('SATIL') || u.includes('SOLD') || u.includes('SATIŞ') ||
      u === 'IPTAL' || u === 'İPTAL' || u === 'CANCELLED' || u === 'CANCELED' || u === 'LOST' || u === 'KAYBEDİLDİ';
  };
  const offers = db.prepare(`
    SELECT * FROM offers
    ORDER BY CASE WHEN UPPER(COALESCE(status,'')) IN ('SATILDI','SOLD') THEN 1 ELSE 0 END ASC, id DESC
  `).all().filter(o => inPeriod(o.date) || !isOfferClosed(o.status));
  const wsOff = wb.addWorksheet(isTr ? 'TEKLIFLER' : 'QUOTES & OFFERS', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsOff.columns = [
    { width: 13 }, { width: 12 }, { width: 24 }, { width: 15 }, { width: 14 },
    { width: 14 }, { width: 42 }, { width: 17 }, { width: 17 }, { width: 14 }, { width: 28 }
  ];
  addSheetBanner(
    wsOff, 11,
    `${storeName.toUpperCase()} — ${isTr ? 'TEKLİF & POTANSİYEL MÜŞTERİLER' : 'QUOTES & POTENTIAL OFFERS'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Teklif Sayısı' : 'Total Offers'}: ${offers.length}`
  );
  const offH = wsOff.getRow(3);
  (isTr
    ? ['TEKLİF NO', 'TARİH', 'MÜŞTERİ ADI', 'TELEFON', 'PERSONEL', 'DURUM', 'ÜRÜNLER', 'MAĞAZA FİYATI', 'MÜŞTERİ TEKLİFİ', 'ARAMA TARİHİ', 'NOTLAR']
    : ['OFFER NUMBER', 'DATE', 'CUSTOMER NAME', 'PHONE', 'STAFF', 'STATUS', 'ITEMS', 'STORE PRICE', 'CUSTOMER PRICE', 'CALL DATE', 'NOTES']
  ).forEach((h, i) => { offH.getCell(i + 1).value = h; });
  styleHeaderRow(offH);
  const offStart = 4;
  offers.forEach((o, idx) => {
    const storeP = Number(o.baffi_price) || 0;
    const custP = Number(o.customer_price) || 0;
    const stText = translateOfferStatus(o.status);
    const r = wsOff.addRow([
      o.offer_no || '', o.date || '', o.customer_name || '', o.phone || '', o.sales_staff || '',
      stText, o.items || '', storeP, custP,
      o.call_date || '', o.notes || ''
    ]);
    r.getCell(8).numFmt = CURRENCY_FMT;
    r.getCell(9).numFmt = CURRENCY_FMT;
    styleDataRow(r, idx, { 1: 'center', 2: 'center', 4: 'center', 5: 'center', 6: 'center', 8: 'right', 9: 'right', 10: 'center' });
    const stUp = stText.toUpperCase();
    if (stUp === 'SOLD' || stUp === 'SATILDI') applySoftBadge(r.getCell(6), 'FFDCFCE7', 'FF15803D', true);
    else if (stUp === 'CANCELLED' || stUp === 'İPTAL') applySoftBadge(r.getCell(6), 'FFFEE2E2', 'FFDC2626', true);
    else applySoftBadge(r.getCell(6), 'FFE0F2FE', 'FF0369A1', true);
  });
  const offEnd = offStart + offers.length - 1;
  const offTot = wsOff.getRow(offEnd + 1);
  offTot.getCell(7).value = isTr ? 'TOPLAM:' : 'TOTAL:';
  if (offers.length > 0) {
    offTot.getCell(8).value = { formula: `SUM(H${offStart}:H${offEnd})`, result: offers.reduce((a, o) => a + (Number(o.baffi_price) || 0), 0) };
    offTot.getCell(9).value = { formula: `SUM(I${offStart}:I${offEnd})`, result: offers.reduce((a, o) => a + (Number(o.customer_price) || 0), 0) };
  }
  offTot.getCell(8).numFmt = CURRENCY_FMT;
  offTot.getCell(9).numFmt = CURRENCY_FMT;
  styleSummaryTotalRow(offTot, 11, 7, [8, 9]);
  setupPrintLayout(wsOff, 3);

  // =========================================================================
  // 7. CUSTOMER COMPLAINTS
  // =========================================================================
  const dateFromCreatedAt = (createdAt) => {
    const m = String(createdAt || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
  };
  const comps = db.prepare(`SELECT * FROM complaints ORDER BY id DESC`).all()
    .filter(c => {
      const st = String(c.status || '').trim().toUpperCase();
      const isResolved = st.includes('RESOLVED') || st.includes('ÇÖZÜLDÜ') || st.includes('KAPANDI') || st.includes('CLOSED');
      return inPeriod(c.purchase_date || c.resolved_date || dateFromCreatedAt(c.created_at)) || !isResolved;
    });
  const wsComp = wb.addWorksheet(isTr ? 'MUSTERI SIKAYETLERI' : 'CUSTOMER COMPLAINTS', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsComp.columns = [
    { width: 24 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 28 },
    { width: 36 }, { width: 14 }, { width: 28 }, { width: 22 }, { width: 14 }
  ];
  addSheetBanner(
    wsComp, 10,
    `${storeName.toUpperCase()} — ${isTr ? 'MÜŞTERİ ŞİKAYET & SERVİS TAKİBİ' : 'CUSTOMER COMPLAINTS & SERVICE LOG'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Kayıt Sayısı' : 'Total Cases'}: ${comps.length}`
  );
  const ch = wsComp.getRow(3);
  (isTr
    ? ['MÜŞTERİ ADI', 'TELEFON', 'SATIŞ TARİHİ', 'FİŞ NO', 'ÜRÜN', 'ŞİKAYET', 'DURUM', 'AÇIKLAMA', 'ÇÖZÜM NOTU', 'ÇÖZÜM TARİHİ']
    : ['CUSTOMER NAME', 'PHONE', 'PURCHASE DATE', 'RECEIPT NUMBER', 'ITEM', 'COMPLAINT', 'STATUS', 'DESCRIPTION', 'RESOLUTION NOTE', 'RESOLVED DATE']
  ).forEach((h, i) => { ch.getCell(i + 1).value = h; });
  styleHeaderRow(ch);
  const translateComplaintStatus = (raw) => {
    const u = String(raw || '').trim().toUpperCase();
    if (u.includes('RESOLVED') || u.includes('ÇÖZÜLDÜ') || u.includes('TAMİR') || u.includes('REPAIRED') || u.includes('DONE') || u.includes('KAPANDI') || u.includes('CLOSED')) {
      return isTr ? 'ÇÖZÜLDÜ' : 'RESOLVED';
    }
    if (!u || u === 'PENDING' || u === 'BEKLEMEDE' || u === 'BEKLİYOR' || u === 'İNCELENİYOR') {
      return isTr ? 'BEKLEMEDE' : 'PENDING';
    }
    return String(raw || '').trim();
  };
  const translateComplaintDesc = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (!isTr && s === 'Servis kaydı inceleniyor') return 'Service record under review';
    if (isTr && s === 'Service record under review') return 'Servis kaydı inceleniyor';
    return s;
  };
  comps.forEach((c, idx) => {
    const dispStatus = translateComplaintStatus(c.status);
    const dispDesc = translateComplaintDesc(c.description);
    const r = wsComp.addRow([
      c.customer_name || '', c.phone || '', c.purchase_date || '', c.receipt_no || '', c.item_name || '',
      c.complaint || '', dispStatus, dispDesc, c.resolution_note || '', c.resolved_date || ''
    ]);
    styleDataRow(r, idx, { 2: 'center', 3: 'center', 4: 'center', 7: 'center', 10: 'center' });
    const st = String(c.status || '').toUpperCase();
    if (st.includes('RESOLVED') || st.includes('ÇÖZÜLDÜ') || st.includes('DONE')) {
      applySoftBadge(r.getCell(7), 'FFDCFCE7', 'FF15803D', true);
    } else {
      applySoftBadge(r.getCell(7), 'FFFEE2E2', 'FFDC2626', true);
    }
  });
  setupPrintLayout(wsComp, 3);

  // =========================================================================
  // 8. PR
  // =========================================================================
  const prs = db.prepare(`
    SELECT * FROM pr_logs
    ORDER BY CASE
      WHEN TRIM(COALESCE(calling_date, '')) != '' OR TRIM(COALESCE(whatsapp_date, '')) != '' OR TRIM(COALESCE(voice_date, '')) != '' THEN 0
      ELSE 1
    END ASC, id ASC
  `).all();
  const wsPr = wb.addWorksheet('PR', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsPr.columns = [
    { width: 6 }, { width: 24 }, { width: 16 }, { width: 13 }, { width: 15 },
    { width: 14 }, { width: 18 }, { width: 46 }, { width: 28 }
  ];
  addSheetBanner(
    wsPr, 9,
    `${storeName.toUpperCase()} — ${isTr ? 'HALKLA İLİŞKİLER (PR) & GERİ BİLDİRİM' : 'PUBLIC RELATIONS (PR) & CLIENT OUTREACH'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Görüşme Sayısı' : 'Total Records'}: ${prs.length}`
  );
  const prRow = wsPr.getRow(3);
  (isTr
    ? ['NO', 'MÜŞTERİ ADI', 'TELEFON', 'ARAMA TARİHİ', 'WHATSAPP MESAJI', 'SESLİ MESAJ', 'ZİYARET BİLGİSİ', 'PERSONEL NOTU', 'MÜŞTERİ GERİ BİLDİRİMİ']
    : ['NO', 'CLIENT NAME', 'PHONE NUMBER', 'CALLING DATE', 'WHATSAPP MESSAGE', 'VOICE MESSAGE', 'VISIT INFORMATION', 'STAFF NOTE', 'CUSTOMER FEEDBACK']
  ).forEach((h, i) => { prRow.getCell(i + 1).value = h; });
  styleHeaderRow(prRow);
  prs.forEach((p, idx) => {
    const r = wsPr.addRow([
      idx + 1, p.client_name, p.phone, p.calling_date, p.whatsapp_date,
      p.voice_date, p.visit_info, p.staff_note, p.customer_feedback
    ]);
    styleDataRow(r, idx, { 1: 'center', 3: 'center', 4: 'center', 5: 'center', 6: 'center' });
  });
  setupPrintLayout(wsPr, 3);

  // =========================================================================
  // 9. DAILY FOLLOW-UP (Walk-ins for the selected period)
  // =========================================================================
  const walkins = db.prepare(`SELECT * FROM customer_followups ORDER BY id ASC`).all().filter(w => inPeriod(w.date));
  const wsCf = wb.addWorksheet('DAILY FOLLOW-UP', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsCf.columns = [
    { width: 6 }, { width: 12 }, { width: 22 }, { width: 15 }, { width: 14 },
    { width: 22 }, { width: 26 }, { width: 32 }, { width: 30 }, { width: 16 }, { width: 16 }
  ];
  addSheetBanner(
    wsCf, 11,
    `${storeName.toUpperCase()} — ${isTr ? 'GÜNLÜK MÜŞTERİ TAKİP (WALK-IN)' : 'DAILY CUSTOMER FOLLOW-UP (WALK-IN)'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Kayıt Sayısı' : 'Total Visits'}: ${walkins.length}`
  );
  const cfH = wsCf.getRow(3);
  (isTr
    ? ['#', 'TARİH', 'MÜŞTERİ ADI', 'SATIŞ TEMSİLCİSİ', 'SATIŞ DURUMU', 'SATIŞ NEDENİ', 'SATILMAMA NEDENİ', 'AÇIKLAMA', 'ÜRÜNLER', 'MAĞAZA FİYATI', 'MÜŞTERİ TEKLİFİ']
    : ['#', 'DATE', 'CUSTOMER (NAME)', 'SALES STAFF', 'SALES STATUS', 'SOLD REASON', 'NOT SOLD REASON', 'EXPLANATION', 'PRODUCTS', 'BAFFI PRICE', 'CUSTOMER PRICE']
  ).forEach((h, i) => { cfH.getCell(i + 1).value = h; });
  styleHeaderRow(cfH);
  const cfStart = 4;
  walkins.forEach((w, idx) => {
    const rawSt = String(w.sales_status || '').trim().toUpperCase();
    const isSold = rawSt === 'SOLD' || rawSt === 'SATILDI';
    const stLabel = isSold ? (isTr ? 'SATILDI' : 'SOLD') : (isTr ? 'SATILMADI' : 'NOT SOLD');
    const r = wsCf.addRow([
      idx + 1, w.date, w.customer_name, w.sales_staff, stLabel,
      w.sold_reason, w.not_sold_reason, w.explanation, w.products,
      Number(w.baffi_price) || 0, Number(w.customer_price) || 0
    ]);
    r.getCell(10).numFmt = CURRENCY_FMT;
    r.getCell(11).numFmt = CURRENCY_FMT;
    styleDataRow(r, idx, { 1: 'center', 2: 'center', 4: 'center', 5: 'center', 10: 'right', 11: 'right' });
    if (isSold) applySoftBadge(r.getCell(5), 'FFDCFCE7', 'FF15803D', true);
    else applySoftBadge(r.getCell(5), 'FFFEE2E2', 'FFDC2626', true);
  });
  const cfEnd = cfStart + walkins.length - 1;
  const cfTot = wsCf.getRow(cfEnd + 1);
  cfTot.getCell(9).value = isTr ? 'TOPLAM:' : 'TOTAL:';
  if (walkins.length > 0) {
    cfTot.getCell(10).value = { formula: `SUM(J${cfStart}:J${cfEnd})`, result: walkins.reduce((a, w) => a + (Number(w.baffi_price) || 0), 0) };
    cfTot.getCell(11).value = { formula: `SUM(K${cfStart}:K${cfEnd})`, result: walkins.reduce((a, w) => a + (Number(w.customer_price) || 0), 0) };
  }
  cfTot.getCell(10).numFmt = CURRENCY_FMT;
  cfTot.getCell(11).numFmt = CURRENCY_FMT;
  styleSummaryTotalRow(cfTot, 11, 9, [10, 11]);
  setupPrintLayout(wsCf, 3);

  // =========================================================================
  // POPULATE 0. EXECUTIVE DASHBOARD
  // =========================================================================
  wsDash.columns = [
    { width: 22 }, { width: 13 }, { width: 24 }, { width: 13 }, { width: 21 },
    { width: 3 },
    { width: 22 }, { width: 12 }, { width: 23 }, { width: 13 }, { width: 14 }
  ];
  addSheetBanner(
    wsDash, 11,
    `${storeName.toUpperCase()} — ${isTr ? 'YÖNETİCİ SATIŞ & OPERASYON ÖZETİ' : 'EXECUTIVE SALES & OPERATIONS DASHBOARD'}`,
    `${isTr ? 'Dönem' : 'Period'}: ${monthLabel}   |   ${isTr ? 'Oluşturulma' : 'Generated'}: ${new Date().toISOString().slice(0, 10)}`
  );
  wsDash.getRow(3).height = 10;

  const collRate = totalSales > 0 ? totalPaid / totalSales : 0;
  const dashCards = [
    { c1: 1, c2: 2, title: isTr ? 'TOPLAM CİRO' : 'TOTAL REVENUE', val: totalSales, fmt: CURRENCY_FMT, bg: 'FFEFF6FF', fg: 'FF1E3A8A', brd: 'FF93C5FD' },
    { c1: 3, c2: 3, title: isTr ? 'TAHSİLAT' : 'TOTAL COLLECTED', val: totalPaid, fmt: CURRENCY_FMT, bg: 'FFECFDF5', fg: 'FF15803D', brd: 'FF86EFAC' },
    { c1: 4, c2: 5, title: isTr ? 'AÇIK BAKİYE' : 'OPEN BALANCE', val: totalBal, fmt: CURRENCY_FMT, bg: 'FFFEF2F2', fg: 'FFDC2626', brd: 'FFFCA5A5' },
    { c1: 7, c2: 8, title: isTr ? 'TAHSİLAT ORANI' : 'COLLECTION RATE', val: collRate, fmt: '0.0%', bg: 'FFF0FDF4', fg: 'FF166534', brd: 'FF86EFAC' },
    { c1: 9, c2: 9, title: isTr ? 'TESLİMAT / FİŞ' : 'DELIVERED / ORDERS', val: `${delivs.length} / ${monthSales.length}`, fmt: null, bg: 'FFF8FAFC', fg: 'FF0F172A', brd: 'FFCBD5E1' },
    { c1: 10, c2: 11, title: isTr ? 'HEDEF GERÇEKLEŞME' : 'TARGET ACHIEVEMENT', val: targetPct, fmt: '0.0%', bg: 'FFF5F3FF', fg: 'FF5B21B6', brd: 'FFC4B5FD' }
  ];
  wsDash.getRow(4).height = 18;
  wsDash.getRow(5).height = 28;
  wsDash.getRow(6).height = 12;
  dashCards.forEach((cd) => {
    wsDash.mergeCells(4, cd.c1, 4, cd.c2);
    wsDash.mergeCells(5, cd.c1, 5, cd.c2);
    const tc = wsDash.getRow(4).getCell(cd.c1);
    const vc = wsDash.getRow(5).getCell(cd.c1);
    tc.value = cd.title;
    tc.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF475569' } };
    tc.alignment = { horizontal: 'center', vertical: 'middle' };
    vc.value = cd.val;
    if (cd.fmt) vc.numFmt = cd.fmt;
    vc.font = { name: 'Calibri', size: 13.5, bold: true, color: { argb: cd.fg } };
    vc.alignment = { horizontal: 'center', vertical: 'middle' };
    for (let r = 4; r <= 5; r++) {
      for (let c = cd.c1; c <= cd.c2; c++) {
        const cell = wsDash.getRow(r).getCell(c);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cd.bg } };
        borderAll(cell, cd.brd);
      }
    }
  });

  // Left Table (Cols 1-5): Payment Channel Breakdown
  const chMap = new Map();
  monthSales.forEach((s) => {
    const ch = String(s.payment_method || 'OTHER').trim().toUpperCase() || 'OTHER';
    const cur = chMap.get(ch) || { channel: ch, count: 0, paid: 0, total: 0 };
    cur.count += 1;
    cur.paid += Number(s.paid_amount) || 0;
    cur.total += Number(s.total_amount) || 0;
    chMap.set(ch, cur);
  });
  const chList = Array.from(chMap.values()).sort((a, b) => b.paid - a.paid);

  wsDash.mergeCells(7, 1, 7, 5);
  const chBanner = wsDash.getRow(7).getCell(1);
  chBanner.value = isTr ? 'ÖDEME KANALI / BANKA DAĞILIMI' : 'PAYMENT CHANNEL BREAKDOWN';
  chBanner.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
  chBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  chBanner.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

  wsDash.mergeCells(7, 7, 7, 11);
  const repBanner = wsDash.getRow(7).getCell(7);
  repBanner.value = isTr ? 'SATIŞ TEMSİLCİSİ PERFORMANSI' : 'SALES REPRESENTATIVE LEADERBOARD';
  repBanner.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
  repBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  repBanner.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsDash.getRow(7).height = 24;

  const h8 = wsDash.getRow(8);
  h8.height = 22;
  (isTr
    ? ['ÖDEME KANALI', 'ADET', 'TAHSİL EDİLEN (₦)', 'PAY %', 'SATIŞ TOPLAMI']
    : ['PAYMENT CHANNEL', 'ORDERS', 'COLLECTED (₦)', 'SHARE %', 'ORDER VALUE']
  ).forEach((t, i) => {
    const c = h8.getCell(1 + i);
    c.value = t;
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E3A8A' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    c.alignment = { horizontal: i === 0 ? 'left' : 'center', vertical: 'middle' };
    borderAll(c);
  });

  (isTr
    ? ['TEMSİLCİ', 'SATIŞ', 'CİRO (₦)', 'PAY %', 'DÖNÜŞÜM']
    : ['SALES REP', 'SALES', 'REVENUE (₦)', 'SHARE %', 'CONVERSION']
  ).forEach((t, i) => {
    const c = h8.getCell(7 + i);
    c.value = t;
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    c.alignment = { horizontal: i === 0 ? 'left' : 'center', vertical: 'middle' };
    borderAll(c);
  });

  const maxMidRows = Math.max(1, chList.length, repList.length);
  for (let i = 0; i < maxMidRows; i++) {
    const r = wsDash.getRow(9 + i);
    r.height = 21;
    const ch = chList[i];
    if (ch) {
      const vals = [ch.channel, ch.count, ch.paid, totalPaid > 0 ? ch.paid / totalPaid : 0, ch.total];
      vals.forEach((v, ci) => {
        const c = r.getCell(1 + ci);
        c.value = v;
        c.font = { name: 'Calibri', size: 10, bold: ci === 0 || ci === 2 };
        c.alignment = { horizontal: ci === 0 ? 'left' : ([1, 3].includes(ci) ? 'center' : 'right'), vertical: 'middle' };
        if (ci === 2 || ci === 4) c.numFmt = CURRENCY_FMT;
        if (ci === 3) c.numFmt = '0.0%';
        if (i % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        borderAll(c);
      });
    }
    const rp = repList[i];
    if (rp) {
      const conv = rp.attended > 0 ? rp.salesCount / rp.attended : 0;
      const share = storeTot > 0 ? rp.salesTotal / storeTot : 0;
      const vals = [rp.name, rp.salesCount, rp.salesTotal, share, conv];
      vals.forEach((v, ci) => {
        const c = r.getCell(7 + ci);
        c.value = v;
        c.font = { name: 'Calibri', size: 10, bold: ci === 0 || ci === 2 };
        c.alignment = { horizontal: ci === 0 ? 'left' : (ci === 2 ? 'right' : 'center'), vertical: 'middle' };
        if (ci === 2) c.numFmt = CURRENCY_FMT;
        if (ci === 3 || ci === 4) c.numFmt = '0.0%';
        if (i % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        borderAll(c);
      });
    }
  }

  // Totals for Payment Channel & Sales Rep tables
  const midTotRow = wsDash.getRow(9 + maxMidRows);
  midTotRow.height = 23;
  if (chList.length > 0) {
    const chEnd = 9 + chList.length - 1;
    midTotRow.getCell(1).value = isTr ? 'TOPLAM' : 'TOTAL';
    midTotRow.getCell(2).value = { formula: `SUM(B9:B${chEnd})`, result: monthSales.length };
    midTotRow.getCell(3).value = { formula: `SUM(C9:C${chEnd})`, result: totalPaid };
    midTotRow.getCell(4).value = totalPaid > 0 ? 1 : 0;
    midTotRow.getCell(5).value = { formula: `SUM(E9:E${chEnd})`, result: totalSales };
    midTotRow.getCell(3).numFmt = CURRENCY_FMT;
    midTotRow.getCell(4).numFmt = '0.0%';
    midTotRow.getCell(5).numFmt = CURRENCY_FMT;
    for (let c = 1; c <= 5; c++) {
      const cell = midTotRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: c === 3 ? 'FF15803D' : 'FF0F172A' } };
      cell.alignment = { horizontal: c === 1 ? 'left' : ([2, 4].includes(c) ? 'center' : 'right'), vertical: 'middle' };
      borderAll(cell, 'FF1E3A8A');
    }
  }
  if (repList.length > 0) {
    const rpEnd = 9 + repList.length - 1;
    midTotRow.getCell(7).value = isTr ? 'TOPLAM' : 'TOTAL';
    midTotRow.getCell(8).value = { formula: `SUM(H9:H${rpEnd})`, result: totalSalesCnt };
    midTotRow.getCell(9).value = { formula: `SUM(I9:I${rpEnd})`, result: storeTot };
    midTotRow.getCell(10).value = storeTot > 0 ? 1 : 0;
    midTotRow.getCell(11).value = totalAtt > 0 ? totalSalesCnt / totalAtt : 0;
    midTotRow.getCell(9).numFmt = CURRENCY_FMT;
    midTotRow.getCell(10).numFmt = '0.0%';
    midTotRow.getCell(11).numFmt = '0.0%';
    for (let c = 7; c <= 11; c++) {
      const cell = midTotRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: c === 9 ? 'FF1E3A8A' : 'FF0F172A' } };
      cell.alignment = { horizontal: c === 7 ? 'left' : (c === 9 ? 'right' : 'center'), vertical: 'middle' };
      borderAll(cell, 'FF0F172A');
    }
  }

  // Bottom Section: Product Category Summary (Left) & Operations/CRM Snapshot (Right)
  const botStart = 11 + maxMidRows;
  wsDash.getRow(botStart - 1).height = 12;
  wsDash.mergeCells(botStart, 1, botStart, 5);
  const catBanner = wsDash.getRow(botStart).getCell(1);
  catBanner.value = isTr ? 'ÜRÜN KATEGORİSİ SATIŞ ÖZETİ' : 'PRODUCT CATEGORY MIX';
  catBanner.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
  catBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
  catBanner.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

  wsDash.mergeCells(botStart, 7, botStart, 11);
  const opsBanner = wsDash.getRow(botStart).getCell(7);
  opsBanner.value = isTr ? 'OPERASYON & CRM ÖZETİ' : 'OPERATIONS & CRM SNAPSHOT';
  opsBanner.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
  opsBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0369A1' } };
  opsBanner.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsDash.getRow(botStart).height = 24;

  const totalCatUnits = catLists.reduce((a, l) => a + l.reduce((x, y) => x + y[1], 0), 0);
  const opsRows = [
    [isTr ? 'Teslim Bekleyen / Açık Bakiye Fişi' : 'Open Delivery & Balance Orders', carryOver.length, null],
    [isTr ? 'Toplam Açık Bakiye Tutarı' : 'Total Open Balance Amount', openBalSum, CURRENCY_FMT],
    [isTr ? 'Dönem İçi Teslimatlar' : 'Deliveries Completed in Period', delivs.length, null],
    [isTr ? 'Teklifler (Quotes & Offers)' : 'Quotes & Offers in Period', offers.length, null],
    [isTr ? 'Müşteri Şikayetleri' : 'Customer Complaints Logged', comps.length, null],
    [isTr ? 'Günlük Müşteri Takip (Walk-in)' : 'Walk-in Follow-up Visits', walkins.length, null]
  ];
  const maxBot = Math.max(categories.length, opsRows.length);
  for (let i = 0; i < maxBot; i++) {
    const r = wsDash.getRow(botStart + 1 + i);
    r.height = 21;
    if (i < categories.length) {
      const catQty = catLists[i].reduce((a, b) => a + b[1], 0);
      const share = totalCatUnits > 0 ? catQty / totalCatUnits : 0;
      wsDash.mergeCells(botStart + 1 + i, 1, botStart + 1 + i, 2);
      const cName = r.getCell(1);
      const cQty = r.getCell(3);
      const cShr = r.getCell(4);
      const cBar = r.getCell(5);
      cName.value = categories[i];
      cQty.value = catQty;
      cShr.value = share;
      cShr.numFmt = '0.0%';
      const blocks = Math.max(0, Math.min(8, Math.round(share * 8)));
      cBar.value = `${'█'.repeat(blocks)}${'░'.repeat(8 - blocks)}`;
      cName.font = { name: 'Calibri', size: 10, bold: true };
      cQty.font = { name: 'Calibri', size: 10, bold: true };
      cShr.font = { name: 'Calibri', size: 10 };
      cBar.font = { name: 'Consolas', size: 9.5, color: { argb: 'FF4F46E5' } };
      cName.alignment = { horizontal: 'left', vertical: 'middle' };
      cQty.alignment = { horizontal: 'center', vertical: 'middle' };
      cShr.alignment = { horizontal: 'center', vertical: 'middle' };
      cBar.alignment = { horizontal: 'left', vertical: 'middle' };
      for (let col = 1; col <= 5; col++) {
        if (i % 2 === 1) r.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        borderAll(r.getCell(col));
      }
    }
    if (i < opsRows.length) {
      wsDash.mergeCells(botStart + 1 + i, 7, botStart + 1 + i, 9);
      wsDash.mergeCells(botStart + 1 + i, 10, botStart + 1 + i, 11);
      const oLbl = r.getCell(7);
      const oVal = r.getCell(10);
      oLbl.value = opsRows[i][0];
      oVal.value = opsRows[i][1];
      if (opsRows[i][2]) oVal.numFmt = opsRows[i][2];
      oLbl.font = { name: 'Calibri', size: 10 };
      oVal.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: i === 1 ? 'FFDC2626' : 'FF0F172A' } };
      oLbl.alignment = { horizontal: 'left', vertical: 'middle' };
      oVal.alignment = { horizontal: 'right', vertical: 'middle' };
      for (let col = 7; col <= 11; col++) {
        if (i % 2 === 1) r.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        borderAll(r.getCell(col));
      }
    }
  }
  setupPrintLayout(wsDash, 2);

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

module.exports = { generateMonthlyReportWorkbook };

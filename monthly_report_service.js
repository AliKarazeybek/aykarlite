const ExcelJS = require('exceljs');

function borderAll(cell) {
  cell.border = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
  };
}

function styleHeaderRow(row, bgArgb = 'FF1E3A8A', fgArgb = 'FFFFFFFF', height = 26) {
  row.height = height;
  row.eachCell(cell => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: fgArgb } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    borderAll(cell);
  });
}

function styleDataRow(row, idx, colAligns = {}) {
  let maxLines = 1;
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    const val = cell.value == null ? '' : String(cell.value);
    const lines = Math.max(1, Math.ceil(val.length / 42));
    if (lines > maxLines) maxLines = lines;
    if (!cell.font || !cell.font.name) {
      cell.font = { name: 'Calibri', size: 10 };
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
  const monthPattern = `%.${mo}.${yr}`;

  const monthsTR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mIdx = Math.max(0, (parseInt(mo, 10) || 1) - 1);
  const monthLabel = hasRange
    ? `${startDateStr} - ${endDateStr}`
    : `${isTr ? monthsTR[mIdx] : monthsEN[mIdx]}-${yr}`;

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

  // =========================================================================
  // 1. MONTHLY
  // =========================================================================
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

  const wsMonthly = wb.addWorksheet(isTr ? 'AYLIK SATISLAR' : 'MONTHLY SALES', { views: [{ state: 'frozen', ySplit: 3 }] });
  wsMonthly.columns = [
    { width: 7 }, { width: 13 }, { width: 13 }, { width: 28 }, { width: 17 },
    { width: 19 }, { width: 19 }, { width: 19 }, { width: 24 }, { width: 18 }
  ];
  const r1 = wsMonthly.getRow(1);
  r1.height = 26;
  r1.getCell(1).value = `${storeName.toUpperCase()} — ${monthLabel}`;
  wsMonthly.mergeCells('A1:D1');
  r1.getCell(1).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF1E3A8A' } };
  r1.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };

  r1.getCell(5).value = isTr ? 'TOPLAM:' : 'TOTAL:';
  r1.getCell(5).font = { name: 'Calibri', size: 11, bold: true };
  r1.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
  r1.getCell(6).value = totalSales; r1.getCell(6).numFmt = '"₦"#,##0.00'; r1.getCell(6).font = { name: 'Calibri', size: 11, bold: true };
  r1.getCell(7).value = totalPaid; r1.getCell(7).numFmt = '"₦"#,##0.00'; r1.getCell(7).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF16A34A' } };
  r1.getCell(8).value = totalBal; r1.getCell(8).numFmt = '"₦"#,##0.00'; r1.getCell(8).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFDC2626' } };
  r1.getCell(9).value = targetDiff; r1.getCell(9).numFmt = '"₦"#,##0.00'; r1.getCell(9).font = { name: 'Calibri', size: 11, bold: true, color: { argb: targetDiff >= 0 ? 'FF16A34A' : 'FFDC2626' } };
  r1.getCell(10).value = targetPct; r1.getCell(10).numFmt = '0.00%'; r1.getCell(10).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E3A8A' } };

  const mr3 = wsMonthly.getRow(3);
  (isTr
    ? ['SIRA', 'FİŞ NO', 'TARİH', 'MÜŞTERİ ADI', 'TELEFON', 'TOPLAM TUTAR', 'ÖDENEN', 'BAKİYE', 'ÜRÜN DURUMU', 'SATIŞ PERSONELİ']
    : ['S/N', 'RECEIPT NO', 'DATE', 'CUSTOMER NAME', 'PHONE NUMBER', 'TOTAL AMOUNT', 'PAID', 'BALANCE', 'ORDER STATUS', 'SALES REP.']
  ).forEach((h, i) => { mr3.getCell(i + 1).value = h; });
  styleHeaderRow(mr3);

  monthSales.forEach((s, idx) => {
    const row = wsMonthly.addRow([
      idx + 1, s.receipt_no, s.date, s.customer_name, s.phone,
      Number(s.total_amount) || 0, Number(s.paid_amount) || 0, Number(s.balance) || 0,
      s.status, s.sales_staff
    ]);
    row.getCell(6).numFmt = '"₦"#,##0.00';
    row.getCell(7).numFmt = '"₦"#,##0.00';
    row.getCell(8).numFmt = '"₦"#,##0.00';
    styleDataRow(row, idx, { 1: 'center', 2: 'center', 3: 'center', 5: 'center', 6: 'right', 7: 'right', 8: 'right', 9: 'center', 10: 'center' });
  });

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

  const wsDb = wb.addWorksheet(isTr ? 'TESLIMAT VE BAKIYE' : 'DELIVERY & BALANCE', { views: [{ state: 'frozen', ySplit: 1 }] });
  wsDb.columns = [
    { width: 6 }, { width: 12 }, { width: 12 }, { width: 24 }, { width: 15 },
    { width: 36 }, { width: 16 }, { width: 16 }, { width: 16 }, { width: 18 },
    { width: 14 }, { width: 14 }, { width: 14 }, { width: 15 }, { width: 15 },
    { width: 15 }, { width: 15 }, { width: 15 }, { width: 46 }, { width: 30 }
  ];
  const dbr1 = wsDb.getRow(1);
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
  ).forEach((h, i) => { dbr1.getCell(i + 1).value = h; });
  styleHeaderRow(dbr1);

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
    const desc = fList.filter(x => x.note).map(x => `${x.sent_date} ${x.note}`).join(' | ');
    const cleanItems = String(s.items || '').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();

    const row = wsDb.addRow([
      idx + 1, s.receipt_no, s.date, s.customer_name, s.phone, cleanItems,
      Number(s.total_amount) || 0, Number(s.paid_amount) || 0, Number(s.balance) || 0,
      s.status, s.sales_staff, delivDate, dayBal,
      lastDate('DELIVERY'), lastDate('BALANCE'), lastDate('STORAGE'), lastDate('CANCEL'), lastDate('PROMO'),
      desc, s.agreement_note || ''
    ]);
    row.getCell(7).numFmt = '"₦"#,##0.00';
    row.getCell(8).numFmt = '"₦"#,##0.00';
    row.getCell(9).numFmt = '"₦"#,##0.00';
    styleDataRow(row, idx, { 1: 'center', 2: 'center', 3: 'center', 5: 'center', 7: 'right', 8: 'right', 9: 'right', 10: 'center', 11: 'center', 12: 'center', 13: 'center', 14: 'center', 15: 'center', 16: 'center', 17: 'center', 18: 'center' });
  });

  // =========================================================================
  // 3. DELIVERY
  // =========================================================================
  const salesRepByReceipt = new Map();
  allActiveSales.forEach(s => {
    const rk = String(s.receipt_no || '').trim().toUpperCase();
    if (rk && s.sales_staff) salesRepByReceipt.set(rk, String(s.sales_staff).trim());
  });
  const delivs = db.prepare(`SELECT * FROM deliveries ORDER BY id ASC`).all().filter(d => inPeriod(d.delivery_date));
  const wsDel = wb.addWorksheet(isTr ? 'TESLIMATLAR' : 'DELIVERIES', { views: [{ state: 'frozen', ySplit: 2 }] });
  wsDel.columns = [
    { width: 15 }, { width: 14 }, { width: 42 }, { width: 16 },
    { width: 16 }, { width: 14 }, { width: 14 }, { width: 28 }, { width: 28 }
  ];
  wsDel.mergeCells('A1:I1');
  wsDel.getRow(1).height = 24;
  wsDel.getRow(1).getCell(1).value = isTr
    ? `${storeName.toUpperCase()} — TESLİM EDİLEN ÜRÜNLER (${monthLabel})`
    : `${storeName.toUpperCase()} — DELIVERED ITEMS (${monthLabel})`;
  wsDel.getRow(1).getCell(1).font = { bold: true, size: 12, color: { argb: 'FF1E3A8A' } };
  const dr2 = wsDel.getRow(2);
  (isTr
    ? ['FİŞ NO', 'TESLİM TARİHİ', 'TESLİM EDİLEN ÜRÜNLER', 'FOTOĞRAF YÜKLENDİ', 'TESLİMAT EKİBİ', 'SORUMLU', 'SATIŞ TEMSİLCİSİ', 'AÇIKLAMA', 'MÜŞTERİ GERİ BİLDİRİMİ']
    : ['RECEIPT NUMBER', 'DELIVERY DATE', 'ITEMS DELIVERED', 'PICTURE UPLOAD', 'DELIVERY TEAM', 'IN-CHARGE', 'SALES REP.', 'EXPLANATION', 'CUSTOMER FEEDBACK']
  ).forEach((h, i) => { dr2.getCell(i + 1).value = h; });
  styleHeaderRow(dr2);

  delivs.forEach((d, idx) => {
    const rawPic = String(d.picture_uploaded ?? '').trim().toUpperCase();
    const isPicNo = rawPic === '0' || rawPic === 'FALSE' || rawPic === 'NO' || rawPic === 'HAYIR' || rawPic === 'YOK';
    const picLabel = isPicNo ? (isTr ? 'HAYIR' : 'NO') : (isTr ? 'EVET' : 'YES');
    const rk = String(d.receipt_no || '').trim().toUpperCase();
    const rawRep = String(d.sales_staff || '').trim();
    const resolvedRep = (!rawRep || rawRep.toLowerCase() === 'store staff')
      ? (salesRepByReceipt.get(rk) || d.in_charge || '')
      : rawRep;
    // DB columns: team, in_charge, sales_staff, feedback (no driver_team/notes/customer_feedback)
    const feedbackNote = String(d.feedback || '').trim();
    const row = wsDel.addRow([
      d.receipt_no, d.delivery_date || '', d.items || '', picLabel,
      d.team || '', d.in_charge || '', resolvedRep, feedbackNote, feedbackNote
    ]);
    styleDataRow(row, idx, { 1: 'center', 2: 'center', 4: 'center', 5: 'center', 6: 'center', 7: 'center' });
  });

  // =========================================================================
  // 4. PERSONEL DEGERLENDIRME (Side-by-side layout matching Google Sheet + Manager Notes)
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

  const wsStaff = wb.addWorksheet(isTr ? 'PERSONEL DEGERLENDIRME' : 'STAFF EVALUATION', { views: [{ state: 'frozen', ySplit: 2 }] });
  wsStaff.getRow(1).height = 24;
  wsStaff.getRow(1).getCell(1).value = `${storeName.toUpperCase()} — ${monthLabel}`;
  wsStaff.getRow(1).getCell(1).font = { bold: true, size: 12, color: { argb: 'FF1E3A8A' } };

  // Left block: Receipt-by-rep matrix
  const peHeaders = [isTr ? 'SIRA' : 'S/N', isTr ? 'FİŞ NO' : 'RECEIPT NUMBER', isTr ? 'TARİH' : 'DATE', ...repList.map(r => r.name)];
  const sr2 = wsStaff.getRow(2);
  peHeaders.forEach((h, i) => { sr2.getCell(i + 1).value = h; });
  styleHeaderRow(sr2);

  monthSales.forEach((s, idx) => {
    const repName = String(s.sales_staff || '').trim().toUpperCase();
    const r = wsStaff.getRow(3 + idx);
    const vals = [idx + 1, s.receipt_no, s.date, ...repList.map(rep => rep.name === repName ? (parseFloat(s.total_amount) || 0) : '')];
    vals.forEach((v, ci) => {
      const cell = r.getCell(ci + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10 };
      cell.alignment = { horizontal: ci >= 3 ? 'right' : 'center', vertical: 'middle' };
      if (ci >= 3 && v !== '') cell.numFmt = '"₦"#,##0.00';
      if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      borderAll(cell);
    });
    r.height = 20;
  });

  // Right block (Side-by-side starting after 1 spacer column!)
  const kpiColStart = 5 + repList.length;
  const totalSalesCnt = repList.reduce((a, b) => a + b.salesCount, 0);
  const totalAtt = repList.reduce((a, b) => a + b.attended, 0);
  const storeTot = repList.reduce((a, b) => a + b.salesTotal, 0);

  const kpiHdr = wsStaff.getRow(2);
  [isTr ? 'KPI / METRİK' : 'KPI / METRIC', ...repList.map(r => r.name), isTr ? 'TOPLAM' : 'TOTAL'].forEach((h, i) => {
    const cell = kpiHdr.getCell(kpiColStart + i);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    borderAll(cell);
  });

  const kpiMatrix = [
    [isTr ? 'TOPLAM SATIŞ ADEDİ' : 'TOTAL SALES COUNT', ...repList.map(r => r.salesCount), totalSalesCnt],
    [isTr ? 'İLGİLENİLEN MÜŞTERİ SAYISI' : 'ATTENDED CUSTOMERS', ...repList.map(r => r.attended), totalAtt],
    [isTr ? 'MÜŞTERİ İLGİLENME PAYI (%)' : 'CUSTOMER SHARE (%)', ...repList.map(r => totalAtt > 0 ? r.attended / totalAtt : 0), totalAtt > 0 ? 1 : 0],
    [isTr ? 'SATIŞTA MAĞAZA PAYI (%)' : 'STORE SALES SHARE (%)', ...repList.map(r => totalSalesCnt > 0 ? r.salesCount / totalSalesCnt : 0), totalSalesCnt > 0 ? 1 : 0],
    [isTr ? 'PERSONEL DÖNÜŞÜM ORANI (%)' : 'PERSONAL CONVERSION (%)', ...repList.map(r => r.attended > 0 ? r.salesCount / r.attended : 0), totalAtt > 0 ? totalSalesCnt / totalAtt : 0],
    [isTr ? 'GERÇEKLEŞEN SATIŞ TUTARI' : 'ACTUAL SALES AMOUNT', ...repList.map(r => r.salesTotal), storeTot],
    [isTr ? 'GERÇEKLEŞEN CİRO PAYI (%)' : 'ACTUAL REVENUE SHARE (%)', ...repList.map(r => storeTot > 0 ? r.salesTotal / storeTot : 0), storeTot > 0 ? 1 : 0],
    [isTr ? 'OLMASI GEREKEN (MÜŞTERİ PAYINA GÖRE)' : 'EXPECTED AMOUNT (BY CUSTOMER SHARE)', ...repList.map(r => totalAtt > 0 ? storeTot * (r.attended / totalAtt) : 0), storeTot],
    [isTr ? 'KAR / ZARAR FARKI' : 'VARIANCE (PROFIT / LOSS)', ...repList.map(r => { const exp = totalAtt > 0 ? storeTot * (r.attended / totalAtt) : 0; return r.salesTotal - exp; }), 0],
    [isTr ? 'KAR / ZARAR FARKI (%)' : 'VARIANCE (%)', ...repList.map(r => { const exp = totalAtt > 0 ? storeTot * (r.attended / totalAtt) : 0; return exp > 0 ? (r.salesTotal - exp) / exp : 0; }), '']
  ];
  kpiMatrix.forEach((line, li) => {
    const r = wsStaff.getRow(3 + li);
    line.forEach((v, ci) => {
      const cell = r.getCell(kpiColStart + ci);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10, bold: ci === 0 || ci === line.length - 1 || [5, 8, 9].includes(li) };
      cell.alignment = { horizontal: ci === 0 ? 'left' : 'right', vertical: 'middle' };
      if (ci > 0 && v !== '') {
        if ([2, 3, 4, 6, 9].includes(li)) cell.numFmt = '0.00%';
        if ([5, 7, 8].includes(li)) cell.numFmt = '"₦"#,##0.00';
        if ([8, 9].includes(li) && typeof v === 'number') {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: v >= 0 ? 'FF16A34A' : 'FFDC2626' } };
        }
      }
      if (li % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      borderAll(cell);
    });
  });

  // Manager Evaluation Notes right below the KPI block
  const noteStartRow = 15;
  const noteTitleCell = wsStaff.getRow(noteStartRow).getCell(kpiColStart);
  wsStaff.mergeCells(noteStartRow, kpiColStart, noteStartRow, kpiColStart + repList.length + 1);
  noteTitleCell.value = isTr ? 'YÖNETİCİ DEĞERLENDİRME NOTLARI (STAFF & KPI)' : 'MANAGER EVALUATION NOTES (FROM STAFF & KPI)';
  noteTitleCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  noteTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
  noteTitleCell.alignment = { horizontal: 'left', vertical: 'middle' };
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
  wsStaff.getColumn(kpiColStart).width = 36;
  for (let c = kpiColStart + 1; c <= kpiColStart + repList.length + 1; c++) wsStaff.getColumn(c).width = 17;

  // =========================================================================
  // 5. PRODUCT EVALUATION (Side-by-Side Category Matrix matching Google Sheet)
  // =========================================================================
  const categories = ['SOFA SETS', 'DINING', 'BED SET', 'TV STAND', 'COFFEE & STOOL', 'OTHER / GIFT'];
  const catMaps = new Map(categories.map(c => [c, new Map()]));
  monthSales.forEach(s => {
    String(s.items || '').split(/[,\n]+/).map(p => p.trim()).filter(Boolean).forEach(part => {
      let clean = part.replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
      let qty = 1;
      const m = clean.match(/\((\d+)\s*(?:PCS?\.?|ADET|UNITS?|SET)?\)/i);
      if (m) { qty = parseInt(m[1], 10) || 1; clean = clean.replace(m[0], '').trim(); }
      if (!clean) return;
      const key = clean.toUpperCase();
      const cat = categorizeProduct(key);
      const mp = catMaps.get(cat);
      mp.set(key, (mp.get(key) || 0) + qty);
    });
  });

  const catLists = categories.map(c => Array.from(catMaps.get(c).entries()).sort((a, b) => b[1] - a[1]));
  const maxCatRows = Math.max(1, ...catLists.map(l => l.length));

  const wsProd = wb.addWorksheet(isTr ? 'URUN DEGERLENDIRME' : 'PRODUCT EVALUATION', { views: [{ state: 'frozen', ySplit: 2 }] });
  wsProd.mergeCells(1, 1, 1, categories.length * 2);
  wsProd.getRow(1).height = 26;
  wsProd.getRow(1).getCell(1).value = isTr
    ? `${storeName.toUpperCase()} — ÜRÜN DEĞERLENDİRME (${monthLabel})`
    : `${storeName.toUpperCase()} — PRODUCT EVALUATION (${monthLabel})`;
  wsProd.getRow(1).getCell(1).font = { bold: true, size: 12, color: { argb: 'FF1E3A8A' } };
  wsProd.getRow(1).getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

  const prH = wsProd.getRow(2);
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
      borderAll(c);
    });
  });

  for (let ri = 0; ri < maxCatRows; ri++) {
    const r = wsProd.getRow(3 + ri);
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
  const prodTotRow = wsProd.getRow(3 + maxCatRows);
  prodTotRow.height = 22;
  categories.forEach((cat, ci) => {
    const colIdx = ci * 2 + 1;
    const sumQty = catLists[ci].reduce((a, b) => a + b[1], 0);
    const c1 = prodTotRow.getCell(colIdx);
    const c2 = prodTotRow.getCell(colIdx + 1);
    c1.value = 'TOTAL';
    c2.value = sumQty;
    [c1, c2].forEach(c => {
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E3A8A' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      c.alignment = { horizontal: c === c2 ? 'center' : 'right', vertical: 'middle' };
      borderAll(c);
    });
  });

  // =========================================================================
  // 6. OFFER_POTENTIAL CUSTOMER (matches offers table: baffi_price, customer_price, call_date)
  // =========================================================================
  const translateOfferStatus = (raw) => {
    const u = String(raw || '').trim().toUpperCase();
    if (u === 'SATILDI' || u === 'SOLD') return isTr ? 'SATILDI' : 'SOLD';
    if (u === 'IPTAL' || u === 'İPTAL' || u === 'CANCELLED' || u === 'CANCELED' || u === 'LOST' || u === 'KAYBEDİLDİ') return isTr ? 'İPTAL' : 'CANCELLED';
    if (!u || u === 'OFFER' || u === 'TEKLİF' || u === 'TEKLIF' || u === 'PENDING' || u === 'BEKLİYOR') return isTr ? 'TEKLİF' : 'OFFER';
    return String(raw).trim();
  };
  const offers = db.prepare(`
    SELECT * FROM offers
    ORDER BY CASE WHEN UPPER(COALESCE(status,'')) IN ('SATILDI','SOLD') THEN 1 ELSE 0 END ASC, id DESC
  `).all().filter(o => inPeriod(o.date));
  const wsOff = wb.addWorksheet(isTr ? 'TEKLIFLER' : 'QUOTES & OFFERS', { views: [{ state: 'frozen', ySplit: 1 }] });
  wsOff.columns = [
    { width: 13 }, { width: 12 }, { width: 24 }, { width: 15 }, { width: 14 },
    { width: 16 }, { width: 42 }, { width: 17 }, { width: 17 }, { width: 14 }, { width: 28 }
  ];
  const offH = wsOff.getRow(1);
  (isTr
    ? ['TEKLİF NO', 'TARİH', 'MÜŞTERİ ADI', 'TELEFON', 'PERSONEL', 'DURUM', 'ÜRÜNLER', 'MAĞAZA FİYATI', 'MÜŞTERİ TEKLİFİ', 'ARAMA TARİHİ', 'NOTLAR']
    : ['OFFER NUMBER', 'DATE', 'CUSTOMER NAME', 'PHONE', 'STAFF', 'STATUS', 'ITEMS', 'STORE PRICE', 'CUSTOMER PRICE', 'CALL DATE', 'NOTES']
  ).forEach((h, i) => { offH.getCell(i + 1).value = h; });
  styleHeaderRow(offH);
  offers.forEach((o, idx) => {
    const storeP = Number(o.baffi_price) || 0;
    const custP = Number(o.customer_price) || 0;
    const r = wsOff.addRow([
      o.offer_no || '', o.date || '', o.customer_name || '', o.phone || '', o.sales_staff || '',
      translateOfferStatus(o.status), o.items || '', storeP, custP,
      o.call_date || '', o.notes || ''
    ]);
    r.getCell(8).numFmt = '"₦"#,##0.00';
    r.getCell(9).numFmt = '"₦"#,##0.00';
    styleDataRow(r, idx, { 1: 'center', 2: 'center', 4: 'center', 5: 'center', 6: 'center', 8: 'right', 9: 'right', 10: 'center' });
  });

  // =========================================================================
  // 7. CUSTOMER COMPLAINTS (matches complaints table columns)
  // =========================================================================
  const dateFromCreatedAt = (createdAt) => {
    const m = String(createdAt || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
  };
  const comps = db.prepare(`SELECT * FROM complaints ORDER BY id DESC`).all()
    .filter(c => inPeriod(c.purchase_date || c.resolved_date || dateFromCreatedAt(c.created_at)));
  const wsComp = wb.addWorksheet(isTr ? 'MUSTERI SIKAYETLERI' : 'CUSTOMER COMPLAINTS', { views: [{ state: 'frozen', ySplit: 1 }] });
  wsComp.columns = [
    { width: 24 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 28 },
    { width: 36 }, { width: 14 }, { width: 28 }, { width: 18 }, { width: 14 }
  ];
  const ch = wsComp.getRow(1);
  (isTr
    ? ['MÜŞTERİ ADI', 'TELEFON', 'SATIŞ TARİHİ', 'FİŞ NO', 'ÜRÜN', 'ŞİKAYET', 'DURUM', 'AÇIKLAMA', 'ÇÖZÜM NOTU', 'ÇÖZÜM TARİHİ']
    : ['CUSTOMER NAME', 'PHONE', 'PURCHASE DATE', 'RECEIPT NUMBER', 'ITEM', 'COMPLAINT', 'STATUS', 'DESCRIPTION', 'RESOLUTION NOTE', 'RESOLVED DATE']
  ).forEach((h, i) => { ch.getCell(i + 1).value = h; });
  styleHeaderRow(ch);
  comps.forEach((c, idx) => {
    const r = wsComp.addRow([
      c.customer_name || '',
      c.phone || '',
      c.purchase_date || '',
      c.receipt_no || '',
      c.item_name || '',
      c.complaint || '',
      c.status || '',
      c.description || '',
      c.resolution_note || '',
      c.resolved_date || ''
    ]);
    styleDataRow(r, idx, { 2: 'center', 3: 'center', 4: 'center', 7: 'center', 10: 'center' });
  });

  // =========================================================================
  // 8. PR
  // =========================================================================
  const prs = db.prepare(`SELECT * FROM pr_logs ORDER BY id ASC`).all()
    .filter(p => inPeriod(p.calling_date || p.whatsapp_date || dateFromCreatedAt(p.created_at)));
  const wsPr = wb.addWorksheet('PR', { views: [{ state: 'frozen', ySplit: 1 }] });
  wsPr.columns = [
    { width: 6 }, { width: 24 }, { width: 16 }, { width: 13 }, { width: 15 },
    { width: 14 }, { width: 18 }, { width: 46 }, { width: 28 }
  ];
  const prRow = wsPr.getRow(1);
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

  // =========================================================================
  // 9. END-OF-MONTH PERFORMANCE SUMMARY (Executive Summary + Visual Performance Bars)
  // =========================================================================
  const wsEnd = wb.addWorksheet(isTr ? 'AY SONU PERFORMANS' : 'END OF MONTH SUMMARY', { views: [{ state: 'frozen', ySplit: 2 }] });
  wsEnd.columns = [
    { width: 8 }, { width: 18 }, { width: 13 }, { width: 15 }, { width: 14 },
    { width: 20 }, { width: 15 }, { width: 20 }, { width: 20 }, { width: 24 }
  ];
  wsEnd.mergeCells('A1:J1');
  const endBanner = wsEnd.getRow(1);
  endBanner.height = 28;
  endBanner.getCell(1).value = isTr
    ? `${storeName.toUpperCase()} — AY SONU PERFORMANS ÖZETİ (${monthLabel})`
    : `${storeName.toUpperCase()} — END-OF-MONTH PERFORMANCE SUMMARY (${monthLabel})`;
  endBanner.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  endBanner.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  endBanner.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

  const eh = wsEnd.getRow(2);
  (isTr
    ? ['SIRA', 'SATIŞ PERSONELİ', 'SATIŞ ADEDİ', 'MÜŞTERİ', 'DÖNÜŞÜM', 'GERÇEKLEŞEN (₦)', 'CİRO PAYI', 'BEKLENEN (₦)', 'FARK (₦)', 'PERFORMANS ÇUBUĞU']
    : ['RANK', 'SALES STAFF', 'SALES CNT', 'ATTENDED', 'CONVERSION', 'ACTUAL SALES (₦)', 'REVENUE SHARE', 'EXPECTED (₦)', 'PROFIT / LOSS (₦)', 'PERFORMANCE BAR']
  ).forEach((h, i) => { eh.getCell(i + 1).value = h; });
  styleHeaderRow(eh, 'FF1E3A8A');

  repList.forEach((r, idx) => {
    const conv = r.attended > 0 ? r.salesCount / r.attended : 0;
    const share = storeTot > 0 ? r.salesTotal / storeTot : 0;
    const exp = totalAtt > 0 ? storeTot * (r.attended / totalAtt) : 0;
    const diff = r.salesTotal - exp;
    const blocks = Math.max(0, Math.min(12, Math.round(share * 12)));
    const bar = `${'█'.repeat(blocks)}${'░'.repeat(12 - blocks)} ${Math.round(share * 100)}%`;

    const row = wsEnd.addRow([
      idx + 1, r.name, r.salesCount, r.attended, conv,
      r.salesTotal, share, Math.round(exp), Math.round(diff), bar
    ]);
    row.getCell(5).numFmt = '0.0%';
    row.getCell(6).numFmt = '"₦"#,##0.00';
    row.getCell(7).numFmt = '0.0%';
    row.getCell(8).numFmt = '"₦"#,##0.00';
    row.getCell(9).numFmt = '"₦"#,##0.00';
    styleDataRow(row, idx, { 1: 'center', 2: 'left', 3: 'center', 4: 'center', 5: 'center', 6: 'right', 7: 'center', 8: 'right', 9: 'right', 10: 'left' });
    row.getCell(9).font = { name: 'Calibri', size: 10, bold: true, color: { argb: diff >= 0 ? 'FF16A34A' : 'FFDC2626' } };
    row.getCell(10).font = { name: 'Consolas', size: 10, bold: true, color: { argb: 'FF2563EB' } };
  });

  const totRow = wsEnd.addRow([
    '', 'STORE TOTAL', totalSalesCnt, totalAtt, totalAtt > 0 ? totalSalesCnt / totalAtt : 0,
    storeTot, storeTot > 0 ? 1 : 0, storeTot, 0,
    monthlyTarget > 0 ? `TARGET: ₦${Math.round(monthlyTarget / 1000000)}M (${Math.round((storeTot / monthlyTarget) * 100)}%)` : 'TARGET: ₦0'
  ]);
  totRow.height = 24;
  totRow.getCell(5).numFmt = '0.0%';
  totRow.getCell(6).numFmt = '"₦"#,##0.00';
  totRow.getCell(7).numFmt = '0.0%';
  totRow.getCell(8).numFmt = '"₦"#,##0.00';
  totRow.getCell(9).numFmt = '"₦"#,##0.00';
  totRow.eachCell((cell, ci) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: ci === 6 ? 'FF16A34A' : 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: [3, 4, 5, 7].includes(ci) ? 'center' : ([6, 8, 9].includes(ci) ? 'right' : 'left'), vertical: 'middle' };
    borderAll(cell);
  });

  // =========================================================================
  // 10. DAILY FOLLOW-UP (Walk-ins for the selected period)
  // =========================================================================
  const walkins = db.prepare(`SELECT * FROM customer_followups ORDER BY id ASC`).all().filter(w => inPeriod(w.date));
  const wsCf = wb.addWorksheet('DAILY FOLLOW-UP', { views: [{ state: 'frozen', ySplit: 1 }] });
  wsCf.columns = [
    { width: 6 }, { width: 12 }, { width: 22 }, { width: 15 }, { width: 12 },
    { width: 22 }, { width: 26 }, { width: 32 }, { width: 30 }, { width: 16 }, { width: 16 }
  ];
  const cfH = wsCf.getRow(1);
  ['#', 'DATE', 'CUSTOMER (NAME)', 'SALES STAFF', 'SALES STATUS', 'SOLD REASON', 'NOT SOLD REASON', 'EXPLANATION', 'PRODUCTS', 'BAFFI PRICE', 'CUSTOMER PRICE']
    .forEach((h, i) => { cfH.getCell(i + 1).value = h; });
  styleHeaderRow(cfH);
  walkins.forEach((w, idx) => {
    const r = wsCf.addRow([
      idx + 1, w.date, w.customer_name, w.sales_staff, w.sales_status,
      w.sold_reason, w.not_sold_reason, w.explanation, w.products,
      Number(w.baffi_price) || 0, Number(w.customer_price) || 0
    ]);
    r.getCell(10).numFmt = '"₦"#,##0.00';
    r.getCell(11).numFmt = '"₦"#,##0.00';
    styleDataRow(r, idx, { 1: 'center', 2: 'center', 4: 'center', 5: 'center', 10: 'right', 11: 'right' });
    const isSold = String(w.sales_status || '').toUpperCase() === 'SOLD';
    r.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isSold ? 'FF16A34A' : 'FFDC2626' } };
    r.getCell(5).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  });

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

module.exports = { generateMonthlyReportWorkbook };

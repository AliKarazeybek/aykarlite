// daily_report_service.js
// Generates 1:1 Google Sheet format for Daily Closing Report (Native .xlsx & Single-Page Landscape PDF HTML)

const ExcelJS = require('exceljs');

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
  const n = parseFloat(amount) || 0;
  return '₦ ' + n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function getDayName(dateStr) {
  try {
    const parts = dateStr.split('.');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
      const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
      return days[d.getDay()] || '';
    }
  } catch (e) {}
  return '';
}

function getTodayStr() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}.${m}.${y}`;
}

function dateToIso(dStr) {
  if (!dStr) return '';
  const parts = dStr.split('.');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return dStr;
}

// Customer payment channel classifier (tahsilat control). Petty cash float is separate.
function isCashPaymentMethod(pm) {
  const raw = String(pm || '').trim();
  if (!raw) return false;
  const ascii = raw.toUpperCase();
  const tr = raw.toLocaleUpperCase('tr-TR');
  return (
    ascii.includes('CASH') ||
    ascii.includes('NAKIT') ||
    tr.includes('NAKİT') ||
    ascii.includes('KASA') ||
    tr.includes('KASA')
  );
}

// Fetch 100% Real Live Data for Daily Report (Single date OR date range)
function getDailyReportData(db, reportDate, endDate = null) {
  const selectedDate = reportDate || getTodayStr();
  const startIso = dateToIso(selectedDate);
  const rawEndIso = endDate ? dateToIso(endDate) : startIso;
  const endIso = (rawEndIso && rawEndIso >= startIso) ? rawEndIso : startIso;
  const isRange = Boolean(endDate && endIso > startIso);
  const resolvedEndDate = isRange ? endDate : selectedDate;
  const dayName = isRange ? '' : getDayName(selectedDate);
  const isoSql = (col) => `(substr(${col}, 7, 4) || '-' || substr(${col}, 4, 2) || '-' || substr(${col}, 1, 2))`;

  // 1. Collections & Sales for this day/range (initial deposits + balance payments)
  const salesCollections = db.prepare(`
    SELECT 
      s.id AS sale_id,
      s.receipt_no,
      s.customer_name,
      MAX(0, s.paid_amount - COALESCE((SELECT SUM(p.amount) FROM sale_payments p WHERE p.sale_id = s.id), 0)) AS paid_amount,
      s.payment_method,
      s.sales_staff,
      0 AS is_balance_payment
    FROM sales s
    WHERE COALESCE(s.is_cancelled, 0) = 0 AND length(s.date) >= 10 AND ${isoSql('s.date')} >= ? AND ${isoSql('s.date')} <= ?
    ORDER BY ${isoSql('s.date')} ASC, s.id ASC
  `).all(startIso, endIso);

  let balancePayments = [];
  try {
    balancePayments = db.prepare(`
      SELECT
        sp.id AS payment_id,
        sp.sale_id,
        sp.receipt_no,
        CASE
          WHEN UPPER(COALESCE(sp.notes, '')) LIKE '%SALES UPGRADE%' THEN sp.customer_name || ' (SALES UPGRADE)'
          WHEN UPPER(COALESCE(sp.notes, '')) LIKE '%SALES DOWNGRADE%' THEN sp.customer_name || ' (SALES DOWNGRADE)'
          WHEN UPPER(COALESCE(sp.notes, '')) LIKE '%ITEM EXCHANGE%' OR UPPER(COALESCE(sp.notes, '')) LIKE '%ITEM CHANGE%' THEN sp.customer_name || ' (ITEM EXCHANGE)'
          WHEN (
            COALESCE(s.balance, 0) +
            COALESCE((SELECT SUM(sp2.amount) FROM sale_payments sp2 WHERE sp2.sale_id = sp.sale_id AND sp2.id > sp.id), 0)
          ) > 0.5 THEN sp.customer_name || ' (PART PAYMENT)'
          ELSE sp.customer_name || ' (BALANCE PAYMENT)'
        END AS customer_name,
        sp.amount AS paid_amount,
        sp.payment_method,
        sp.payment_date,
        sp.notes,
        '' AS sales_staff,
        1 AS is_balance_payment
      FROM sale_payments sp
      LEFT JOIN sales s ON s.id = sp.sale_id
      WHERE length(sp.payment_date) >= 10 AND ${isoSql('sp.payment_date')} >= ? AND ${isoSql('sp.payment_date')} <= ?
      ORDER BY ${isoSql('sp.payment_date')} ASC, sp.id ASC
    `).all(startIso, endIso);
  } catch (e) {}

  const collections = [...salesCollections, ...balancePayments];

  // 2. Petty cash expenses for this day/range
  const expenses = db.prepare(`
    SELECT 
      id,
      category,
      amount,
      description,
      staff,
      date
    FROM expenses
    WHERE length(date) >= 10 AND ${isoSql('date')} >= ? AND ${isoSql('date')} <= ?
    ORDER BY ${isoSql('date')} ASC, id ASC
  `).all(startIso, endIso);

  // 3. Product tracking records for this day/range
  const products = db.prepare(`
    SELECT 
      id,
      sn,
      item_name,
      from_location,
      to_location,
      waybill_no,
      notes
    FROM daily_product_tracking
    WHERE length(date) >= 10 AND ${isoSql('date')} >= ? AND ${isoSql('date')} <= ?
    ORDER BY ${isoSql('date')} ASC, sn ASC, id ASC
  `).all(startIso, endIso);

  // 4. Live Closing Balance Summary (Single Source of Truth: petty_cash_inflows - expenses)
  const allInflows = db.prepare(`SELECT id, date, amount, source, notes FROM petty_cash_inflows ORDER BY id ASC`).all();
  const allExpenses = db.prepare(`SELECT date, amount FROM expenses`).all();

  let priorInflows = 0;
  let todayInflows = 0;
  const periodInflows = [];
  allInflows.forEach(inf => {
    const iso = dateToIso(inf.date);
    const amt = parseFloat(inf.amount) || 0;
    if (iso < startIso) priorInflows += amt;
    else if (iso >= startIso && iso <= endIso) {
      todayInflows += amt;
      periodInflows.push(inf);
    }
  });

  let priorExpenses = 0;
  allExpenses.forEach(exp => {
    const iso = dateToIso(exp.date);
    const amt = parseFloat(exp.amount) || 0;
    if (iso < startIso) priorExpenses += amt;
  });

  const prevBal = priorInflows - priorExpenses;
  const todayExp = expenses.reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
  const closeBal = prevBal + todayInflows - todayExp;

  const displayDateLabel = isRange ? `${selectedDate} - ${resolvedEndDate}` : selectedDate;
  const closing = {
    date: displayDateLabel,
    previous_balance: prevBal,
    today_income: todayInflows,
    today_expense: todayExp,
    closing_balance: closeBal
  };

  // Append petty-cash inflows as dedicated CASH rows in the left table (exact original layout: Notes (Source) -> CASH column)
  const inflowRows = periodInflows.map(inf => {
    const src = String(inf.source || '').trim();
    const note = String(inf.notes || '').trim();
    return {
      is_cash_inflow: 1,
      customer_name: note || src || 'Finance Dept',
      receipt_no: note && src ? src : (src || 'Cash Inflow'),
      paid_amount: 0,
      cash_inflow_amount: parseFloat(inf.amount) || 0,
      payment_method: 'CASH'
    };
  });
  const allLeftRows = [...collections, ...inflowRows];

  // Customer collection totals for control + cash column includes petty cash inflows
  const totalCollections = collections.reduce((s, c) => s + (parseFloat(c.paid_amount) || 0), 0);
  let cashTotal = 0;
  let bankTotal = 0;

  collections.forEach(c => {
    const amt = parseFloat(c.paid_amount) || 0;
    if (isCashPaymentMethod(c.payment_method)) cashTotal += amt;
    else bankTotal += amt;
  });
  cashTotal += todayInflows;

  const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);

  // Store metadata
  const settingName = db.prepare(`SELECT value FROM settings WHERE key = 'store_name'`).get();
  const storeName = settingName && settingName.value ? settingName.value : 'AYKARLITE SHOWROOM';

  return {
    date: displayDateLabel,
    dayName,
    storeName,
    collections: allLeftRows,
    expenses,
    products,
    inflows: periodInflows,
    closing,
    totalCollections,
    cashTotal,
    bankTotal,
    totalExpenses
  };
}

// Generate Real Native .xlsx (OpenXML) with 100% Solid Borders & Formatting
async function generateExcelXlsx(report, lang = 'en') {
  const isEn = lang !== 'tr';
  const trToEnDay = {
    'Pazar': 'Sunday', 'Pazartesi': 'Monday', 'Salı': 'Tuesday',
    'Çarşamba': 'Wednesday', 'Perşembe': 'Thursday', 'Cuma': 'Friday', 'Cumartesi': 'Saturday'
  };
  const localizedDay = isEn ? (trToEnDay[report.dayName] || report.dayName) : report.dayName;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = report.storeName || 'AykarLite';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet(isEn ? 'Daily_Closing_Report' : 'Gun_Sonu_Raporu', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: {
        left: 0.3,
        right: 0.3,
        top: 0.3,
        bottom: 0.3,
        header: 0.1,
        footer: 0.1
      }
    },
    views: [{ showGridLines: true }]
  });

  worksheet.columns = [
    { key: 'sn', width: 6 },
    { key: 'saleDesc', width: 34 },
    { key: 'saleTotal', width: 16 },
    { key: 'saleCash', width: 14 },
    { key: 'saleBank', width: 16 },
    { key: 'expDesc', width: 36 },
    { key: 'expTotal', width: 16 }
  ];

  const thinBorder = {
    top: { style: 'thin', color: { argb: 'FF000000' } },
    left: { style: 'thin', color: { argb: 'FF000000' } },
    bottom: { style: 'thin', color: { argb: 'FF000000' } },
    right: { style: 'thin', color: { argb: 'FF000000' } }
  };

  const applyCellBorder = (cell) => {
    cell.border = thinBorder;
  };

  // Row 1: Report Title
  worksheet.mergeCells('A1:G1');
  const r1 = worksheet.getCell('A1');
  r1.value = isEn ? 'END-OF-DAY CASH & LOGISTICS REPORT' : 'GÜN SONU RAPORU';
  r1.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF000000' } };
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getRow(1).height = 28;
  ['A1','B1','C1','D1','E1','F1','G1'].forEach(addr => applyCellBorder(worksheet.getCell(addr)));

  // Row 2: Date & Store Name
  worksheet.mergeCells('A2:B2');
  const r2a = worksheet.getCell('A2');
  r2a.value = `${isEn ? 'DATE' : 'TARİH'}: ${report.date} ${localizedDay}`;
  r2a.font = { name: 'Calibri', size: 11, bold: true };
  r2a.alignment = { horizontal: 'left', vertical: 'middle' };

  worksheet.mergeCells('C2:E2');

  worksheet.mergeCells('F2:G2');
  const r2b = worksheet.getCell('F2');
  r2b.value = `${isEn ? 'STORE' : 'MAĞAZA'}: ${report.storeName}`;
  r2b.font = { name: 'Calibri', size: 11, bold: true };
  r2b.alignment = { horizontal: 'right', vertical: 'middle' };
  worksheet.getRow(2).height = 22;
  ['A2','B2','C2','D2','E2','F2','G2'].forEach(addr => applyCellBorder(worksheet.getCell(addr)));

  // Row 3: Section Headers
  worksheet.mergeCells('A3:E3');
  const r3a = worksheet.getCell('A3');
  r3a.value = isEn ? 'INCOME / COLLECTIONS & SALES' : 'GELİR / TAHSİLAT & SATIŞLAR';
  r3a.font = { name: 'Calibri', size: 11, bold: true };
  r3a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  r3a.alignment = { horizontal: 'center', vertical: 'middle' };

  worksheet.mergeCells('F3:G3');
  const r3b = worksheet.getCell('F3');
  r3b.value = isEn ? 'EXPENSES (PETTY CASH)' : 'GİDER / MASRAFLAR';
  r3b.font = { name: 'Calibri', size: 11, bold: true };
  r3b.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  r3b.alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getRow(3).height = 24;
  ['A3','B3','C3','D3','E3','F3','G3'].forEach(addr => applyCellBorder(worksheet.getCell(addr)));

  // Row 4: Column Headers
  const colHeaders = isEn ? [
    'S.N.',
    'CUSTOMER & RECEIPT',
    'TOTAL',
    'CASH',
    'BANK / POS',
    'EXPENSE DESCRIPTION',
    'TOTAL AMOUNT'
  ] : [
    'S.N.',
    'MÜŞTERİ & MAKBUZ',
    'TUTAR',
    'NAKİT',
    'BANKA / POS',
    'GİDER AÇIKLAMASI',
    'TUTAR'
  ];
  const r4 = worksheet.getRow(4);
  r4.height = 28;
  colHeaders.forEach((text, idx) => {
    const cell = r4.getCell(idx + 1);
    cell.value = text;
    cell.font = { name: 'Calibri', size: 10, bold: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    applyCellBorder(cell);
  });

  // Data rows: expand to fit all collections & expenses (min 20 for layout)
  const maxRows = Math.max(20, (report.collections || []).length, (report.expenses || []).length);
  for (let i = 0; i < maxRows; i++) {
    const rowNum = 5 + i;
    const row = worksheet.getRow(rowNum);
    row.height = 20;

    const sale = report.collections[i] || null;
    const exp = report.expenses[i] || null;
    const isInflow = !!(sale && sale.is_cash_inflow);
    const isCash = sale && !isInflow && isCashPaymentMethod(sale.payment_method);
    const bankName = sale && !isCash && !isInflow ? (sale.payment_method || '') : '';

    // Col A: S.N.
    const cA = row.getCell(1);
    cA.value = i + 1;
    cA.font = { name: 'Calibri', size: 10, bold: true };
    cA.alignment = { horizontal: 'center', vertical: 'middle' };
    applyCellBorder(cA);

    // Col B: Sale Info (highlight SALES UPGRADE / DOWNGRADE / ITEM EXCHANGE tags in color)
    const cB = row.getCell(2);
    if (sale && isInflow) {
      cB.value = {
        richText: [
          { text: String(sale.customer_name || ''), font: { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } } },
          { text: sale.receipt_no ? ` (${sale.receipt_no})` : '', font: { name: 'Calibri', size: 9, color: { argb: 'FF059669' } } }
        ]
      };
    } else if (sale) {
      const fullName = String(sale.customer_name || '');
      const tagMatch = fullName.match(/^(.*?)(\s*\((SALES UPGRADE|SALES DOWNGRADE|ITEM EXCHANGE|PART PAYMENT|BALANCE PAYMENT)\))$/i);
      if (tagMatch) {
        const tagUpper = tagMatch[3].toUpperCase();
        const tagColor = tagUpper === 'SALES UPGRADE' ? 'FF059669'
          : (tagUpper === 'SALES DOWNGRADE' ? 'FFDC2626'
          : (tagUpper === 'ITEM EXCHANGE' ? 'FF7C3AED'
          : (tagUpper === 'PART PAYMENT' ? 'FFD97706' : 'FF475569')));
        cB.value = {
          richText: [
            { text: tagMatch[1], font: { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } } },
            { text: tagMatch[2], font: { name: 'Calibri', size: 10, bold: true, color: { argb: tagColor } } },
            { text: ` (${sale.receipt_no})`, font: { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } } }
          ]
        };
      } else {
        cB.value = `${fullName} (${sale.receipt_no})`;
        cB.font = { name: 'Calibri', size: 10 };
      }
    } else {
      cB.value = '';
      cB.font = { name: 'Calibri', size: 10 };
    }
    cB.alignment = { horizontal: 'left', vertical: 'middle' };
    applyCellBorder(cB);

    // Col C: Total Amount (customer tahsilat only)
    const cC = row.getCell(3);
    if (sale && !isInflow && sale.paid_amount) {
      cC.value = Number(sale.paid_amount);
      cC.numFmt = '#,##0.00';
      cC.font = { name: 'Calibri', size: 10, bold: true };
    }
    cC.alignment = { horizontal: 'right', vertical: 'middle' };
    applyCellBorder(cC);

    // Col D: Cash (customer cash + petty cash inflow)
    const cD = row.getCell(4);
    const cashRowAmt = isInflow ? (sale.cash_inflow_amount || 0) : (sale && isCash ? (sale.paid_amount || 0) : 0);
    if (sale && cashRowAmt) {
      cD.value = Number(cashRowAmt);
      cD.numFmt = '#,##0.00';
      cD.font = { name: 'Calibri', size: 10, bold: true };
    }
    cD.alignment = { horizontal: 'right', vertical: 'middle' };
    applyCellBorder(cD);

    // Col E: Bank / POS
    const cE = row.getCell(5);
    cE.value = sale ? bankName : '';
    cE.font = { name: 'Calibri', size: 10 };
    cE.alignment = { horizontal: 'center', vertical: 'middle' };
    applyCellBorder(cE);

    // Col F: Expense Info
    const cF = row.getCell(6);
    cF.value = exp ? exp.description : '';
    cF.font = { name: 'Calibri', size: 10 };
    cF.alignment = { horizontal: 'left', vertical: 'middle' };
    applyCellBorder(cF);

    // Col G: Expense Total
    const cG = row.getCell(7);
    if (exp && exp.amount) {
      cG.value = Number(exp.amount);
      cG.numFmt = '#,##0.00';
      cG.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFDC2626' } };
    }
    cG.alignment = { horizontal: 'right', vertical: 'middle' };
    applyCellBorder(cG);
  }

  const totalRowNum = 5 + maxRows;
  const spacer1 = totalRowNum + 1;
  const bannerStart = totalRowNum + 2;
  const bannerMid = totalRowNum + 3;
  const bannerEnd = totalRowNum + 4;
  const spacer2 = totalRowNum + 5;
  const logisticsHeader = totalRowNum + 6;
  const logisticsSub = totalRowNum + 7;
  const prodStart = totalRowNum + 8;

  // TOTAL Row
  worksheet.mergeCells(`A${totalRowNum}:B${totalRowNum}`);
  const r25a = worksheet.getCell(`A${totalRowNum}`);
  r25a.value = isEn ? 'TOTAL' : 'TOPLAM';
  r25a.font = { name: 'Calibri', size: 11, bold: true };
  r25a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r25a.alignment = { horizontal: 'center', vertical: 'middle' };

  const r25c = worksheet.getCell(`C${totalRowNum}`);
  r25c.value = Number(report.totalCollections || 0);
  r25c.numFmt = '#,##0.00';
  r25c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF16A34A' } };
  r25c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r25c.alignment = { horizontal: 'right', vertical: 'middle' };

  const r25d = worksheet.getCell(`D${totalRowNum}`);
  r25d.value = Number(report.cashTotal || 0);
  r25d.numFmt = '#,##0.00';
  r25d.font = { name: 'Calibri', size: 11, bold: true };
  r25d.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r25d.alignment = { horizontal: 'right', vertical: 'middle' };

  const r25e = worksheet.getCell(`E${totalRowNum}`);
  r25e.value = Number(report.bankTotal || 0);
  r25e.numFmt = '#,##0.00';
  r25e.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF16A34A' } };
  r25e.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r25e.alignment = { horizontal: 'right', vertical: 'middle' };

  const r25f = worksheet.getCell(`F${totalRowNum}`);
  r25f.value = isEn ? 'TOTAL' : 'TOPLAM';
  r25f.font = { name: 'Calibri', size: 11, bold: true };
  r25f.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r25f.alignment = { horizontal: 'center', vertical: 'middle' };

  const r25g = worksheet.getCell(`G${totalRowNum}`);
  r25g.value = Number(report.totalExpenses || 0);
  r25g.numFmt = '#,##0.00';
  r25g.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFDC2626' } };
  r25g.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r25g.alignment = { horizontal: 'right', vertical: 'middle' };

  worksheet.getRow(totalRowNum).height = 24;
  ['A','B','C','D','E','F','G'].forEach(col => applyCellBorder(worksheet.getCell(`${col}${totalRowNum}`)));

  // Spacer
  worksheet.getRow(spacer1).height = 8;

  // Middle Container (Banner & Carryovers)
  worksheet.mergeCells(`A${bannerStart}:E${bannerEnd}`);
  const banner = worksheet.getCell(`A${bannerStart}`);
  banner.value = '<== ... BOL BEREKETLİ KAZANÇLAR ... ==>';
  banner.font = { name: 'Calibri', size: 12, bold: true, italic: true, color: { argb: 'FF1E3A8A' } };
  banner.alignment = { horizontal: 'center', vertical: 'middle' };

  const f27 = worksheet.getCell(`F${bannerStart}`);
  f27.value = isEn ? 'BROUGHT FORWARD CASH FLOAT' : 'ÖNCEKİ GÜNDEN DEVREDEN';
  f27.font = { name: 'Calibri', size: 10, bold: true };
  f27.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  f27.alignment = { horizontal: 'left', vertical: 'middle' };
  const g27 = worksheet.getCell(`G${bannerStart}`);
  g27.value = Number(report.closing.previous_balance || 0);
  g27.numFmt = '#,##0.00';
  g27.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0284C7' } };
  g27.alignment = { horizontal: 'right', vertical: 'middle' };

  const f28 = worksheet.getCell(`F${bannerMid}`);
  f28.value = isEn ? "TODAY'S TOTAL EXPENSES" : 'BUGÜNKÜ GİDER TOPLAMI';
  f28.font = { name: 'Calibri', size: 10, bold: true };
  f28.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  f28.alignment = { horizontal: 'left', vertical: 'middle' };
  const g28 = worksheet.getCell(`G${bannerMid}`);
  g28.value = Number(report.closing.today_expense || report.totalExpenses || 0);
  g28.numFmt = '#,##0.00';
  g28.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF16A34A' } };
  g28.alignment = { horizontal: 'right', vertical: 'middle' };

  const nextVal = Number(report.closing.closing_balance || 0);
  const f29 = worksheet.getCell(`F${bannerEnd}`);
  f29.value = isEn ? 'CLOSING CASH FLOAT (CARRIED FORWARD)' : 'SONRAKİ GÜNE DEVREDEN';
  f29.font = { name: 'Calibri', size: 10, bold: true };
  f29.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  f29.alignment = { horizontal: 'left', vertical: 'middle' };
  const g29 = worksheet.getCell(`G${bannerEnd}`);
  g29.value = nextVal;
  g29.numFmt = '#,##0.00';
  g29.font = { name: 'Calibri', size: 10, bold: true, color: { argb: nextVal >= 0 ? 'FF16A34A' : 'FFDC2626' } };
  g29.alignment = { horizontal: 'right', vertical: 'middle' };

  [bannerStart, bannerMid, bannerEnd].forEach(r => {
    worksheet.getRow(r).height = 22;
    ['A','B','C','D','E','F','G'].forEach(col => applyCellBorder(worksheet.getCell(`${col}${r}`)));
  });

  // Spacer
  worksheet.getRow(spacer2).height = 8;

  // Logistics Header
  worksheet.mergeCells(`A${logisticsHeader}:G${logisticsHeader}`);
  const r31 = worksheet.getCell(`A${logisticsHeader}`);
  r31.value = isEn ? 'LOGISTICS & PRODUCT TRANSFERS REPORT' : 'ÜRÜN TAKİP RAPORU';
  r31.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  r31.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  r31.alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getRow(logisticsHeader).height = 26;
  ['A','B','C','D','E','F','G'].forEach(col => applyCellBorder(worksheet.getCell(`${col}${logisticsHeader}`)));

  // Logistics Subheaders
  const prodHeaders = isEn ? [
    { col: `A${logisticsSub}`, val: 'S/N' },
    { col: `B${logisticsSub}`, val: 'PRODUCT / ITEMS' },
    { col: `C${logisticsSub}`, val: 'FROM LOCATION' },
    { col: `D${logisticsSub}`, val: 'TO DESTINATION' },
    { col: `E${logisticsSub}`, val: 'WAYBILL NO' }
  ] : [
    { col: `A${logisticsSub}`, val: 'S/N' },
    { col: `B${logisticsSub}`, val: 'ÜRÜNLER' },
    { col: `C${logisticsSub}`, val: 'NERDEN ALINDI (FROM)' },
    { col: `D${logisticsSub}`, val: 'NEREYE TESLİM EDİLDİ (TO)' },
    { col: `E${logisticsSub}`, val: 'WAYBILL NO' }
  ];
  worksheet.mergeCells(`F${logisticsSub}:G${logisticsSub}`);
  const r32fg = worksheet.getCell(`F${logisticsSub}`);
  r32fg.value = isEn ? 'DESCRIPTION / NOTES' : 'AÇIKLAMA';
  r32fg.font = { name: 'Calibri', size: 10, bold: true };
  r32fg.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  r32fg.alignment = { horizontal: 'center', vertical: 'middle' };

  prodHeaders.forEach(h => {
    const c = worksheet.getCell(h.col);
    c.value = h.val;
    c.font = { name: 'Calibri', size: 10, bold: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  });
  worksheet.getRow(logisticsSub).height = 24;
  ['A','B','C','D','E','F','G'].forEach(col => applyCellBorder(worksheet.getCell(`${col}${logisticsSub}`)));

  // Product Rows: at least 6, expand if more transfers exist
  const maxProdRows = Math.max(6, (report.products || []).length);
  for (let p = 0; p < maxProdRows; p++) {
    const rowNum = prodStart + p;
    const row = worksheet.getRow(rowNum);
    row.height = 20;
    const item = report.products[p] || null;

    const pA = row.getCell(1);
    pA.value = p + 1;
    pA.font = { name: 'Calibri', size: 10, bold: true };
    pA.alignment = { horizontal: 'center', vertical: 'middle' };
    applyCellBorder(pA);

    const pB = row.getCell(2);
    pB.value = item ? item.item_name : '';
    pB.font = { name: 'Calibri', size: 10 };
    pB.alignment = { horizontal: 'left', vertical: 'middle' };
    applyCellBorder(pB);

    const pC = row.getCell(3);
    pC.value = item ? item.from_location : '';
    pC.font = { name: 'Calibri', size: 10 };
    pC.alignment = { horizontal: 'center', vertical: 'middle' };
    applyCellBorder(pC);

    const pD = row.getCell(4);
    pD.value = item ? item.to_location : '';
    pD.font = { name: 'Calibri', size: 10 };
    pD.alignment = { horizontal: 'center', vertical: 'middle' };
    applyCellBorder(pD);

    const pE = row.getCell(5);
    pE.value = item ? item.waybill_no : '';
    pE.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB45309' } };
    pE.alignment = { horizontal: 'center', vertical: 'middle' };
    applyCellBorder(pE);

    worksheet.mergeCells(`F${rowNum}:G${rowNum}`);
    const pF = row.getCell(6);
    pF.value = item ? item.notes : '';
    pF.font = { name: 'Calibri', size: 10 };
    pF.alignment = { horizontal: 'left', vertical: 'middle' };
    ['F', 'G'].forEach(col => applyCellBorder(worksheet.getCell(`${col}${rowNum}`)));
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
}

// Generate Isolated Standalone HTML specifically for PDF Printing (NO APP SIDEBAR, NO HEADER)
// Fits one landscape A4 when ≤20 rows; expands to all records (multi-page) when needed.
function generateReportPrintHtml(report, lang = 'en', autoPrint = true) {
  const isEn = (lang === 'en');
  const maxRows = Math.max(20, (report.collections || []).length, (report.expenses || []).length);
  const forceSinglePage = maxRows <= 20;
  let rowsHtml = '';

  for (let i = 0; i < maxRows; i++) {
    const sale = report.collections[i] || null;
    const exp = report.expenses[i] || null;
    const isInflow = !!(sale && sale.is_cash_inflow);
    const isCash = sale && !isInflow && isCashPaymentMethod(sale.payment_method);
    const bankName = sale && !isCash && !isInflow ? (sale.payment_method || '') : '';
    const leftNameHtml = sale
      ? (isInflow
          ? `${escapeHtml(sale.customer_name)}${sale.receipt_no ? ` <span style="font-size:8.5px; color:#059669;">(${escapeHtml(sale.receipt_no)})</span>` : ''}`
          : `${escapeHtml(sale.customer_name)} <span style="font-size:8.5px; color:#b45309;">(${escapeHtml(sale.receipt_no)})</span>`)
      : '&nbsp;';
    const totalCellHtml = sale && !isInflow ? formatMoney(sale.paid_amount) : '&nbsp;';
    const cashCellHtml = isInflow
      ? formatMoney(sale.cash_inflow_amount)
      : (sale && isCash ? formatMoney(sale.paid_amount) : '&nbsp;');

    rowsHtml += `
      <tr>
        <td style="text-align:center; font-weight:700;">${i + 1}</td>
        <td style="text-align:left; font-weight:600;">${leftNameHtml}</td>
        <td style="text-align:right; font-weight:700;">${totalCellHtml}</td>
        <td style="text-align:right; font-weight:700;">${cashCellHtml}</td>
        <td style="text-align:center; font-size:8.5px;">${sale ? escapeHtml(bankName) : '&nbsp;'}</td>
        <td style="text-align:left; font-weight:600;">${exp ? escapeHtml(exp.description) : '&nbsp;'}</td>
        <td style="text-align:right; font-weight:700; color:#dc2626;">${exp ? formatMoney(exp.amount) : '&nbsp;'}</td>
      </tr>`;
  }

  // At least 6 rows matching official template, expanding automatically for additional transfers
  const maxProdRows = Math.max(6, (report.products || []).length);
  let prodRowsHtml = '';
  for (let p = 0; p < maxProdRows; p++) {
    const item = report.products[p] || null;
    prodRowsHtml += `
      <tr>
        <td style="text-align:center; font-weight:700;">${p + 1}</td>
        <td style="text-align:left; font-weight:600;">${item ? escapeHtml(item.item_name) : '&nbsp;'}</td>
        <td style="text-align:center;">${item ? escapeHtml(item.from_location) : '&nbsp;'}</td>
        <td style="text-align:center;">${item ? escapeHtml(item.to_location) : '&nbsp;'}</td>
        <td style="text-align:center; font-weight:700; color:#b45309;">${item ? escapeHtml(item.waybill_no) : '&nbsp;'}</td>
        <td style="text-align:left;">${item ? escapeHtml(item.notes) : '&nbsp;'}</td>
      </tr>`;
  }

  const nextVal = report.closing.closing_balance || 0;
  const cleanDate = String(report.date || '28.11.2026').replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ').replace(/\s+/g, ' ').trim();
  const storePrefix = String(report.storeName || 'AykarLite').replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  const safeDocTitle = isEn
    ? `${storePrefix} - Daily Closing Report - ${cleanDate}`
    : `${storePrefix} - Gun Sonu Kasa Raporu - ${cleanDate}`;

  const dayMap = {
    'Pazar': 'Sunday', 'Pazartesi': 'Monday', 'Salı': 'Tuesday', 'Çarşamba': 'Wednesday', 'Perşembe': 'Thursday', 'Cuma': 'Friday', 'Cumartesi': 'Saturday'
  };
  const localizedDay = isEn ? (dayMap[report.dayName] || report.dayName || '') : (report.dayName || '');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${safeDocTitle}</title>
<style>
  @page {
    size: A4 landscape;
    margin: 4mm 5mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    background: #ffffff;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #000000;
    font-size: 9px;
    line-height: 1.15;
  }
  @media print {
    .no-print { display: none !important; }
    body { margin: 0; padding: 0; }
    .print-page-wrapper {
      width: 100% !important;
      ${forceSinglePage ? `
      max-height: 195mm !important;
      overflow: hidden !important;
      page-break-after: avoid !important;
      page-break-inside: avoid !important;
      ` : `
      overflow: visible !important;
      page-break-inside: auto !important;
      `}
    }
  }
  @media screen {
    body { background: #e2e8f0; padding: 16px; }
    .print-page-wrapper {
      max-width: 1120px;
      margin: 12px auto;
      background: #ffffff;
      padding: 16px 20px;
      box-shadow: 0 6px 20px rgba(0,0,0,0.15);
      border-radius: 8px;
    }
  }
  .report-table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    margin-bottom: 3px;
    page-break-inside: avoid;
  }
  .report-table th, .report-table td {
    border: 1px solid #000000;
    padding: 1.5px 3.5px;
    vertical-align: middle;
    height: 15px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .header-title {
    text-align: center;
    font-size: 13px;
    font-weight: 800;
    background: #f1f5f9;
    letter-spacing: 0.5px;
    padding: 2.5px 0;
  }
  .sub-header {
    background: #e2e8f0;
    font-weight: 800;
    text-align: center;
    font-size: 9px;
    padding: 2px 0;
  }
  .col-title {
    background: #f8fafc;
    font-weight: 700;
    text-align: center;
    font-size: 8.5px;
    line-height: 1.1;
    padding: 1px;
  }
  .total-row td {
    background: #f1f5f9;
    font-weight: 800;
    font-size: 9px;
    padding: 2px 4px;
  }
  .middle-container {
    display: flex;
    border: 1.5px solid #000000;
    margin-bottom: 3px;
    page-break-inside: avoid;
    height: 52px;
  }
  .banner-box {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-style: italic;
    font-size: 11px;
    color: #1e3a8a;
    border-right: 1.5px solid #000000;
    padding: 2px 8px;
  }
  .balance-table {
    width: 380px;
    table-layout: fixed;
    border-collapse: collapse;
  }
  .balance-table td {
    border: 1px solid #000000;
    padding: 1.5px 5px;
    font-size: 9px;
    height: 16px;
  }
  .balance-label {
    font-weight: 700;
    background: #f8fafc;
    width: 58%;
  }
  .product-header {
    background: #1e3a8a !important;
    color: #ffffff !important;
    font-size: 10.5px;
    font-weight: 800;
    text-align: center;
    letter-spacing: 0.5px;
    padding: 2px 0;
  }
</style>
${autoPrint ? `<script>
  window.onload = function() {
    setTimeout(function() {
      try {
        window.focus();
        window.print();
      } catch (e) {}
    }, 400);
  };
</script>` : ''}
</head>
<body>
  ${autoPrint ? `<div class="no-print" style="position: sticky; top: 0; background: #0f172a; color: #fff; padding: 10px 20px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 12px rgba(0,0,0,0.2); z-index: 9999; margin: -16px -16px 12px -16px;">
    <div style="font-weight: 700; font-size: 13px; display: flex; align-items: center; gap: 8px;">
      <span>📄 ${isEn ? 'Official Daily Closing Report' : 'Resmi Gün Sonu Kasa Raporu'}</span>
      <span style="background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 4px; font-size: 11.5px;">${escapeHtml(report.date)} ${escapeHtml(localizedDay)}</span>
    </div>
    <div style="display: flex; gap: 8px;">
      <button onclick="window.print()" style="background: #16a34a; color: #fff; border: none; padding: 7px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; box-shadow: 0 2px 6px rgba(22,163,74,0.3);">
        🖨️ ${isEn ? 'Save as PDF / Print' : 'PDF Olarak Kaydet / Yazdır'}
      </button>
      <button onclick="window.close()" style="background: #334155; color: #fff; border: none; padding: 7px 14px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 12px;">
        ✕ ${isEn ? 'Close' : 'Kapat'}
      </button>
    </div>
  </div>` : ''}

  <div class="print-page-wrapper">
    <!-- Main Header Table (Fixed column widths: Exactly 100%) -->
    <table class="report-table">
      <colgroup>
        <col style="width: 3.5%;">
        <col style="width: 32.5%;">
        <col style="width: 13%;">
        <col style="width: 10%;">
        <col style="width: 11%;">
        <col style="width: 20%;">
        <col style="width: 10%;">
      </colgroup>
      <tr>
        <td colspan="7" class="header-title">${isEn ? 'END-OF-DAY CASH & LOGISTICS REPORT' : 'GÜN SONU KASA RAPORU'}</td>
      </tr>
      <tr>
        <td colspan="2" style="font-weight:700;">${isEn ? 'DATE:' : 'TARİH:'} ${escapeHtml(report.date)} ${escapeHtml(localizedDay)}</td>
        <td colspan="2"></td>
        <td colspan="3" style="text-align:right; font-weight:700;">${isEn ? 'STORE:' : 'MAĞAZA:'} ${escapeHtml(report.storeName)}</td>
      </tr>
      <tr>
        <th colspan="5" class="sub-header">${isEn ? 'INCOME / COLLECTIONS & SALES' : 'IN COME / SALES &nbsp;&nbsp; GELİR / SATIŞLAR'}</th>
        <th colspan="2" class="sub-header">${isEn ? 'EXPENSES (PETTY CASH)' : 'EXPENSES &nbsp;&nbsp; GİDER / MASRAFLAR'}</th>
      </tr>
      <tr>
        <th class="col-title">S.N.</th>
        <th class="col-title">${isEn ? 'CUSTOMER & RECEIPT' : 'INFORMATION<br>AÇIKLAMA'}</th>
        <th class="col-title">${isEn ? 'TOTAL' : 'TOTAL<br>TUTAR'}</th>
        <th class="col-title">${isEn ? 'CASH' : 'CASH<br>NAKİT'}</th>
        <th class="col-title">${isEn ? 'BANK / POS' : 'BANK / P.O.S<br>BANKA/POS'}</th>
        <th class="col-title">${isEn ? 'EXPENSE DESCRIPTION' : 'INFORMATION<br>AÇIKLAMA'}</th>
        <th class="col-title">${isEn ? 'TOTAL AMOUNT' : 'TOTAL<br>TUTAR'}</th>
      </tr>
      ${rowsHtml}
      <tr class="total-row">
        <td colspan="2" style="text-align:center;">${isEn ? 'TOTAL' : 'TOPLAM'}</td>
        <td style="text-align:right; color:#16a34a;">${formatMoney(report.totalCollections)}</td>
        <td style="text-align:right;">${formatMoney(report.cashTotal)}</td>
        <td style="text-align:right; color:#16a34a;">${formatMoney(report.bankTotal)}</td>
        <td style="text-align:center;">${isEn ? 'TOTAL' : 'TOPLAM'}</td>
        <td style="text-align:right; color:#dc2626;">${formatMoney(report.totalExpenses)}</td>
      </tr>
    </table>

    <!-- Middle Balance Box -->
    <div class="middle-container">
      <div class="banner-box">${isEn ? 'OFFICIAL DAILY CLOSING REPORT' : '&lt;== ... BOL BEREKETLİ KAZANÇLAR ... ==&gt;'}</div>
      <table class="balance-table">
        <tr>
          <td class="balance-label">${isEn ? 'BROUGHT FORWARD CASH FLOAT' : 'ÖNCEKİ GÜNDEN DEVREDEN'}</td>
          <td style="text-align:right; font-weight:700; color:#0284c7;">${formatMoney(report.closing.previous_balance || 0)}</td>
        </tr>
        <tr>
          <td class="balance-label">${isEn ? "TODAY'S TOTAL EXPENSES" : 'BUGÜNKÜ GİDER TOPLAMI'}</td>
          <td style="text-align:right; font-weight:700; color:#16a34a;">${formatMoney(report.closing.today_expense || report.totalExpenses || 0)}</td>
        </tr>
        <tr>
          <td class="balance-label">${isEn ? 'CLOSING CASH FLOAT (CARRIED FORWARD)' : 'SONRAKİ GÜNE DEVREDEN'}</td>
          <td style="text-align:right; font-weight:700; color:${nextVal >= 0 ? '#16a34a' : '#dc2626'};">${nextVal < 0 ? '-' : ''}${formatMoney(Math.abs(nextVal))}</td>
        </tr>
      </table>
    </div>

    <!-- Product Tracking Report Table (Fixed column widths: Exactly 100%) -->
    <table class="report-table">
      <colgroup>
        <col style="width: 3.5%;">
        <col style="width: 26%;">
        <col style="width: 8.5%;">
        <col style="width: 11%;">
        <col style="width: 8%;">
        <col style="width: 43%;">
      </colgroup>
      <tr>
        <th colspan="6" class="product-header">${isEn ? 'LOGISTICS & PRODUCT TRANSFERS REPORT' : 'ÜRÜN TAKİP RAPORU'}</th>
      </tr>
      <tr>
        <th class="col-title">SRN</th>
        <th class="col-title">${isEn ? 'PRODUCT / ITEMS' : 'ÜRÜNLER'}</th>
        <th class="col-title">${isEn ? 'FROM LOCATION' : 'NERDEN ALINDI (FROM)'}</th>
        <th class="col-title">${isEn ? 'TO DESTINATION' : 'NEREYE TESLİM EDİLDİ (TO)'}</th>
        <th class="col-title">${isEn ? 'WAYBILL NO' : 'WAYBILL NO'}</th>
        <th class="col-title">${isEn ? 'DESCRIPTION / NOTES' : 'AÇIKLAMA'}</th>
      </tr>
      ${prodRowsHtml}
    </table>
  </div>
</body>
</html>`;
}

module.exports = {
  getDailyReportData,
  generateExcelXlsx,
  generateReportPrintHtml,
  getDayName,
  formatMoney
};

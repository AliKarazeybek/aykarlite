// sales_report_service.js
// Native Excel (.xlsx) and Clean Landscape Print/PDF HTML for Sales & Receipts

const ExcelJS = require('exceljs');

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

async function generateSalesExcel(salesList, filterInfo) {
  const isTr = filterInfo.lang === 'tr';
  const workbook = new ExcelJS.Workbook();
  workbook.creator = filterInfo.storeName || 'AykarLite';
  workbook.lastModifiedBy = 'Store Manager';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet(isTr ? 'Satış ve Makbuz Raporu' : 'Sales & Receipts Report', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
    },
    views: [{ showGridLines: true }]
  });

  const borderThin = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
  };

  const borderTotal = {
    top: { style: 'thin', color: { argb: 'FF000000' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'double', color: { argb: 'FF000000' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
  };

  // Header 1: Store Title
  sheet.mergeCells('A1:L1');
  const cellA1 = sheet.getCell('A1');
  cellA1.value = isTr
    ? `${filterInfo.storeName || 'AYKARLITE SHOWROOM'} - SATIŞ VE MAKBUZ TAKİP RAPORU`
    : `${filterInfo.storeName || 'AYKARLITE SHOWROOM'} - SALES & RECEIPTS REPORT`;
  cellA1.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  cellA1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  cellA1.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 32;

  // Header 2: Filter Summary
  sheet.mergeCells('A2:L2');
  const cellA2 = sheet.getCell('A2');
  const staffTxt = filterInfo.staff && filterInfo.staff !== 'ALL' ? filterInfo.staff : (isTr ? 'Tüm Temsilciler' : 'All Sales Staff');
  const statusTxt = filterInfo.status && filterInfo.status !== 'ALL' ? filterInfo.status : (isTr ? 'Tüm Durumlar' : 'All Statuses');
  const dateTxt = filterInfo.startDate && filterInfo.endDate
    ? (isTr ? `${filterInfo.startDate} ile ${filterInfo.endDate} arası` : `${filterInfo.startDate} to ${filterInfo.endDate}`)
    : (isTr ? 'Tüm Kayıtlar' : 'All Records');
  cellA2.value = isTr
    ? `Filtreleme: Tarih [ ${dateTxt} ]  |  Satış Temsilcisi: [ ${staffTxt} ]  |  Durum: [ ${statusTxt} ]  |  Kayıt Sayısı: [ ${salesList.length} Satış ]`
    : `Filters: Date [ ${dateTxt} ]  |  Sales Staff: [ ${staffTxt} ]  |  Status: [ ${statusTxt} ]  |  Records: [ ${salesList.length} Orders ]`;
  cellA2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  cellA2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  cellA2.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 22;

  // Table Columns Setup (no header here — writing header into row 1 would overwrite the title)
  const headers = isTr ? [
    { header: '#', key: 'sn', width: 6 },
    { header: 'MAKBUZ NO', key: 'receipt_no', width: 14 },
    { header: 'TARİH', key: 'date', width: 13 },
    { header: 'MÜŞTERİ ADI', key: 'customer_name', width: 28 },
    { header: 'TELEFON', key: 'phone', width: 16 },
    { header: 'TEMSİLCİ', key: 'sales_staff', width: 18 },
    { header: 'SATIN ALINAN ÜRÜNLER & DETAY', key: 'items', width: 44 },
    { header: 'TOPLAM TUTAR (₦)', key: 'total_amount', width: 18 },
    { header: 'ÖDENEN (₦)', key: 'paid_amount', width: 18 },
    { header: 'ÖDEME KANALI', key: 'payment_method', width: 18 },
    { header: 'BAKİYE (₦)', key: 'balance', width: 18 },
    { header: 'DURUM', key: 'status', width: 16 }
  ] : [
    { header: '#', key: 'sn', width: 6 },
    { header: 'RECEIPT NO', key: 'receipt_no', width: 14 },
    { header: 'DATE', key: 'date', width: 13 },
    { header: 'CUSTOMER NAME', key: 'customer_name', width: 28 },
    { header: 'PHONE', key: 'phone', width: 16 },
    { header: 'SALES STAFF', key: 'sales_staff', width: 18 },
    { header: 'ITEMS & BREAKDOWN', key: 'items', width: 44 },
    { header: 'TOTAL AMOUNT (₦)', key: 'total_amount', width: 18 },
    { header: 'PAID (₦)', key: 'paid_amount', width: 18 },
    { header: 'PAYMENT CHANNEL', key: 'payment_method', width: 18 },
    { header: 'BALANCE (₦)', key: 'balance', width: 18 },
    { header: 'STATUS', key: 'status', width: 16 }
  ];

  sheet.columns = headers.map((h) => ({ key: h.key, width: h.width }));

  // Header Row (Row 3)
  const headerRow = sheet.getRow(3);
  headerRow.height = 26;
  headers.forEach((h, idx) => {
    const colNum = idx + 1;
    const cell = headerRow.getCell(colNum);
    cell.value = h.header;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    cell.alignment = { horizontal: colNum === 4 || colNum === 7 ? 'left' : (colNum >= 8 && colNum <= 11 ? 'right' : 'center'), vertical: 'middle' };
    cell.border = borderThin;
  });

  let sumTotal = 0;
  let sumPaid = 0;
  let sumBalance = 0;

  // Data Rows
  salesList.forEach((s, idx) => {
    const rowNum = idx + 4;
    const row = sheet.getRow(rowNum);
    row.height = 22;

    const totalVal = parseFloat(s.total_amount) || 0;
    const paidVal = parseFloat(s.paid_amount) || 0;
    const balVal = parseFloat(s.balance) || 0;

    sumTotal += totalVal;
    sumPaid += paidVal;
    sumBalance += balVal;

    row.getCell(1).value = idx + 1; // #
    row.getCell(2).value = s.receipt_no;
    row.getCell(3).value = s.date;
    row.getCell(4).value = s.customer_name;
    row.getCell(5).value = s.phone || '-';
    row.getCell(6).value = s.sales_staff;
    row.getCell(7).value = s.items || '-';
    row.getCell(8).value = totalVal;
    row.getCell(9).value = paidVal;
    row.getCell(10).value = s.payment_method || '-';
    row.getCell(11).value = balVal;
    row.getCell(12).value = s.status || 'DELIVERED';

    const isEven = idx % 2 === 0;
    const bgArgb = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

    for (let c = 1; c <= 12; c++) {
      const cell = row.getCell(c);
      cell.border = borderThin;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
      cell.font = { name: 'Calibri', size: 9.5 };

      if (c === 1 || c === 2 || c === 3 || c === 5 || c === 6 || c === 10 || c === 12) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else if (c === 4 || c === 7) {
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      } else if (c >= 8 && c <= 11) {
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.numFmt = '#,##0.00';
      }

      if (c === 2) cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFB45309' } };
      if (c === 4) cell.font = { name: 'Calibri', size: 9.5, bold: true };
      if (c === 8) cell.font = { name: 'Calibri', size: 9.5, bold: true };
      if (c === 9) cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF059669' } };
      if (c === 11) cell.font = { name: 'Calibri', size: 9.5, bold: true, color: balVal > 0 ? { argb: 'FFDC2626' } : { argb: 'FF059669' } };
    }
  });

  // Total Summary Row
  const totalRowIdx = salesList.length + 4;
  sheet.mergeCells(`A${totalRowIdx}:G${totalRowIdx}`);
  const totalLabelCell = sheet.getCell(`A${totalRowIdx}`);
  totalLabelCell.value = isTr ? 'GENEL TOPLAM :' : 'GRAND TOTAL :';
  totalLabelCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
  totalLabelCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const totalRow = sheet.getRow(totalRowIdx);
  totalRow.height = 24;

  totalRow.getCell(8).value = sumTotal;
  totalRow.getCell(8).numFmt = '#,##0.00';
  totalRow.getCell(8).font = { name: 'Calibri', size: 10, bold: true };
  totalRow.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };

  totalRow.getCell(9).value = sumPaid;
  totalRow.getCell(9).numFmt = '#,##0.00';
  totalRow.getCell(9).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF059669' } };
  totalRow.getCell(9).alignment = { horizontal: 'right', vertical: 'middle' };

  totalRow.getCell(10).value = '-';
  totalRow.getCell(10).alignment = { horizontal: 'center', vertical: 'middle' };

  totalRow.getCell(11).value = sumBalance;
  totalRow.getCell(11).numFmt = '#,##0.00';
  totalRow.getCell(11).font = { name: 'Calibri', size: 10, bold: true, color: sumBalance > 0 ? { argb: 'FFDC2626' } : { argb: 'FF059669' } };
  totalRow.getCell(11).alignment = { horizontal: 'right', vertical: 'middle' };

  totalRow.getCell(12).value = '';

  for (let c = 1; c <= 12; c++) {
    const cell = totalRow.getCell(c);
    cell.border = borderTotal;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }

  return await workbook.xlsx.writeBuffer();
}

function generateSalesPrintHtml(salesList, filterInfo) {
  const isTr = filterInfo.lang === 'tr';
  const staffTxt = filterInfo.staff && filterInfo.staff !== 'ALL' ? filterInfo.staff : (isTr ? 'Tüm Temsilciler' : 'All Sales Staff');
  const statusTxt = filterInfo.status && filterInfo.status !== 'ALL' ? filterInfo.status : (isTr ? 'Tüm Durumlar' : 'All Statuses');
  const dateTxt = filterInfo.startDate && filterInfo.endDate ? `${filterInfo.startDate} - ${filterInfo.endDate}` : (isTr ? 'Tüm Kayıtlar' : 'All Records');
  const storeName = filterInfo.storeName || 'AYKARLITE SHOWROOM';

  let totalSalesAmt = 0;
  let totalPaidAmt = 0;
  let totalBalAmt = 0;

  const rowsHtml = salesList.map((s, idx) => {
    const totalVal = parseFloat(s.total_amount) || 0;
    const paidVal = parseFloat(s.paid_amount) || 0;
    const balVal = parseFloat(s.balance) || 0;

    totalSalesAmt += totalVal;
    totalPaidAmt += paidVal;
    totalBalAmt += balVal;

    const balClass = balVal > 0 ? 'color:#dc2626; font-weight:700;' : 'color:#059669; font-weight:700;';

    return `
      <tr>
        <td style="text-align:center; font-weight:700; color:#64748b; font-size:10px;">${idx + 1}</td>
        <td style="text-align:center; font-weight:700; color:#b45309; white-space:nowrap; font-size:11px;">${escapeHtml(s.receipt_no)}</td>
        <td style="text-align:center; white-space:nowrap; font-size:10.5px;">${escapeHtml(s.date)}</td>
        <td style="font-weight:700; font-size:11px;">
          ${escapeHtml(s.customer_name)}
          <div style="font-size:9.5px; color:#64748b; font-weight:normal;">📞 ${escapeHtml(s.phone || '-')}</div>
        </td>
        <td style="text-align:center; font-weight:600; font-size:10.5px; color:#2563eb;">👤 ${escapeHtml(s.sales_staff)}</td>
        <td style="font-size:10.5px; line-height:1.35; max-width:280px;">${escapeHtml(s.items || '-')}</td>
        <td style="text-align:right; font-weight:700; white-space:nowrap; font-size:11px;">${formatMoney(totalVal)}</td>
        <td style="text-align:right; white-space:nowrap;">
          <div style="font-weight:700; color:#059669; font-size:11px;">${formatMoney(paidVal)}</div>
          <div style="font-size:9.5px; color:#475569; font-weight:600; text-transform:uppercase;">${escapeHtml(s.payment_method || '-')}</div>
        </td>
        <td style="text-align:right; white-space:nowrap; ${balClass} font-size:11px;">${formatMoney(balVal)}</td>
        <td style="text-align:center; white-space:nowrap; font-weight:700; font-size:10.5px; color:#3b82f6;">${escapeHtml(s.status || 'DELIVERED')}</td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="${isTr ? 'tr' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(storeName)} - ${isTr ? 'Satış ve Makbuz Raporu' : 'Sales & Receipts Report'}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 8mm 10mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    body {
      background: #fff;
      color: #0f172a;
      font-size: 11px;
      padding: 10px;
    }
    .header-box {
      border: 1.5px solid #0f172a;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      background: #f8fafc;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header-title {
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.5px;
    }
    .header-sub {
      font-size: 11px;
      color: #475569;
      margin-top: 3px;
    }
    .kpi-row {
      display: flex;
      gap: 12px;
      margin-bottom: 12px;
    }
    .kpi-card {
      flex: 1;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 12px;
      background: #f8fafc;
    }
    .kpi-label {
      font-size: 10px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
    }
    .kpi-val {
      font-size: 14px;
      font-weight: 800;
      margin-top: 3px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5px;
    }
    th {
      background: #1e293b;
      color: #fff;
      font-weight: 700;
      padding: 6px 8px;
      text-align: left;
      border: 1px solid #0f172a;
      font-size: 10px;
      letter-spacing: 0.3px;
    }
    td {
      padding: 5px 8px;
      border: 1px solid #cbd5e1;
      vertical-align: middle;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    .total-row td {
      background: #e2e8f0 !important;
      font-weight: 800;
      border-top: 1.5px solid #0f172a;
      border-bottom: 2px solid #0f172a;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header-box">
    <div>
      <div class="header-title">${escapeHtml(storeName)}</div>
      <div class="header-sub">${isTr ? 'SATIŞ VE MAKBUZ TAKİP RAPORU | Tarih Aralığı:' : 'SALES & RECEIPTS REPORT | Date Range:'} <strong>${escapeHtml(dateTxt)}</strong></div>
    </div>
    <div style="text-align: right;">
      <div style="font-size: 10.5px; color: #64748b;">${isTr ? 'Rapor Oluşturma Tarihi:' : 'Report Generated:'}</div>
      <div style="font-weight: 700; font-size: 12px; color: #0f172a;">${new Date().toLocaleDateString(isTr ? 'tr-TR' : 'en-GB')}</div>
      <div style="font-size: 10px; color: #475569; margin-top: 2px;">${isTr ? 'Temsilci:' : 'Staff:'} <strong>${escapeHtml(staffTxt)}</strong> | ${isTr ? 'Durum:' : 'Status:'} <strong>${escapeHtml(statusTxt)}</strong></div>
    </div>
  </div>

  <div class="kpi-row">
    <div class="kpi-card">
      <div class="kpi-label">${isTr ? 'Toplam Satış Adedi' : 'Total Orders'}</div>
      <div class="kpi-val" style="color: #2563eb;">${salesList.length} ${isTr ? 'Satış' : 'Orders'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${isTr ? 'Toplam Ciro Tutarı' : 'Total Sales Revenue'}</div>
      <div class="kpi-val" style="color: #0f172a;">${formatMoney(totalSalesAmt)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${isTr ? 'Tahsil Edilen (Ödenen)' : 'Collected (Paid)'}</div>
      <div class="kpi-val" style="color: #059669;">${formatMoney(totalPaidAmt)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${isTr ? 'Kalan Bakiye Alacağı' : 'Remaining Balance'}</div>
      <div class="kpi-val" style="color: #dc2626;">${formatMoney(totalBalAmt)}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 32px; text-align: center;">#</th>
        <th style="width: 80px; text-align: center;">${isTr ? 'Makbuz No' : 'Receipt No'}</th>
        <th style="width: 75px; text-align: center;">${isTr ? 'Tarih' : 'Date'}</th>
        <th style="width: 170px;">${isTr ? 'Müşteri & İletişim' : 'Customer & Contact'}</th>
        <th style="width: 110px; text-align: center;">${isTr ? 'Temsilci' : 'Staff'}</th>
        <th>${isTr ? 'Satın Alınan Ürünler & Detay' : 'Items & Breakdown'}</th>
        <th style="width: 100px; text-align: right;">${isTr ? 'Toplam Tutar' : 'Total Amount'}</th>
        <th style="width: 115px; text-align: right;">${isTr ? 'Ödenen & Banka' : 'Paid & Channel'}</th>
        <th style="width: 95px; text-align: right;">${isTr ? 'Bakiye' : 'Balance'}</th>
        <th style="width: 90px; text-align: center;">${isTr ? 'Durum' : 'Status'}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr class="total-row">
        <td colspan="6" style="text-align: right; padding-right: 12px; font-size: 11px;">${isTr ? 'GENEL TOPLAM :' : 'GRAND TOTAL :'}</td>
        <td style="text-align: right; font-size: 11px;">${formatMoney(totalSalesAmt)}</td>
        <td style="text-align: right; font-size: 11px; color: #059669;">${formatMoney(totalPaidAmt)}</td>
        <td style="text-align: right; font-size: 11px; color: #dc2626;">${formatMoney(totalBalAmt)}</td>
        <td></td>
      </tr>
    </tbody>
  </table>

  ${filterInfo.autoPrint === false ? '' : `<script>
    window.addEventListener('load', () => {
      setTimeout(() => {
        window.print();
      }, 350);
    });
  </script>`}
</body>
</html>`;
}

async function generateExpensesExcel(expensesList, filterInfo) {
  const isTr = filterInfo.lang === 'tr';
  const workbook = new ExcelJS.Workbook();
  workbook.creator = filterInfo.storeName || 'AykarLite';
  workbook.lastModifiedBy = 'Store Manager';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet(isTr ? 'Masraf Raporu' : 'Expenses Report', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
    },
    views: [{ showGridLines: true }]
  });

  const borderThin = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
  };
  const borderTotal = {
    top: { style: 'thin', color: { argb: 'FF000000' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'double', color: { argb: 'FF000000' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
  };

  sheet.mergeCells('A1:F1');
  const cellA1 = sheet.getCell('A1');
  cellA1.value = isTr
    ? `${filterInfo.storeName || 'AYKARLITE SHOWROOM'} - MAĞAZA MASRAF RAPORU`
    : `${filterInfo.storeName || 'AYKARLITE SHOWROOM'} - STORE EXPENSES REPORT`;
  cellA1.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  cellA1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  cellA1.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 32;

  sheet.mergeCells('A2:F2');
  const cellA2 = sheet.getCell('A2');
  const periodTxt = filterInfo.periodLabel || (isTr ? 'Tüm Kayıtlar' : 'All Records');
  const catTxt = filterInfo.category && filterInfo.category !== 'ALL'
    ? filterInfo.category
    : (isTr ? 'Tüm Kategoriler' : 'All Categories');
  cellA2.value = isTr
    ? `Filtreleme: Dönem [ ${periodTxt} ]  |  Kategori: [ ${catTxt} ]  |  Kayıt Sayısı: [ ${expensesList.length} Masraf ]`
    : `Filters: Period [ ${periodTxt} ]  |  Category: [ ${catTxt} ]  |  Records: [ ${expensesList.length} Expenses ]`;
  cellA2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  cellA2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  cellA2.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 22;

  const headers = isTr
    ? ['#', 'Tarih', 'Açıklama', 'Ödeme', 'Personel', 'Tutar (₦)']
    : ['#', 'Date', 'Description', 'Payment', 'Staff', 'Amount (₦)'];
  const headerRow = sheet.getRow(3);
  headerRow.height = 24;
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = borderThin;
  });

  sheet.columns = [
    { key: 'n', width: 6 },
    { key: 'date', width: 14 },
    { key: 'desc', width: 48 },
    { key: 'pay', width: 14 },
    { key: 'staff', width: 16 },
    { key: 'amt', width: 16 }
  ];

  let sumAmt = 0;
  expensesList.forEach((e, idx) => {
    const amt = parseFloat(e.amount) || 0;
    sumAmt += amt;
    const row = sheet.getRow(4 + idx);
    row.height = 20;
    const payLabel = isTr
      ? (e.payment_type || 'NAKİT')
      : ((e.payment_type === 'NAKİT' || !e.payment_type) ? 'CASH' : (e.payment_type || 'BANK/POS'));
    const values = [
      idx + 1,
      e.date || '',
      e.description || '',
      payLabel,
      e.staff || (isTr ? 'Müdür' : 'Manager'),
      amt
    ];
    values.forEach((v, i) => {
      const cell = row.getCell(i + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10 };
      cell.border = borderThin;
      cell.alignment = {
        horizontal: i === 0 || i === 1 || i === 3 ? 'center' : (i === 5 ? 'right' : 'left'),
        vertical: 'middle'
      };
      if (i === 5) {
        cell.numFmt = '#,##0.00';
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFDC2626' } };
      }
      if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    });
  });

  const totalRow = sheet.getRow(4 + expensesList.length);
  totalRow.height = 24;
  totalRow.getCell(1).value = '';
  totalRow.getCell(2).value = '';
  totalRow.getCell(3).value = isTr ? 'GENEL TOPLAM' : 'GRAND TOTAL';
  totalRow.getCell(3).font = { name: 'Calibri', size: 11, bold: true };
  totalRow.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
  totalRow.getCell(4).value = '';
  totalRow.getCell(5).value = `${expensesList.length} ${isTr ? 'kayıt' : 'records'}`;
  totalRow.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
  totalRow.getCell(6).value = sumAmt;
  totalRow.getCell(6).numFmt = '#,##0.00';
  totalRow.getCell(6).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFDC2626' } };
  totalRow.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
  for (let c = 1; c <= 6; c++) {
    const cell = totalRow.getCell(c);
    cell.border = borderTotal;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }

  return await workbook.xlsx.writeBuffer();
}

function generateExpensesPrintHtml(expensesList, filterInfo) {
  const isTr = filterInfo.lang === 'tr';
  const storeName = filterInfo.storeName || 'AYKARLITE SHOWROOM';
  const periodTxt = filterInfo.periodLabel || (isTr ? 'Tüm Kayıtlar' : 'All Records');
  const catTxt = filterInfo.category && filterInfo.category !== 'ALL'
    ? filterInfo.category
    : (isTr ? 'Tüm Kategoriler' : 'All Categories');

  let sumAmt = 0;
  const rowsHtml = expensesList.map((e, idx) => {
    const amt = parseFloat(e.amount) || 0;
    sumAmt += amt;
    const payLabel = isTr
      ? (e.payment_type || 'NAKİT')
      : ((e.payment_type === 'NAKİT' || !e.payment_type) ? 'CASH' : (e.payment_type || 'BANK/POS'));
    return `
      <tr>
        <td style="text-align:center; font-weight:700; color:#64748b;">${idx + 1}</td>
        <td style="text-align:center; white-space:nowrap;">${escapeHtml(e.date || '')}</td>
        <td style="font-weight:600;">${escapeHtml(e.description || '')}</td>
        <td style="text-align:center;">${escapeHtml(payLabel)}</td>
        <td style="text-align:center;">${escapeHtml(e.staff || (isTr ? 'Müdür' : 'Manager'))}</td>
        <td style="text-align:right; font-weight:700; color:#dc2626; white-space:nowrap;">${formatMoney(amt)}</td>
      </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="${isTr ? 'tr' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(storeName)} - ${isTr ? 'Masraf Raporu' : 'Expenses Report'}</title>
  <style>
    @page { size: A4 landscape; margin: 8mm 10mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
    body { background: #fff; color: #0f172a; font-size: 11px; padding: 10px; }
    .header-box { border: 1.5px solid #0f172a; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #f8fafc; display: flex; justify-content: space-between; align-items: center; }
    .header-title { font-size: 16px; font-weight: 800; color: #0f172a; }
    .header-sub { font-size: 11px; color: #475569; margin-top: 3px; }
    .kpi-row { display: flex; gap: 12px; margin-bottom: 12px; }
    .kpi-card { flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; background: #f8fafc; }
    .kpi-label { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; }
    .kpi-val { font-size: 14px; font-weight: 800; margin-top: 3px; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th { background: #1e293b; color: #fff; font-weight: 700; padding: 6px 8px; text-align: left; border: 1px solid #0f172a; font-size: 10px; }
    td { padding: 5px 8px; border: 1px solid #cbd5e1; vertical-align: middle; }
    tr:nth-child(even) td { background: #f8fafc; }
    .total-row td { background: #e2e8f0 !important; font-weight: 800; border-top: 1.5px solid #0f172a; border-bottom: 2px solid #0f172a; }
    @media print { body { padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="header-box">
    <div>
      <div class="header-title">${escapeHtml(storeName)}</div>
      <div class="header-sub">${isTr ? 'MAĞAZA MASRAF RAPORU | Dönem:' : 'STORE EXPENSES REPORT | Period:'} <strong>${escapeHtml(periodTxt)}</strong></div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:10.5px; color:#64748b;">${isTr ? 'Rapor Oluşturma:' : 'Generated:'}</div>
      <div style="font-weight:700; font-size:12px;">${new Date().toLocaleDateString(isTr ? 'tr-TR' : 'en-GB')}</div>
      <div style="font-size:10px; color:#475569; margin-top:2px;">${isTr ? 'Kategori:' : 'Category:'} <strong>${escapeHtml(catTxt)}</strong></div>
    </div>
  </div>
  <div class="kpi-row">
    <div class="kpi-card">
      <div class="kpi-label">${isTr ? 'Masraf Adedi' : 'Expense Count'}</div>
      <div class="kpi-val" style="color:#2563eb;">${expensesList.length}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${isTr ? 'Toplam Harcama' : 'Total Spent'}</div>
      <div class="kpi-val" style="color:#dc2626;">${formatMoney(sumAmt)}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:36px; text-align:center;">#</th>
        <th style="width:90px; text-align:center;">${isTr ? 'Tarih' : 'Date'}</th>
        <th>${isTr ? 'Açıklama' : 'Description'}</th>
        <th style="width:100px; text-align:center;">${isTr ? 'Ödeme' : 'Payment'}</th>
        <th style="width:110px; text-align:center;">${isTr ? 'Personel' : 'Staff'}</th>
        <th style="width:110px; text-align:right;">${isTr ? 'Tutar' : 'Amount'}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || `<tr><td colspan="6" style="text-align:center; padding:16px; color:#64748b;">${isTr ? 'Kayıt yok' : 'No records'}</td></tr>`}
      <tr class="total-row">
        <td colspan="5" style="text-align:right; padding-right:12px;">${isTr ? 'GENEL TOPLAM :' : 'GRAND TOTAL :'}</td>
        <td style="text-align:right; color:#dc2626;">${formatMoney(sumAmt)}</td>
      </tr>
    </tbody>
  </table>
  ${filterInfo.autoPrint === false ? '' : `<script>
    window.addEventListener('load', () => { setTimeout(() => window.print(), 350); });
  </script>`}
</body>
</html>`;
}

module.exports = {
  generateSalesExcel,
  generateSalesPrintHtml,
  generateExpensesExcel,
  generateExpensesPrintHtml
};

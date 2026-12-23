// document_service.js
// Generates executive A4 print-ready Sales Invoices (Fatura/Makbuz) and Waybills (Sevk İrsaliyesi)

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtMoney(amount) {
  const n = parseFloat(amount) || 0;
  return '₦ ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function numberToWordsEn(num) {
  const n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return 'ZERO';
  const ones = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
    'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
  const scales = ['', 'THOUSAND', 'MILLION', 'BILLION', 'TRILLION'];
  const chunkToWords = (c) => {
    const parts = [];
    if (c >= 100) { parts.push(ones[Math.floor(c / 100)] + ' HUNDRED'); c %= 100; }
    if (c >= 20) {
      const t = tens[Math.floor(c / 10)];
      const o = ones[c % 10];
      parts.push(o ? `${t}-${o}` : t);
    } else if (c > 0) {
      parts.push(ones[c]);
    }
    return parts.join(' ');
  };
  const words = [];
  let rem = n, scaleIdx = 0;
  while (rem > 0 && scaleIdx < scales.length) {
    const chunk = rem % 1000;
    if (chunk > 0) {
      const w = chunkToWords(chunk);
      words.unshift(scales[scaleIdx] ? `${w} ${scales[scaleIdx]}` : w);
    }
    rem = Math.floor(rem / 1000);
    scaleIdx++;
  }
  return words.join(' ');
}

function numberToWordsTr(num) {
  const n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return 'SIFIR';
  const ones = ['', 'BİR', 'İKİ', 'ÜÇ', 'DÖRT', 'BEŞ', 'ALTI', 'YEDİ', 'SEKİZ', 'DOKUZ'];
  const tens = ['', 'ON', 'YİRMİ', 'OTUZ', 'KIRK', 'ELLİ', 'ALTMIŞ', 'YETMİŞ', 'SEKSEN', 'DOKSAN'];
  const scales = ['', 'BİN', 'MİLYON', 'MİLYAR', 'TRİLYON'];
  const chunkToWords = (c) => {
    const parts = [];
    const h = Math.floor(c / 100);
    if (h === 1) parts.push('YÜZ');
    else if (h > 1) parts.push(ones[h] + ' YÜZ');
    c %= 100;
    const t = Math.floor(c / 10);
    if (t > 0) parts.push(tens[t]);
    const o = c % 10;
    if (o > 0) parts.push(ones[o]);
    return parts.join(' ');
  };
  const words = [];
  let rem = n, scaleIdx = 0;
  while (rem > 0 && scaleIdx < scales.length) {
    const chunk = rem % 1000;
    if (chunk > 0) {
      if (scaleIdx === 1 && chunk === 1) {
        words.unshift('BİN');
      } else {
        const w = chunkToWords(chunk);
        words.unshift(scales[scaleIdx] ? `${w} ${scales[scaleIdx]}` : w);
      }
    }
    rem = Math.floor(rem / 1000);
    scaleIdx++;
  }
  return words.join(' ');
}

function amountToWords(amount, isTr) {
  const rounded = Math.round(parseFloat(amount) || 0);
  if (isTr) return `YALNIZ ${numberToWordsTr(rounded)} NAİRA`;
  return `${numberToWordsEn(rounded)} NAIRA ONLY`;
}

function hexToSoftBg(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#eff6ff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.08)`;
}

function getStoreProfile(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  rows.forEach(r => { map[r.key] = r.value; });
  const toBool = (val, def = true) => {
    if (val === undefined || val === null || val === '') return def;
    return val === '1' || val === 'true' || val === true;
  };
  const phone = map.doc_phone || map.store_phone || '';
  const address = map.doc_address || map.store_address || '';
  const emailWeb = map.doc_email_web || map.store_email || '';
  return {
    name: map.store_name || 'AykarLite',
    sub: map.store_sub || 'Software',
    logo: map.store_logo || 'A',
    logoImage: map.store_logo_image || '',
    docLogoImage: map.doc_logo_image || '',
    phone,
    address,
    storeEmail: map.store_email || '',
    docTaxId: map.doc_tax_id || '',
    docEmailWeb: emailWeb,
    docInvoiceTitle: map.doc_invoice_title || '',
    docWaybillTitle: map.doc_waybill_title || '',
    docWaybillPrefix: map.doc_waybill_prefix || 'WB-',
    docAccentColor: /^#[0-9a-fA-F]{6}$/.test(map.doc_accent_color || '') ? map.doc_accent_color : '#1e3a8a',
    docBankDetails: map.doc_bank_details || '',
    docInvoiceTerms: map.doc_invoice_terms || '',
    docWaybillClause: map.doc_waybill_clause || '',
    docFooterNote: map.doc_footer_note || '',
    docVatRate: (map.doc_vat_rate !== undefined && map.doc_vat_rate !== null && map.doc_vat_rate !== '') ? Math.max(0, parseFloat(map.doc_vat_rate) || 0) : 0,
    docShowLogo: toBool(map.doc_show_logo, true),
    docShowPayments: toBool(map.doc_show_payments, false),
    docShowSignatures: toBool(map.doc_show_signatures, true),
    docShowWaybillChecks: toBool(map.doc_show_waybill_checks, true)
  };
}

function buildContactBlockHtml(store, isTr) {
  const lines = [];
  if (store.address) lines.push(esc(store.address));
  const telLine = [];
  if (store.phone) telLine.push((isTr ? 'Tel: ' : 'Phone: ') + esc(store.phone));
  if (store.storeEmail) telLine.push(esc(store.storeEmail));
  if (store.docEmailWeb && store.docEmailWeb !== store.storeEmail) telLine.push(esc(store.docEmailWeb));
  if (telLine.length > 0) lines.push(telLine.join(' &nbsp;•&nbsp; '));
  if (store.docTaxId) lines.push(`<strong>${isTr ? 'Vergi / Sicil No:' : 'Tax / Reg ID:'}</strong> ${esc(store.docTaxId)}`);
  if (lines.length === 0) return '';
  return `<div class="store-contact">${lines.join('<br>')}</div>`;
}

function parseItemsToLines(itemsStr, db = null) {
  const raw = String(itemsStr || '').trim();
  if (!raw) return [];
  let productPriceMap = null;
  if (db) {
    productPriceMap = new Map();
    // 1. Load from historical sales (single-item sales & @ priced sales) as fallback memory
    try {
      const sRows = db.prepare('SELECT items, total_amount FROM sales WHERE total_amount > 0 ORDER BY id DESC').all();
      sRows.forEach(s => {
        const sRaw = String(s.items || '').trim();
        if (!sRaw) return;
        const sParts = sRaw.split(/[,\n]+/).map(x => x.trim()).filter(Boolean);
        sParts.forEach(sp => {
          const mp = sp.match(/@\s*[₦$€£]?\s*([\d.,]+)\s*$/);
          if (mp) {
            const pr = parseFloat(mp[1].replace(/[.,]/g, '')) || 0;
            const nm = sp.replace(mp[0], '').replace(/\((\d+)\s*(?:PCS?\.?|ADET|UNITS?|SET)?\)/i, '').trim().toUpperCase();
            if (nm && pr > 0 && !productPriceMap.has(nm)) productPriceMap.set(nm, pr);
          }
        });
        if (sParts.length === 1) {
          const single = sParts[0].replace(/@\s*[₦$€£]?\s*([\d.,]+)\s*$/, '').trim();
          let q = 1;
          let nm = single;
          const mP = single.match(/\((\d+)\s*(?:PCS?\.?|ADET|UNITS?|SET)?\)/i);
          if (mP) { q = Math.max(1, parseInt(mP[1], 10) || 1); nm = single.replace(mP[0], '').trim(); }
          const key = nm.toUpperCase();
          if (key && !productPriceMap.has(key)) {
            productPriceMap.set(key, Math.round((parseFloat(s.total_amount) || 0) / q));
          }
        }
      });
    } catch (_) {}
    // 2. Override with Inventory & Stock products (highest priority catalog prices)
    try {
      const pRows = db.prepare('SELECT name, sale_price FROM products WHERE sale_price > 0').all();
      pRows.forEach(p => {
        if (p.name) productPriceMap.set(String(p.name).trim().toUpperCase(), parseFloat(p.sale_price) || 0);
      });
    } catch (_) {}
  }
  const parts = raw.split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
  return parts.map(part => {
    let working = part;
    let unitPrice = null;
    const mPrice = working.match(/@\s*[₦$€£]?\s*([\d.,]+)\s*$/);
    if (mPrice) {
      const digits = mPrice[1].replace(/[.,]/g, '');
      const parsed = parseFloat(digits);
      if (parsed > 0) unitPrice = parsed;
      working = working.replace(mPrice[0], '').trim();
    }
    let name = working;
    let qty = 1;
    const mParen = working.match(/\((\d+)\s*(?:PCS?\.?|ADET|UNITS?|SET)?\)/i);
    if (mParen) {
      qty = Math.max(1, parseInt(mParen[1], 10) || 1);
      name = working.replace(mParen[0], '').trim();
    } else {
      const mTrail = working.match(/\b(?:x|×)\s*(\d+)\b/i) || working.match(/\b(\d+)\s*(?:PCS?\.?|ADET|UNITS?)\b/i);
      if (mTrail) {
        qty = Math.max(1, parseInt(mTrail[1], 10) || 1);
        name = working.replace(mTrail[0], '').trim();
      }
    }
    const cleanName = name || working || part;
    const isGift = /\b(GIFT|HEDİYE|HEDIYE)\b/i.test(cleanName);
    if (isGift && unitPrice === null) {
      return { name: cleanName, qty, unitPrice: 0, lineTotal: 0, isGift: true };
    }
    if (unitPrice === null && productPriceMap) {
      const matched = productPriceMap.get(cleanName.trim().toUpperCase());
      if (matched > 0) unitPrice = matched;
    }
    const lineTotal = unitPrice !== null ? unitPrice * qty : null;
    return { name: cleanName, qty, unitPrice, lineTotal, isGift: false };
  });
}

function buildLogoHtml(store) {
  const imgSrc = (store.docLogoImage && store.docLogoImage.startsWith('data:image'))
    ? store.docLogoImage
    : ((store.logoImage && store.logoImage.startsWith('data:image')) ? store.logoImage : '');
  if (imgSrc) {
    return `<div class="logo-img-wrap"><img src="${imgSrc}" alt="Logo"></div>`;
  }
  const rawBadge = (store.logo || store.name || 'A').trim().slice(0, 16);
  const badgeLen = rawBadge.length;
  const badgeFont = badgeLen <= 1 ? '26px' : (badgeLen === 2 ? '21px' : (badgeLen <= 4 ? '14px' : (badgeLen <= 7 ? '11px' : '9px')));
  return `<div class="logo-badge" style="background:#ffffff; color:#0f172a; border:2px solid #cbd5e1; position:relative; flex-direction:column; gap:2px; padding:0 4px;">
    <span style="line-height:1; font-size:${badgeFont};">${esc(rawBadge)}</span>
    <span style="width:22px; height:3.5px; background:#f59e0b; border-radius:2px; display:block;"></span>
  </div>`;
}

function sharedBaseCss(accentColor, accentBg) {
  return `
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', system-ui, -apple-system, Arial, sans-serif;
      background: #e2e8f0;
      color: #0f172a;
      padding: 24px 16px 40px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      max-width: 210mm;
      margin: 0 auto 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      background: #0f172a;
      color: #f8fafc;
      padding: 10px 16px;
      border-radius: 10px;
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.25);
    }
    .toolbar-title { font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
    .toolbar-actions { display: flex; gap: 8px; }
    .btn {
      border: none;
      border-radius: 7px;
      padding: 7px 14px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-print { background: #f59e0b; color: #0f172a; }
    .btn-wa { background: #10b981; color: #ffffff; }
    .btn-close { background: rgba(255,255,255,0.14); color: #fff; }
    .sheet {
      max-width: 210mm;
      min-height: 272mm;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 10px;
      box-shadow: 0 16px 40px rgba(15, 23, 42, 0.16);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .top-stripe { height: 7px; background: linear-gradient(90deg, #0f172a, ${accentColor}, #f59e0b); }
    .sheet-inner { padding: 20px 26px 18px; display: flex; flex-direction: column; flex: 1; }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      padding-bottom: 14px;
      border-bottom: 2px solid #e2e8f0;
    }
    .brand-block { display: flex; align-items: flex-start; gap: 14px; max-width: 60%; }
    .logo-badge {
      width: 58px; height: 58px; border-radius: 14px;
      background: #0f172a; color: #fff;
      display: flex; align-items: center; justify-content: center;
      font-size: 26px; font-weight: 900; letter-spacing: 0.5px;
      border-bottom: 4px solid #f59e0b; flex-shrink: 0;
    }
    .logo-img-wrap {
      width: 64px; height: 64px; border-radius: 12px;
      border: 1px solid #e2e8f0; background: #fff; padding: 4px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .logo-img-wrap img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .store-name { font-size: 20px; font-weight: 900; color: #0f172a; letter-spacing: -0.3px; line-height: 1.15; }
    .store-sub { font-size: 11.5px; font-weight: 700; color: ${accentColor}; text-transform: uppercase; letter-spacing: 0.8px; margin-top: 2px; }
    .store-contact { font-size: 11px; color: #475569; margin-top: 5px; line-height: 1.45; }
    .doc-stamp { text-align: right; }
    .doc-type {
      display: inline-block;
      background: ${accentBg};
      color: ${accentColor};
      border: 1.5px solid ${accentColor};
      padding: 5px 12px;
      border-radius: 7px;
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.8px;
    }
    .doc-no { font-size: 17px; font-weight: 900; color: #0f172a; margin-top: 8px; }
    .doc-date { font-size: 11.5px; color: #475569; margin-top: 2px; font-weight: 600; }
    .status-pill {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.5px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-top: 18px;
    }
    .meta-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
      padding: 12px 15px;
    }
    .meta-card-title {
      font-size: 10px;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      margin-bottom: 8px;
      padding-bottom: 5px;
      border-bottom: 1px solid #e2e8f0;
    }
    .meta-row { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; margin-bottom: 5px; }
    .meta-row:last-child { margin-bottom: 0; }
    .meta-lbl { color: #64748b; font-weight: 600; }
    .meta-val { color: #0f172a; font-weight: 700; text-align: right; }
    .items-section { margin-top: 20px; }
    table.items-tbl { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
    table.items-tbl thead th {
      background: #0f172a;
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 10px 12px;
      text-align: left;
    }
    table.items-tbl tbody td {
      padding: 10px 12px;
      font-size: 12.5px;
      border-bottom: 1px solid #e2e8f0;
      color: #0f172a;
      vertical-align: middle;
    }
    table.items-tbl tbody tr:nth-child(even) { background: #f8fafc; }
    table.items-tbl tbody tr:last-child td { border-bottom: none; }
    .notes-box {
      margin-top: 14px;
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-left: 4px solid #f59e0b;
      border-radius: 7px;
      padding: 10px 14px;
      font-size: 11.5px;
      color: #78350f;
      line-height: 1.45;
    }
    .summary-row {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 18px;
      margin-top: 18px;
      align-items: start;
    }
    .payments-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
      padding: 12px 14px;
    }
    .payments-title { font-size: 10.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 8px; }
    .pay-line { display: flex; justify-content: space-between; font-size: 11.5px; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; }
    .pay-line:last-child { border-bottom: none; }
    .totals-box {
      border: 1.5px solid #cbd5e1;
      border-radius: 9px;
      overflow: hidden;
    }
    .tot-line {
      display: flex;
      justify-content: space-between;
      padding: 9px 14px;
      font-size: 12.5px;
      border-bottom: 1px solid #e2e8f0;
    }
    .tot-line.grand {
      background: #0f172a;
      color: #ffffff;
      font-size: 14px;
      font-weight: 900;
      border-bottom: none;
    }
    .declaration-box {
      margin-top: 18px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 11px 14px;
      font-size: 11.5px;
      color: #334155;
      line-height: 1.5;
    }
    .sig-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: auto; padding-top: 34px; }
    .sig-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-top: auto; padding-top: 30px; }
    .sig-box { text-align: center; }
    .sig-line { border-top: 1.5px solid #64748b; padding-top: 7px; font-size: 11.5px; font-weight: 800; color: #0f172a; }
    .sig-sub { font-size: 10px; color: #64748b; margin-top: 2px; }
    .doc-footer {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #94a3b8;
    }
    .chk-box {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 1.8px solid #475569;
      border-radius: 3px;
      vertical-align: middle;
    }
    .bill-to-card {
      margin-top: 12px;
      padding: 10px 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 4px solid ${accentColor};
      border-radius: 7px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .bill-to-label {
      font-size: 9.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #64748b;
      margin-bottom: 3px;
    }
    .bill-to-name {
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.2;
    }
    .bill-to-phone {
      font-size: 11.5px;
      font-weight: 600;
      color: #475569;
      margin-top: 2px;
    }
    .items-tbl.compact td { padding: 6px 10px; font-size: 11.5px; }
    .items-tbl.compact th { padding: 7px 10px; font-size: 10px; }
    .amount-words-box {
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 7px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      font-size: 10.5px;
      color: #0f172a;
      display: flex;
      gap: 8px;
      align-items: baseline;
    }
    .amount-words-lbl {
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #475569;
      white-space: nowrap;
      font-size: 9.5px;
    }
    .amount-words-val {
      font-weight: 700;
      color: #0f172a;
      letter-spacing: 0.2px;
    }
    .unit-price-input {
      width: 112px;
      text-align: right;
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 5px;
      padding: 2px 4px;
      outline: none;
      transition: border-color 0.15s, background 0.15s;
    }
    .unit-price-input:hover {
      border-color: #cbd5e1;
      background: #f8fafc;
    }
    .unit-price-input:focus {
      border-color: ${accentColor};
      background: #ffffff;
    }
    .btn { white-space: nowrap; }
    .btn-save-prices { background: #2563eb; color: #fff; }
    .btn-save-prices:hover { background: #1d4ed8; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; border-radius: 0; max-width: none; width: 210mm; min-height: 296mm; }
      .sheet-inner { padding: 12mm 14mm 10mm; }
      .unit-price-input { border: none !important; padding: 0 !important; background: transparent !important; }
      .unit-price-input::placeholder { color: transparent !important; }
      .items-tbl.no-item-prices .col-price { display: none !important; }
      .sig-grid-2 { margin-top: 22px !important; }
      .sig-line { margin-top: 26px !important; }
    }
  `;
}

function loadStructuredSaleItems(db, sale) {
  if (db && sale && sale.id) {
    try {
      const dbRows = db.prepare('SELECT name, qty, unit_price FROM sale_items WHERE sale_id = ? ORDER BY sort_order ASC, id ASC').all(sale.id);
      if (Array.isArray(dbRows) && dbRows.length > 0) {
        return dbRows.map(r => {
          const nm = String(r.name || '').trim();
          const qty = Math.max(1, parseInt(r.qty, 10) || 1);
          const up = (r.unit_price !== null && r.unit_price !== undefined && Number(r.unit_price) >= 0) ? Number(r.unit_price) : null;
          const isGift = /\bgift\b|\bhediye\b|\bfree\b/i.test(nm) && (up === 0 || up === null);
          const unitPrice = isGift ? 0 : (up !== null && up > 0 ? up : null);
          return {
            name: nm,
            qty,
            unitPrice,
            lineTotal: unitPrice !== null ? unitPrice * qty : null,
            isGift
          };
        });
      }
    } catch (_) {}
  }
  const parsed = parseItemsToLines(sale && sale.items, db);
  // Also normalize leading "2x ITEM" when parsed qty remained 1
  return parsed.map(it => {
    const m = String(it.name || '').match(/^(\d+)\s*[xX×]\s+(.+)$/);
    if (m && it.qty === 1) {
      const q = Math.max(1, parseInt(m[1], 10) || 1);
      const cleanName = m[2].trim();
      const unitPrice = it.unitPrice;
      return {
        ...it,
        name: cleanName,
        qty: q,
        lineTotal: unitPrice !== null ? unitPrice * q : it.lineTotal
      };
    }
    return it;
  });
}

function generateInvoiceHtml(db, sale, payments, lang = 'tr', autoPrint = false) {
  const isTr = lang === 'tr';
  const store = getStoreProfile(db);
  const items = loadStructuredSaleItems(db, sale);
  const total = parseFloat(sale.total_amount) || 0;
  const paid = parseFloat(sale.paid_amount) || 0;
  const balance = parseFloat(sale.balance) || Math.max(0, total - paid);

  // If single line item has no explicit unit price, derive from sale total
  if (items.length === 1 && items[0].unitPrice === null && total > 0) {
    items[0].unitPrice = Math.round(total / (items[0].qty || 1));
    items[0].lineTotal = total;
  }

  const canEditPrices = !!(sale.id && Number(sale.id) > 0);
  const hasAnyItemPrice = items.some(it => it.unitPrice !== null && it.unitPrice > 0);
  const isCompactTable = items.length > 7;
  const vatRate = Number(store.docVatRate) || 0;
  const explicitDiscount = Math.max(0, parseFloat(sale.discount_amount) || 0);
  const linesSum = items.reduce((s, it) => s + (it.lineTotal !== null ? Number(it.lineTotal) : 0), 0);
  const inferredDiscount = (explicitDiscount === 0 && hasAnyItemPrice && linesSum > total + 0.5) ? Math.round(linesSum - total) : explicitDiscount;
  const netBeforeVat = vatRate > 0 ? Math.round(total / (1 + vatRate / 100)) : total;
  const vatAmount = vatRate > 0 ? Math.max(0, Math.round(total - netBeforeVat)) : 0;
  const subtotalAmount = inferredDiscount > 0 ? (netBeforeVat + inferredDiscount) : netBeforeVat;
  const wordsText = amountToWords(total, isTr);

  const itemRowsHtml = items.length > 0
    ? items.map((it, i) => `
        <tr data-item-idx="${i}" data-item-name="${esc(it.name)}" data-item-qty="${it.qty}">
          <td style="width:36px; text-align:center; font-weight:700; color:#64748b;">${i + 1}</td>
          <td style="font-weight:600;">${esc(it.name)}</td>
          <td style="width:60px; text-align:center; font-weight:800;">${it.qty}</td>
          <td class="col-price" style="width:128px; text-align:right; font-weight:600; color:#334155;">
            ${it.isGift
              ? `<span style="color:#15803d; font-weight:700; font-size:11px;">${isTr ? 'HEDİYE' : 'GIFT'}</span>`
              : (canEditPrices
                ? `<input type="text" class="unit-price-input" data-idx="${i}" value="${it.unitPrice !== null ? fmtMoney(it.unitPrice) : ''}" placeholder="${isTr ? 'Fiyat gir' : 'Enter price'}" oninput="onUnitPriceInput(this)" onblur="formatUnitPriceInput(this)">`
                : (it.unitPrice !== null ? fmtMoney(it.unitPrice) : '—'))}
          </td>
          <td class="col-price line-total-cell" data-idx="${i}" style="width:132px; text-align:right; font-weight:800; color:#0f172a;">${it.isGift ? fmtMoney(0) : (it.lineTotal !== null ? fmtMoney(it.lineTotal) : '—')}</td>
        </tr>
      `).join('')
    : `<tr><td colspan="5" style="text-align:center; color:#64748b; padding:16px;">${esc(sale.items || '-')}</td></tr>`;

  // Payment breakdown: initial deposit + balance payments
  const balSum = (payments || []).reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
  const initialDeposit = Math.max(0, paid - balSum);
  const paymentLines = [];
  if (initialDeposit > 0) {
    paymentLines.push({
      date: sale.date || '-',
      method: sale.payment_method || '-',
      label: isTr ? 'İlk Peşinat / Ödeme' : 'Initial Payment',
      amount: initialDeposit
    });
  }
  (payments || []).forEach(p => {
    paymentLines.push({
      date: p.payment_date || '-',
      method: p.payment_method || '-',
      label: p.notes || (isTr ? 'Bakiye Ödemesi' : 'Balance Payment'),
      amount: parseFloat(p.amount) || 0
    });
  });

  const payHistoryHtml = paymentLines.length > 0
    ? paymentLines.map(pl => `
        <div class="pay-line">
          <span><strong>${esc(pl.date)}</strong> • ${esc(pl.label)} <span style="color:#64748b;">(${esc(pl.method)})</span></span>
          <strong style="color:#15803d;">${fmtMoney(pl.amount)}</strong>
        </div>
      `).join('')
    : `<div style="font-size:11.5px; color:#64748b;">${isTr ? 'Henüz ödeme kaydı yok.' : 'No payments recorded yet.'}</div>`;

  const printDate = new Date().toLocaleString(isTr ? 'tr-TR' : 'en-GB');
  const invoiceAccent = store.docAccentColor || '#1e3a8a';
  const invoiceTitle = store.docInvoiceTitle || (isTr ? 'SATIŞ FATURASI / MAKBUZ' : 'SALES INVOICE / RECEIPT');
  const footerLeft = store.docFooterNote || `${store.name} — ${isTr ? 'Resmi Satış Makbuzu' : 'Official Sales Receipt'}`;
  const bankDetailsHtml = store.docBankDetails
    ? `<div class="declaration-box" style="margin-top:12px; background:#eff6ff; border-color:#bfdbfe;">
         <strong style="color:#1e3a8a;">&#127974; ${isTr ? 'Banka & Ödeme Hesap Bilgileri:' : 'Bank & Payment Account Details:'}</strong><br>
         <span style="white-space:pre-line;">${esc(store.docBankDetails)}</span>
       </div>`
    : '';
  const termsHtml = store.docInvoiceTerms
    ? `<div class="declaration-box" style="margin-top:12px;">
         <strong>${isTr ? 'Şartlar & Garanti Notu:' : 'Terms & Conditions:'}</strong><br>
         <span style="white-space:pre-line;">${esc(store.docInvoiceTerms)}</span>
       </div>`
    : '';

  const copyPdfScript = (sale.id && Number(sale.id) > 0) ? `
  <script>
    var pricesDirty = false;
    function parseNaira(val) {
      var digits = String(val || '').replace(/[^\\d]/g, '');
      return digits ? parseInt(digits, 10) : 0;
    }
    function fmtNaira(num) {
      return '₦ ' + Math.round(num).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
    }
    function onUnitPriceInput(inp) {
      pricesDirty = true;
      var idx = inp.getAttribute('data-idx');
      var tr = document.querySelector('tr[data-item-idx="' + idx + '"]');
      var qty = parseInt(tr ? tr.getAttribute('data-item-qty') : '1', 10) || 1;
      var price = parseNaira(inp.value);
      var cell = document.querySelector('.line-total-cell[data-idx="' + idx + '"]');
      if (cell) cell.textContent = price > 0 ? fmtNaira(price * qty) : '—';
      var tbl = document.querySelector('.items-tbl');
      if (tbl) {
        var anyVal = Array.prototype.slice.call(document.querySelectorAll('.unit-price-input')).some(function(el) { return parseNaira(el.value) > 0; });
        tbl.classList.toggle('no-item-prices', !anyVal);
      }
    }
    function formatUnitPriceInput(inp) {
      var price = parseNaira(inp.value);
      inp.value = price > 0 ? fmtNaira(price) : '';
    }
    async function saveInvoiceItemPrices(btn, silent) {
      var rows = Array.prototype.slice.call(document.querySelectorAll('tr[data-item-idx]'));
      var payload = rows.map(function(tr) {
        var idx = tr.getAttribute('data-item-idx');
        var inp = document.querySelector('.unit-price-input[data-idx="' + idx + '"]');
        return {
          name: tr.getAttribute('data-item-name') || '',
          qty: parseInt(tr.getAttribute('data-item-qty'), 10) || 1,
          unitPrice: inp ? parseNaira(inp.value) : 0
        };
      });
      var orig = btn ? btn.innerHTML : '';
      if (btn) { btn.disabled = true; btn.innerHTML = '${isTr ? '⏳ Kaydediliyor...' : '⏳ Saving...'}'; }
      try {
        var res = await fetch('/api/sales/${sale.id}/item-prices', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: payload })
        });
        var data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'Save error');
        pricesDirty = false;
        if (btn) {
          btn.innerHTML = '${isTr ? '✅ Fiyatlar Kaydedildi!' : '✅ Prices Saved!'}';
          setTimeout(function() { btn.innerHTML = orig; btn.disabled = false; }, 2200);
        }
        return true;
      } catch (e) {
        if (!silent) alert('${isTr ? 'Fiyat kaydetme hatası: ' : 'Save error: '}' + e.message);
        if (btn) { btn.innerHTML = orig; btn.disabled = false; }
        return false;
      }
    }
    async function copyDocPdfForWhatsApp(btn) {
      if (pricesDirty) await saveInvoiceItemPrices(null, true);
      var orig = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '${isTr ? '⏳ PDF Hazırlanıyor...' : '⏳ Preparing PDF...'}';
      try {
        var res = await fetch('/api/sales/${sale.id}/copy-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'invoice', lang: '${isTr ? 'tr' : 'en'}' })
        });
        var data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'PDF error');
        if (data.copiedToClipboard) {
          btn.innerHTML = ${JSON.stringify(isTr ? "✅ Kopyalandı — WhatsApp'ta Ctrl+V!" : '✅ Copied — Ctrl+V in WhatsApp!')};
        } else if (data.downloadUrl) {
          window.location.href = data.downloadUrl;
          btn.innerHTML = '${isTr ? '📄 PDF İndirildi!' : '📄 PDF Downloaded!'}';
        }
        setTimeout(function() { btn.innerHTML = orig; btn.disabled = false; }, 3200);
      } catch (e) {
        alert('${isTr ? 'PDF kopyalama hatası: ' : 'PDF copy error: '}' + e.message);
        btn.innerHTML = orig;
        btn.disabled = false;
      }
    }
  </script>` : '';

  return `<!DOCTYPE html>
<html lang="${isTr ? 'tr' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>${isTr ? 'Fatura' : 'Invoice'} - ${esc(sale.receipt_no)}</title>
  <style>${sharedBaseCss(invoiceAccent, hexToSoftBg(invoiceAccent))}</style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-title">&#129534; ${isTr ? 'Satış Faturası / Makbuz Önizleme' : 'Sales Invoice / Receipt Preview'} — ${esc(sale.receipt_no)}</div>
    <div class="toolbar-actions">
      ${canEditPrices ? `<button class="btn btn-save-prices" onclick="saveInvoiceItemPrices(this, false)">&#128190; ${isTr ? 'Fiyatları Kaydet' : 'Save Prices'}</button>` : ''}
      ${canEditPrices ? `<button class="btn btn-wa" onclick="copyDocPdfForWhatsApp(this)">&#128206; ${isTr ? 'WhatsApp PDF Kopyala' : 'Copy PDF (WhatsApp)'}</button>` : ''}
      <button class="btn btn-print" onclick="window.print()">&#128424;&#65039; ${isTr ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF'}</button>
      <button class="btn btn-close" onclick="window.close()">${isTr ? 'Kapat' : 'Close'}</button>
    </div>
  </div>

  <div class="sheet">
    <div class="top-stripe"></div>
    <div class="sheet-inner">
      <div class="doc-header">
        <div class="brand-block">
          ${store.docShowLogo ? buildLogoHtml(store) : ''}
          <div>
            <div class="store-name">${esc(store.name)}</div>
            <div class="store-sub">${esc(store.sub)}</div>
            ${buildContactBlockHtml(store, isTr)}
          </div>
        </div>
        <div class="doc-stamp">
          <div class="doc-type">${esc(invoiceTitle)}</div>
          <div class="doc-no">${esc(sale.receipt_no)}</div>
          <div class="doc-date">${isTr ? 'Tarih:' : 'Date:'} ${esc(sale.date || '-')}</div>
        </div>
      </div>

      <div class="bill-to-card">
        <div>
          <div class="bill-to-label">${isTr ? 'MÜŞTERİ / FATURA EDİLEN' : 'BILL TO / CUSTOMER'}</div>
          <div class="bill-to-name">${esc(sale.customer_name || '-')}</div>
          ${sale.phone ? `<div class="bill-to-phone">${isTr ? 'Tel:' : 'Phone:'} ${esc(sale.phone)}</div>` : ''}
        </div>
      </div>

      <div class="items-section" style="margin-top: 12px;">
        <table class="items-tbl${isCompactTable ? ' compact' : ''}${hasAnyItemPrice ? '' : ' no-item-prices'}">
          <thead>
            <tr>
              <th style="width:36px; text-align:center;">#</th>
              <th>${isTr ? 'Satın Alınan Ürünler / Açıklama' : 'Purchased Items / Description'}</th>
              <th style="width:60px; text-align:center;">${isTr ? 'Adet' : 'Qty'}</th>
              <th class="col-price" style="width:128px; text-align:right;">${isTr ? 'Birim Fiyat' : 'Unit Price'}</th>
              <th class="col-price" style="width:132px; text-align:right;">${isTr ? 'Toplam Tutar' : 'Line Total'}</th>
            </tr>
          </thead>
          <tbody>
            ${itemRowsHtml}
          </tbody>
        </table>
      </div>

      ${sale.notes ? `<div class="notes-box"><strong>${isTr ? 'Notlar:' : 'Notes:'}</strong> ${esc(sale.notes)}</div>` : ''}

      <div class="summary-row" style="${store.docShowPayments ? '' : 'grid-template-columns: 1fr;'}">
        ${store.docShowPayments ? `
        <div class="payments-box">
          <div class="payments-title">${isTr ? 'Ödeme Geçmişi & Kanalı' : 'Payment History & Channel'}</div>
          ${payHistoryHtml}
        </div>` : ''}
        <div class="totals-box" style="${store.docShowPayments ? '' : 'max-width: 340px; margin-left: auto; width: 100%;'}">
          <div class="tot-line">
            <span style="color:#64748b; font-weight:600;">${isTr ? 'Ara Toplam' : 'Subtotal'}</span>
            <strong style="color:#334155;">${fmtMoney(subtotalAmount)}</strong>
          </div>
          <div class="tot-line">
            <span style="color:#64748b; font-weight:600;">${isTr ? 'İndirim (Discount)' : 'Discount'}</span>
            <strong style="color:${inferredDiscount > 0 ? '#dc2626' : '#64748b'};">${inferredDiscount > 0 ? '-' + fmtMoney(inferredDiscount) : fmtMoney(0)}</strong>
          </div>
          <div class="tot-line">
            <span style="color:#64748b; font-weight:600;">${vatRate > 0 ? (isTr ? `KDV (%${vatRate})` : `VAT (${vatRate}%)`) : (isTr ? 'KDV (VAT)' : 'VAT / Tax')}</span>
            <strong style="color:#334155;">${fmtMoney(vatAmount)}</strong>
          </div>
          <div class="tot-line">
            <span style="color:#0f172a; font-weight:800;">${isTr ? 'Genel Toplam' : 'Total Amount'}</span>
            <strong style="color:#0f172a;">${fmtMoney(total)}</strong>
          </div>
          <div class="tot-line">
            <span style="color:#15803d; font-weight:700;">${isTr ? 'Toplam Ödenen' : 'Total Paid'}</span>
            <strong style="color:#15803d;">${fmtMoney(paid)}</strong>
          </div>
          <div class="tot-line grand">
            <span>${isTr ? 'KALAN BAKİYE' : 'BALANCE DUE'}</span>
            <span style="color:${balance > 0 ? '#fbbf24' : '#4ade80'};">${fmtMoney(balance)}</span>
          </div>
        </div>
      </div>

      <div class="amount-words-box">
        <span class="amount-words-lbl">${isTr ? 'Yazı ile:' : 'Amount in Words:'}</span>
        <span class="amount-words-val">${esc(wordsText)}</span>
      </div>

      ${bankDetailsHtml}
      ${termsHtml}

      ${store.docShowSignatures ? `
      <div class="sig-grid-2">
        <div class="sig-box">
          <div class="sig-line">${isTr ? 'Yetkili İmza & Kaşe' : 'Authorized Signature & Stamp'}</div>
          <div class="sig-sub">${esc(store.name)}</div>
        </div>
        <div class="sig-box">
          <div class="sig-line">${isTr ? 'Müşteri İmzası' : 'Customer Signature'}</div>
          <div class="sig-sub">${esc(sale.customer_name)}</div>
        </div>
      </div>` : '<div style="margin-top:auto;"></div>'}

      <div class="doc-footer">
        <span>${esc(footerLeft)}</span>
        <span>${isTr ? 'Yazdırma:' : 'Printed:'} ${esc(printDate)}</span>
      </div>
    </div>
  </div>
  ${copyPdfScript}
  ${autoPrint ? '<script>window.onload = function() { setTimeout(function(){ window.print(); }, 250); };</script>' : ''}
</body>
</html>`;
}

function generateWaybillHtml(db, info, lang = 'tr', autoPrint = false) {
  const isTr = lang === 'tr';
  const store = getStoreProfile(db);
  const items = parseItemsToLines(info.items);
  const totalQty = items.reduce((acc, it) => acc + it.qty, 0);

  const wbPrefix = (store.docWaybillPrefix || 'WB-').trim();
  const waybillNo = info.waybill_no || (wbPrefix + String(info.receipt_no || info.id || '0001').replace(/[^A-Z0-9]/gi, ''));
  const waybillTitle = store.docWaybillTitle || (isTr ? 'SEVK İRSALİYESİ / WAYBILL' : 'WAYBILL / DELIVERY NOTE');
  const waybillAccent = store.docAccentColor && store.docAccentColor !== '#1e3a8a' ? store.docAccentColor : '#b45309';
  const footerLeft = store.docFooterNote || `${store.name} — ${isTr ? 'Resmi Sevk İrsaliyesi' : 'Official Waybill / Delivery Note'}`;
  const defaultClause = isTr
    ? 'Yukarıda adet ve detayları belirtilen tüm ürünler eksiksiz, hasarsız ve kontrol edilerek teslim alınmıştır. Bu belge yalnızca sevk irsaliyesidir, fiyat bilgisi içermez.'
    : 'All goods listed above have been inspected and received in complete and good condition. This document serves strictly as a Waybill / Delivery Note (non-priced).';
  const clauseText = store.docWaybillClause || defaultClause;

  const colCount = store.docShowWaybillChecks ? 4 : 3;
  const itemRowsHtml = items.length > 0
    ? items.map((it, i) => `
        <tr>
          <td style="width:42px; text-align:center; font-weight:700; color:#64748b;">${i + 1}</td>
          <td style="font-weight:600;">${esc(it.name)}</td>
          <td style="width:85px; text-align:center; font-weight:800;">${it.qty}</td>
          ${store.docShowWaybillChecks ? '<td style="width:110px; text-align:center;"><span class="chk-box"></span></td>' : ''}
        </tr>
      `).join('')
    : `<tr><td colspan="${colCount}" style="text-align:center; color:#64748b; padding:16px;">${esc(info.items || '-')}</td></tr>`;

  const printDate = new Date().toLocaleString(isTr ? 'tr-TR' : 'en-GB');
  const wbCopyUrl = info.copyPdfEndpoint || '';
  const wbCopyScript = wbCopyUrl ? `
  <script>
    async function copyWbPdfForWhatsApp(btn) {
      var orig = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '${isTr ? '⏳ PDF Hazırlanıyor...' : '⏳ Preparing PDF...'}';
      try {
        var res = await fetch('${wbCopyUrl}', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'waybill', lang: '${isTr ? 'tr' : 'en'}' })
        });
        var data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'PDF error');
        if (data.copiedToClipboard) {
          btn.innerHTML = ${JSON.stringify(isTr ? "✅ Kopyalandı — WhatsApp'ta Ctrl+V!" : '✅ Copied — Ctrl+V in WhatsApp!')};
        } else if (data.downloadUrl) {
          window.location.href = data.downloadUrl;
          btn.innerHTML = '${isTr ? '📄 PDF İndirildi!' : '📄 PDF Downloaded!'}';
        }
        setTimeout(function() { btn.innerHTML = orig; btn.disabled = false; }, 3200);
      } catch (e) {
        alert('${isTr ? 'PDF kopyalama hatası: ' : 'PDF copy error: '}' + e.message);
        btn.innerHTML = orig;
        btn.disabled = false;
      }
    }
  </script>` : '';

  return `<!DOCTYPE html>
<html lang="${isTr ? 'tr' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>${isTr ? 'Sevk İrsaliyesi' : 'Waybill'} - ${esc(waybillNo)}</title>
  <style>${sharedBaseCss(waybillAccent, hexToSoftBg(waybillAccent))}</style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-title">&#128666; ${isTr ? 'Sevk İrsaliyesi / Teslimat Belgesi Önizleme' : 'Waybill / Delivery Note Preview'} — ${esc(waybillNo)}</div>
    <div class="toolbar-actions">
      ${wbCopyUrl ? `<button class="btn btn-wa" onclick="copyWbPdfForWhatsApp(this)">&#128206; ${isTr ? 'WhatsApp PDF Kopyala' : 'Copy PDF (WhatsApp)'}</button>` : ''}
      <button class="btn btn-print" onclick="window.print()">&#128424;&#65039; ${isTr ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF'}</button>
      <button class="btn btn-close" onclick="window.close()">${isTr ? 'Kapat' : 'Close'}</button>
    </div>
  </div>

  <div class="sheet">
    <div class="top-stripe"></div>
    <div class="sheet-inner">
      <div class="doc-header">
        <div class="brand-block">
          ${store.docShowLogo ? buildLogoHtml(store) : ''}
          <div>
            <div class="store-name">${esc(store.name)}</div>
            <div class="store-sub">${esc(store.sub)}</div>
            ${buildContactBlockHtml(store, isTr)}
          </div>
        </div>
        <div class="doc-stamp">
          <div class="doc-type">${esc(waybillTitle)}</div>
          <div class="doc-no">${esc(waybillNo)}</div>
          <div class="doc-date">${isTr ? 'Sevk Tarihi:' : 'Dispatch Date:'} ${esc(info.date || '-')}</div>
          <div class="status-pill" style="background:#fef3c7; color:#92400e;">${esc(info.status || (isTr ? 'SEVKİYAT' : 'DISPATCH'))}</div>
        </div>
      </div>

      <div class="meta-grid">
        <div class="meta-card">
          <div class="meta-card-title">${isTr ? 'Alıcı / Müşteri Bilgileri' : 'Consignee / Deliver To'}</div>
          <div class="meta-row"><span class="meta-lbl">${isTr ? 'Alıcı Adı:' : 'Recipient:'}</span><span class="meta-val">${esc(info.customer_name || '-')}</span></div>
          <div class="meta-row"><span class="meta-lbl">${isTr ? 'Telefon:' : 'Phone:'}</span><span class="meta-val">${esc(info.phone || '-')}</span></div>
          <div class="meta-row"><span class="meta-lbl">${isTr ? 'İlgili Makbuz No:' : 'Ref Receipt No:'}</span><span class="meta-val">${esc(info.receipt_no || '-')}</span></div>
        </div>
        <div class="meta-card">
          <div class="meta-card-title">${isTr ? 'Sevkiyat & Taşıma Bilgileri' : 'Dispatch & Transport Details'}</div>
          <div class="meta-row"><span class="meta-lbl">${isTr ? 'Şoför / Ekip:' : 'Driver / Team:'}</span><span class="meta-val">${esc(info.team || '-')}</span></div>
          <div class="meta-row"><span class="meta-lbl">${isTr ? 'Sorumlu Personel:' : 'Staff In-Charge:'}</span><span class="meta-val">${esc(info.in_charge || info.sales_staff || '-')}</span></div>
          <div class="meta-row"><span class="meta-lbl">${isTr ? 'Toplam Parça:' : 'Total Quantity:'}</span><span class="meta-val">${totalQty} ${isTr ? 'Adet' : 'Pcs'}</span></div>
        </div>
      </div>

      <div class="items-section">
        <table class="items-tbl">
          <thead>
            <tr>
              <th style="width:42px; text-align:center;">#</th>
              <th>${isTr ? 'Sevk Edilen Ürünler & Parça Açıklaması' : 'Dispatched Goods / Item Description'}</th>
              <th style="width:85px; text-align:center;">${isTr ? 'Adet' : 'Qty'}</th>
              ${store.docShowWaybillChecks ? `<th style="width:110px; text-align:center;">${isTr ? 'Teslim Onayı' : 'Delivered Check'}</th>` : ''}
            </tr>
          </thead>
          <tbody>
            ${itemRowsHtml}
          </tbody>
        </table>
      </div>

      ${info.notes ? `<div class="notes-box"><strong>${isTr ? 'Teslimat Notu:' : 'Delivery Notes:'}</strong> ${esc(info.notes)}</div>` : ''}

      <div class="declaration-box">
        <strong>${isTr ? 'Teslimat Beyanı:' : 'Delivery Confirmation:'}</strong>
        <span style="white-space:pre-line;">${esc(clauseText)}</span>
      </div>

      ${store.docShowSignatures ? `
      <div class="sig-grid-3">
        <div class="sig-box">
          <div class="sig-line">${isTr ? 'Depo / Hazırlayan' : 'Dispatched By'}</div>
          <div class="sig-sub">${isTr ? 'Ad Soyad & İmza' : 'Name & Signature'}</div>
        </div>
        <div class="sig-box">
          <div class="sig-line">${isTr ? 'Şoför / Teslimat Ekibi' : 'Driver / Courier'}</div>
          <div class="sig-sub">${esc(info.team || (isTr ? 'Ad Soyad & İmza' : 'Name & Signature'))}</div>
        </div>
        <div class="sig-box">
          <div class="sig-line">${isTr ? 'Teslim Alan Müşteri' : 'Received By Customer'}</div>
          <div class="sig-sub">${isTr ? 'Ad Soyad, Tarih & İmza' : 'Name, Date & Signature'}</div>
        </div>
      </div>` : '<div style="margin-top:auto;"></div>'}

      <div class="doc-footer">
        <span>${esc(footerLeft)}</span>
        <span>${isTr ? 'Yazdırma:' : 'Printed:'} ${esc(printDate)}</span>
      </div>
    </div>
  </div>
  ${wbCopyScript}
  ${autoPrint ? '<script>window.onload = function() { setTimeout(function(){ window.print(); }, 250); };</script>' : ''}
</body>
</html>`;
}

module.exports = {
  generateInvoiceHtml,
  generateWaybillHtml
};

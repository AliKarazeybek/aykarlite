const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');

const CUSTOM_DB_PATH = process.env.AYKARLITE_DB_PATH ? path.resolve(process.env.AYKARLITE_DB_PATH) : '';
const DB_PATH = CUSTOM_DB_PATH || path.join(__dirname, 'aykarlite.db');
const LEGACY_DB_PATH = path.join(__dirname, 'turco_store.db');

// Seamless one-time migration from legacy turco_store.db -> aykarlite.db (zero data loss)
if (!CUSTOM_DB_PATH && !fs.existsSync(DB_PATH) && fs.existsSync(LEGACY_DB_PATH)) {
  try {
    fs.renameSync(LEGACY_DB_PATH, DB_PATH);
    if (fs.existsSync(LEGACY_DB_PATH + '-wal')) fs.renameSync(LEGACY_DB_PATH + '-wal', DB_PATH + '-wal');
    if (fs.existsSync(LEGACY_DB_PATH + '-shm')) fs.renameSync(LEGACY_DB_PATH + '-shm', DB_PATH + '-shm');
  } catch (e) {
    console.warn('[DB] Legacy DB rename warning:', e.message);
  }
}

const ACTIVE_DB_PATH = CUSTOM_DB_PATH
  ? CUSTOM_DB_PATH
  : (fs.existsSync(DB_PATH)
    ? DB_PATH
    : (fs.existsSync(LEGACY_DB_PATH) ? LEGACY_DB_PATH : DB_PATH));
const db = new DatabaseSync(ACTIVE_DB_PATH);
db.dbFilePath = ACTIVE_DB_PATH;

// Performance & concurrency tuning: WAL mode eliminates per-write NTFS journal fsync stalls
try {
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA temp_store = MEMORY;');
  db.exec('PRAGMA cache_size = -16000;');
} catch (e) {
  console.warn('[DB] Pragma setup warning:', e.message);
}

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT UNIQUE NOT NULL,
      date TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT,
      total_amount REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      balance REAL DEFAULT 0,
      payment_method TEXT DEFAULT '',
      status TEXT DEFAULT 'BEKLEMEDE',
      sales_staff TEXT NOT NULL,
      items TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_type TEXT DEFAULT 'NAKİT',
      category TEXT DEFAULT 'GENEL',
      staff TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS petty_cash (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      initial_budget REAL DEFAULT 200000,
      current_balance REAL DEFAULT 200000,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT NOT NULL,
      customer_name TEXT,
      phone TEXT,
      delivery_date TEXT,
      items TEXT,
      team TEXT,
      in_charge TEXT,
      sales_staff TEXT,
      picture_uploaded INTEGER DEFAULT 0,
      feedback TEXT,
      customer_feedback TEXT DEFAULT '',
      status TEXT DEFAULT 'BEKLİYOR',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      offer_no TEXT,
      date TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT,
      sales_staff TEXT,
      visiting_to TEXT,
      items TEXT,
      baffi_price REAL DEFAULT 0,
      customer_price REAL DEFAULT 0,
      call_date TEXT,
      status TEXT DEFAULT 'BEKLİYOR',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      phone TEXT,
      purchase_date TEXT,
      receipt_no TEXT,
      item_name TEXT,
      complaint TEXT NOT NULL,
      status TEXT DEFAULT 'PENDING',
      description TEXT,
      resolution_note TEXT,
      resolved_date TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      due_date TEXT,
      priority TEXT DEFAULT 'NORMAL',
      category TEXT DEFAULT 'GENEL',
      assigned_to TEXT,
      is_completed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL DEFAULT 'SALES',
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS product_evaluations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      month TEXT NOT NULL,
      category TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS bank_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      account_type TEXT DEFAULT 'BANK',
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS sale_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      receipt_no TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT DEFAULT '',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS petty_cash_inflows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      source TEXT DEFAULT 'Muhasebe / Merkez',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS daily_closing_summary (
      date TEXT PRIMARY KEY,
      previous_balance REAL DEFAULT 0,
      today_expense REAL DEFAULT 0,
      closing_balance REAL DEFAULT 0,
      notes TEXT,
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS daily_product_tracking (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      sn INTEGER DEFAULT 1,
      item_name TEXT NOT NULL,
      from_location TEXT DEFAULT '',
      to_location TEXT DEFAULT '',
      waybill_no TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS custom_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      active INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(kind, name)
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'OTHER',
      cost_price REAL DEFAULT 0,
      sale_price REAL DEFAULT 0,
      stock_qty INTEGER DEFAULT 0,
      min_stock INTEGER DEFAULT 3,
      unit TEXT DEFAULT 'Adet',
      notes TEXT DEFAULT '',
      image_data TEXT DEFAULT '',
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      movement_type TEXT NOT NULL,
      qty_change INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      ref_no TEXT DEFAULT '',
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS sale_followups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      receipt_no TEXT NOT NULL,
      msg_type TEXT NOT NULL,
      sent_date TEXT NOT NULL,
      note TEXT DEFAULT '',
      staff TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS pr_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      calling_date TEXT DEFAULT '',
      whatsapp_date TEXT DEFAULT '',
      voice_date TEXT DEFAULT '',
      visit_info TEXT DEFAULT '',
      staff_note TEXT DEFAULT '',
      customer_feedback TEXT DEFAULT '',
      staff_name TEXT DEFAULT '',
      status TEXT DEFAULT 'PENDING',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS staff_monthly_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      month_key TEXT NOT NULL,
      staff_name TEXT NOT NULL,
      attended_customers INTEGER DEFAULT 0,
      sales_count INTEGER DEFAULT 0,
      sales_total REAL DEFAULT 0,
      offers_count INTEGER DEFAULT 0,
      offers_sold_count INTEGER DEFAULT 0,
      followup_total INTEGER DEFAULT 0,
      followup_sold INTEGER DEFAULT 0,
      personal_conversion_pct REAL DEFAULT 0,
      attended_share_pct REAL DEFAULT 0,
      store_success_pct REAL DEFAULT 0,
      revenue_share_pct REAL DEFAULT 0,
      expected_amount REAL DEFAULT 0,
      profit_loss_amount REAL DEFAULT 0,
      profit_loss_pct REAL DEFAULT 0,
      manager_note TEXT DEFAULT '',
      snapshot_at TEXT DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(month_key, staff_name)
    );

    CREATE TABLE IF NOT EXISTS customer_followups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      sales_staff TEXT DEFAULT '',
      sales_status TEXT DEFAULT 'Not Sold',
      sold_reason TEXT DEFAULT '',
      not_sold_reason TEXT DEFAULT '',
      explanation TEXT DEFAULT '',
      products TEXT DEFAULT '',
      baffi_price REAL DEFAULT 0,
      customer_price REAL DEFAULT 0,
      sale_id INTEGER DEFAULT NULL,
      auto_created INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      actor_name TEXT NOT NULL,
      actor_role TEXT DEFAULT '',
      source TEXT DEFAULT 'TERMINAL',
      action TEXT NOT NULL,
      module TEXT NOT NULL,
      summary TEXT DEFAULT '',
      details_json TEXT DEFAULT '',
      ip_address TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS warehouse_reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER UNIQUE,
      receipt_no TEXT NOT NULL,
      agr_date TEXT DEFAULT '',
      customer_name TEXT DEFAULT '',
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      product_status TEXT DEFAULT '',
      delivery_date TEXT DEFAULT '',
      order_note TEXT DEFAULT '',
      items_json TEXT DEFAULT '[]',
      photos_json TEXT DEFAULT '[]',
      sent_at TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS production_forms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER UNIQUE,
      receipt_no TEXT NOT NULL,
      sale_date TEXT DEFAULT '',
      customer_name TEXT DEFAULT '',
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      delivery_date TEXT DEFAULT '',
      factory_delivery_date TEXT DEFAULT '',
      status TEXT DEFAULT 'PRODUCTION',
      description TEXT DEFAULT '',
      items_json TEXT DEFAULT '[]',
      photos_json TEXT DEFAULT '[]',
      sent_at TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS item_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_no TEXT DEFAULT '',
      showroom_name TEXT DEFAULT '',
      requested_by TEXT DEFAULT '',
      request_date TEXT DEFAULT '',
      items_json TEXT DEFAULT '[]',
      sent_at TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL DEFAULT 0,
      location TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      image_data TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS attendance_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_no TEXT NOT NULL,
      employee_name TEXT DEFAULT '',
      staff_id INTEGER,
      punch_time TEXT NOT NULL,
      punch_date TEXT NOT NULL,
      verify_mode TEXT DEFAULT '',
      source TEXT DEFAULT 'HIKVISION',
      device_serial INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(employee_no, punch_time)
    );

    CREATE TABLE IF NOT EXISTS attendance_overrides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER,
      emp_no TEXT NOT NULL DEFAULT '',
      staff_name TEXT NOT NULL DEFAULT '',
      override_date TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT DEFAULT '',
      manual_out_time TEXT DEFAULT '',
      authorized_by TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(emp_no, override_date)
    );
    CREATE TABLE IF NOT EXISTS attendance_special_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      special_date TEXT NOT NULL UNIQUE,
      day_type TEXT NOT NULL DEFAULT 'HOLIDAY_SHIFT',
      shift_start TEXT DEFAULT '12:00',
      shift_end TEXT DEFAULT '17:00',
      grace_mins INTEGER DEFAULT 15,
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_att_punch_date ON attendance_logs(punch_date)');
    const alCols = db.prepare('PRAGMA table_info(audit_logs)').all().map(c => c.name);
    if (!alCols.includes('details_json')) {
      db.exec("ALTER TABLE audit_logs ADD COLUMN details_json TEXT DEFAULT ''");
    }
    const siCols = db.prepare('PRAGMA table_info(sale_items)').all().map(c => c.name);
    if (!siCols.includes('location')) {
      db.exec("ALTER TABLE sale_items ADD COLUMN location TEXT DEFAULT ''");
    }
  } catch (e) {
    console.warn('[DB] index warning:', e.message);
  }

  // Safe migration for warehouse_reservations.sent_at
  const wrCols = db.prepare('PRAGMA table_info(warehouse_reservations)').all().map(c => c.name);
  if (!wrCols.includes('sent_at')) {
    try { db.exec("ALTER TABLE warehouse_reservations ADD COLUMN sent_at TEXT DEFAULT ''"); } catch (e) {}
  }

  // Safe migration for staff.hik_employee_no and staff.off_day
  const staffColsHik = db.prepare('PRAGMA table_info(staff)').all().map(c => c.name);
  if (!staffColsHik.includes('hik_employee_no')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN hik_employee_no TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!staffColsHik.includes('off_day')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN off_day INTEGER DEFAULT NULL"); } catch (e) {}
  }

  // Seed default Hikvision attendance settings if not present
  const defaultHikSettings = {
    hik_ip: '192.168.1.151',
    hik_user: 'admin',
    hik_pass: 'turco2026',
    hik_shift_start: '08:00',
    hik_shift_end: '19:00',
    hik_sun_start: '12:00',
    hik_sun_end: '17:00',
    hik_grace_mins: '10'
  };
  for (const [k, v] of Object.entries(defaultHikSettings)) {
    try {
      db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run(k, v);
    } catch (_) {}
  }

  // Safe migrations for sales table
  const saleCols = db.prepare('PRAGMA table_info(sales)').all().map(c => c.name);
  if (!saleCols.includes('promised_delivery_date')) {
    try { db.exec('ALTER TABLE sales ADD COLUMN promised_delivery_date TEXT'); } catch (e) {}
  }
  if (!saleCols.includes('agreement_note')) {
    try { db.exec('ALTER TABLE sales ADD COLUMN agreement_note TEXT'); } catch (e) {}
  }
  if (!saleCols.includes('is_cancelled')) {
    try { db.exec('ALTER TABLE sales ADD COLUMN is_cancelled INTEGER DEFAULT 0'); } catch (e) {}
  }
  if (!saleCols.includes('prev_status')) {
    try { db.exec("ALTER TABLE sales ADD COLUMN prev_status TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!saleCols.includes('discount_amount')) {
    try { db.exec('ALTER TABLE sales ADD COLUMN discount_amount REAL DEFAULT 0'); } catch (e) {}
  }
  if (!saleCols.includes('coupon_note')) {
    try { db.exec("ALTER TABLE sales ADD COLUMN coupon_note TEXT DEFAULT ''"); } catch (e) {}
  }

  // Safe migrations for deliveries table
  const delivCols = db.prepare('PRAGMA table_info(deliveries)').all().map(c => c.name);
  if (!delivCols.includes('customer_name')) {
    try { db.exec('ALTER TABLE deliveries ADD COLUMN customer_name TEXT'); } catch (e) {}
  }
  if (!delivCols.includes('phone')) {
    try { db.exec('ALTER TABLE deliveries ADD COLUMN phone TEXT'); } catch (e) {}
  }
  if (!delivCols.includes('customer_feedback')) {
    try { db.exec("ALTER TABLE deliveries ADD COLUMN customer_feedback TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!delivCols.includes('approved_with_balance')) {
    try { db.exec('ALTER TABLE deliveries ADD COLUMN approved_with_balance INTEGER DEFAULT 0'); } catch (e) {}
  }
  if (!delivCols.includes('balance_override_reason')) {
    try { db.exec("ALTER TABLE deliveries ADD COLUMN balance_override_reason TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!delivCols.includes('balance_override_by')) {
    try { db.exec("ALTER TABLE deliveries ADD COLUMN balance_override_by TEXT DEFAULT ''"); } catch (e) {}
  }

  // Replace placeholder "Store Staff" with the real seller from the linked sale
  try {
    const fixed = db.prepare(`
      UPDATE deliveries
      SET sales_staff = (
        SELECT TRIM(s.sales_staff) FROM sales s
        WHERE UPPER(TRIM(s.receipt_no)) = UPPER(TRIM(deliveries.receipt_no))
          AND TRIM(COALESCE(s.sales_staff, '')) != ''
          AND UPPER(TRIM(s.sales_staff)) != 'STORE STAFF'
        LIMIT 1
      )
      WHERE (
        TRIM(COALESCE(sales_staff, '')) = ''
        OR UPPER(TRIM(sales_staff)) = 'STORE STAFF'
      )
      AND EXISTS (
        SELECT 1 FROM sales s
        WHERE UPPER(TRIM(s.receipt_no)) = UPPER(TRIM(deliveries.receipt_no))
          AND TRIM(COALESCE(s.sales_staff, '')) != ''
          AND UPPER(TRIM(s.sales_staff)) != 'STORE STAFF'
      )
    `).run();
    if (fixed.changes) console.log(`[DB] Fixed Store Staff placeholder on ${fixed.changes} deliveries`);
  } catch (e) {
    console.warn('[DB] deliveries sales_staff backfill warning:', e.message);
  }

  // Safe migrations for complaints table
  const compCols = db.prepare('PRAGMA table_info(complaints)').all().map(c => c.name);
  if (!compCols.includes('phone')) {
    try { db.exec('ALTER TABLE complaints ADD COLUMN phone TEXT'); } catch (e) {}
  }
  if (!compCols.includes('resolution_note')) {
    try { db.exec('ALTER TABLE complaints ADD COLUMN resolution_note TEXT'); } catch (e) {}
  }
  if (!compCols.includes('resolved_date')) {
    try { db.exec('ALTER TABLE complaints ADD COLUMN resolved_date TEXT'); } catch (e) {}
  }
  const extraCompCols = [
    ["delivery_date", "TEXT DEFAULT ''"],
    ["complain_date", "TEXT DEFAULT ''"],
    ["pickup_date", "TEXT DEFAULT ''"],
    ["address", "TEXT DEFAULT ''"],
    ["qty", "INTEGER DEFAULT 1"],
    ["warranty_status", "TEXT DEFAULT 'UNDER_WARRANTY'"],
    ["note", "TEXT DEFAULT ''"],
    ["image_data", "TEXT DEFAULT ''"]
  ];
  for (const [colName, colDef] of extraCompCols) {
    if (!compCols.includes(colName)) {
      try { db.exec(`ALTER TABLE complaints ADD COLUMN ${colName} ${colDef}`); } catch (e) {}
    }
  }

  // Safe migrations for staff table
  const staffCols = db.prepare('PRAGMA table_info(staff)').all().map(c => c.name);
  if (!staffCols.includes('phone')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN phone TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!staffCols.includes('email')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN email TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!staffCols.includes('address')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN address TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!staffCols.includes('start_date')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN start_date TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!staffCols.includes('avatar')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN avatar TEXT DEFAULT ''"); } catch (e) {}
  }
  if (!staffCols.includes('pin')) {
    try { db.exec("ALTER TABLE staff ADD COLUMN pin TEXT DEFAULT ''"); } catch (e) {}
  }

  // Expand staff_monthly_metrics for persisted KPI snapshots (monthly → yearly reviews)
  const smmCols = db.prepare('PRAGMA table_info(staff_monthly_metrics)').all().map(c => c.name);
  const smmAdd = [
    ['sales_count', 'INTEGER DEFAULT 0'],
    ['sales_total', 'REAL DEFAULT 0'],
    ['offers_count', 'INTEGER DEFAULT 0'],
    ['offers_sold_count', 'INTEGER DEFAULT 0'],
    ['followup_total', 'INTEGER DEFAULT 0'],
    ['followup_sold', 'INTEGER DEFAULT 0'],
    ['personal_conversion_pct', 'REAL DEFAULT 0'],
    ['attended_share_pct', 'REAL DEFAULT 0'],
    ['store_success_pct', 'REAL DEFAULT 0'],
    ['revenue_share_pct', 'REAL DEFAULT 0'],
    ['expected_amount', 'REAL DEFAULT 0'],
    ['profit_loss_amount', 'REAL DEFAULT 0'],
    ['profit_loss_pct', 'REAL DEFAULT 0'],
    ['snapshot_at', "TEXT DEFAULT ''"]
  ];
  for (const [col, def] of smmAdd) {
    if (!smmCols.includes(col)) {
      try { db.exec(`ALTER TABLE staff_monthly_metrics ADD COLUMN ${col} ${def}`); } catch (e) {}
    }
  }

  // Product & sale item lazy-loaded images
  try { db.exec("ALTER TABLE products ADD COLUMN image_data TEXT DEFAULT ''"); } catch (e) {}
  try { db.exec("ALTER TABLE sale_items ADD COLUMN image_data TEXT DEFAULT ''"); } catch (e) {}
  try { db.exec("ALTER TABLE attendance_overrides ADD COLUMN manual_out_time TEXT DEFAULT ''"); } catch (e) {}

  // Safe migrations for customer_followups (Sales -> Daily Follow-up auto-sync)
  const cfCols = db.prepare('PRAGMA table_info(customer_followups)').all().map(c => c.name);
  if (!cfCols.includes('sale_id')) {
    try { db.exec('ALTER TABLE customer_followups ADD COLUMN sale_id INTEGER DEFAULT NULL'); } catch (e) {}
  }
  if (!cfCols.includes('auto_created')) {
    try { db.exec('ALTER TABLE customer_followups ADD COLUMN auto_created INTEGER DEFAULT 0'); } catch (e) {}
  }
  if (!cfCols.includes('phone')) {
    try { db.exec("ALTER TABLE customer_followups ADD COLUMN phone TEXT DEFAULT ''"); } catch (e) {}
  }
  try {
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_followups_sale_id ON customer_followups(sale_id) WHERE sale_id IS NOT NULL');
    db.exec('CREATE INDEX IF NOT EXISTS idx_customer_followups_date ON customer_followups(date)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_customer_followups_phone ON customer_followups(phone)');
  } catch (e) {}

  // Default store settings
  const nameSetting = db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name');
  if (!nameSetting) {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_name', 'AykarLite');
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_sub', 'Software');
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store_logo', 'A');
  }

  // Default petty cash budget record if empty (starts clean at 0)
  const pcCount = db.prepare('SELECT count(*) as count FROM petty_cash').get().count;
  if (pcCount === 0) {
    const today = new Date();
    const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;
    db.prepare('INSERT INTO petty_cash (date, initial_budget, current_balance, notes) VALUES (?, ?, ?, ?)').run(
      todayStr,
      0,
      0,
      'Initial Cash Float'
    );
  }

  // Bank accounts and custom_options (categories, delivery teams, sale statuses) start 100% clean.
  // Users define their own banks, teams, categories and statuses in Settings or via the inline "+" buttons.

  // Manual / Historical VIP Customers (never alters sales, bank, or dashboard totals)
  db.exec(`
    CREATE TABLE IF NOT EXISTS vip_manual_customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      total_spent REAL DEFAULT 0,
      order_count INTEGER DEFAULT 1,
      last_order_date TEXT DEFAULT '',
      sales_staff TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // Daily Report & Daily Follow-up Dispatch Tracking (for closing & morning overdue reminders)
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_report_dispatch (
      report_date TEXT PRIMARY KEY,
      closing_sent_at TEXT DEFAULT '',
      closing_method TEXT DEFAULT '',
      closing_by TEXT DEFAULT '',
      followup_sent_at TEXT DEFAULT '',
      followup_method TEXT DEFAULT '',
      followup_by TEXT DEFAULT ''
    )
  `);

  migrateSaleItemsFromLegacyText();
}

// One-time / idempotent: fill sale_items from sales.items text for rows that have no line items yet
function migrateSaleItemsFromLegacyText() {
  try {
    const pending = db.prepare(`
      SELECT s.id, s.items
      FROM sales s
      WHERE TRIM(COALESCE(s.items, '')) != ''
        AND NOT EXISTS (SELECT 1 FROM sale_items si WHERE si.sale_id = s.id)
    `).all();
    if (!pending.length) return;

    const ins = db.prepare(
      'INSERT INTO sale_items (sale_id, name, qty, unit_price, sort_order) VALUES (?, ?, ?, ?, ?)'
    );

    const parseMoney = (v) => {
      const cleaned = String(v || '').replace(/[^\d]/g, '');
      return cleaned ? parseInt(cleaned, 10) : 0;
    };

    const parseLines = (itemsStr) => {
      return String(itemsStr).split(',').map((part) => {
        let text = part.trim();
        if (!text) return null;
        let unitPrice = 0;
        const priceM = text.match(/@\s*([\d.,]+)/);
        if (priceM) {
          unitPrice = parseMoney(priceM[1]) || 0;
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
    };

    let migrated = 0;
    for (const sale of pending) {
      const lines = parseLines(sale.items);
      if (!lines.length) continue;
      lines.forEach((line, idx) => {
        ins.run(sale.id, line.name, line.qty, line.unit_price, idx);
      });
      migrated += 1;
    }
    if (migrated) console.log(`[DB] Migrated sale_items for ${migrated} sales`);
  } catch (e) {
    console.warn('[DB] sale_items migration warning:', e.message);
  }
}

initDatabase();

module.exports = db;

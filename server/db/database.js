import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'membership_fees.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin' CHECK(role IN ('admin', 'superadmin')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      house_no TEXT,
      member_no TEXT UNIQUE NOT NULL,
      page_no TEXT,
      name TEXT NOT NULL,
      house_name TEXT,
      phone TEXT,
      due_till_2025 REAL NOT NULL DEFAULT 0,
      invoice_2026 REAL NOT NULL DEFAULT 1000,
      total_due REAL NOT NULL DEFAULT 1000,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_type TEXT NOT NULL CHECK(payment_type IN ('full', 'partial')),
      payment_date TEXT NOT NULL DEFAULT (date('now')),
      notes TEXT,
      recorded_by INTEGER NOT NULL,
      receipt_sent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
      FOREIGN KEY (recorded_by) REFERENCES admins(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reminder_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      message TEXT,
      sent_at TEXT NOT NULL DEFAULT (datetime('now')),
      status TEXT NOT NULL DEFAULT 'sent',
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_members_member_no ON members(member_no);
    CREATE INDEX IF NOT EXISTS idx_members_name ON members(name);
    CREATE INDEX IF NOT EXISTS idx_payments_member_id ON payments(member_id);
    CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
  `);

  const adminCount = db.prepare('SELECT COUNT(*) as count FROM admins WHERE role = ?').get('superadmin');
  if (adminCount.count === 0) {
    const username = process.env.SUPER_ADMIN_USERNAME || 'superadmin';
    const password = process.env.SUPER_ADMIN_PASSWORD || 'admin123';
    const hash = bcrypt.hashSync(password, 10);

    db.prepare(`
      INSERT INTO admins (username, password, full_name, role)
      VALUES (?, ?, ?, ?)
    `).run(username, hash, 'Super Administrator', 'superadmin');

    console.log(`Super admin created: ${username}`);
  }

  const defaultSettings = [
    ['annual_fee', '1000'],
    ['reminder_enabled', 'false'],
    ['reminder_interval_days', '30'],
    ['reminder_message', 'Dear {name}, this is a reminder that your membership fee of INR {amount} is pending. Please clear your dues at the earliest. - NIS'],
    ['whatsapp_enabled', 'false'],
    ['backup_enabled', 'true'],
    ['backup_interval_hours', '24'],
    ['current_year', '2026'],
  ];

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)
  `);

  for (const [key, value] of defaultSettings) {
    insertSetting.run(key, value);
  }

  return db;
}

export { getDb, initializeDatabase, DB_PATH };

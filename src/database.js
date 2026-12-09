import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function createDatabase(path = process.env.DATABASE_PATH || './data/inventra.db', { seed = true } = {}) {
  const file = path === ':memory:' ? path : resolve(path);
  const isNew = file === ':memory:' || !existsSync(file);
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(trim(name)) BETWEEN 1 AND 80),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY,
      code TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(trim(code)) BETWEEN 1 AND 40),
      name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      total_quantity INTEGER NOT NULL CHECK (total_quantity >= 0),
      available_quantity INTEGER NOT NULL CHECK (available_quantity BETWEEN 0 AND total_quantity),
      condition TEXT NOT NULL CHECK (condition IN ('Baik', 'Perlu Perbaikan', 'Rusak')),
      location TEXT NOT NULL CHECK (length(trim(location)) BETWEEN 1 AND 120),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
      borrower_name TEXT NOT NULL CHECK (length(trim(borrower_name)) BETWEEN 1 AND 120),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      borrow_date TEXT NOT NULL,
      expected_return_date TEXT NOT NULL,
      actual_return_date TEXT,
      status TEXT NOT NULL DEFAULT 'Dipinjam' CHECK (status IN ('Dipinjam', 'Dikembalikan')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      CHECK (expected_return_date >= borrow_date),
      CHECK (actual_return_date IS NULL OR actual_return_date >= borrow_date),
      CHECK ((status = 'Dipinjam' AND actual_return_date IS NULL) OR (status = 'Dikembalikan' AND actual_return_date IS NOT NULL))
    );
    CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);
    CREATE INDEX IF NOT EXISTS idx_items_condition ON items(condition);
    CREATE INDEX IF NOT EXISTS idx_loans_item_status ON loans(item_id, status);
    CREATE INDEX IF NOT EXISTS idx_loans_created ON loans(id DESC);
  `);
  if (seed && isNew) seedDatabase(db);
  return db;
}

export function transaction(db, action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function seedDatabase(db) {
  transaction(db, () => {
    const category = db.prepare('INSERT INTO categories (name) VALUES (?)');
    for (const name of ['Elektronik', 'Perlengkapan Acara', 'Dokumentasi']) category.run(name);
    const item = db.prepare('INSERT INTO items (code, name, category_id, total_quantity, available_quantity, condition, location) VALUES (?, ?, ?, ?, ?, ?, ?)');
    item.run('INV-001', 'Proyektor Epson', 1, 2, 1, 'Baik', 'Sekretariat, lemari A');
    item.run('INV-002', 'Kabel HDMI', 1, 8, 8, 'Baik', 'Sekretariat, laci 2');
    item.run('INV-003', 'Kursi Lipat', 2, 30, 30, 'Baik', 'Gudang utama');
    item.run('INV-004', 'Kamera DSLR', 3, 2, 2, 'Perlu Perbaikan', 'Ruang dokumentasi');
    const today = new Date().toISOString().slice(0, 10);
    db.prepare('INSERT INTO loans (item_id, borrower_name, quantity, borrow_date, expected_return_date) VALUES (?, ?, ?, ?, ?)')
      .run(1, 'Budi Santoso', 1, today, today);
  });
}

import { Router } from 'express';
import { transaction } from '../database.js';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const fail = (message, status = 400) => { throw new ApiError(status, message); };
const requiredText = (value, label, max = 120) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail(`${label} wajib diisi (maksimal ${max} karakter).`);
  return value.trim();
};
const integer = (value, label, min = 0) => {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min) fail(`${label} harus bilangan bulat minimal ${min}.`);
  return value;
};
const id = (value) => {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) fail('ID tidak valid.');
  return number;
};
const date = (value, label) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`)) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value) fail(`${label} harus tanggal valid (YYYY-MM-DD).`);
  return value;
};
const get = (db, table, recordId) => db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(recordId);
const existing = (db, table, recordId, label) => get(db, table, recordId) || fail(`${label} tidak ditemukan.`, 404);
const itemSelect = `SELECT i.*, c.name AS category_name FROM items i JOIN categories c ON c.id = i.category_id`;
const loanSelect = `SELECT l.*, i.code AS item_code, i.name AS item_name FROM loans l JOIN items i ON i.id = l.item_id`;

export function apiRouter(db) {
  const router = Router();
  router.get('/health', (_req, res) => res.json({ data: { status: 'ok' } }));
  router.get('/dashboard', (_req, res) => {
    const stats = db.prepare(`SELECT COUNT(*) AS item_types, COALESCE(SUM(total_quantity),0) AS total_units, COALESCE(SUM(available_quantity),0) AS available_units, COALESCE(SUM(total_quantity - available_quantity),0) AS borrowed_units FROM items`).get();
    const recent_loans = db.prepare(`${loanSelect} ORDER BY l.id DESC LIMIT 5`).all();
    res.json({ data: { ...stats, recent_loans } });
  });

  router.get('/categories', (_req, res) => res.json({ data: db.prepare('SELECT * FROM categories ORDER BY name').all() }));
  router.post('/categories', (req, res) => {
    const name = requiredText(req.body?.name, 'Nama kategori', 80);
    const result = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
    res.status(201).json({ data: get(db, 'categories', result.lastInsertRowid) });
  });
  router.put('/categories/:id', (req, res) => {
    const categoryId = id(req.params.id);
    existing(db, 'categories', categoryId, 'Kategori');
    db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(requiredText(req.body?.name, 'Nama kategori', 80), categoryId);
    res.json({ data: get(db, 'categories', categoryId) });
  });
  router.delete('/categories/:id', (req, res) => {
    const categoryId = id(req.params.id);
    existing(db, 'categories', categoryId, 'Kategori');
    if (db.prepare('SELECT 1 FROM items WHERE category_id = ?').get(categoryId)) fail('Kategori masih digunakan oleh barang.', 409);
    db.prepare('DELETE FROM categories WHERE id = ?').run(categoryId);
    res.json({ data: { id: categoryId } });
  });

  router.get('/items', (req, res) => {
    const clauses = [];
    const params = [];
    if (req.query.search) {
      clauses.push(`(i.name LIKE ? OR i.code LIKE ? OR i.location LIKE ?)`);
      const search = `%${String(req.query.search).slice(0, 120)}%`;
      params.push(search, search, search);
    }
    if (req.query.category_id) { clauses.push('i.category_id = ?'); params.push(id(req.query.category_id)); }
    if (req.query.condition) { clauses.push('i.condition = ?'); params.push(String(req.query.condition)); }
    const sql = `${itemSelect} ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''} ORDER BY i.id DESC`;
    res.json({ data: db.prepare(sql).all(...params) });
  });
  function itemInput(body) {
    const code = requiredText(body?.code, 'Kode barang', 40);
    const name = requiredText(body?.name, 'Nama barang');
    const categoryId = integer(body?.category_id, 'Kategori', 1);
    existing(db, 'categories', categoryId, 'Kategori');
    const total = integer(body?.total_quantity, 'Jumlah total');
    const condition = requiredText(body?.condition, 'Kondisi');
    if (!['Baik', 'Perlu Perbaikan', 'Rusak'].includes(condition)) fail('Kondisi barang tidak valid.');
    const location = requiredText(body?.location, 'Lokasi penyimpanan');
    return { code, name, categoryId, total, condition, location };
  }
  router.post('/items', (req, res) => {
    const v = itemInput(req.body);
    const result = db.prepare('INSERT INTO items (code, name, category_id, total_quantity, available_quantity, condition, location) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(v.code, v.name, v.categoryId, v.total, v.total, v.condition, v.location);
    res.status(201).json({ data: db.prepare(`${itemSelect} WHERE i.id = ?`).get(result.lastInsertRowid) });
  });
  router.put('/items/:id', (req, res) => {
    const itemId = id(req.params.id);
    const current = existing(db, 'items', itemId, 'Barang');
    const v = itemInput(req.body);
    const borrowed = current.total_quantity - current.available_quantity;
    if (v.total < borrowed) fail(`Jumlah total tidak boleh kurang dari ${borrowed} unit yang sedang dipinjam.`, 409);
    db.prepare('UPDATE items SET code = ?, name = ?, category_id = ?, total_quantity = ?, available_quantity = ?, condition = ?, location = ? WHERE id = ?')
      .run(v.code, v.name, v.categoryId, v.total, v.total - borrowed, v.condition, v.location, itemId);
    res.json({ data: db.prepare(`${itemSelect} WHERE i.id = ?`).get(itemId) });
  });
  router.delete('/items/:id', (req, res) => {
    const itemId = id(req.params.id);
    existing(db, 'items', itemId, 'Barang');
    if (db.prepare('SELECT 1 FROM loans WHERE item_id = ?').get(itemId)) fail('Barang memiliki riwayat peminjaman dan tidak dapat dihapus.', 409);
    db.prepare('DELETE FROM items WHERE id = ?').run(itemId);
    res.json({ data: { id: itemId } });
  });

  router.get('/loans', (_req, res) => res.json({ data: db.prepare(`${loanSelect} ORDER BY l.id DESC`).all() }));
  router.post('/loans', (req, res) => {
    const borrower = requiredText(req.body?.borrower_name, 'Nama peminjam');
    const itemId = integer(req.body?.item_id, 'Barang', 1);
    const quantity = integer(req.body?.quantity, 'Jumlah pinjam', 1);
    const borrowDate = date(req.body?.borrow_date, 'Tanggal pinjam');
    const expectedDate = date(req.body?.expected_return_date, 'Perkiraan kembali');
    if (expectedDate < borrowDate) fail('Perkiraan kembali tidak boleh sebelum tanggal pinjam.');
    const loan = transaction(db, () => {
      existing(db, 'items', itemId, 'Barang');
      const update = db.prepare('UPDATE items SET available_quantity = available_quantity - ? WHERE id = ? AND available_quantity >= ?').run(quantity, itemId, quantity);
      if (!update.changes) fail('Stok tersedia tidak mencukupi.', 409);
      const result = db.prepare('INSERT INTO loans (item_id, borrower_name, quantity, borrow_date, expected_return_date) VALUES (?, ?, ?, ?, ?)')
        .run(itemId, borrower, quantity, borrowDate, expectedDate);
      return db.prepare(`${loanSelect} WHERE l.id = ?`).get(result.lastInsertRowid);
    });
    res.status(201).json({ data: loan });
  });
  router.put('/loans/:id/return', (req, res) => {
    const loanId = id(req.params.id);
    const returnDate = date(req.body?.actual_return_date, 'Tanggal kembali');
    const loan = transaction(db, () => {
      const current = existing(db, 'loans', loanId, 'Peminjaman');
      if (current.status === 'Dikembalikan') fail('Peminjaman sudah dikembalikan.', 409);
      if (returnDate < current.borrow_date) fail('Tanggal kembali tidak boleh sebelum tanggal pinjam.');
      db.prepare(`UPDATE loans SET status = 'Dikembalikan', actual_return_date = ? WHERE id = ? AND status = 'Dipinjam'`).run(returnDate, loanId);
      db.prepare('UPDATE items SET available_quantity = available_quantity + ? WHERE id = ?').run(current.quantity, current.item_id);
      return db.prepare(`${loanSelect} WHERE l.id = ?`).get(loanId);
    });
    res.json({ data: loan });
  });
  return router;
}

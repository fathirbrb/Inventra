import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../src/database.js';
import { createApp } from '../src/app.js';

test('API inventaris dan transaksi peminjaman', async (t) => {
  const db = createDatabase(':memory:', { seed: false });
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); db.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(path, method = 'GET', body) {
    const response = await fetch(`${base}/api${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, ...(await response.json()) };
  }

  await t.test('kesehatan server dan dasbor awal', async () => {
    assert.deepEqual((await request('/health')).data, { status: 'ok' });
    assert.equal((await request('/dashboard')).data.total_units, 0);
  });

  let categoryId;
  await t.test('kategori: validasi, tambah, ubah, dan duplikat', async () => {
    assert.equal((await request('/categories', 'POST', { name: '' })).status, 400);
    const created = await request('/categories', 'POST', { name: 'Elektronik' });
    assert.equal(created.status, 201); categoryId = created.data.id;
    assert.equal((await request('/categories', 'POST', { name: 'elektronik' })).status, 409);
    assert.equal((await request(`/categories/${categoryId}`, 'PUT', { name: 'Peralatan' })).data.name, 'Peralatan');
  });

  let itemId;
  await t.test('barang: CRUD, pencarian, filter, dan perlindungan kategori', async () => {
    const body = { code: 'INV-100', name: 'Proyektor', category_id: categoryId, total_quantity: 3, condition: 'Baik', location: 'Lemari A' };
    assert.equal((await request('/items', 'POST', { ...body, total_quantity: -1 })).status, 400);
    const created = await request('/items', 'POST', body);
    assert.equal(created.status, 201); itemId = created.data.id;
    assert.equal(created.data.available_quantity, 3);
    assert.equal((await request('/items?search=Proyektor')).data.length, 1);
    assert.equal((await request('/items?condition=Rusak')).data.length, 0);
    assert.equal((await request('/items?category_id=' + categoryId)).data.length, 1);
    assert.equal((await request(`/categories/${categoryId}`, 'DELETE')).status, 409);
    assert.equal((await request(`/items/${itemId}`, 'PUT', { ...body, name: 'Proyektor Epson', total_quantity: 4 })).data.available_quantity, 4);
    const disposable = await request('/items', 'POST', { ...body, code: 'INV-101' });
    assert.equal((await request(`/items/${disposable.data.id}`, 'DELETE')).status, 200);
  });

  let loanId;
  await t.test('peminjaman mengurangi stok dan menolak jumlah berlebih', async () => {
    const body = { item_id: itemId, borrower_name: 'Ayu', quantity: 2, borrow_date: '2026-12-01', expected_return_date: '2026-12-10' };
    assert.equal((await request('/loans', 'POST', { ...body, quantity: 0 })).status, 400);
    assert.equal((await request('/loans', 'POST', { ...body, expected_return_date: '2026-11-30' })).status, 400);
    const created = await request('/loans', 'POST', body);
    assert.equal(created.status, 201); loanId = created.data.id;
    assert.equal((await request('/items')).data[0].available_quantity, 2);
    assert.equal((await request('/loans', 'POST', { ...body, quantity: 3 })).status, 409);
    assert.equal((await request('/items')).data[0].available_quantity, 2);
    assert.equal((await request(`/items/${itemId}`, 'PUT', { code: 'INV-100', name: 'Proyektor', category_id: categoryId, total_quantity: 1, condition: 'Baik', location: 'Lemari A' })).status, 409);
    assert.equal((await request(`/items/${itemId}`, 'DELETE')).status, 409);
    assert.equal((await request('/dashboard')).data.borrowed_units, 2);
  });

  await t.test('pengembalian menambah stok sekali saja', async () => {
    assert.equal((await request(`/loans/${loanId}/return`, 'PUT', { actual_return_date: '2026-11-30' })).status, 400);
    assert.equal((await request(`/loans/${loanId}/return`, 'PUT', { actual_return_date: '2026-12-09' })).status, 200);
    assert.equal((await request(`/loans/${loanId}/return`, 'PUT', { actual_return_date: '2026-12-09' })).status, 409);
    assert.equal((await request('/items')).data[0].available_quantity, 4);
    assert.equal((await request('/dashboard')).data.borrowed_units, 0);
  });
});

const $ = (selector) => document.querySelector(selector);
const state = { view: 'dashboard', dashboard: null, items: [], categories: [], loans: [], modal: null };
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const formatDate = (value) => value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`)) : '—';
let toastTimer;
function toast(message, error = false) {
  const box = $('#toast'); box.textContent = message; box.className = `show${error ? ' error' : ''}`;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => box.className = '', 4000);
}
async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Permintaan gagal.');
  return body.data;
}
function table(headers, rows, empty = 'Belum ada data.') {
  if (!rows.length) return `<div class="empty">${empty}</div>`;
  return `<table><thead><tr>${headers.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
function badge(value) {
  const variant = value === 'Rusak' ? 'danger' : ['Perlu Perbaikan', 'Dipinjam'].includes(value) ? 'warn' : '';
  return `<span class="badge ${variant}">${esc(value)}</span>`;
}
function renderDashboard() {
  const d = state.dashboard;
  const cards = [
    ['Jenis Barang', d.item_types, '▤'], ['Total Unit', d.total_units, '▦'],
    ['Unit Tersedia', d.available_units, '✓'], ['Sedang Dipinjam', d.borrowed_units, '⇄']
  ];
  $('#stats').innerHTML = cards.map(([title, value, icon]) => `<div class="stat-card"><div class="stat-top"><span>${title}</span><span class="stat-icon">${icon}</span></div><strong>${value}</strong></div>`).join('');
  $('#recent-loans').innerHTML = table(['Barang', 'Peminjam', 'Jumlah', 'Tanggal', 'Status'], d.recent_loans.map((l) => `<tr><td><strong>${esc(l.item_name)}</strong></td><td>${esc(l.borrower_name)}</td><td>${l.quantity}</td><td>${formatDate(l.borrow_date)}</td><td>${badge(l.status)}</td></tr>`), 'Belum ada aktivitas peminjaman.');
}
function renderItems() {
  const category = $('#filter-category').value;
  const condition = $('#filter-condition').value;
  const search = $('#search').value.trim().toLocaleLowerCase('id-ID');
  const items = state.items.filter((i) => (!category || String(i.category_id) === category) && (!condition || i.condition === condition) && (!search || [i.name, i.code, i.location].some((v) => v.toLocaleLowerCase('id-ID').includes(search))));
  $('#items-table').innerHTML = table(['Kode / Barang', 'Kategori', 'Stok', 'Kondisi', 'Lokasi', 'Aksi'], items.map((i) => `<tr><td><span class="code">${esc(i.code)}</span><br><strong>${esc(i.name)}</strong></td><td>${esc(i.category_name)}</td><td><strong>${i.available_quantity}</strong> / ${i.total_quantity}</td><td>${badge(i.condition)}</td><td>${esc(i.location)}</td><td><div class="actions"><button class="action" data-action="edit-item" data-id="${i.id}">Ubah</button><button class="action danger" data-action="delete-item" data-id="${i.id}">Hapus</button></div></td></tr>`), 'Tidak ada barang yang cocok.');
}
function renderCategories() {
  const counts = new Map(); state.items.forEach((item) => counts.set(item.category_id, (counts.get(item.category_id) || 0) + 1));
  $('#categories-table').innerHTML = table(['Kategori', 'Jumlah Jenis', 'Dibuat', 'Aksi'], state.categories.map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${counts.get(c.id) || 0} jenis</td><td>${formatDate(c.created_at)}</td><td><div class="actions"><button class="action" data-action="edit-category" data-id="${c.id}">Ubah</button><button class="action danger" data-action="delete-category" data-id="${c.id}">Hapus</button></div></td></tr>`), 'Belum ada kategori.');
}
function renderLoans() {
  $('#loans-table').innerHTML = table(['Barang', 'Peminjam', 'Jumlah', 'Pinjam', 'Perkiraan Kembali', 'Kembali', 'Status', 'Aksi'], state.loans.map((l) => `<tr><td><span class="code">${esc(l.item_code)}</span><br><strong>${esc(l.item_name)}</strong></td><td>${esc(l.borrower_name)}</td><td>${l.quantity}</td><td>${formatDate(l.borrow_date)}</td><td>${formatDate(l.expected_return_date)}</td><td>${formatDate(l.actual_return_date)}</td><td>${badge(l.status)}</td><td>${l.status === 'Dipinjam' ? `<button class="action" data-action="return-loan" data-id="${l.id}">Kembalikan</button>` : '—'}</td></tr>`), 'Belum ada catatan peminjaman.');
}
function renderAll() {
  const selected = $('#filter-category').value;
  $('#filter-category').innerHTML = '<option value="">Semua kategori</option>' + state.categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  $('#filter-category').value = state.categories.some((c) => String(c.id) === selected) ? selected : '';
  renderDashboard(); renderItems(); renderCategories(); renderLoans();
}
async function refresh() {
  const [dashboard, items, categories, loans] = await Promise.all([api('/dashboard'), api('/items'), api('/categories'), api('/loans')]);
  Object.assign(state, { dashboard, items, categories, loans }); renderAll();
}
function switchView(view) {
  state.view = view;
  document.querySelectorAll('.view').forEach((el) => el.classList.toggle('active', el.id === view));
  document.querySelectorAll('.nav').forEach((el) => el.classList.toggle('active', el.dataset.view === view));
  $('#sidebar').classList.remove('open');
}
const field = (name, label, type = 'text', value = '', extra = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra} required></label>`;
const select = (name, label, options, value = '') => `<label>${label}<select name="${name}" required>${options.map(([id, title]) => `<option value="${esc(id)}" ${String(id) === String(value) ? 'selected' : ''}>${esc(title)}</option>`).join('')}</select></label>`;
function openForm(kind, id = null) {
  const record = kind === 'item' ? state.items.find((x) => x.id === id) : kind === 'category' ? state.categories.find((x) => x.id === id) : null;
  const edit = Boolean(record);
  if (kind === 'loan' && !state.items.some((x) => x.available_quantity > 0)) return toast('Tidak ada barang dengan stok tersedia.', true);
  if (kind === 'item' && !state.categories.length) return toast('Buat kategori terlebih dahulu.', true);
  state.modal = { kind, id };
  $('#dialog-title').textContent = kind === 'item' ? `${edit ? 'Ubah' : 'Tambah'} Barang` : kind === 'category' ? `${edit ? 'Ubah' : 'Tambah'} Kategori` : 'Catat Peminjaman';
  $('#submit-button').textContent = edit ? 'Simpan Perubahan' : 'Simpan';
  let html = '';
  if (kind === 'item') html = field('code', 'Kode barang', 'text', record?.code, 'maxlength="40"') + field('name', 'Nama barang', 'text', record?.name, 'maxlength="120"') + select('category_id', 'Kategori', state.categories.map((c) => [c.id, c.name]), record?.category_id) + field('total_quantity', 'Jumlah total', 'number', record?.total_quantity ?? 1, 'min="0" step="1"') + select('condition', 'Kondisi', ['Baik', 'Perlu Perbaikan', 'Rusak'].map((x) => [x, x]), record?.condition) + field('location', 'Lokasi penyimpanan', 'text', record?.location, 'maxlength="120"');
  if (kind === 'category') html = field('name', 'Nama kategori', 'text', record?.name, 'maxlength="80"');
  if (kind === 'loan') html = field('borrower_name', 'Nama peminjam', 'text', '', 'maxlength="120"') + select('item_id', 'Barang tersedia', state.items.filter((i) => i.available_quantity > 0).map((i) => [i.id, `${i.code} — ${i.name} (${i.available_quantity} tersedia)`])) + field('quantity', 'Jumlah pinjam', 'number', 1, 'min="1" step="1"') + field('borrow_date', 'Tanggal pinjam', 'date', today()) + field('expected_return_date', 'Perkiraan kembali', 'date', today());
  $('#form-fields').innerHTML = html;
  $('#form-dialog').showModal();
}
async function submitForm(event) {
  event.preventDefault();
  if (!$('#form').reportValidity()) return;
  const { kind, id } = state.modal;
  const data = Object.fromEntries(new FormData(event.currentTarget));
  if (kind === 'item') { data.category_id = Number(data.category_id); data.total_quantity = Number(data.total_quantity); }
  if (kind === 'loan') { data.item_id = Number(data.item_id); data.quantity = Number(data.quantity); }
  const path = kind === 'item' ? `/items${id ? `/${id}` : ''}` : kind === 'category' ? `/categories${id ? `/${id}` : ''}` : '/loans';
  const button = $('#submit-button'); button.disabled = true; button.textContent = 'Menyimpan...';
  try { await api(path, { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }); $('#form-dialog').close(); toast('Data berhasil disimpan.'); await refresh(); }
  catch (error) { toast(error.message, true); }
  finally { button.disabled = false; button.textContent = id ? 'Simpan Perubahan' : 'Simpan'; }
}
async function act(action, id) {
  if (action === 'new-item') return openForm('item');
  if (action === 'edit-item') return openForm('item', id);
  if (action === 'new-category') return openForm('category');
  if (action === 'edit-category') return openForm('category', id);
  if (action === 'new-loan') return openForm('loan');
  if (action === 'delete-item' || action === 'delete-category') {
    const noun = action === 'delete-item' ? 'barang' : 'kategori';
    if (!confirm(`Hapus ${noun} ini?`)) return;
    await api(`/${action === 'delete-item' ? 'items' : 'categories'}/${id}`, { method: 'DELETE' });
    toast('Data berhasil dihapus.'); await refresh(); return;
  }
  if (action === 'return-loan') {
    if (!confirm('Tandai barang ini sudah dikembalikan?')) return;
    await api(`/loans/${id}/return`, { method: 'PUT', body: JSON.stringify({ actual_return_date: today() }) });
    toast('Pengembalian berhasil dicatat.'); await refresh();
  }
}
document.addEventListener('click', async (event) => {
  const view = event.target.closest('[data-view]'); if (view) return switchView(view.dataset.view);
  const button = event.target.closest('[data-action]');
  if (button) try { await act(button.dataset.action, Number(button.dataset.id) || null); } catch (error) { toast(error.message, true); }
});
$('#menu-button').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
$('#close-dialog').addEventListener('click', () => $('#form-dialog').close());
$('#cancel-dialog').addEventListener('click', () => $('#form-dialog').close());
$('#form').addEventListener('submit', submitForm);
$('#search').addEventListener('input', renderItems);
$('#filter-category').addEventListener('change', renderItems);
$('#filter-condition').addEventListener('change', renderItems);
refresh().catch((error) => { toast(`Gagal memuat data: ${error.message}`, true); document.querySelectorAll('.loading').forEach((el) => el.textContent = 'Data tidak dapat dimuat. Muat ulang halaman.'); });

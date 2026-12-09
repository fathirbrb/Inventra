import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDatabase } from '../src/database.js';

test('data contoh dibuat sekali dan tersimpan setelah basis data dibuka ulang', () => {
  const dir = mkdtempSync(join(tmpdir(), 'inventra-test-'));
  const path = join(dir, 'inventra.db');
  try {
    const first = createDatabase(path);
    assert.equal(first.prepare('SELECT COUNT(*) AS total FROM items').get().total, 4);
    first.prepare('INSERT INTO categories (name) VALUES (?)').run('Kegiatan');
    first.close();
    const second = createDatabase(path);
    assert.equal(second.prepare('SELECT COUNT(*) AS total FROM items').get().total, 4);
    assert.equal(second.prepare('SELECT COUNT(*) AS total FROM categories').get().total, 4);
    assert.equal(second.prepare('SELECT COUNT(*) AS total FROM loans').get().total, 1);
    second.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

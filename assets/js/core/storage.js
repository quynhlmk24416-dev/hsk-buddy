// Lưu tiến độ học tập cá nhân trên trình duyệt.
// - Dùng IndexedDB (database "hsk-progress"), tự chuyển sang localStorage nếu không dùng được.
// - Hoàn toàn tách khỏi dữ liệu học (data/*.json): cập nhật dữ liệu KHÔNG đụng tới đây.

const DB_NAME = 'hsk-progress';
const STORE = 'kv';
const LS_PREFIX = 'hsk-progress:';
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (!('indexedDB' in window)) return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  return dbPromise;
}

function lsGet(key) {
  try { const v = localStorage.getItem(LS_PREFIX + key); return v == null ? undefined : JSON.parse(v); }
  catch { return undefined; }
}
function lsSet(key, val) {
  try { localStorage.setItem(LS_PREFIX + key, JSON.stringify(val)); } catch { /* bỏ qua */ }
}

function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const out = fn(store);
    t.oncomplete = () => resolve(out?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export async function get(key, fallback) {
  const db = await openDB();
  if (!db) { const v = lsGet(key); return v === undefined ? fallback : v; }
  try {
    const v = await tx(db, 'readonly', s => s.get(key));
    return v === undefined ? fallback : v;
  } catch { const v = lsGet(key); return v === undefined ? fallback : v; }
}

export async function set(key, value) {
  const db = await openDB();
  if (!db) return lsSet(key, value);
  try { await tx(db, 'readwrite', s => s.put(value, key)); }
  catch { lsSet(key, value); }
}

export async function remove(key) {
  try { localStorage.removeItem(LS_PREFIX + key); } catch { /* bỏ qua */ }
  const db = await openDB();
  if (!db) return;
  try { await tx(db, 'readwrite', s => s.delete(key)); } catch { /* bỏ qua */ }
}

/** Toàn bộ tiến độ dưới dạng object (dùng cho xuất file sao lưu). */
export async function dumpAll() {
  const out = {};
  const db = await openDB();
  if (db) {
    await new Promise((resolve) => {
      const t = db.transaction(STORE, 'readonly');
      const req = t.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (c) { out[c.key] = c.value; c.continue(); } else resolve();
      };
      req.onerror = () => resolve();
    });
  }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(LS_PREFIX)) { const key = k.slice(LS_PREFIX.length); if (!(key in out)) out[key] = lsGet(key); }
    }
  } catch { /* bỏ qua */ }
  return out;
}

// ---------- Hoạt động gần đây ----------
const RECENT_KEY = 'recent';
const RECENT_MAX = 20;

/** Ghi một hoạt động, ví dụ { level: 1, module: 'flashcard', label: 'Ôn 20 thẻ bài 3' } */
export async function logActivity(entry) {
  const list = await get(RECENT_KEY, []);
  list.unshift({ ...entry, at: new Date().toISOString() });
  await set(RECENT_KEY, list.slice(0, RECENT_MAX));
}
export async function recentActivity(limit = 6) {
  return (await get(RECENT_KEY, [])).slice(0, limit);
}

// Đọc dữ liệu học tập (JSON) thông qua data/manifest.json.
// Mọi đường dẫn tính tương đối từ vị trí file này, nên website chạy được
// ở thư mục gốc, ở thư mục con (subpath) hoặc trên máy (localhost).

export const ROOT = new URL('../../../', import.meta.url);

const memo = new Map();

/** Tải manifest. fresh=true bỏ qua bộ nhớ đệm (dùng khi kiểm tra cập nhật). */
export async function getManifest({ fresh = false } = {}) {
  if (!fresh && memo.has('manifest')) return memo.get('manifest');
  const url = new URL('data/manifest.json', ROOT);
  if (fresh) url.searchParams.set('t', Date.now());
  const res = await fetch(url, { cache: fresh ? 'no-store' : 'no-cache' });
  if (!res.ok) throw new Error(`Không đọc được manifest (${res.status})`);
  const json = await res.json();
  memo.set('manifest', json);
  return json;
}

/** Thông tin một cấp độ trong manifest (hoặc null nếu không có). */
export async function getLevel(level) {
  const m = await getManifest();
  return m.levels.find(l => l.level === Number(level)) || null;
}

/**
 * Tải một file dữ liệu của cấp độ, ví dụ loadData(1, 'vocabulary').
 * Thêm ?v=<data_version> để trình duyệt tự lấy bản mới khi dữ liệu đổi phiên bản.
 */
export async function loadData(level, key) {
  const cacheKey = `${level}:${key}`;
  if (memo.has(cacheKey)) return memo.get(cacheKey);
  const m = await getManifest();
  const lv = m.levels.find(l => l.level === Number(level));
  if (!lv || lv.status === 'not_available') throw new DataUnavailableError(level, key);
  const entry = lv.files?.[key];
  if (!entry) throw new DataUnavailableError(level, key);
  const url = new URL(lv.path + entry.file, ROOT);
  url.searchParams.set('v', m.data_version);
  const p = fetch(url).then(r => {
    if (!r.ok) throw new Error(`Không đọc được ${entry.file} (${r.status})`);
    return r.json();
  });
  memo.set(cacheKey, p);
  try { return await p; } catch (e) { memo.delete(cacheKey); throw e; }
}

/** Đường dẫn tuyệt đối tới một file tĩnh (ảnh, audio…) trong dự án. */
export function assetUrl(path) { return new URL(path, ROOT).href; }

export class DataUnavailableError extends Error {
  constructor(level, key) {
    super(`HSK ${level} chưa có dữ liệu "${key}".`);
    this.name = 'DataUnavailableError';
  }
}

// Nút "Cập nhật dữ liệu": so sánh phiên bản dữ liệu trên máy chủ với bản trình duyệt đang dùng.
// Chỉ tải lại các file JSON học tập; không bao giờ đụng tới tiến độ cá nhân (storage.js).
import { getManifest, ROOT } from './data.js';
import * as store from './storage.js';

/** So sánh phiên bản dạng "0.1.0" / "0.1.0-draft". Trả về >0 nếu a mới hơn b. */
export function compareVersion(a = '0', b = '0') {
  const pa = String(a).split(/[.-]/), pb = String(b).split(/[.-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '', y = pb[i] ?? '';
    const nx = Number(x), ny = Number(y);
    if (!Number.isNaN(nx) && !Number.isNaN(ny)) { if (nx !== ny) return nx - ny; }
    else if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

export async function localDataInfo() {
  return store.get('dataInfo', null);
}

/**
 * Kiểm tra và tải dữ liệu mới.
 * Trả về { status: 'updated' | 'current' | 'first', version, updatedAt, files }
 */
export async function checkForUpdate() {
  const remote = await getManifest({ fresh: true });
  const local = await localDataInfo();
  const isNew = !local || compareVersion(remote.data_version, local.version) !== 0;

  let files = 0;
  if (isNew) {
    // Tải trước toàn bộ file JSON của các cấp độ đã có dữ liệu (để dùng được khi mất mạng).
    const jobs = [];
    for (const lv of remote.levels) {
      if (lv.status === 'not_available') continue;
      for (const entry of Object.values(lv.files || {})) {
        const url = new URL(lv.path + entry.file, ROOT);
        url.searchParams.set('v', remote.data_version);
        jobs.push(fetch(url, { cache: 'reload' }).then(r => { if (!r.ok) throw new Error(`${entry.file}: ${r.status}`); return r.json(); }));
      }
    }
    await Promise.all(jobs);
    files = jobs.length;
    await store.set('dataInfo', { version: remote.data_version, updatedAt: remote.updated_at, checkedAt: new Date().toISOString() });
  } else {
    await store.set('dataInfo', { ...local, checkedAt: new Date().toISOString() });
  }
  return { status: !local ? 'first' : isNew ? 'updated' : 'current', version: remote.data_version, updatedAt: remote.updated_at, files };
}

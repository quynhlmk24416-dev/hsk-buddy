// Tiến độ học tập cá nhân (lưu trên trình duyệt qua storage.js, tách khỏi dữ liệu học).
// Cấu trúc khoá:
//   vocab:<level>      { [vocabId]: { status, fav, srs, seen, right, wrong, updated } }
//   writing:<level>    { [char]: { count, ok, last } }
//   radicals:<level>   { [radicalId]: { status, srs } }
//   history:<type>     [ { level, at, ... } ]   type = flashcard | exercise | exam | writing
//   study:days         [ 'YYYY-MM-DD', ... ]
//   study:time         { 'YYYY-MM-DD': giây }
//   recent             [ hoạt động gần đây ]
import * as store from './storage.js';
import { review as srsReview, isDue } from './srs.js';

export const STATUS = {
  new: { label: 'Chưa học', cls: '' },
  learning: { label: 'Đang học', cls: 'is-learning' },
  review: { label: 'Cần ôn tập', cls: 'is-review' },
  known: { label: 'Đã nhớ', cls: 'is-done' },
};

const cache = new Map();
async function load(key, fallback) {
  if (!cache.has(key)) cache.set(key, await store.get(key, fallback));
  return cache.get(key);
}
async function save(key) { await store.set(key, cache.get(key)); }
export function clearCache() { cache.clear(); }

const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD theo giờ máy

// ---------- Từ vựng ----------
export async function vocabState(level) { return load(`vocab:${level}`, {}); }

export async function setVocab(level, id, patch) {
  const m = await vocabState(level);
  m[id] = { status: 'new', fav: false, ...m[id], ...patch, updated: Date.now() };
  await save(`vocab:${level}`);
  await markStudyDay();
  return m[id];
}

/** Chấm thẻ flashcard → cập nhật SM-2 + trạng thái. */
export async function rateVocab(level, id, rating) {
  const m = await vocabState(level);
  const cur = m[id] || {};
  const srs = srsReview(cur.srs, rating);
  const status = rating === 'again' ? 'review' : rating === 'hard' ? 'learning' : (srs.reps >= 2 ? 'known' : 'learning');
  return setVocab(level, id, {
    srs, status,
    seen: (cur.seen || 0) + 1,
    right: (cur.right || 0) + (rating === 'good' ? 1 : 0),
    wrong: (cur.wrong || 0) + (rating === 'again' ? 1 : 0),
  });
}

/** Ghi kết quả đúng/sai của một từ khi làm bài tập (ảnh hưởng thống kê điểm yếu, không đổi lịch SM-2). */
export async function recordVocabAnswer(level, id, correct) {
  const m = await vocabState(level);
  const cur = m[id] || {};
  const patch = { right: (cur.right || 0) + (correct ? 1 : 0), wrong: (cur.wrong || 0) + (correct ? 0 : 1) };
  if (!correct && cur.status === 'known') patch.status = 'review';
  return setVocab(level, id, patch);
}

export async function vocabSummary(level, items) {
  const m = await vocabState(level);
  const s = { total: items.length, new: 0, learning: 0, review: 0, known: 0, fav: 0, due: 0 };
  for (const it of items) {
    const st = m[it.id];
    s[st?.status || 'new']++;
    if (st?.fav) s.fav++;
    if (isDue(st?.srs)) s.due++;
  }
  s.learned = s.known + s.learning + s.review - 0; // đã từng học
  return s;
}

// ---------- Bộ thủ ----------
export async function radicalState(level) { return load(`radicals:${level}`, {}); }
export async function rateRadical(level, id, rating) {
  const m = await radicalState(level);
  const srs = srsReview(m[id]?.srs, rating);
  m[id] = { srs, status: rating === 'again' ? 'review' : srs.reps >= 2 ? 'known' : 'learning', updated: Date.now() };
  await save(`radicals:${level}`);
  await markStudyDay();
}

// ---------- Luyện viết ----------
export async function writingState(level) { return load(`writing:${level}`, {}); }
export async function recordWriting(level, char, ok, mode) {
  const m = await writingState(level);
  const cur = m[char] || { count: 0, ok: 0 };
  m[char] = { count: cur.count + 1, ok: cur.ok + (ok ? 1 : 0), last: Date.now(), mode };
  await save(`writing:${level}`);
  await markStudyDay();
}

// ---------- Lịch sử ----------
export async function addHistory(type, entry, max = 200) {
  const key = `history:${type}`;
  const list = await load(key, []);
  list.unshift({ ...entry, at: new Date().toISOString() });
  if (list.length > max) list.length = max;
  await save(key);
  await markStudyDay();
}
export async function history(type) { return load(`history:${type}`, []); }

// ---------- Ngày học & thời gian ----------
export async function markStudyDay() {
  const days = await load('study:days', []);
  const d = today();
  if (days[0] !== d && !days.includes(d)) { days.unshift(d); if (days.length > 800) days.length = 800; await save('study:days'); }
}
export async function addStudyTime(seconds) {
  const t = await load('study:time', {});
  const d = today();
  t[d] = (t[d] || 0) + seconds;
  await save('study:time');
}
export async function studyDays() { return load('study:days', []); }
export async function studyTime() { return load('study:time', {}); }

export function streak(days) {
  const set = new Set(days);
  let n = 0; const d = new Date();
  const key = (x) => x.toLocaleDateString('sv-SE');
  if (!set.has(key(d))) d.setDate(d.getDate() - 1);
  while (set.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Đếm thời gian học khi trang đang mở và đang hiển thị (mỗi 15 giây). */
let timerStarted = false;
export function startStudyTimer() {
  if (timerStarted) return; timerStarted = true;
  let last = Date.now();
  setInterval(() => {
    const now = Date.now();
    if (document.visibilityState === 'visible' && now - last < 60000) addStudyTime(Math.round((now - last) / 1000));
    last = now;
  }, 15000);
}

// ---------- Hoạt động gần đây ----------
export async function log(label, level = null, module = null) {
  await store.logActivity({ label, level, module });
}

// ---------- Sao lưu / khôi phục ----------
const BACKUP_KIND = 'hsk-buddy-progress';
export async function exportProgress() {
  const data = await store.dumpAll();
  delete data.dataInfo; // thông tin phiên bản dữ liệu không thuộc tiến độ
  return { kind: BACKUP_KIND, version: 1, exportedAt: new Date().toISOString(), data };
}

/** mode: 'replace' (thay toàn bộ) | 'merge' (giữ dữ liệu mới hơn theo từng mục) */
export async function importProgress(json, mode = 'merge') {
  if (!json || json.kind !== BACKUP_KIND || typeof json.data !== 'object') throw new Error('File không phải bản sao lưu HSK Buddy.');
  const incoming = json.data;
  for (const [key, val] of Object.entries(incoming)) {
    if (key === 'dataInfo') continue;
    if (mode === 'replace') { await store.set(key, val); continue; }
    const cur = await store.get(key, undefined);
    await store.set(key, mergeValue(key, cur, val));
  }
  cache.clear();
}

function mergeValue(key, cur, inc) {
  if (cur === undefined) return inc;
  if (Array.isArray(cur) && Array.isArray(inc)) {
    if (key === 'study:days') return [...new Set([...cur, ...inc])].sort().reverse();
    const seen = new Set(cur.map(x => JSON.stringify(x)));
    return [...cur, ...inc.filter(x => !seen.has(JSON.stringify(x)))].sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))).slice(0, 300);
  }
  if (cur && inc && typeof cur === 'object' && typeof inc === 'object') {
    if (key === 'study:time') { const o = { ...cur }; for (const [d, s] of Object.entries(inc)) o[d] = Math.max(o[d] || 0, s); return o; }
    const o = { ...cur };
    for (const [k, v] of Object.entries(inc)) {
      if (!(k in o)) o[k] = v;
      else if (v && o[k] && typeof v === 'object' && (v.updated || v.last || 0) > (o[k].updated || o[k].last || 0)) o[k] = v;
    }
    return o;
  }
  return inc;
}

export async function resetProgress() {
  const all = await store.dumpAll();
  for (const key of Object.keys(all)) if (key !== 'dataInfo') await store.remove(key);
  cache.clear();
}

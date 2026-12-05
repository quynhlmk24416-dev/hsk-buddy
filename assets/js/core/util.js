// Tiện ích dùng chung cho các phân hệ.
import { esc } from './ui.js';
import { icon } from './icons.js';
import { speak } from './audio.js';
import { picUrl } from './pics.js';
import { baozi } from './baozi.js';

/** Hình minh hoạ của một mục từ (Fluent Emoji, hoặc mascot Baozi cho 包子). '' nếu từ không có hình. */
export function picHtml(it, { cls = '' } = {}) {
  if (!it?.pic) return '';
  if (it.pic === 'baozi') return `<span class="pic ${cls}" aria-hidden="true">${baozi('happy', { size: 96 })}</span>`;
  const u = picUrl(it.pic);
  if (!u) return '';
  return `<span class="pic ${cls}" aria-hidden="true"><img src="${u}" alt="" decoding="async"></span>`;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sample = (arr, n) => shuffle(arr).slice(0, n);
export const uniq = (arr) => [...new Set(arr)];

/** Bỏ dấu thanh pinyin & dấu tiếng Việt để tìm kiếm: "xuéshēng" → "xuesheng". */
export function fold(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ü/g, 'v').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/\s+/g, '');
}

/** Số thanh điệu của một âm tiết pinyin có dấu (0 = thanh nhẹ). */
export function toneOf(syl) {
  const T = ['āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'];
  for (let t = 0; t < 4; t++) for (const c of syl) if (T[t].includes(c)) return t + 1;
  return 0;
}

/** Nút phát âm: speakBtn(item | 'chuỗi chữ Hán', {label}) → HTML; gắn sự kiện bằng bindSpeak(root, lookup). */
export function speakBtn(key, { label = '', size = 'sm', title = 'Nghe phát âm' } = {}) {
  return `<button type="button" class="btn ${label ? 'btn-secondary btn-' + size : 'btn-icon'} speak-btn" data-speak="${esc(key)}" title="${title}" aria-label="${title}">${icon('audio-lines', { size: 18 })}${label ? `<span>${label}</span>` : ''}</button>`;
}
export function bindSpeak(root, lookup = () => null) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-speak]');
    if (!b || !root.contains(b)) return;
    e.stopPropagation();
    const key = b.dataset.speak;
    speak(lookup(key) || key);
  });
}

/** Hộp thoại. Trả về { el, close }. */
export function openModal(html, { onClose, label = 'Chi tiết' } = {}) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(label)}">
    <button class="btn btn-icon close" type="button" aria-label="Đóng">${icon('x')}</button>${html}</div>`;
  const prevFocus = document.activeElement;
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey); prevFocus?.focus?.(); onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('.close')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(back);
  back.querySelector('.close').focus();
  return { el: back.querySelector('.modal'), close };
}

export function segButtons(name, options, value) {
  return `<div class="seg" role="group" data-seg="${name}">${options.map(([v, l]) =>
    `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}">${l}</button>`).join('')}</div>`;
}
export function onSeg(root, name, cb) {
  const g = root.querySelector(`[data-seg="${name}"]`);
  g?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    cb(b.dataset.v);
  });
}

export function lessonOptions(lessons, value = '', all = 'Tất cả bài') {
  return `<option value="">${all}</option>` + lessons.items.map(l => `<option value="${l.lesson}"${String(value) === String(l.lesson) ? ' selected' : ''}>Bài ${l.lesson} · ${esc(l.title_vi)}</option>`).join('');
}

export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
export function fmtDuration(sec) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h} giờ ${m} phút`;
  if (m) return `${m} phút${s && m < 10 ? ` ${s} giây` : ''}`;
  return `${s} giây`;
}

/** Tải một file script (dạng IIFE) một lần. */
const scripts = new Map();
export function loadScript(url) {
  if (!scripts.has(url)) scripts.set(url, new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = () => rej(new Error('Không tải được ' + url));
    document.head.append(s);
  }));
  return scripts.get(url);
}

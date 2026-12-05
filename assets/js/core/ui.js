// Component dùng chung của HSK Buddy: Header, Footer, Toast, MascotPanel, EmptyState, tiện ích HTML.
import { ROOT } from './data.js';
import { icon } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const href = (path) => new URL(path, ROOT).href;
export const img = (name) => href(`assets/images/${name}`);

/** Ảnh mascot. name: reading | excited | thinking | confused | sleepy | badge-96 … */
export const mascot = (name = 'reading') => img(`mascot/baozi-${name}.png`);

const LEVELS = [1, 2, 3, 4, 5, 6];

/**
 * Header. active: 'home' | 'learn' | 'exams' | 'stats'; level: số cấp độ đang xem (nếu có).
 * Nút "Cập nhật dữ liệu" phát sự kiện 'hsk:update' - trang chủ xử lý, trang khác chuyển về trang chủ.
 */
// ---------------- Link gọn ----------------
// Thanh địa chỉ luôn chỉ hiện trang gốc (ví dụ …github.io/hsk-buddy/). Vị trí thật (trang + phân hệ)
// được lưu trong history.state.real, nên Quay lại / Tiến tới / Tải lại trang vẫn về đúng chỗ.
const DOC_URL = location.href; // địa chỉ thật của tài liệu đang mở
const norm = (u) => { const x = new URL(u, DOC_URL); return x.origin + x.pathname.replace(/index\.html$/, ''); };
export function realUrl() { return new URL(history.state?.real || DOC_URL); }

let cleanOn = false;
export function enableCleanUrl() {
  if (cleanOn || location.protocol === 'file:') return;
  cleanOn = true;
  history.replaceState({ real: realUrl().href }, '', ROOT.href);
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const u = new URL(a.getAttribute('href'), realUrl().href);
    if (u.origin !== location.origin || !u.pathname.startsWith(ROOT.pathname)) return;
    e.preventDefault();
    navigate(u.href);
  });
  window.addEventListener('popstate', (e) => {
    const r = e.state?.real;
    if (!r) return;
    if (norm(r) !== norm(DOC_URL)) location.replace(r);
    else afterRoute(new URL(r));
  });
}

/** Đi tới một địa chỉ trong website mà không làm lộ đường dẫn trên thanh địa chỉ. */
export function navigate(url) {
  const u = new URL(url, realUrl().href);
  if (!cleanOn) { location.href = u.href; return; }
  if (norm(u.href) !== norm(DOC_URL)) { location.href = u.href; return; }
  history.pushState({ real: u.href }, '', ROOT.href);
  afterRoute(u);
}
function afterRoute(u) {
  document.dispatchEvent(new CustomEvent('hsk:route'));
  const id = decodeURIComponent(u.hash.slice(1)).split('?')[0];
  const el = id && document.getElementById(id);
  if (el && !el.closest('[hidden]')) el.scrollIntoView();
}

let swRegistered = false;
function registerSW() {
  if (swRegistered || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
  swRegistered = true;
  navigator.serviceWorker.register(href('sw.js')).catch(() => { /* không bắt buộc */ });
}

export function renderHeader(active, level = null, manifest = null) {
  registerSW();
  enableCleanUrl();
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  header.className = 'site-header';
  const lvStatus = (n) => manifest?.levels?.find(l => l.level === n)?.status;
  header.innerHTML = `
    <div class="container bar">
      <a class="brand" href="${href('index.html')}" aria-label="HSK Buddy - Trang chủ">
        <img src="${mascot('badge-96')}" alt="" width="44" height="44">
        <span class="brand-name">HSK <b>Buddy</b></span>
      </a>
      <nav class="nav" id="site-nav" aria-label="Điều hướng chính">
        <a href="${href('index.html')}"${active === 'home' ? ' aria-current="page"' : ''}>${icon('house', { size: 18 })}Trang chủ</a>
        <div class="nav-dd${active === 'learn' ? ' is-current' : ''}">
          <button type="button" aria-expanded="false" aria-haspopup="true">Học tập ${icon('chevron-down', { size: 16 })}</button>
          <div class="dd-menu" role="menu">
            ${LEVELS.map(n => {
              const st = lvStatus(n);
              const tag = !manifest ? '' : st && st !== 'not_available' ? '<span class="badge is-learning">Đang học</span>' : '<span class="badge">Sắp mở</span>';
              return `<a role="menuitem" href="${href(`pages/hsk${n}.html`)}"${level === n ? ' aria-current="page"' : ''}>HSK ${n}${tag}</a>`;
            }).join('')}
          </div>
        </div>
        <a href="${href('pages/hsk1.html#exams')}"${active === 'exams' ? ' aria-current="page"' : ''}>Luyện đề</a>
        <a href="${href('pages/hsk1.html#progress')}"${active === 'stats' ? ' aria-current="page"' : ''}>Thống kê</a>
      </nav>
      <div class="header-actions">
        <button class="btn btn-primary btn-sm" type="button" data-update-btn>${icon('refresh-cw', { size: 18 })}<span class="btn-update-label">Cập nhật dữ liệu</span></button>
        <button class="btn btn-icon nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Mở menu">${icon('menu')}</button>
      </div>
    </div>`;

  const nav = header.querySelector('.nav');
  const toggle = header.querySelector('.nav-toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.innerHTML = icon(open ? 'x' : 'menu');
  });
  const dd = header.querySelector('.nav-dd');
  const ddBtn = dd.querySelector('button');
  ddBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dd.classList.toggle('open');
    ddBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => { if (!dd.contains(e.target)) { dd.classList.remove('open'); ddBtn.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { dd.classList.remove('open'); ddBtn.setAttribute('aria-expanded', 'false'); } });

  header.querySelector('[data-update-btn]').addEventListener('click', (e) => {
    const handled = !document.dispatchEvent(new CustomEvent('hsk:update', { cancelable: true, detail: { button: e.currentTarget } }));
    if (!handled) navigate(href('index.html#data'));
  });
}

export function setUpdateBusy(btn, busy) {
  if (!btn) return;
  btn.disabled = busy;
  btn.classList.toggle('is-spinning', busy);
  const label = btn.querySelector('.btn-update-label');
  if (label) label.textContent = busy ? 'Đang kiểm tra…' : 'Cập nhật dữ liệu';
}

export function renderFooter(manifest) {
  const f = document.querySelector('[data-site-footer]');
  if (!f) return;
  f.className = 'site-footer';
  const v = manifest ? `Dữ liệu phiên bản <b>${esc(manifest.data_version)}</b>` : '';
  f.innerHTML = `
    <div class="container">
      <div class="f-brand"><img src="${mascot('badge-64')}" alt="" width="32" height="32"><div><b>HSK Buddy</b><div class="muted">Học tiếng Trung thật dễ dàng! · Tiến độ lưu trên trình duyệt của bạn</div></div></div>
      <div>${v}</div>
    </div>`;
}

let toastWrap;
export function toast(message, type = '') {
  if (!toastWrap) {
    toastWrap = document.createElement('div');
    toastWrap.className = 'toast-wrap';
    toastWrap.setAttribute('role', 'status');
    toastWrap.setAttribute('aria-live', 'polite');
    document.body.append(toastWrap);
  }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = message;
  toastWrap.append(t);
  setTimeout(() => t.remove(), 4500);
}

/** EmptyState có mascot. */
export function emptyState({ title, text = '', face = 'thinking', action = '' }) {
  return `<div class="empty"><img src="${mascot(face)}" alt="" width="76"><div><b>${title}</b>${text ? `<p>${text}</p>` : ''}${action ? `<div style="margin-top:10px">${action}</div>` : ''}</div></div>`;
}

export function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function showError(container, err) {
  container.innerHTML = `<div class="notice"><img src="${mascot('confused')}" alt=""><div><b>Không tải được dữ liệu</b><p>${esc(err.message)}. Nếu đang mở file trực tiếp (file://), hãy chạy bằng start-local - xem README.</p></div></div>`;
}

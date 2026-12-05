// Trang của một cấp độ HSK. Cấp độ lấy từ <body data-level="1">.
// Trang gồm "hub" (tổng quan) và các phân hệ mở theo địa chỉ #id (ví dụ #flashcard, #writing?c=学).
import { getManifest, loadData } from '../core/data.js';
import { renderHeader, renderFooter, esc, href, mascot, showError } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { MODULES, READY } from '../core/modules.js';
import { speak, bestChineseVoice } from '../core/audio.js';
import { startStudyTimer } from '../core/progress.js';

const level = Number(document.body.dataset.level);
const $ = (s) => document.querySelector(s);
let manifest = null;
let lv = null;
let current = null; // { id, cleanup }

async function init() {
  try { manifest = await getManifest(); } catch (err) { renderHeader('learn', level); showError($('#content'), err); renderFooter(null); return; }
  renderFooter(manifest);
  lv = manifest.levels.find(l => l.level === level);
  document.title = `HSK ${level} · HSK Buddy`;

  if (!lv || lv.status === 'not_available') {
    renderHeader('learn', level, manifest);
    $('#page-head').innerHTML = head('Chuẩn HSK 3.0', '<span class="badge">Sắp mở</span>', 'sleepy');
    $('#content').innerHTML = `
      <div class="notice">
        <img src="${mascot('confused')}" alt="">
        <div><b>HSK ${level} chưa có dữ liệu</b>
        <p>Cấp độ này sẽ mở sau khi giáo trình HSK ${level} (3.0) được trích xuất, kiểm tra và duyệt. HSK Buddy không hiển thị dữ liệu mẫu để tránh học nhầm.</p>
        <div class="btn-row" style="margin-top:14px"><a class="btn btn-primary btn-sm" href="${href('pages/hsk1.html')}">Học HSK 1 ${icon('arrow-right', { size: 18 })}</a></div></div>
      </div>`;
    return;
  }

  $('#page-head').innerHTML = head(`Chuẩn ${esc(lv.standard)} · 15 bài`, '<span class="badge is-learning">Đang triển khai</span>', 'reading');
  renderModules();
  try {
    const [lessons, vocab, grammar] = await Promise.all([loadData(level, 'lessons'), loadData(level, 'vocabulary'), loadData(level, 'grammar')]);
    renderLessons(lessons, vocab, grammar);
    renderSources(lessons, vocab);
    renderAudioTest(vocab);
  } catch (err) { showError($('#lessons'), err); }

  startStudyTimer();
  window.addEventListener('hashchange', route);
  route();
}

// ---------------- Điều hướng phân hệ ----------------
function parseHash() {
  const raw = decodeURIComponent(location.hash.slice(1));
  const [id, q = ''] = raw.split('?');
  return { id, params: new URLSearchParams(q) };
}

async function route() {
  const { id, params } = parseHash();
  document.querySelectorAll('.modal-back').forEach(m => m.remove());
  const mod = MODULES.find(m => m.id === id);
  renderHeader(id === 'exams' ? 'exams' : id === 'progress' ? 'stats' : 'learn', level, manifest);

  if (!mod || !READY.has(id)) {
    if (current) { current.cleanup?.(); current = null; }
    $('#module-view').hidden = true; $('#module-view').innerHTML = '';
    $('#hub').hidden = false;
    if (id) document.getElementById(id === 'modules' ? 'modules' : id)?.scrollIntoView();
    return;
  }
  if (current?.id === id && current.params === params.toString()) return;
  current?.cleanup?.();
  const view = $('#module-view');
  $('#hub').hidden = true;
  view.hidden = false;
  view.innerHTML = `
    <a class="back-link" href="#modules">${icon('arrow-right', { size: 16, cls: 'flip' })}<span>HSK ${level} · Tất cả phân hệ</span></a>
    <div class="mod-head"><h1><span class="m-ico">${icon(mod.icon)}</span>${mod.name}</h1><span class="spacer"></span><div id="mod-actions" class="btn-row"></div></div>
    <div id="mod-body"><div class="skeleton" style="height:260px"></div></div>`;
  view.querySelector('.flip').style.transform = 'scaleX(-1)';
  window.scrollTo({ top: 0 });
  document.title = `${mod.name} · HSK ${level} · HSK Buddy`;
  try {
    const m = await import(`../modules/${id}.js`);
    const ctx = {
      level, manifest, params, files: lv.files,
      load: (key) => loadData(level, key),
      go: (hash) => { location.hash = hash; },
      actions: view.querySelector('#mod-actions'),
    };
    const body = view.querySelector('#mod-body');
    body.innerHTML = '';
    const cleanup = await m.render(body, ctx);
    current = { id, params: params.toString(), cleanup };
  } catch (err) {
    console.error(err);
    showError(view.querySelector('#mod-body'), err);
  }
}

// ---------------- Hub ----------------
function head(sub, badge, face) {
  return `
    <div>
      <h1>HSK ${level} <span class="hanzi-deco" style="color:var(--color-brand-soft);font-size:.6em">${['一','二','三','四','五','六'][level - 1]}级</span></h1>
      <p>${sub} ${badge}</p>
    </div>
    <img src="${mascot(face)}" alt="" width="120">`;
}

function renderModules() {
  $('#modules-grid').innerHTML = MODULES.map(m => {
    const hasData = !m.data || (lv.files?.[m.data] && (lv.files[m.data].count ?? 1) > 0);
    const ready = READY.has(m.id) && hasData;
    const count = m.showCount && lv.files?.[m.data]?.count;
    const badge = ready ? '<span class="badge is-done">Mở</span>' : hasData ? '<span class="badge">Sắp mở</span>' : '<span class="badge">Chờ dữ liệu</span>';
    const tag = ready ? 'a' : 'div';
    const attrs = ready ? ` href="#${m.id}"` : ' aria-disabled="true"';
    return `
      <${tag} class="card module${ready ? '' : ' is-locked'}"${attrs}>
        <span class="m-ico">${icon(m.icon)}</span>
        <div class="m-body"><h3>${m.name}${count ? ` <span class="muted" style="font-weight:700">· ${count}</span>` : ''}</h3><p>${m.desc}</p>${badge}</div>
      </${tag}>`;
  }).join('');
}

function renderLessons(lessons, vocab, grammar) {
  const wordsBy = new Map(), gramBy = new Map();
  for (const w of vocab.items) for (const l of w.lessons) wordsBy.set(l, (wordsBy.get(l) || 0) + 1);
  for (const g of grammar.items) { if (!gramBy.has(g.lesson)) gramBy.set(g.lesson, []); gramBy.get(g.lesson).push(g); }
  $('#lessons').innerHTML = `
    <div class="table-wrap">
      <table class="lesson-table">
        <thead><tr><th>Bài</th><th>Tên bài</th><th>Từ mới</th><th>Ngữ pháp</th></tr></thead>
        <tbody>
          ${lessons.items.map(l => `
            <tr>
              <td class="num"><span>${l.lesson}</span></td>
              <td><div class="hanzi">${esc(l.title_zh)}</div><div style="font-weight:700">${esc(l.title_vi)}</div><div class="muted" style="font-size:13px">Giáo trình tr.${l.book_page}</div>
                <div class="btn-row" style="margin-top:8px;gap:6px">
                  <a class="btn btn-secondary btn-sm" href="#vocabulary?lesson=${l.lesson}">Từ vựng</a>
                  <a class="btn btn-secondary btn-sm" href="#flashcard?lesson=${l.lesson}">Flashcard</a>
                  <a class="btn btn-secondary btn-sm" href="#exercises?lesson=${l.lesson}">Bài tập</a>
                </div></td>
              <td><b>${wordsBy.get(l.lesson) || 0}</b> <span class="muted">từ</span></td>
              <td>${(gramBy.get(l.lesson) || []).length
                ? `<div class="chips">${gramBy.get(l.lesson).map(g => `<a class="chip" href="#grammar?id=${g.id}" title="${esc(g.name_zh)}">${esc(g.name_vi)}</a>`).join('')}</div>`
                : '<span class="muted">—</span>'}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderSources(lessons, vocab) {
  const src = lessons.source;
  const beyond = vocab.items.filter(v => v.beyond_syllabus).length;
  $('#sources').innerHTML = `
    <div class="card">
      <p style="margin:0 0 6px"><b>Giáo trình:</b> <span class="hanzi">${esc(src.title)}</span> — ${esc(src.publisher)}, ${src.year}</p>
      <p style="margin:0 0 6px" class="muted">${vocab.count} mục từ (gồm ${beyond} từ ngoài đề cương cấp 1, đánh dấu ★ trong sách). Từ loại đã đối chiếu với khung 生词 của từng bài. Nghĩa tiếng Việt, âm Hán Việt (Thiều Chửu, chuẩn hoá âm hiện đại), nội dung ngữ pháp, câu ví dụ và bài tập biên soạn đang chờ duyệt.</p>
      <p style="margin:0 0 6px" class="muted">${esc(manifest.audio?.credit || '')} <a href="${esc(manifest.audio?.license_url || '#')}" target="_blank" rel="noopener">Nguồn</a></p>
      <p style="margin:0" class="muted">Thứ tự nét: Hanzi Writer (MIT) với dữ liệu Make Me a Hanzi (Arphic Public License). Icon: Lucide (ISC).</p>
    </div>`;
}

async function renderAudioTest(vocab) {
  const box = $('#audio-test');
  if (!box) return;
  const pick = ['谢谢', '妈妈', '你好', '吗', '学生', '喜欢'].map(h => vocab.items.find(v => v.hanzi === h)).filter(Boolean);
  const rec = vocab.items.filter(v => v.audio?.source === 'audio-cmn').length;
  const voice = await bestChineseVoice();
  box.innerHTML = `
    <div class="card">
      <p style="margin:0 0 12px">Bấm để nghe. <span class="badge is-done">Giọng người</span> là bản ghi người bản ngữ;
        <span class="badge is-review">Giọng máy</span> là giọng đọc của trình duyệt (dùng khi từ chưa có bản ghi hoặc mất mạng).</p>
      <div class="btn-row">${pick.map((v, i) => `
        <button class="btn btn-secondary" type="button" data-i="${i}" style="flex-direction:column;gap:2px;min-width:96px">
          <span class="hanzi" style="font-size:24px">${esc(v.hanzi)}</span>
          <span class="pinyin" style="font-size:13px">${esc(v.pinyin)}</span>
          <span class="muted" style="font-size:12.5px">${esc(v.han_viet || '')}</span>
          <span class="badge ${v.audio.source === 'tts' ? 'is-review">Giọng máy' : 'is-done">Giọng người'}</span>
        </button>`).join('')}</div>
      <p class="muted" style="margin:12px 0 0;font-size:14px">HSK ${level}: ${rec}/${vocab.count} mục từ có bản ghi giọng người.
        Giọng máy trên thiết bị này: <b>${voice ? esc(voice.name) : 'không tìm thấy giọng tiếng Trung — hãy cài thêm gói giọng zh-CN'}</b>.
        Chất lượng giọng máy phụ thuộc thiết bị; Edge và Chrome thường có giọng tốt hơn.</p>
      <p class="muted" id="audio-status" style="margin:6px 0 0;font-size:14px" aria-live="polite"></p>
    </div>`;
  box.querySelectorAll('[data-i]').forEach(btn => btn.addEventListener('click', async () => {
    const v = pick[Number(btn.dataset.i)];
    const how = await speak(v);
    $('#audio-status').textContent = how === 'recording' ? `Đang phát bản ghi giọng người: ${v.hanzi}`
      : how === 'tts' ? `Đang đọc bằng giọng máy: ${v.hanzi}` : 'Thiết bị này không phát được âm thanh tiếng Trung.';
  }));
}

init();

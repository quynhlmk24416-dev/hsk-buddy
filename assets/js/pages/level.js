// Trang của một cấp độ HSK. Cấp độ lấy từ <body data-level="1">.
// Trang gồm "hub" (tổng quan) và các phân hệ mở theo địa chỉ #id (ví dụ #flashcard, #writing?c=学).
import { getManifest, loadData } from '../core/data.js';
import { renderHeader, renderFooter, esc, href, mascot, showError, realUrl, navigate } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { MODULES, READY } from '../core/modules.js';
import { baozi } from '../core/baozi.js';
import { loadPics } from '../core/pics.js';

// Biểu cảm của Baozi ở đầu mỗi phân hệ (chỉ một hình, chuyển động khi rê chuột).
const MOD_POSE = { vocabulary: 'read', flashcard: 'think', writing: 'write', grammar: 'think', radicals: 'happy', pronunciation: 'listen', dialogues: 'speak', sentences: 'try', exercises: 'try', exams: 'cheer', progress: 'love' };
import { speak } from '../core/audio.js';
import { startStudyTimer } from '../core/progress.js';

const level = Number(document.body.dataset.level);
const $ = (s) => document.querySelector(s);
let manifest = null;
let lv = null;
let current = null; // { id, cleanup }

async function init() {
  loadPics();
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
  document.addEventListener('hsk:route', route);
  route();
}

// ---------------- Điều hướng phân hệ ----------------
function parseHash() {
  const raw = decodeURIComponent(realUrl().hash.slice(1));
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
    <a class="back-link" href="#modules">${icon('arrow-left', { size: 18 })}<span>HSK ${level} · Tất cả phân hệ</span></a>
    <div class="mod-head"><h1><span class="m-ico">${icon(mod.icon)}</span>${mod.name}</h1><span class="spacer"></span><div id="mod-actions" class="btn-row"></div><span class="mod-bz">${baozi(MOD_POSE[id] || 'happy', { size: 76, cls: 'bz-hover' })}</span></div>
    <div id="mod-body"><div class="skeleton" style="height:260px"></div></div>`;
  window.scrollTo({ top: 0 });
  document.title = `${mod.name} · HSK ${level} · HSK Buddy`;
  try {
    const [m] = await Promise.all([import(`../modules/${id}.js`), loadPics()]);
    const ctx = {
      level, manifest, params, files: lv.files,
      load: (key) => loadData(level, key),
      go: (hash) => navigate('#' + hash),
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
    <div class="lesson-list">
      ${lessons.items.map(l => {
        const gs = gramBy.get(l.lesson) || [];
        return `
        <article class="card lesson-card">
          <header class="lc-head">
            <span class="lc-num">${l.lesson}</span>
            <div class="lc-title">
              <div class="hanzi lc-zh">${esc(l.title_zh)}</div>
              <div class="lc-vi">${esc(l.title_vi)}</div>
              <div class="lc-meta"><span><b>${wordsBy.get(l.lesson) || 0}</b> từ mới</span><span>${gs.length} cấu trúc ngữ pháp</span><span>Giáo trình tr.${l.book_page}</span></div>
            </div>
          </header>
          ${gs.length ? `<div class="lc-gram"><span class="lc-label">Ngữ pháp</span><div class="chips">${gs.map(g => `<a class="chip" href="#grammar?id=${g.id}" title="${esc(g.name_zh)}">${esc(g.name_vi)}</a>`).join('')}</div></div>` : ''}
          <div class="lc-actions">
            <a class="btn btn-secondary btn-sm" href="#vocabulary?lesson=${l.lesson}">${icon('book-open', { size: 18 })}<span>Từ vựng</span></a>
            <a class="btn btn-secondary btn-sm" href="#flashcard?lesson=${l.lesson}">${icon('layers', { size: 18 })}<span>Flashcard</span></a>
            <a class="btn btn-secondary btn-sm" href="#exercises?lesson=${l.lesson}">${icon('clipboard-list', { size: 18 })}<span>Bài tập</span></a>
          </div>
        </article>`;
      }).join('')}
    </div>`;
}

function renderSources(lessons, vocab) {
  const src = lessons.source;
  const beyond = vocab.items.filter(v => v.beyond_syllabus).length;
  $('#sources').innerHTML = `
    <div class="card">
      <p style="margin:0 0 6px"><b>Giáo trình:</b> <span class="hanzi">${esc(src.title)}</span> - ${esc(src.publisher)}, ${src.year}</p>
      <p style="margin:0 0 6px" class="muted">${vocab.count} mục từ (gồm ${beyond} từ ngoài đề cương cấp 1, đánh dấu ★ trong sách). Từ loại đã đối chiếu với khung 生词 của từng bài. Nghĩa tiếng Việt, âm Hán Việt (Thiều Chửu, chuẩn hoá âm hiện đại), nội dung ngữ pháp, câu ví dụ và bài tập biên soạn đang chờ duyệt.</p>
      <p style="margin:0 0 6px" class="muted">${esc(manifest.audio?.credit || '')} <a href="${esc(manifest.audio?.license_url || '#')}" target="_blank" rel="noopener">audio-cmn</a> · <a href="${esc(manifest.audio?.tts_url || '#')}" target="_blank" rel="noopener">sherpa-onnx</a></p>
      <p style="margin:0" class="muted">Thứ tự nét: Hanzi Writer (MIT) với dữ liệu Make Me a Hanzi (Arphic Public License). Icon: Lucide (ISC). Hình minh hoạ từ vựng và đồ vật trong tranh: Fluent Emoji của Microsoft (MIT). Mascot Baozi và nhân vật hội thoại: vẽ vector theo bộ nhận diện HSK Buddy.</p>
      <p style="margin:6px 0 0" class="muted">Giao tiếp: 45 hội thoại (课文) chép nguyên văn từ giáo trình; bản dịch, tranh minh hoạ và phần "Thử nói tương tự" là bản nháp biên soạn chờ duyệt. Giọng nam và trẻ em trong hội thoại được đổi cao độ nhẹ từ cùng một giọng đọc.</p>
    </div>`;
}

async function renderAudioTest(vocab) {
  const box = $('#audio-test');
  if (!box) return;
  const pick = ['谢谢', '妈妈', '你好', '吗', '学生', '喜欢'].map(h => vocab.items.find(v => v.hanzi === h)).filter(Boolean);
  const human = vocab.items.filter(v => v.audio?.source === 'human').length;
  box.innerHTML = `
    <div class="card">
      <p style="margin:0 0 12px">Bấm để nghe. <span class="badge is-done">Giọng người</span> là bản ghi người bản ngữ;
        <span class="badge is-learning">Giọng đọc chuẩn</span> là giọng đọc theo đúng pinyin giáo trình, đã được kiểm tra lại bằng máy nhận dạng giọng nói.</p>
      <div class="btn-row">${pick.map((v, i) => `
        <button class="btn btn-secondary audio-try" type="button" data-i="${i}">
          <span class="hanzi">${esc(v.hanzi)}</span>
          <span class="pinyin">${esc(v.pinyin)}</span>
          <span class="muted">${esc(v.han_viet || '')}</span>
          <span class="badge ${v.audio?.source === 'human' ? 'is-done">Giọng người' : 'is-learning">Giọng đọc chuẩn'}</span>
        </button>`).join('')}</div>
      <p class="muted" style="margin:12px 0 0;font-size:14px">HSK ${level}: ${human}/${vocab.count} mục từ dùng bản ghi giọng người, ${vocab.count - human} mục dùng giọng đọc chuẩn. Âm thanh nằm sẵn trong website nên nghe được cả khi mất mạng, mỗi lần chỉ phát một âm.</p>
      <p class="muted" id="audio-status" style="margin:6px 0 0;font-size:14px" aria-live="polite"></p>
    </div>`;
  box.querySelectorAll('[data-i]').forEach(btn => btn.addEventListener('click', async () => {
    const v = pick[Number(btn.dataset.i)];
    const how = await speak(v);
    $('#audio-status').textContent = how === 'recording' ? `Đang phát: ${v.hanzi} (${v.pinyin})`
      : how === 'tts' ? `Đang đọc bằng giọng của trình duyệt: ${v.hanzi}` : 'Thiết bị này không phát được âm thanh.';
  }));
}

init();

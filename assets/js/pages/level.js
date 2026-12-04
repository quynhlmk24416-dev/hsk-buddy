// Trang của một cấp độ HSK. Cấp độ lấy từ <body data-level="1">.
import { getManifest, loadData } from '../core/data.js';
import { renderHeader, renderFooter, esc, href, mascot, showError } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { MODULES, READY } from '../core/modules.js';
import { speak, bestChineseVoice } from '../core/audio.js';

const level = Number(document.body.dataset.level);
const $ = (s) => document.querySelector(s);

async function init() {
  let manifest = null;
  try { manifest = await getManifest(); } catch (err) { renderHeader('learn', level); showError($('#content'), err); renderFooter(null); return; }
  renderHeader('learn', level, manifest);
  renderFooter(manifest);

  const lv = manifest.levels.find(l => l.level === level);
  document.title = `HSK ${level} · HSK Buddy`;

  if (!lv || lv.status === 'not_available') {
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
  renderModules(lv);
  try {
    const [lessons, vocab, grammar] = await Promise.all([loadData(level, 'lessons'), loadData(level, 'vocabulary'), loadData(level, 'grammar')]);
    renderLessons(lessons, vocab, grammar);
    renderSources(lessons, vocab, manifest);
    renderAudioTest(vocab, manifest);
  } catch (err) { showError($('#lessons'), err); }
}

function head(sub, badge, face) {
  return `
    <div>
      <h1>HSK ${level} <span class="hanzi-deco" style="color:var(--color-brand-soft);font-size:.6em">${['一','二','三','四','五','六'][level - 1]}级</span></h1>
      <p>${sub} ${badge}</p>
    </div>
    <img src="${mascot(face)}" alt="" width="120">`;
}

function renderModules(lv) {
  $('#modules-grid').innerHTML = MODULES.map(m => {
    const hasData = !m.data || (lv.files?.[m.data] && (lv.files[m.data].count ?? 1) > 0);
    const ready = READY.has(m.id);
    const count = m.showCount && lv.files?.[m.data]?.count;
    const badge = ready ? '<span class="badge is-done">Mở</span>' : hasData ? `<span class="badge">Sắp mở · GĐ ${m.phase}</span>` : `<span class="badge">Chờ dữ liệu · GĐ ${m.phase}</span>`;
    const tag = ready ? 'a' : 'div';
    const attrs = ready ? ` href="#${m.id}"` : ' aria-disabled="true"';
    return `
      <${tag} class="card module${ready ? '' : ' is-locked'}"${attrs}>
        <span class="m-ico">${icon(m.icon)}</span>
        <div class="m-body"><h3>${m.name}${count != null && count !== false ? ` <span class="muted" style="font-weight:700">· ${count}</span>` : ''}</h3><p>${m.desc}</p>${badge}</div>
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
              <td><div class="hanzi">${esc(l.title_zh)}</div><div style="font-weight:700">${esc(l.title_vi)}</div><div class="muted" style="font-size:13px">${esc(l.title_en)} · tr.${l.book_page}</div></td>
              <td><b>${wordsBy.get(l.lesson) || 0}</b> <span class="muted">từ</span></td>
              <td>${(gramBy.get(l.lesson) || []).length
                ? `<div class="chips">${gramBy.get(l.lesson).map(g => `<span class="chip" title="${esc(g.name_zh)}">${esc(g.name_vi)}</span>`).join('')}</div>`
                : '<span class="muted">—</span>'}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderSources(lessons, vocab, manifest) {
  const src = lessons.source;
  const beyond = vocab.items.filter(v => v.beyond_syllabus).length;
  $('#sources').innerHTML = `
    <div class="card">
      <p style="margin:0 0 6px"><b>Giáo trình:</b> <span class="hanzi">${esc(src.title)}</span> — ${esc(src.publisher)}, ${src.year}</p>
      <p style="margin:0 0 6px" class="muted">${vocab.count} mục từ (gồm ${beyond} từ ngoài đề cương cấp 1, đánh dấu ★ trong sách). Từ loại và nghĩa tiếng Anh đã đối chiếu với khung 生词 của từng bài; nghĩa tiếng Việt đang chờ duyệt.</p>
      <p style="margin:0" class="muted">${esc(manifest.audio?.credit || '')} <a href="${esc(manifest.audio?.license_url || '#')}" target="_blank" rel="noopener">Nguồn</a></p>
    </div>`;
}

async function renderAudioTest(vocab, manifest) {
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

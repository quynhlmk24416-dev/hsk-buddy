// Phân hệ Từ vựng: tìm kiếm, lọc, sắp xếp, đánh dấu, chi tiết, phát âm, thống kê.
import { esc, href } from '../core/ui.js';
import { icon } from '../core/icons.js';
import * as P from '../core/progress.js';
import { describeDue } from '../core/srs.js';
import { $, fold, shuffle, speakBtn, bindSpeak, openModal, lessonOptions, segButtons, onSeg, picHtml } from '../core/util.js';

const POS_VI = { 'n.': 'Danh từ', 'v.': 'Động từ', 'adj.': 'Tính từ', 'adv.': 'Phó từ', 'pron.': 'Đại từ', 'num.': 'Số từ', 'm.': 'Lượng từ', 'num.-m.': 'Số lượng từ',
  'part.': 'Trợ từ', 'prep.': 'Giới từ', 'conj.': 'Liên từ', 'int.': 'Thán từ', 'mod.': 'Động từ năng nguyện', 'suf.': 'Hậu tố', 'pref.': 'Tiền tố', 'suf./n.': 'Hậu tố/Danh từ', 'proper': 'Tên riêng' };
export const posVi = (p) => POS_VI[p] || p || 'Cụm từ';

export async function render(root, ctx) {
  const [vocab, lessons] = await Promise.all([ctx.load('vocabulary'), ctx.load('lessons')]);
  const items = vocab.items;
  const byId = new Map(items.map(i => [i.id, i]));
  let state = await P.vocabState(ctx.level);
  const f = { q: '', lesson: ctx.params.get('lesson') || '', topic: '', pos: '', status: '', sort: 'lesson', fav: false };
  let order = items;

  const allPos = [...new Set(items.flatMap(i => i.pos))].sort();
  root.innerHTML = `
    <div class="stat-row" id="v-stats"></div>
    <div class="v-filters">
      <div class="v-row v-row-1">
      <label class="field grow"><span>Tìm kiếm</span><input class="input" id="v-q" type="search" placeholder="Chữ Hán, pinyin (không dấu cũng được), nghĩa, Hán Việt…" autocomplete="off"></label>
      <label class="field sm"><span>Chủ đề</span><select class="input" id="v-topic"><option value="">Tất cả chủ đề</option>${vocab.topics.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
      <label class="field sm"><span>Trạng thái</span><select class="input" id="v-status"><option value="">Tất cả</option>${Object.entries(P.STATUS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></label>
      </div>
      <div class="v-row v-row-2">
      <label class="field sm"><span>Bài học</span><select class="input" id="v-lesson">${lessonOptions(lessons, f.lesson)}</select></label>
      <label class="field sm"><span>Từ loại</span><select class="input" id="v-pos"><option value="">Tất cả từ loại</option>${allPos.map(p => `<option value="${esc(p)}">${esc(posVi(p))}</option>`).join('')}</select></label>
      </div>
    </div>
    <div class="toolbar" style="align-items:center">
      ${segButtons('sort', [['lesson', 'Theo bài'], ['random', 'Ngẫu nhiên']], 'lesson')}
      <button type="button" class="chip-btn" id="v-fav" aria-pressed="false">${icon('heart', { size: 16 })} Chỉ từ yêu thích</button>
      <span class="muted" id="v-count" style="margin-left:auto"></span>
    </div>
    <div class="vocab-grid" id="v-grid"></div>`;

  ctx.actions.innerHTML = `<a class="btn btn-primary btn-sm" href="#flashcard${f.lesson ? '?lesson=' + f.lesson : ''}" id="v-to-fc">${icon('layers', { size: 18 })} Học bằng flashcard</a>`;

  async function stats() {
    const s = await P.vocabSummary(ctx.level, items);
    $('#v-stats', root).innerHTML = `
      <span class="stat-pill"><b>${s.total}</b> mục từ</span>
      <span class="stat-pill"><b>${s.known}</b> đã nhớ</span>
      <span class="stat-pill"><b>${s.learning}</b> đang học</span>
      <span class="stat-pill"><b>${s.review}</b> cần ôn</span>
      <span class="stat-pill"><b>${s.new}</b> chưa học</span>
      <span class="stat-pill"><b>${s.fav}</b> yêu thích</span>`;
  }

  function match(it) {
    const st = state[it.id] || {};
    if (f.lesson && !it.lessons.includes(Number(f.lesson))) return false;
    if (f.topic && it.topic !== f.topic) return false;
    if (f.pos && !it.pos.includes(f.pos)) return false;
    if (f.status && (st.status || 'new') !== f.status) return false;
    if (f.fav && !st.fav) return false;
    if (f.q) {
      const q = fold(f.q);
      const hay = [it.hanzi, fold(it.pinyin), fold(it.meaning_vi), fold(it.han_viet)].join('|');
      if (!hay.includes(q) && !it.hanzi.includes(f.q.trim())) return false;
    }
    return true;
  }

  function card(it) {
    const st = state[it.id] || {};
    const s = P.STATUS[st.status || 'new'];
    return `
      <div class="card vcard${it.pic ? ' has-pic' : ''}" data-id="${it.id}" tabindex="0" role="button" aria-label="${esc(it.hanzi)} - xem chi tiết">
        <button type="button" class="icon-toggle fav" data-fav="${it.id}" aria-pressed="${!!st.fav}" title="Yêu thích">${icon('heart', { size: 20 })}</button>
        <span class="hz">${esc(it.hanzi)}${it.beyond_syllabus ? ' <span title="Ngoài đề cương cấp 1" class="muted" style="font-size:14px">★</span>' : ''}</span>
        <span class="py">${esc(it.pinyin)}</span>
        <span class="hv">${esc(it.han_viet)}</span>
        <span class="vi">${esc(it.meaning_vi)}</span>
        ${picHtml(it)}
        <div class="meta"><span class="badge ${s.cls}">${s.label}</span><span class="muted" style="font-size:12.5px">Bài ${it.lessons.join(', ')}</span>
          <span style="margin-left:auto">${speakBtn(it.id)}</span></div>
      </div>`;
  }

  function draw() {
    const list = order.filter(match);
    $('#v-count', root).textContent = `${list.length} kết quả`;
    $('#v-grid', root).innerHTML = list.length ? list.map(card).join('')
      : `<div class="empty" style="grid-column:1/-1"><div><b>Không có từ nào khớp bộ lọc</b><p>Thử bỏ bớt điều kiện lọc hoặc từ khoá tìm kiếm.</p></div></div>`;
    $('#v-to-fc', ctx.actions).href = `#flashcard?${new URLSearchParams({ ...(f.lesson && { lesson: f.lesson }), ...(f.fav && { only: 'fav' }) })}`;
  }

  const on = (id, ev, fn) => $(id, root).addEventListener(ev, fn);
  on('#v-q', 'input', (e) => { f.q = e.target.value; draw(); });
  on('#v-lesson', 'change', (e) => { f.lesson = e.target.value; draw(); });
  on('#v-topic', 'change', (e) => { f.topic = e.target.value; draw(); });
  on('#v-pos', 'change', (e) => { f.pos = e.target.value; draw(); });
  on('#v-status', 'change', (e) => { f.status = e.target.value; draw(); });
  on('#v-fav', 'click', (e) => { f.fav = !f.fav; e.currentTarget.setAttribute('aria-pressed', String(f.fav)); draw(); });
  onSeg(root, 'sort', (v) => { f.sort = v; order = v === 'random' ? shuffle(items) : items; draw(); });
  bindSpeak(root, (id) => byId.get(id));

  root.addEventListener('click', async (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      e.stopPropagation();
      const id = fav.dataset.fav;
      const on = !(state[id]?.fav);
      await P.setVocab(ctx.level, id, { fav: on });
      state = await P.vocabState(ctx.level);
      fav.setAttribute('aria-pressed', String(on));
      stats();
      return;
    }
    const c = e.target.closest('.vcard');
    if (c && !e.target.closest('[data-speak]')) openDetail(byId.get(c.dataset.id));
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('vcard')) openDetail(byId.get(e.target.dataset.id)); });

  function openDetail(it) {
    const st = state[it.id] || {};
    const statusBtns = Object.entries(P.STATUS).map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${(st.status || 'new') === k}">${v.label}</button>`).join('');
    const m = openModal(`
      <div class="detail-head">
        <div class="detail-hz">${esc(it.hanzi)}</div>
        ${picHtml(it, { cls: 'detail-pic' })}
        <div>
          <div class="pinyin" style="font-size:22px">${esc(it.pinyin)}</div>
          <div class="muted" style="font-style:italic">Hán Việt: ${esc(it.han_viet)}</div>
          <div class="btn-row" style="margin-top:10px">${speakBtn(it.id, { label: 'Nghe', title: 'Nghe phát âm' })}
            <a class="btn btn-secondary btn-sm" href="#writing?c=${encodeURIComponent([...it.hanzi][0])}">${icon('pencil', { size: 18 })} Luyện viết</a>
            <button type="button" class="icon-toggle" data-mfav aria-pressed="${!!st.fav}" title="Yêu thích">${icon('heart', { size: 22 })}</button></div>
        </div>
      </div>
      <dl class="kv">
        ${it.senses.map(s => `<dt>Bài ${s.lesson}</dt><dd><b>${esc(posVi(s.pos))}</b> - ${esc(s.meaning_vi)}</dd>`).join('')}
        <dt>Chủ đề</dt><dd>${esc(it.topic)}</dd>
        <dt>Phát âm</dt><dd>${it.audio?.source === 'human' ? 'Bản ghi giọng người bản ngữ (audio-cmn)' : 'Giọng đọc chuẩn theo pinyin giáo trình (đã kiểm tra)'}</dd>
        ${it.srs || st.srs ? `<dt>Lịch ôn</dt><dd>${describeDue(st.srs)}</dd>` : ''}
        ${it.beyond_syllabus ? '<dt>Ghi chú</dt><dd>★ Từ ngoài đề cương HSK 1 (theo giáo trình)</dd>' : ''}
        ${it.notes ? `<dt>Nguồn</dt><dd>${esc(it.notes)}</dd>` : ''}
      </dl>
      ${it.example ? `<div class="example"><div class="zh">${esc(it.example.zh)} ${speakBtn('ex:' + it.id)}</div><div class="py">${esc(it.example.pinyin)}</div><div class="vi">${esc(it.example.vi)}</div></div>`
        : '<p class="muted" style="font-size:14px">Chưa có câu ví dụ đã biên soạn cho từ này.</p>'}
      <p style="margin:16px 0 6px;font-weight:700">Đánh dấu</p>
      <div class="seg" data-seg="mstatus">${statusBtns}</div>`, { label: it.hanzi });
    bindSpeak(m.el, (k) => k.startsWith('ex:') ? it.example.zh : byId.get(k));
    onSeg(m.el, 'mstatus', async (v) => { await P.setVocab(ctx.level, it.id, { status: v }); state = await P.vocabState(ctx.level); draw(); stats(); });
    m.el.querySelector('[data-mfav]').addEventListener('click', async (e) => {
      const on = !(state[it.id]?.fav);
      await P.setVocab(ctx.level, it.id, { fav: on }); state = await P.vocabState(ctx.level);
      e.currentTarget.setAttribute('aria-pressed', String(on)); draw(); stats();
    });
    m.el.querySelector('a[href^="#writing"]').addEventListener('click', () => m.close());
  }

  await stats();
  draw();
  if (ctx.params.get('id')) { const it = byId.get(ctx.params.get('id')); if (it) openDetail(it); }
}

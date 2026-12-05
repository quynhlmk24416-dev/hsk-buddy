// Phân hệ Ngữ pháp: danh sách theo bài/dạng, chi tiết (công thức, ý nghĩa, cách dùng, vị trí, ví dụ, lỗi sai), bài tập vận dụng.
import { esc } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { getBank } from '../core/bank.js';
import { runPractice } from '../core/practice.js';
import { $, lessonOptions, speakBtn, bindSpeak, shuffle } from '../core/util.js';

export async function render(root, ctx) {
  const [grammar, lessons] = await Promise.all([ctx.load('grammar'), ctx.load('lessons')]);
  const f = { lesson: ctx.params.get('lesson') || '', type: '', q: '' };

  function list() {
    root.innerHTML = `
      <div class="draft-note">${icon('sparkles', { size: 18 })}<span>Tên các điểm ngữ pháp theo mục lục giáo trình. Phần giải thích, ví dụ và bài tập là <b>bản nháp biên soạn</b> (chỉ dùng từ HSK 1), cần bạn duyệt.</span></div>
      <div class="toolbar">
        <label class="field grow"><span>Tìm kiếm</span><input class="input" id="g-q" type="search" placeholder="Tên cấu trúc, chữ Hán…" value="${esc(f.q)}"></label>
        <label class="field sm"><span>Bài học</span><select class="input" id="g-lesson">${lessonOptions(lessons, f.lesson)}</select></label>
        <label class="field sm"><span>Dạng cấu trúc</span><select class="input" id="g-type"><option value="">Tất cả</option>${grammar.types.map(t => `<option${t === f.type ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      </div>
      <div class="g-list" id="g-list"></div>`;
    const draw = () => {
      const q = f.q.trim().toLowerCase();
      const items = grammar.items.filter(g => (!f.lesson || g.lesson === Number(f.lesson)) && (!f.type || g.type === f.type) &&
        (!q || [g.name_vi, g.name_zh, g.formula].join(' ').toLowerCase().includes(q)));
      $('#g-list', root).innerHTML = items.map((g, k) => `
        <button type="button" class="card g-item" data-id="${g.id}">
          <span class="num">${g.lesson}</span>
          <div><h3>${esc(g.name_vi)} <span class="hanzi muted" style="font-weight:500">${esc(g.name_zh)}</span></h3>
            <span class="formula">${esc(g.formula)}</span>
            <div class="muted" style="font-size:13.5px;margin-top:6px">Bài ${g.lesson} · ${esc(g.type)}</div></div>
        </button>`).join('') || '<div class="empty"><div><b>Không có điểm ngữ pháp phù hợp</b></div></div>';
    };
    $('#g-q', root).oninput = (e) => { f.q = e.target.value; draw(); };
    $('#g-lesson', root).onchange = (e) => { f.lesson = e.target.value; draw(); };
    $('#g-type', root).onchange = (e) => { f.type = e.target.value; draw(); };
    $('#g-list', root).onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) ctx.go(`grammar?id=${b.dataset.id}`); };
    draw();
    ctx.actions.innerHTML = `<button class="btn btn-primary btn-sm" id="g-mix" type="button">${icon('clipboard-list', { size: 18 })} Luyện tập ngữ pháp</button>`;
    $('#g-mix', ctx.actions).onclick = async () => {
      const bank = await getBank(ctx);
      const pool = bank.filter(t => t.skill === 'grammar' && (!f.lesson || t.lesson === Number(f.lesson)));
      ctx.actions.innerHTML = '';
      runPractice(root, shuffle(pool).slice(0, 15), { level: ctx.level, title: `Luyện ngữ pháp${f.lesson ? ' · Bài ' + f.lesson : ''}`, source: 'grammar', onExit: list });
    };
  }

  function detail(g) {
    const idx = grammar.items.indexOf(g);
    const prev = grammar.items[idx - 1], next = grammar.items[idx + 1];
    ctx.actions.innerHTML = '';
    root.innerHTML = `
      <a class="back-link" href="#grammar">${icon('arrow-left', { size: 18 })}<span>Danh sách ngữ pháp</span></a>
      <div class="card">
        <div class="q-meta"><span class="badge is-learning">Bài ${g.lesson}</span><span class="badge">${esc(g.type)}</span><span class="badge is-review">Bản nháp</span></div>
        <h2 style="margin:0">${esc(g.name_vi)}</h2>
        <p class="hanzi muted" style="margin:2px 0 10px;font-size:18px">${esc(g.name_zh)}</p>
        <span class="formula" style="font-size:18px">${esc(g.formula)}</span>
        <dl class="kv">
          <dt>Ý nghĩa</dt><dd>${esc(g.meaning)}</dd>
          <dt>Cách dùng</dt><dd>${esc(g.usage)}</dd>
          <dt>Vị trí</dt><dd>${esc(g.position)}</dd>
        </dl>
        <h3>Ví dụ</h3>
        <div style="display:grid;gap:10px">${g.examples.map((e, k) => `<div class="example"><div class="zh">${esc(e.zh)} ${speakBtn('e' + k)}</div><div class="py">${esc(e.pinyin)}</div><div class="vi">${esc(e.vi)}</div></div>`).join('')}</div>
        <h3>Lỗi sai thường gặp</h3>
        <div style="display:grid;gap:10px">${g.common_mistakes.map(m => `<div class="mistake"><div>✗ <span class="w">${esc(m.wrong)}</span></div><div>✓ <span class="r">${esc(m.right)}</span> <span class="muted" style="font-size:13px">${esc(m.pinyin_right)}</span></div><div class="muted" style="font-size:14px">${esc(m.note)}</div></div>`).join('')}</div>
        <h3>Bài tập vận dụng</h3>
        <div id="g-ex"></div>
      </div>
      <div class="nav-row">
        ${prev ? `<a class="btn btn-ghost" href="#grammar?id=${prev.id}">${icon('arrow-left', { size: 18 })}<span>${esc(prev.name_vi)}</span></a>` : '<span></span>'}
        ${next ? `<a class="btn btn-ghost" href="#grammar?id=${next.id}"><span>${esc(next.name_vi)}</span>${icon('arrow-right', { size: 18 })}</a>` : '<span></span>'}
      </div>`;
    bindSpeak(root, (k) => g.examples[Number(k.slice(1))]?.zh);
    getBank(ctx).then(bank => {
      const ex = bank.filter(t => t.refs?.grammar === g.id);
      const box = $('#g-ex', root);
      box.innerHTML = `<p class="muted" style="margin:0 0 10px">${ex.length} câu luyện tập gắn với điểm ngữ pháp này (gồm cả câu sắp xếp, dịch tạo từ ví dụ).</p>
        <button class="btn btn-primary btn-sm" type="button">Làm bài tập</button>`;
      box.querySelector('button').onclick = () => runPractice(box, shuffle(ex), { level: ctx.level, title: g.name_vi, source: 'grammar', onExit: () => detail(g) });
    });
  }

  const id = ctx.params.get('id');
  const g = id && grammar.items.find(x => x.id === id);
  if (g) detail(g); else list();
}

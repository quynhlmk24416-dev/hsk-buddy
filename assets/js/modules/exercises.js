// Phân hệ Bài tập: chọn nhóm kiến thức, bài học, độ khó, số câu → luyện tập tự chấm, có giải thích, lưu kết quả, thống kê theo dạng.
import { esc, mascot } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { getBank } from '../core/bank.js';
import { filterBank, SKILLS, KINDS } from '../core/questions.js';
import { runPractice } from '../core/practice.js';
import * as P from '../core/progress.js';
import { $, shuffle, pct } from '../core/util.js';

export async function render(root, ctx) {
  return practiceSetup(root, ctx, { skills: Object.keys(SKILLS), title: 'Bài tập', source: 'exercises', showStats: true });
}

/** Màn hình thiết lập luyện tập dùng chung (Bài tập, Luyện câu). */
export async function practiceSetup(root, ctx, { skills, kinds = null, title, source, showStats = false, intro = '' }) {
  const [bank, lessons] = await Promise.all([getBank(ctx), ctx.load('lessons')]);
  const cfg = { skills: [...skills], kinds: kinds ? [...kinds] : null, lessons: ctx.params.get('lesson') ? [Number(ctx.params.get('lesson'))] : [], difficulty: '', count: 10, includeDraft: true };

  async function setup() {
    ctx.actions.innerHTML = '';
    const chips = (name, list, sel, labels) => `<div class="seg" data-multi="${name}">${list.map(v => `<button type="button" data-v="${v}" aria-pressed="${sel.includes(v)}">${labels[v] || v}</button>`).join('')}</div>`;
    root.innerHTML = `
      ${intro}
      <div class="card">
        ${skills.length > 1 ? `<p style="margin:0 0 8px;font-weight:800">Nhóm kiến thức</p>${chips('skills', skills, cfg.skills, SKILLS)}` : ''}
        ${kinds ? `<p style="margin:16px 0 8px;font-weight:800">Dạng bài</p>${chips('kinds', kinds, cfg.kinds, KINDS)}` : ''}
        <p style="margin:16px 0 8px;font-weight:800">Bài học <span class="muted" style="font-weight:600">(không chọn = tất cả)</span></p>
        ${chips('lessons', lessons.items.map(l => l.lesson), cfg.lessons, Object.fromEntries(lessons.items.map(l => [l.lesson, 'Bài ' + l.lesson])))}
        <div class="toolbar" style="margin:16px 0 0">
          <label class="field sm"><span>Độ khó</span><select class="input" id="x-diff"><option value="">Tất cả</option><option value="1">1 · Dễ</option><option value="2">2 · Vừa</option><option value="3">3 · Khó</option></select></label>
          <label class="field sm"><span>Số câu</span><select class="input" id="x-count">${[5, 10, 20, 30].map(n => `<option${n === cfg.count ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        </div>
        <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-weight:600"><input type="checkbox" id="x-draft" checked> Gồm câu hỏi bản nháp (nội dung biên soạn chưa duyệt)</label>
        <div class="btn-row" style="margin-top:18px;align-items:center">
          <button class="btn btn-primary" id="x-start" type="button">${icon('clipboard-list', { size: 18 })} Bắt đầu</button>
          <button class="btn btn-secondary" id="x-random" type="button">${icon('sparkles', { size: 18 })} Luyện ngẫu nhiên</button>
          <span class="muted" id="x-avail"></span></div>
      </div>
      ${showStats ? '<div id="x-stats" style="margin-top:16px"></div>' : ''}`;

    const avail = () => filterBank(bank, { skills: cfg.skills, kinds: cfg.kinds, lessons: cfg.lessons, difficulty: cfg.difficulty, includeDraft: cfg.includeDraft });
    const refresh = () => {
      const n = avail().length;
      $('#x-avail', root).textContent = n ? `${n} câu trong ngân hàng phù hợp` : 'Không có câu hỏi nào phù hợp';
      $('#x-start', root).disabled = !n;
    };
    root.querySelectorAll('[data-multi]').forEach(g => g.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      const arr = cfg[g.dataset.multi];
      const v = g.dataset.multi === 'lessons' ? Number(b.dataset.v) : b.dataset.v;
      if (on) arr.push(v); else arr.splice(arr.indexOf(v), 1);
      refresh();
    }));
    $('#x-diff', root).onchange = (e) => { cfg.difficulty = e.target.value; refresh(); };
    $('#x-count', root).onchange = (e) => { cfg.count = Number(e.target.value); };
    $('#x-draft', root).onchange = (e) => { cfg.includeDraft = e.target.checked; refresh(); };
    const go = (pool, t) => runPractice(root, pickSpread(pool, cfg.count), { level: ctx.level, title: t, source, onExit: setup });
    $('#x-start', root).onclick = () => {
      const pool = avail();
      if (pool.length < cfg.count) ctxNotice(`Ngân hàng chỉ có ${pool.length} câu phù hợp (bạn chọn ${cfg.count}). Phiên này dùng ${pool.length} câu, không lặp câu.`);
      go(pool, title);
    };
    $('#x-random', root).onclick = () => go(filterBank(bank, { skills, kinds, includeDraft: cfg.includeDraft }), `${title} · ngẫu nhiên`);
    refresh();
    if (showStats) drawStats();
  }

  function ctxNotice(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    let w = document.querySelector('.toast-wrap'); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; document.body.append(w); }
    w.append(d); setTimeout(() => d.remove(), 5000);
  }

  async function drawStats() {
    const hist = (await P.history('exercise')).filter(h => h.level === ctx.level);
    const box = $('#x-stats', root);
    if (!hist.length) { box.innerHTML = `<div class="empty"><img src="${mascot('sleepy')}" alt=""><div><b>Chưa có kết quả bài tập</b><p>Kết quả và thống kê theo từng dạng sẽ hiện ở đây sau khi bạn làm bài.</p></div></div>`; return; }
    const by = {};
    for (const h of hist) for (const it of h.items || []) { by[it.skill] ??= { r: 0, t: 0 }; by[it.skill].t++; if (it.ok) by[it.skill].r++; }
    box.innerHTML = `<div class="card"><b>Thống kê theo dạng bài</b>
      <div class="lesson-bars" style="margin-top:10px">${Object.entries(by).map(([k, v]) => `<div class="row"><span>${SKILLS[k] || k}</span><div class="bar ${pct(v.r, v.t) >= 70 ? 'mint' : ''}"><i style="width:${pct(v.r, v.t)}%"></i></div><span>${v.r}/${v.t} · ${pct(v.r, v.t)}%</span></div>`).join('')}</div>
      <p style="margin:16px 0 6px;font-weight:700">Lần làm gần đây</p>
      <table class="table-plain"><tr><th>Thời gian</th><th>Phiên</th><th>Kết quả</th></tr>${hist.slice(0, 6).map(h => `<tr><td>${new Date(h.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(h.title)}</td><td>${h.right}/${h.total}</td></tr>`).join('')}</table></div>`;
  }

  await setup();
}

/** Lấy n câu, cố gắng trải đều các dạng và không lặp câu. */
export function pickSpread(pool, n) {
  const groups = new Map();
  for (const t of shuffle(pool)) { const k = t.kind; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
  const out = []; const lists = [...groups.values()];
  while (out.length < n && lists.some(l => l.length)) for (const l of lists) { if (l.length && out.length < n) out.push(l.shift()); }
  return shuffle(out);
}

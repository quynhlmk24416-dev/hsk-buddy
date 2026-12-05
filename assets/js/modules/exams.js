// Phân hệ Luyện đề: đề cố định (chính thức / tự biên soạn đã duyệt) và đề luyện tập ngẫu nhiên từ ngân hàng câu hỏi.
// Nguyên tắc: không lặp câu trong một đề; thiếu câu thì báo rõ; đề ngẫu nhiên luôn ghi "Đề luyện tập", không tự nhận là đề thi chính thức.
import { baozi } from '../core/baozi.js';
import { esc, mascot } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { getBank } from '../core/bank.js';
import { filterBank, instantiate, check, SKILLS } from '../core/questions.js';
import { renderQuestion } from '../core/quiz.js';
import * as P from '../core/progress.js';
import { $, pct, fmtDuration, openModal } from '../core/util.js';
import { pickSpread } from './exercises.js';

export async function render(root, ctx) {
  const [bank, lessons, exams] = await Promise.all([getBank(ctx), ctx.load('lessons'), ctx.load('exams')]);
  const sets = exams.sets || [];
  const cfg = { count: 20, skills: ['vocabulary', 'grammar', 'radical', 'pronunciation', 'sentence', 'reading'], lessons: [], difficulty: '', minutes: 20, includeDraft: true };
  let timer = null, beforeUnload = null;
  const stopTimer = () => { clearInterval(timer); timer = null; if (beforeUnload) window.removeEventListener('beforeunload', beforeUnload); beforeUnload = null; };

  async function setup() {
    stopTimer();
    ctx.actions.innerHTML = '';
    const official = sets.filter(s => s.kind === 'official' && s.status === 'approved');
    const curated = sets.filter(s => s.kind === 'curated' && s.status === 'approved');
    const chips = (name, list, sel, labels) => `<div class="seg" data-multi="${name}">${list.map(v => `<button type="button" data-v="${v}" aria-pressed="${sel.includes(v)}">${labels[v] || v}</button>`).join('')}</div>`;
    root.innerHTML = `
      <div class="grid grid-3" style="margin-bottom:16px">
        <div class="card ${official.length ? '' : 'is-locked'}"><span class="badge ${official.length ? 'is-done' : ''}">Đề chính thức</span><h3 style="margin:8px 0 4px">${official.length} đề</h3><p class="muted" style="margin:0;font-size:14px">${official.length ? 'Đề thi mẫu HSK 3.0 đã kiểm duyệt.' : 'Chưa có. Đề chính thức chỉ được thêm khi có nguồn đề HSK 3.0 đáng tin cậy và đã duyệt.'}</p></div>
        <div class="card ${curated.length ? '' : 'is-locked'}"><span class="badge ${curated.length ? 'is-done' : ''}">Đề tự biên soạn</span><h3 style="margin:8px 0 4px">${curated.length} đề</h3><p class="muted" style="margin:0;font-size:14px">${curated.length ? 'Bộ đề cố định đã duyệt.' : 'Chưa có đề cố định đã duyệt. Có thể tạo bằng Agent dữ liệu rồi duyệt.'}</p></div>
        <div class="card"><span class="badge is-learning">Đề luyện tập ngẫu nhiên</span><h3 style="margin:8px 0 4px">${bank.length} câu trong ngân hàng</h3><p class="muted" style="margin:0;font-size:14px">Tạo đề theo lựa chọn của bạn. Chỉ để luyện tập - không phải đề thi chính thức.</p></div>
      </div>
      ${[...official, ...curated].length ? `<div class="card" style="margin-bottom:16px"><b>Bộ đề cố định</b><div class="btn-row" style="margin-top:10px">${[...official, ...curated].map(s => `<button class="btn btn-secondary btn-sm" data-set="${s.id}" type="button">${esc(s.title)}</button>`).join('')}</div></div>` : ''}
      <div class="card">
        <h3 style="margin:0 0 12px">Tạo đề luyện tập ngẫu nhiên</h3>
        <p style="margin:0 0 8px;font-weight:800">Dạng câu hỏi</p>${chips('skills', Object.keys(SKILLS), cfg.skills, SKILLS)}
        <p style="margin:16px 0 8px;font-weight:800">Bài học <span class="muted" style="font-weight:600">(không chọn = tất cả)</span></p>
        ${chips('lessons', lessons.items.map(l => l.lesson), cfg.lessons, Object.fromEntries(lessons.items.map(l => [l.lesson, 'Bài ' + l.lesson])))}
        <div class="toolbar" style="margin:16px 0 0">
          <label class="field sm"><span>Số câu</span><select class="input" id="e-count">${[10, 20, 30, 40, 50].map(n => `<option${n === cfg.count ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="field sm"><span>Độ khó</span><select class="input" id="e-diff"><option value="">Trộn</option><option value="1">1 · Dễ</option><option value="2">2 · Vừa</option><option value="3">3 · Khó</option></select></label>
          <label class="field sm"><span>Thời gian</span><select class="input" id="e-min">${[[0, 'Không giới hạn'], [10, '10 phút'], [20, '20 phút'], [30, '30 phút'], [40, '40 phút'], [60, '60 phút']].map(([v, l]) => `<option value="${v}"${v === cfg.minutes ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>
        <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-weight:600"><input type="checkbox" id="e-draft" checked> Gồm câu hỏi bản nháp</label>
        <div class="btn-row" style="margin-top:18px;align-items:center"><button class="btn btn-primary" id="e-start" type="button">${icon('graduation-cap', { size: 18 })} Tạo đề và bắt đầu</button><span class="muted" id="e-avail"></span></div>
      </div>
      <div id="e-hist" style="margin-top:16px"></div>`;
    const avail = () => filterBank(bank, { skills: cfg.skills, lessons: cfg.lessons, difficulty: cfg.difficulty, includeDraft: cfg.includeDraft });
    const refresh = () => {
      const n = avail().length;
      $('#e-avail', root).textContent = `${n} câu phù hợp`;
      $('#e-start', root).disabled = !n;
    };
    root.querySelectorAll('[data-multi]').forEach(g => g.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on));
      const arr = cfg[g.dataset.multi]; const v = g.dataset.multi === 'lessons' ? Number(b.dataset.v) : b.dataset.v;
      if (on) arr.push(v); else arr.splice(arr.indexOf(v), 1); refresh();
    }));
    $('#e-count', root).onchange = (e) => { cfg.count = Number(e.target.value); };
    $('#e-diff', root).onchange = (e) => { cfg.difficulty = e.target.value; refresh(); };
    $('#e-min', root).onchange = (e) => { cfg.minutes = Number(e.target.value); };
    $('#e-draft', root).onchange = (e) => { cfg.includeDraft = e.target.checked; refresh(); };
    root.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
      const s = sets.find(x => x.id === b.dataset.set);
      const tpl = s.questions.map(id => bank.find(t => t.id === id)).filter(Boolean);
      run(tpl, { title: s.title, kind: s.kind, minutes: s.minutes || 0 });
    });
    $('#e-start', root).onclick = () => {
      const pool = avail();
      if (pool.length < cfg.count) {
        const m = openModal(`<h3 style="margin-top:0">Ngân hàng câu hỏi không đủ</h3>
          <p>Với lựa chọn hiện tại chỉ có <b>${pool.length}</b> câu phù hợp, ít hơn ${cfg.count} câu bạn yêu cầu. HSK Buddy không lặp câu và không tự tạo câu giả để bù.</p>
          <div class="btn-row"><button class="btn btn-primary" data-ok type="button">Làm đề ${pool.length} câu</button><button class="btn btn-secondary" data-no type="button">Đổi lựa chọn</button></div>`, { label: 'Không đủ câu hỏi' });
        m.el.querySelector('[data-ok]').onclick = () => { m.close(); run(pickSpread(pool, pool.length), { title: 'Đề luyện tập ngẫu nhiên', kind: 'random', minutes: cfg.minutes }); };
        m.el.querySelector('[data-no]').onclick = () => m.close();
        return;
      }
      run(pickSpread(pool, cfg.count), { title: 'Đề luyện tập ngẫu nhiên', kind: 'random', minutes: cfg.minutes });
    };
    refresh();
    const hist = (await P.history('exam')).filter(h => h.level === ctx.level);
    $('#e-hist', root).innerHTML = hist.length ? `<div class="card"><b>Lịch sử làm đề</b><table class="table-plain" style="margin-top:8px"><tr><th>Thời gian</th><th>Loại đề</th><th>Điểm</th><th>Đúng</th><th>Làm trong</th></tr>
      ${hist.slice(0, 10).map(h => `<tr><td>${new Date(h.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${h.kind === 'random' ? 'Luyện tập ngẫu nhiên' : esc(h.title)}</td><td><b>${h.score}</b>/100</td><td>${h.right}/${h.total}</td><td>${fmtDuration(h.duration)}</td></tr>`).join('')}</table></div>`
      : `<div class="empty"><img src="${mascot('sleepy')}" alt=""><div><b>Chưa làm đề nào</b><p>Lịch sử làm đề sẽ được lưu ở đây.</p></div></div>`;
  }

  function run(templates, meta) {
    const qs = templates.map(instantiate);
    const ans = new Array(qs.length).fill(null);
    const flag = new Array(qs.length).fill(false);
    const t0 = Date.now();
    const deadline = meta.minutes ? t0 + meta.minutes * 60000 : null;
    let i = 0;
    beforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', beforeUnload);
    root.innerHTML = `
      <div class="exam-bar"><span class="badge is-learning">${meta.kind === 'random' ? 'Đề luyện tập' : esc(meta.title)}</span>
        <span class="muted" id="x-prog"></span><span style="flex:1"></span>
        ${deadline ? '<span class="timer" id="x-timer" aria-live="off"></span>' : '<span class="muted">Không giới hạn thời gian</span>'}
        <button class="btn btn-primary btn-sm" id="x-submit" type="button">Nộp bài</button></div>
      <div class="quiz"><div id="x-q"></div>
        <div class="q-actions"><button class="btn btn-ghost" id="x-prev" type="button">${icon('arrow-left', { size: 18 })}<span>Câu trước</span></button>
          <button class="btn btn-secondary btn-sm" id="x-flag" type="button">Đánh dấu xem lại</button>
          <button class="btn btn-primary" id="x-next" type="button"><span>Câu tiếp</span>${icon('arrow-right', { size: 18 })}</button></div>
        <div class="card" style="margin-top:16px"><b style="font-size:14px">Danh sách câu</b><div class="q-nav" id="x-nav" style="margin-top:10px"></div>
          <p class="muted" style="font-size:13px;margin:8px 0 0">Ô hồng: đã trả lời · chấm vàng: đánh dấu xem lại</p></div></div>`;
    const nav = () => {
      $('#x-nav', root).innerHTML = qs.map((_, k) => `<button type="button" data-k="${k}" class="${ans[k] != null ? 'answered' : ''}${flag[k] ? ' flagged' : ''}${k === i ? ' current' : ''}">${k + 1}</button>`).join('');
      $('#x-prog', root).textContent = `Đã làm ${ans.filter(a => a != null).length}/${qs.length}`;
    };
    const show = () => {
      renderQuestion($('#x-q', root), qs[i], { mode: 'exam', value: ans[i], onAnswer: (v) => { ans[i] = v; nav(); } });
      $('#x-prev', root).disabled = i === 0;
      $('#x-next', root).innerHTML = i === qs.length - 1 ? '<span>Câu cuối</span>' : `<span>Câu tiếp</span>${icon('arrow-right', { size: 18 })}`;
      $('#x-next', root).disabled = i === qs.length - 1;
      $('#x-flag', root).textContent = flag[i] ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại';
      nav();
    };
    $('#x-prev', root).onclick = () => { i--; show(); };
    $('#x-next', root).onclick = () => { i++; show(); };
    $('#x-flag', root).onclick = () => { flag[i] = !flag[i]; show(); };
    $('#x-nav', root).onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { i = Number(b.dataset.k); show(); } };
    $('#x-submit', root).onclick = () => {
      const left = ans.filter(a => a == null).length, fl = flag.filter(Boolean).length;
      if (!left && !fl) return submit();
      const m = openModal(`<h3 style="margin-top:0">Nộp bài?</h3><p>${left ? `Còn <b>${left}</b> câu chưa trả lời. ` : ''}${fl ? `Có <b>${fl}</b> câu đang đánh dấu xem lại.` : ''}</p>
        <div class="btn-row"><button class="btn btn-primary" data-ok type="button">Nộp bài</button><button class="btn btn-secondary" data-no type="button">Làm tiếp</button></div>`, { label: 'Nộp bài' });
      m.el.querySelector('[data-ok]').onclick = () => { m.close(); submit(); };
      m.el.querySelector('[data-no]').onclick = () => m.close();
    };
    if (deadline) {
      const tick = () => {
        const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
        const el = $('#x-timer', root); if (!el) return;
        el.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
        el.classList.toggle('low', left <= 60);
        if (!left) { submit(true); }
      };
      tick(); timer = setInterval(tick, 1000);
    }
    show();

    async function submit(timeout = false) {
      stopTimer();
      const ok = qs.map((q, k) => ans[k] != null && check(q, ans[k]));
      const right = ok.filter(Boolean).length;
      const unanswered = ans.filter(a => a == null).length;
      const score = pct(right, qs.length);
      const dur = Math.round((Date.now() - t0) / 1000);
      const by = {};
      qs.forEach((q, k) => { by[q.skill] ??= { right: 0, total: 0 }; by[q.skill].total++; if (ok[k]) by[q.skill].right++; });
      for (const [k, q] of qs.entries()) if (q.refs?.vocab && ans[k] != null) await P.recordVocabAnswer(ctx.level, q.refs.vocab, ok[k]);
      await P.addHistory('exam', { level: ctx.level, kind: meta.kind, title: meta.title, total: qs.length, right, unanswered, score, duration: dur, timeout, bySkill: by,
        items: qs.map((q, k) => ({ id: q.id, skill: q.skill, kind: q.kind, lesson: q.lesson, ok: ok[k] })) });
      await P.log(`${meta.kind === 'random' ? 'Đề luyện tập' : meta.title}: ${score}/100 điểm`, ctx.level, 'exams');
      root.innerHTML = `
        <div class="quiz"><div class="card" style="text-align:center">
          ${timeout ? '<p class="badge is-review">Hết giờ, bài đã được nộp tự động</p>' : ''}
          <div class="result-mascot">${baozi(score >= 80 ? 'celebrate' : score >= 50 ? 'happy' : 'cheer', { size: 120, cls: 'bz-play result-bz' })}</div>
          <div class="score-big">${score}<span style="font-size:22px;color:var(--color-text-muted)">/100</span></div>
          <p class="muted">${right} đúng · ${qs.length - right - unanswered} sai · ${unanswered} chưa làm · ${fmtDuration(dur)}</p>
          <p class="muted" style="font-size:13px">${meta.kind === 'random' ? 'Đề luyện tập ngẫu nhiên. Kết quả chỉ mang tính tham khảo, không phải điểm thi HSK chính thức.' : ''}</p>
          <table class="table-plain" style="margin:12px 0;text-align:left"><tr><th>Dạng câu hỏi</th><th>Đúng</th><th style="width:40%">Tỉ lệ</th></tr>
            ${Object.entries(by).map(([k, v]) => `<tr><td>${SKILLS[k] || k}</td><td>${v.right}/${v.total}</td><td><div class="bar ${pct(v.right, v.total) >= 70 ? 'mint' : ''}"><i style="width:${pct(v.right, v.total)}%"></i></div></td></tr>`).join('')}</table>
          <div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-new type="button">Làm đề mới</button><a class="btn btn-secondary" href="#progress">Xem tiến độ</a></div>
        </div>
        <h3 style="margin-top:24px">Đáp án và giải thích</h3>
        <div id="x-review" style="display:grid;gap:12px"></div></div>`;
      root.querySelector('[data-new]').onclick = setup;
      const rv = $('#x-review', root);
      qs.forEach((q, k) => { const d = document.createElement('div'); d.innerHTML = `<p style="margin:0 0 4px;font-weight:800">Câu ${k + 1} ${ok[k] ? '✓' : ans[k] == null ? '- chưa làm' : '✗'}</p>`; const b = document.createElement('div'); d.append(b); rv.append(d); renderQuestion(b, q, { mode: 'practice', value: ans[k] ?? '__none__', reveal: true }); });
      window.scrollTo({ top: 0 });
    }
  }

  await setup();
  return stopTimer;
}

// Chạy một phiên luyện tập: hiện từng câu, chấm ngay, giải thích, tổng kết, lưu kết quả, làm lại câu sai.
import { baozi } from './baozi.js';
import { esc, mascot } from './ui.js';
import { icon } from './icons.js';
import { renderQuestion } from './quiz.js';
import { instantiate, SKILLS, KINDS } from './questions.js';
import * as P from './progress.js';
import { pct, fmtDuration } from './util.js';

/**
 * runPractice(root, templates, { level, title, source, onExit })
 * templates: mẫu câu hỏi từ buildBank (đã lọc, đã trộn, đã cắt số lượng)
 */
export function runPractice(root, templates, { level, title = 'Luyện tập', source = 'exercises', onExit, retry = true } = {}) {
  const qs = templates.map(instantiate);
  const answers = new Array(qs.length).fill(null);
  const results = new Array(qs.length).fill(null);
  const t0 = Date.now();
  let i = 0;

  function show() {
    const q = qs[i];
    const done = results.filter(r => r !== null).length;
    root.innerHTML = `
      <div class="quiz">
        <div class="nav-row" style="margin:0 0 8px"><b>${esc(title)}</b><span class="muted">Câu ${i + 1}/${qs.length} · Đúng ${results.filter(Boolean).length}/${done}</span></div>
        <div class="fc-progress"><i style="width:${(done / qs.length) * 100}%"></i></div>
        <div data-q></div>
        <div class="q-actions">
          <button type="button" class="btn btn-ghost" data-prev${i ? '' : ' disabled'}>← Câu trước</button>
          <button type="button" class="btn btn-ghost btn-sm" data-end>Kết thúc</button>
          <button type="button" class="btn btn-primary" data-next>${i === qs.length - 1 ? 'Xem kết quả' : 'Câu tiếp →'}</button>
        </div>
      </div>`;
    renderQuestion(root.querySelector('[data-q]'), q, {
      mode: 'practice', value: answers[i],
      onAnswer: async (v, ok) => {
        answers[i] = v; results[i] = ok;
        if (q.refs?.vocab) await P.recordVocabAnswer(level, q.refs.vocab, ok);
      },
    });
    root.querySelector('[data-prev]').onclick = () => { i--; show(); };
    root.querySelector('[data-next]').onclick = () => { if (i < qs.length - 1) { i++; show(); } else finish(); };
    root.querySelector('[data-end]').onclick = finish;
  }

  async function finish() {
    const doneIdx = results.map((r, k) => r === null ? -1 : k).filter(k => k >= 0);
    const right = doneIdx.filter(k => results[k]).length;
    const dur = Math.round((Date.now() - t0) / 1000);
    const byKind = {};
    for (const k of doneIdx) {
      const key = qs[k].skill;
      byKind[key] ??= { right: 0, total: 0 };
      byKind[key].total++; if (results[k]) byKind[key].right++;
    }
    if (doneIdx.length) {
      await P.addHistory('exercise', {
        level, source, title, total: doneIdx.length, right, duration: dur, bySkill: byKind,
        items: doneIdx.map(k => ({ id: qs[k].id, skill: qs[k].skill, kind: qs[k].kind, lesson: qs[k].lesson, ok: results[k] })),
      });
      await P.log(`${title}: ${right}/${doneIdx.length} câu đúng`, level, source);
    }
    const wrong = doneIdx.filter(k => !results[k]).map(k => templates[k]);
    const score = pct(right, doneIdx.length);
    root.innerHTML = `
      <div class="quiz"><div class="card" style="text-align:center">
        <div class="result-mascot">${baozi(score >= 80 ? 'celebrate' : score >= 50 ? 'happy' : 'cheer', { size: 120, cls: 'bz-play result-bz' })}</div>
        <div class="score-big">${right}/${doneIdx.length}</div>
        <p class="muted">${score}% chính xác · ${fmtDuration(dur)}</p>
        ${Object.keys(byKind).length > 1 ? `<table class="table-plain" style="margin:12px 0"><tr><th>Dạng</th><th>Đúng</th><th>Tỉ lệ</th></tr>
          ${Object.entries(byKind).map(([k, v]) => `<tr><td>${SKILLS[k] || k}</td><td>${v.right}/${v.total}</td><td>${pct(v.right, v.total)}%</td></tr>`).join('')}</table>` : ''}
        ${wrong.length ? `<details style="text-align:left;margin:12px 0"><summary style="cursor:pointer;font-weight:700">Xem lại ${wrong.length} câu sai</summary><div data-review style="display:grid;gap:12px;margin-top:12px"></div></details>` : ''}
        <div class="btn-row" style="justify-content:center">
          ${retry && wrong.length ? '<button class="btn btn-primary" data-retry type="button">Làm lại câu sai</button>' : ''}
          <button class="btn btn-secondary" data-exit type="button">Xong</button></div>
      </div></div>`;
    const rv = root.querySelector('[data-review]');
    if (rv) doneIdx.filter(k => !results[k]).forEach(k => { const d = document.createElement('div'); rv.append(d); renderQuestion(d, qs[k], { mode: 'practice', value: answers[k], reveal: true }); });
    root.querySelector('[data-retry]')?.addEventListener('click', () => runPractice(root, wrong, { level, title: `${title} · làm lại`, source, onExit, retry }));
    root.querySelector('[data-exit]').onclick = () => onExit?.();
  }

  if (!qs.length) {
    root.innerHTML = `<div class="empty"><img src="${mascot('confused')}" alt=""><div><b>Không có câu hỏi phù hợp</b><p>Hãy chọn phạm vi rộng hơn.</p></div></div>`;
    return;
  }
  show();
}

export { KINDS };

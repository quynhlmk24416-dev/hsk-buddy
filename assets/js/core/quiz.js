// Hiển thị một câu hỏi và nhận câu trả lời. Dùng chung cho Ngữ pháp, Luyện câu, Bài tập, Luyện đề.
import { esc } from './ui.js';
import { icon } from './icons.js';
import { speak } from './audio.js';
import { check, SKILLS, KINDS } from './questions.js';
import { baozi } from './baozi.js';
import { picHtml } from './util.js';

const OK_FACES = ['celebrate', 'excited', 'happy', 'love'];
const NO_FACES = ['confused', 'try', 'cheer'];
const pickFace = (arr) => arr[Math.floor(Math.random() * arr.length)];

const KEYS = 'ABCD';

/**
 * renderQuestion(el, q, { mode: 'practice'|'exam', value, onAnswer(value, correct), showMeta })
 * - practice: chọn xong chấm ngay và hiện giải thích.
 * - exam: chỉ ghi nhận lựa chọn (có thể đổi), chấm khi nộp bài.
 */
export function renderQuestion(el, q, { mode = 'practice', value = null, onAnswer, showMeta = true, reveal = false } = {}) {
  const answered = mode === 'practice' && value != null;
  const draft = q.review === 'draft';
  el.innerHTML = `
    <div class="card q-card">
      ${showMeta ? `<div class="q-meta"><span class="badge is-learning">${SKILLS[q.skill] || q.skill}</span><span class="badge">${KINDS[q.kind] || ''}</span>
        ${q.lesson ? `<span class="badge">Bài ${q.lesson}</span>` : ''}<span class="badge">Độ khó ${q.difficulty}</span>
        ${draft ? '<span class="badge is-review" title="Nội dung biên soạn đang chờ duyệt">Bản nháp</span>' : ''}</div>` : ''}
      ${q.passage ? `<div class="example passage" style="margin-bottom:12px"><div class="zh">${esc(q.passage.text)}</div>
        <details style="margin-top:6px"><summary class="muted" style="cursor:pointer;font-size:14px">Xem pinyin / nghĩa</summary><div class="py">${esc(q.passage.pinyin)}</div><div class="vi">${esc(q.passage.vi)}</div></details></div>` : ''}
      ${q.kind === 'v_hanzi' && q.pic ? `<div class="q-pic">${picHtml({ pic: q.pic })}</div>` : ''}
      <p class="q-prompt">${esc(q.prompt)}</p>
      ${q.big ? `<div class="q-big">${esc(q.big)}</div>` : ''}
      ${q.bigText ? `<div class="q-big q-sent">${esc(q.bigText)}</div>` : ''}
      ${q.sub ? `<p class="q-sub" style="text-align:${q.big || q.bigText ? 'center' : 'left'}">${esc(q.sub)}</p>` : ''}
      ${q.listen || q.audio && (q.bigText || q.big) ? `<div style="text-align:center;margin-bottom:8px"><button type="button" class="btn ${q.listen ? 'btn-primary' : 'btn-secondary btn-sm'}" data-play>${icon('audio-lines', { size: 20 })} ${q.listen ? 'Nghe' : 'Nghe đọc'}</button></div>` : ''}
      <div data-body></div>
      <div data-fb></div>
    </div>`;
  const body = el.querySelector('[data-body]');
  const fb = el.querySelector('[data-fb]');
  const play = () => speak(q.listen || q.audio);
  el.querySelector('[data-play]')?.addEventListener('click', play);
  if (q.listen && !answered && !reveal) setTimeout(play, 250);

  const finish = (v) => {
    const ok = check(q, v);
    if (mode === 'practice' || reveal) {
      const face = baozi(pickFace(ok ? OK_FACES : NO_FACES), { size: 64, cls: 'bz-play', title: ok ? 'Baozi khen bạn' : 'Baozi động viên bạn' });
      fb.innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${face}<div><b>${ok ? 'Chính xác!' : 'Chưa đúng, cố lên nhé!'}</b>${!ok ? ` Đáp án: <span class="hanzi">${esc(q.full || label(q, q.answer))}</span>` : ''}<p>${esc(q.explanation || '')}</p></div>${q.pic ? picHtml({ pic: q.pic }, { cls: 'fb-pic' }) : ''}</div>`;
    }
    return ok;
  };

  if (q.tokens) {
    let picked = value ? splitPicked(q, value) : [];
    const draw = () => {
      const remain = [...q.tokens];
      picked.forEach(p => { const i = remain.indexOf(p); if (i >= 0) remain.splice(i, 1); });
      const locked = answered || reveal;
      body.innerHTML = `
        <div class="tokens answer" aria-label="Câu của bạn">${picked.map((t, i) => `<button type="button" class="token" data-pi="${i}"${locked ? ' disabled' : ''}>${esc(t)}</button>`).join('') || '<span class="muted" style="padding:6px">Bấm các từ bên dưới theo đúng thứ tự…</span>'}</div>
        <div class="tokens" style="margin-top:8px">${remain.map(t => `<button type="button" class="token" data-t="${esc(t)}"${locked ? ' disabled' : ''}>${esc(t)}</button>`).join('')}</div>
        ${locked ? '' : `<div class="q-actions"><button type="button" class="btn btn-ghost btn-sm" data-clear>Xoá</button>${mode === 'practice' ? `<button type="button" class="btn btn-primary btn-sm" data-submit${picked.length === q.tokens.length ? '' : ' disabled'}>Kiểm tra</button>` : ''}</div>`}`;
    };
    body.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]'), p = e.target.closest('[data-pi]');
      if (t) picked.push(t.dataset.t);
      else if (p) picked.splice(Number(p.dataset.pi), 1);
      else if (e.target.closest('[data-clear]')) picked = [];
      else if (e.target.closest('[data-submit]')) { const v = picked.join(''); const ok = finish(v); onAnswer?.(v, ok); picked = picked; draw(); body.querySelectorAll('button').forEach(b => b.disabled = true); return; }
      else return;
      draw();
      if (mode === 'exam') onAnswer?.(picked.length ? picked.join('') : null, null);
    });
    draw();
    if (answered || reveal) finish(value);
    return;
  }

  body.innerHTML = `<div class="options${q.twoCol ? ' two' : ''}">${q.options.map((o, i) => `
    <button type="button" class="opt" data-v="${esc(o.value)}" aria-pressed="${String(value) === String(o.value)}">
      <span class="key">${KEYS[i]}</span><span class="${o.hanzi ? 'hanzi' : ''}">${esc(o.label)}</span></button>`).join('')}</div>`;
  const mark = (v) => {
    body.querySelectorAll('.opt').forEach(b => {
      b.disabled = true;
      if (b.dataset.v === String(q.answer)) b.classList.add('correct');
      else if (b.dataset.v === String(v)) b.classList.add('wrong');
    });
  };
  if (answered || reveal) { mark(value); finish(value); return; }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('.opt'); if (!b || b.disabled) return;
    const v = b.dataset.v;
    if (mode === 'exam') {
      body.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      onAnswer?.(v, null);
      return;
    }
    mark(v);
    const ok = finish(v);
    onAnswer?.(v, ok);
  });
}

function label(q, v) { return q.options?.find(o => String(o.value) === String(v))?.label ?? v; }
function splitPicked(q, value) {
  // khôi phục thứ tự đã chọn từ chuỗi (dùng khi quay lại câu đã làm)
  const out = []; let rest = value; const pool = [...q.tokens];
  while (rest) {
    const t = pool.filter(x => rest.startsWith(x)).sort((a, b) => b.length - a.length)[0];
    if (!t) break; out.push(t); rest = rest.slice(t.length); pool.splice(pool.indexOf(t), 1);
  }
  return out;
}

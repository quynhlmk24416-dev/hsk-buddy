// Phân hệ Luyện viết chữ Hán (4 chế độ). Thứ tự nét: Hanzi Writer + dữ liệu Make Me a Hanzi (đã tải sẵn, chạy offline).
import { esc, href } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { baozi } from '../core/baozi.js';
import * as P from '../core/progress.js';
import { speak } from '../core/audio.js';
import { $, lessonOptions, segButtons, onSeg, loadScript, shuffle } from '../core/util.js';

const MODES = [['observe', '1 · Quan sát'], ['trace', '2 · Viết theo mẫu'], ['free', '3 · Tự viết'], ['recall', '4 · Nhớ chữ từ nghĩa']];
const GUIDE = `<svg class="guide" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#F1C9C3" stroke-width=".6" stroke-dasharray="2 2">
  <line x1="0" y1="50" x2="100" y2="50"/><line x1="50" y1="0" x2="50" y2="100"/><line x1="0" y1="0" x2="100" y2="100"/><line x1="100" y1="0" x2="0" y2="100"/></g></svg>`;

export async function render(root, ctx) {
  const [vocab, lessons, strokes] = await Promise.all([ctx.load('vocabulary'), ctx.load('lessons'), ctx.load('strokes')]);
  await loadScript(href('assets/vendor/hanzi-writer.min.js'));
  const HW = window.HanziWriter;
  const charInfo = new Map();
  for (const it of vocab.items) {
    for (const c of it.hanzi) {
      if (!strokes.chars[c]) continue;
      const cur = charInfo.get(c);
      const entry = { word: it, lessons: it.lessons };
      if (!cur) charInfo.set(c, { char: c, words: [it], single: it.hanzi === c ? it : null, lessons: new Set(it.lessons) });
      else { cur.words.push(it); it.lessons.forEach(l => cur.lessons.add(l)); if (it.hanzi === c) cur.single = it; }
    }
  }
  const state = { lesson: ctx.params.get('lesson') || '', mode: 'observe', char: ctx.params.get('c') || '' };
  let writer = null, canvasApi = null;

  root.innerHTML = `
    <div class="writing-layout">
      <div class="card">
        <label class="field"><span>Chọn chữ theo bài</span><select class="input" id="w-lesson">${lessonOptions(lessons, state.lesson)}</select></label>
        <div class="char-list" id="w-chars" style="margin-top:12px"></div>
        <button class="btn btn-ghost btn-sm" id="w-rand" type="button" style="margin-top:8px">Chữ ngẫu nhiên</button>
        <p class="muted" style="font-size:13px;margin:8px 0 0">Chấm xanh: chữ bạn đã luyện viết đạt.</p>
      </div>
      <div class="card">
        ${segButtons('mode', MODES, state.mode)}
        <div class="write-stage" id="w-stage" style="margin-top:18px"></div>
      </div>
    </div>`;

  async function listChars() {
    const ws = await P.writingState(ctx.level);
    const chars = [...charInfo.values()].filter(ci => !state.lesson || ci.lessons.has(Number(state.lesson)));
    if (!state.char || !charInfo.has(state.char)) state.char = chars[0]?.char || '';
    $('#w-chars', root).innerHTML = chars.map(ci => `<button type="button" class="char-btn${ws[ci.char]?.ok ? ' done' : ''}" data-c="${ci.char}" aria-pressed="${ci.char === state.char}">${ci.char}</button>`).join('');
  }

  function infoHtml(ci, hide = false) {
    const w = ci.single || ci.words[0];
    return `<div class="prompt-card">
      ${hide ? '' : `<div class="big">${ci.char}</div>`}
      <div class="pinyin" style="font-size:18px">${esc(w.pinyin)}${ci.single ? '' : ` <span class="muted" style="font-weight:600">(trong từ ${esc(w.hanzi)})</span>`}</div>
      <div style="font-weight:700">${esc(w.meaning_vi)}</div>
      <div class="muted" style="font-size:13.5px">Hán Việt: ${esc(w.han_viet)} · ${strokes.chars[ci.char].strokes.length} nét</div>
      ${ci.words.length > 1 ? `<div class="muted" style="font-size:13px;margin-top:4px">Có trong: ${ci.words.slice(0, 6).map(x => esc(x.hanzi)).join('、')}</div>` : ''}
    </div>`;
  }

  function makeWriter(el, opts) {
    const size = el.clientWidth || 300;
    return HW.create(el, state.char, {
      width: size, height: size, padding: Math.round(size * 0.06),
      strokeColor: '#594333', radicalColor: '#C93636', outlineColor: '#EADBD2', highlightColor: '#E97868', drawingColor: '#C93636',
      strokeAnimationSpeed: 1, delayBetweenStrokes: 250, showCharacter: false, showOutline: true,
      charDataLoader: (c, done) => done(strokes.chars[c]),
      ...opts,
    });
  }

  function teardown() { writer = null; canvasApi?.destroy(); canvasApi = null; }

  function stage() {
    teardown();
    const ci = charInfo.get(state.char);
    const st = $('#w-stage', root);
    if (!ci) { st.innerHTML = '<p class="muted">Chọn một chữ để bắt đầu.</p>'; return; }
    const m = state.mode;
    if (m === 'observe') {
      st.innerHTML = `${infoHtml(ci)}<div class="grid-box">${GUIDE}<div class="hw-target"></div></div>
        <div class="btn-row" style="justify-content:center">
          <button class="btn btn-primary btn-sm" data-a="play" type="button">Xem cách viết</button>
          <button class="btn btn-secondary btn-sm" data-a="step" type="button">Từng nét</button>
          <button class="btn btn-secondary btn-sm" data-a="speak" type="button">${icon('audio-lines', { size: 18 })} Nghe</button></div>
        <p class="muted" style="font-size:13px;margin:0">Nét màu đỏ là bộ thủ của chữ. Thứ tự nét theo dữ liệu Make Me a Hanzi.</p>`;
      writer = makeWriter($('.hw-target', st), { showCharacter: true });
      let stepN = 0;
      st.onclick = (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'play') { stepN = 0; writer.animateCharacter(); }
        if (a === 'step') {
          const n = strokes.chars[state.char].strokes.length;
          if (stepN === 0) writer.hideCharacter();
          writer.animateStroke(stepN % n); stepN++;
          if (stepN > n) { stepN = 0; writer.hideCharacter(); }
        }
        if (a === 'speak') speak(ci.single || ci.words[0]);
      };
      writer.animateCharacter();
      return;
    }
    if (m === 'trace') {
      st.innerHTML = `${infoHtml(ci)}<div class="grid-box">${GUIDE}<div class="hw-target"></div></div>
        <div class="btn-row" style="justify-content:center"><button class="btn btn-secondary btn-sm" data-a="restart" type="button">Viết lại</button>
          <button class="btn btn-secondary btn-sm" data-a="hint" type="button">Xem mẫu</button></div>
        <p class="muted" id="w-msg" style="font-size:14px;margin:0">Viết đè lên nét mờ theo đúng thứ tự. Sai 2 lần sẽ có gợi ý.</p>`;
      const begin = () => {
        writer = makeWriter($('.hw-target', st), { showOutline: true });
        writer.quiz({
          showHintAfterMisses: 2,
          onComplete: async (s) => {
            const ok = s.totalMistakes <= 2;
            $('#w-msg', st).innerHTML = ok ? `<b style="color:var(--on-mint)">Hoàn thành! ${s.totalMistakes} lỗi.</b>` : `<b style="color:var(--color-brand)">Hoàn thành với ${s.totalMistakes} lỗi, thử lại nhé.</b>`;
            await P.recordWriting(ctx.level, state.char, ok, 'trace'); listChars();
          },
        });
      };
      st.onclick = (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'restart') { $('.hw-target', st).innerHTML = ''; begin(); }
        if (a === 'hint') writer?.animateCharacter();
      };
      begin();
      return;
    }
    // free & recall: viết không có nét mờ, máy chấm tự động từng nét (hình dạng, hướng viết, thứ tự nét)
    const recall = m === 'recall';
    const total = strokes.chars[state.char].strokes.length;
    st.innerHTML = `${infoHtml(ci, recall)}
      ${recall ? '<p style="margin:0;font-weight:700">Nhớ lại và viết chữ Hán tương ứng vào ô dưới đây</p>' : ''}
      <div class="grid-box">${GUIDE}<div class="hw-target"></div></div>
      <div class="w-score" id="w-score" aria-live="polite"><span>Nét <b id="w-n">0</b>/${total}</span><span>Lỗi <b id="w-err">0</b></span></div>
      <div class="btn-row" style="justify-content:center">
        <button class="btn btn-secondary btn-sm" data-a="restart" type="button">${icon('repeat', { size: 16 })}<span>Viết lại</span></button>
        <button class="btn btn-secondary btn-sm" data-a="giveup" type="button">${icon('eye', { size: 16 })}<span>Xem đáp án</span></button></div>
      <div id="w-result"></div>
      <p class="muted" style="font-size:13px;margin:0">Viết bằng chuột hoặc ngón tay. Máy tự chấm từng nét theo hình dạng, hướng viết và thứ tự nét; nét sai sẽ không được nhận. Sai 3 lần ở một nét thì nét đó được gợi ý (tính là lỗi).</p>`;
    let mistakes = 0, done = 0, finished = false;
    const result = async (ok, msg, gaveUp = false) => {
      finished = true;
      await P.recordWriting(ctx.level, state.char, ok, m); listChars();
      const face = ok ? (mistakes === 0 ? 'celebrate' : 'happy') : gaveUp ? 'think' : 'try';
      $('#w-result', st).innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${baozi(face, { size: 64, cls: 'bz-play' })}<div><b>${msg}</b>
        <p>Chữ <span class="hanzi" style="font-size:20px">${esc(ci.char)}</span> có ${total} nét. Kết quả đã được lưu.</p>
        <div class="btn-row" style="margin-top:8px"><button class="btn btn-secondary btn-sm" data-a="restart" type="button">${icon('repeat', { size: 16 })}<span>Viết lại</span></button>
        <button class="btn btn-primary btn-sm" data-a="next" type="button"><span>Chữ tiếp theo</span>${icon('arrow-right', { size: 16 })}</button></div></div></div>`;
    };
    const begin = () => {
      mistakes = 0; done = 0; finished = false;
      $('#w-n', st).textContent = '0'; $('#w-err', st).textContent = '0'; $('#w-result', st).innerHTML = '';
      const target = $('.hw-target', st); target.innerHTML = '';
      writer = makeWriter(target, { showOutline: false, showCharacter: false });
      writer.quiz({
        showHintAfterMisses: 3,
        highlightOnComplete: true,
        onMistake: () => { mistakes++; $('#w-err', st).textContent = String(mistakes); },
        onCorrectStroke: () => { done++; $('#w-n', st).textContent = String(done); },
        onComplete: (s) => {
          mistakes = s.totalMistakes;
          const limit = Math.max(1, Math.floor(total / 4));
          const ok = mistakes <= limit;
          result(ok, ok ? (mistakes ? `Đạt! Bạn viết đúng với ${mistakes} lỗi nhỏ.` : 'Xuất sắc! Đúng tất cả các nét ngay lần đầu.') : `Chưa đạt: ${mistakes} lỗi (tối đa ${limit} lỗi để đạt). Hãy xem lại thứ tự nét rồi viết lại nhé.`);
        },
      });
    };
    st.onclick = async (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'restart') begin();
      if (a === 'giveup' && !finished) {
        writer.cancelQuiz?.();
        writer.showCharacter(); writer.animateCharacter();
        if (recall) st.querySelector('.prompt-card')?.insertAdjacentHTML('afterbegin', `<div class="big">${ci.char}</div>`);
        result(false, 'Đây là đáp án. Hãy xem cách viết rồi bấm "Viết lại" để tự viết.', true);
      }
      if (a === 'next') nextChar();
    };
    begin();
  }

  function nextChar() {
    const chars = [...root.querySelectorAll('.char-btn')].map(b => b.dataset.c);
    const i = chars.indexOf(state.char);
    state.char = chars[(i + 1) % chars.length];
    root.querySelectorAll('.char-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === state.char)));
    stage();
  }

  $('#w-chars', root).addEventListener('click', (e) => {
    const b = e.target.closest('.char-btn'); if (!b) return;
    state.char = b.dataset.c;
    root.querySelectorAll('.char-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    stage();
  });
  $('#w-lesson', root).onchange = async (e) => { state.lesson = e.target.value; state.char = ''; await listChars(); stage(); };
  $('#w-rand', root).onclick = () => { const cs = [...root.querySelectorAll('.char-btn')]; const b = shuffle(cs)[0]; if (b) b.click(); };
  onSeg(root, 'mode', (v) => { state.mode = v; stage(); });

  await listChars();
  stage();
  return teardown;
}

/** Vùng vẽ tự do hỗ trợ chuột, bút và cảm ứng (không cuộn trang khi viết). */
function drawPad(canvas) {
  const ctx2 = canvas.getContext('2d');
  const strokes = []; let cur = null;
  const fit = () => {
    const r = canvas.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    canvas.width = r.width * d; canvas.height = r.height * d; ctx2.setTransform(d, 0, 0, d, 0, 0); redraw();
  };
  const pt = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function redraw() {
    const r = canvas.getBoundingClientRect();
    ctx2.clearRect(0, 0, r.width, r.height);
    ctx2.lineCap = 'round'; ctx2.lineJoin = 'round'; ctx2.strokeStyle = '#594333'; ctx2.lineWidth = Math.max(6, r.width / 32);
    for (const s of strokes) { ctx2.beginPath(); s.forEach(([x, y], i) => i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y)); if (s.length === 1) ctx2.lineTo(s[0][0] + .1, s[0][1]); ctx2.stroke(); }
  }
  const down = (e) => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); cur = [pt(e)]; strokes.push(cur); redraw(); };
  const move = (e) => { if (!cur) return; e.preventDefault(); cur.push(pt(e)); redraw(); };
  const up = () => { cur = null; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  window.addEventListener('resize', fit);
  requestAnimationFrame(fit);
  return {
    clear() { strokes.length = 0; redraw(); },
    undo() { strokes.pop(); redraw(); },
    destroy() { window.removeEventListener('resize', fit); },
  };
}

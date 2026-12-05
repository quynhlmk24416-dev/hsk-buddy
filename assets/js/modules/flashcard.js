// Phân hệ Flashcard: 3 chiều học, nhiều phạm vi, lật thẻ, tự đánh giá, lặp lại ngắt quãng SM-2.
import { baozi } from '../core/baozi.js';
import { esc, mascot } from '../core/ui.js';
import { icon } from '../core/icons.js';
import * as P from '../core/progress.js';
import { isDue } from '../core/srs.js';
import { speak } from '../core/audio.js';
import { $, shuffle, lessonOptions, segButtons, onSeg, fmtDuration, picHtml } from '../core/util.js';

const MODES = [['hz', 'Hán tự → Nghĩa'], ['vi', 'Nghĩa → Hán tự'], ['py', 'Pinyin → Hán tự']];
const SCOPES = [['all', 'Tất cả'], ['due', 'Đến hạn ôn'], ['weak', 'Chưa nhớ'], ['fav', 'Yêu thích']];

export async function render(root, ctx) {
  const [vocab, lessons] = await Promise.all([ctx.load('vocabulary'), ctx.load('lessons')]);
  const items = vocab.items;
  const cfg = { mode: 'hz', scope: ctx.params.get('only') === 'fav' ? 'fav' : 'all', lesson: ctx.params.get('lesson') || '', topic: '', size: 20, shuffle: true };
  let keyHandler = null;

  async function pool() {
    const st = await P.vocabState(ctx.level);
    return items.filter(it => {
      const s = st[it.id] || {};
      if (cfg.lesson && !it.lessons.includes(Number(cfg.lesson))) return false;
      if (cfg.topic && it.topic !== cfg.topic) return false;
      if (cfg.scope === 'fav' && !s.fav) return false;
      if (cfg.scope === 'weak' && s.status === 'known') return false;
      if (cfg.scope === 'due' && !isDue(s.srs)) return false;
      return true;
    });
  }

  async function setup() {
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
    const st = await P.vocabState(ctx.level);
    const due = items.filter(i => isDue(st[i.id]?.srs)).length;
    root.innerHTML = `
      <div class="fc-wrap">
        ${due ? `<div class="card mascot-panel" style="margin-bottom:16px"><img src="${mascot('thinking')}" alt=""><div><b>Có ${due} thẻ đến hạn ôn hôm nay</b><p class="muted">Chọn phạm vi “Đến hạn ôn” để ôn đúng lịch.</p></div></div>` : ''}
        <div class="card">
          <p style="margin:0 0 8px;font-weight:800">Chiều học</p>${segButtons('mode', MODES, cfg.mode)}
          <p style="margin:16px 0 8px;font-weight:800">Phạm vi</p>${segButtons('scope', SCOPES, cfg.scope)}
          <div class="toolbar" style="margin:16px 0 0">
            <label class="field sm"><span>Bài học</span><select class="input" id="f-lesson">${lessonOptions(lessons, cfg.lesson)}</select></label>
            <label class="field sm"><span>Chủ đề</span><select class="input" id="f-topic"><option value="">Tất cả chủ đề</option>${vocab.topics.map(t => `<option${t === cfg.topic ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
            <label class="field sm"><span>Số thẻ</span><select class="input" id="f-size">${[10, 20, 30, 50, 0].map(n => `<option value="${n}"${n === cfg.size ? ' selected' : ''}>${n || 'Tất cả'}</option>`).join('')}</select></label>
          </div>
          <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-weight:600"><input type="checkbox" id="f-shuffle"${cfg.shuffle ? ' checked' : ''}> Trộn thứ tự thẻ</label>
          <div class="btn-row" style="margin-top:18px;align-items:center"><button class="btn btn-primary" id="f-start" type="button">${icon('layers', { size: 18 })} Bắt đầu</button><span class="muted" id="f-avail"></span></div>
        </div>
        <div id="f-hist" style="margin-top:16px"></div>
      </div>`;
    const refresh = async () => {
      const n = (await pool()).length;
      $('#f-avail', root).textContent = n ? `${n} thẻ phù hợp` : 'Không có thẻ nào phù hợp với lựa chọn này';
      $('#f-start', root).disabled = !n;
    };
    onSeg(root, 'mode', v => { cfg.mode = v; });
    onSeg(root, 'scope', v => { cfg.scope = v; refresh(); });
    $('#f-lesson', root).onchange = (e) => { cfg.lesson = e.target.value; refresh(); };
    $('#f-topic', root).onchange = (e) => { cfg.topic = e.target.value; refresh(); };
    $('#f-size', root).onchange = (e) => { cfg.size = Number(e.target.value); };
    $('#f-shuffle', root).onchange = (e) => { cfg.shuffle = e.target.checked; };
    $('#f-start', root).onclick = start;
    refresh();
    const hist = (await P.history('flashcard')).filter(h => h.level === ctx.level).slice(0, 5);
    if (hist.length) $('#f-hist', root).innerHTML = `<div class="card"><b>Lịch sử gần đây</b><table class="table-plain" style="margin-top:8px"><tr><th>Thời gian</th><th>Chiều</th><th>Số thẻ</th><th>Đã nhớ</th><th>Phân vân</th><th>Chưa nhớ</th></tr>
      ${hist.map(h => `<tr><td>${new Date(h.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${MODES.find(m => m[0] === h.mode)?.[1] || ''}</td><td>${h.total}</td><td>${h.good}</td><td>${h.hard}</td><td>${h.again}</td></tr>`).join('')}</table></div>`;
  }

  async function start() {
    let list = await pool();
    if (cfg.shuffle) list = shuffle(list);
    if (cfg.size) list = list.slice(0, cfg.size);
    const queue = [...list];
    const seenIds = new Set();
    const result = { again: 0, hard: 0, good: 0 };
    const t0 = Date.now();
    let i = 0, flipped = false;
    const historyStack = [];

    function front(it) {
      if (cfg.mode === 'hz') return `<div class="big">${esc(it.hanzi)}</div><div class="hint">Nhớ nghĩa và pinyin rồi bấm để lật</div>`;
      if (cfg.mode === 'vi') return `${picHtml(it)}<div class="mid">${esc(it.meaning_vi)}</div><div class="hint">${esc(it.han_viet ? 'Hán Việt: ' + it.han_viet : '')}</div><div class="hint">Nhớ chữ Hán rồi bấm để lật</div>`;
      return `<div class="mid pinyin">${esc(it.pinyin)}</div><div class="hint">Nhớ chữ Hán và nghĩa rồi bấm để lật</div>`;
    }
    function back(it) {
      return `${picHtml(it)}<div class="big" style="font-size:clamp(48px,12vw,72px)">${esc(it.hanzi)}</div>
        <div class="pinyin" style="font-size:20px">${esc(it.pinyin)}</div>
        <div style="font-weight:700">${esc(it.meaning_vi)}</div>
        <div class="hint">Hán Việt: ${esc(it.han_viet)} · Bài ${it.lessons.join(', ')}</div>
        ${it.example ? `<div class="hint" style="margin-top:6px"><span class="hanzi">${esc(it.example.zh)}</span><br>${esc(it.example.vi)}</div>` : ''}`;
    }

    function show() {
      const it = queue[i];
      flipped = false;
      const done = seenIds.size;
      root.innerHTML = `
        <div class="fc-wrap">
          <div class="nav-row" style="margin:0 0 8px"><span class="muted">Thẻ ${Math.min(i + 1, queue.length)}/${queue.length} · Đã chấm ${done}/${list.length}</span>
            <span class="muted">${icon('heart', { size: 14 })} <span id="fc-res">${result.good} nhớ · ${result.hard} phân vân · ${result.again} chưa nhớ</span></span></div>
          <div class="fc-progress"><i style="width:${(done / list.length) * 100}%"></i></div>
          <div class="flashcard" id="fc" tabindex="0" role="button" aria-label="Lật thẻ">
            <div class="fc-inner"><div class="fc-face">${front(it)}</div><div class="fc-face fc-back">${back(it)}</div></div>
          </div>
          <div class="rate-row" id="fc-rate" hidden>
            <button class="btn btn-again" data-r="again" type="button">Chưa nhớ<small>phím 1</small></button>
            <button class="btn btn-hard" data-r="hard" type="button">Còn phân vân<small>phím 2</small></button>
            <button class="btn btn-good" data-r="good" type="button">Đã nhớ<small>phím 3</small></button>
          </div>
          <div class="nav-row">
            <button class="btn btn-ghost" id="fc-prev" type="button"${historyStack.length ? '' : ' disabled'}>${icon('arrow-left', { size: 18 })}<span>Thẻ trước</span></button>
            <button class="btn btn-secondary btn-sm" id="fc-speak" type="button">${icon('audio-lines', { size: 18 })} Nghe</button>
            <button class="btn btn-ghost" id="fc-next" type="button"><span>Bỏ qua</span>${icon('arrow-right', { size: 18 })}</button>
          </div>
          <div class="nav-row"><span class="muted" style="font-size:13px">Phím tắt: Space lật thẻ · 1/2/3 chấm · ←/→ chuyển thẻ</span>
            <button class="btn btn-ghost btn-sm" id="fc-end" type="button">Kết thúc phiên</button></div>
        </div>`;
      const card = $('#fc', root);
      const flip = () => { flipped = !flipped; card.classList.toggle('flipped', flipped); $('#fc-rate', root).hidden = !flipped; if (flipped && cfg.mode !== 'hz') speak(it); };
      card.onclick = flip;
      $('#fc-speak', root).onclick = () => speak(it);
      $('#fc-prev', root).onclick = () => { i = historyStack.pop(); show(); };
      $('#fc-next', root).onclick = () => next();
      $('#fc-end', root).onclick = finish;
      $('#fc-rate', root).onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) rate(b.dataset.r); };
      keyHandler && document.removeEventListener('keydown', keyHandler);
      keyHandler = (e) => {
        if (e.target.closest('input,select,textarea')) return;
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
        else if (flipped && ['1', '2', '3'].includes(e.key)) rate(['again', 'hard', 'good'][Number(e.key) - 1]);
        else if (e.key === 'ArrowRight') next();
        else if (e.key === 'ArrowLeft' && historyStack.length) { i = historyStack.pop(); show(); }
      };
      document.addEventListener('keydown', keyHandler);
    }

    async function rate(r) {
      const it = queue[i];
      await P.rateVocab(ctx.level, it.id, r);
      if (!seenIds.has(it.id)) { seenIds.add(it.id); result[r]++; }
      if (r === 'again') queue.push(it); // ôn lại cuối phiên
      next();
    }
    function next() {
      historyStack.push(i);
      i++;
      if (i >= queue.length) finish(); else show();
    }
    async function finish() {
      document.removeEventListener('keydown', keyHandler); keyHandler = null;
      const total = seenIds.size;
      const dur = Math.round((Date.now() - t0) / 1000);
      if (total) {
        await P.addHistory('flashcard', { level: ctx.level, mode: cfg.mode, scope: cfg.scope, lesson: cfg.lesson || null, total, ...result, duration: dur });
        await P.log(`Flashcard HSK ${ctx.level}: ${total} thẻ (${result.good} đã nhớ)`, ctx.level, 'flashcard');
      }
      root.innerHTML = `
        <div class="fc-wrap"><div class="card" style="text-align:center">
          <div class="result-mascot">${baozi(result.again > result.good ? 'try' : 'celebrate', { size: 120, cls: 'bz-play' })}</div>
          <h2 style="margin:0 0 6px">Xong phiên học!</h2>
          <p class="muted">${total} thẻ trong ${fmtDuration(dur)}</p>
          <div class="stat-row" style="justify-content:center">
            <span class="stat-pill"><b>${result.good}</b> đã nhớ</span><span class="stat-pill"><b>${result.hard}</b> còn phân vân</span><span class="stat-pill"><b>${result.again}</b> chưa nhớ</span></div>
          <p class="muted" style="font-size:14px">Thẻ “chưa nhớ” được đưa vào danh sách cần ôn tập. Lịch ôn của từng thẻ được tính theo SM-2.</p>
          <div class="btn-row" style="justify-content:center"><button class="btn btn-primary" id="fc-again" type="button">Học phiên mới</button><a class="btn btn-secondary" href="#vocabulary">Xem từ vựng</a></div>
        </div></div>`;
      $('#fc-again', root).onclick = setup;
    }
    show();
  }

  await setup();
  return () => { if (keyHandler) document.removeEventListener('keydown', keyHandler); };
}

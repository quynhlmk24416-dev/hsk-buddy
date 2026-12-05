// Phân hệ Giao tiếp: hội thoại trong giáo trình có tranh minh hoạ, nghe từng câu / cả bài, nhập vai,
// "Thử nói tương tự" (mở rộng theo mẫu câu), câu giao tiếp cơ bản theo chủ đề và luyện phản xạ.
import { esc } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { speak, speakAll, stop } from '../core/audio.js';
import { scene, setActive } from '../core/scene.js';
import { character, baozi, CHARACTERS } from '../core/baozi.js';
import { dialogueTemplates } from '../core/questions.js';
import { runPractice } from '../core/practice.js';
import * as store from '../core/storage.js';
import * as P from '../core/progress.js';
import { $, lessonOptions, segButtons, onSeg, shuffle } from '../core/util.js';

const audioOf = (l) => ({ dialogue: `${l.voice}:${l.say || l.zh}`, hanzi: l.say || l.zh });
const VIEW_KEY = 'dialogues:view';

export async function render(root, ctx) {
  const [data, lessons] = await Promise.all([ctx.load('dialogues'), ctx.load('lessons')]);
  const doneKey = `dialogues:${ctx.level}`;
  const done = await store.get(doneKey, {});
  const view = Object.assign({ py: true, vi: true }, await store.get(VIEW_KEY, {}));
  const f = { lesson: ctx.params.get('lesson') || '', tab: ctx.params.get('tab') || 'list' };
  const byId = new Map(data.items.map(d => [d.id, d]));
  const id = ctx.params.get('id');
  const nameOf = (s) => (CHARACTERS[s]?.role || (s === '学生们' ? 'Các học sinh' : s)).split(' (')[0];

  if (id && byId.has(id)) return detail(byId.get(id));
  return list();

  // ---------------- Danh sách ----------------
  function list() {
    stop();
    ctx.actions.innerHTML = '';
    root.innerHTML = `
      <div class="card dl-intro">
        <div class="dl-intro-art">${baozi('speak', { size: 112, cls: 'bz-hover' })}</div>
        <div><b>Học giao tiếp qua ${data.count} đoạn hội thoại của giáo trình</b>
          <p class="muted">Nghe từng câu hoặc cả bài, bật/tắt pinyin và nghĩa, thử nhập vai, rồi nói các câu tương tự. Câu hội thoại lấy nguyên văn từ sách; tranh, bản dịch và phần mở rộng do AI biên soạn, chờ bạn duyệt.</p></div>
      </div>
      ${segButtons('tab', [['list', 'Hội thoại theo bài'], ['phrases', 'Câu giao tiếp cơ bản'], ['drill', 'Luyện phản xạ']], f.tab)}
      <div id="dl-body" style="margin-top:16px"></div>`;
    onSeg(root, 'tab', (v) => { f.tab = v; draw(); });
    draw();
  }

  function draw() {
    const body = $('#dl-body', root);
    if (f.tab === 'phrases') return phrases(body);
    if (f.tab === 'drill') return drill(body);
    body.innerHTML = `
      <div class="toolbar"><label class="field sm"><span>Bài học</span><select class="input" id="dl-lesson">${lessonOptions(lessons, f.lesson)}</select></label>
        <span class="muted" style="margin-left:auto">${Object.keys(done).length}/${data.count} hội thoại đã luyện</span></div>
      <div class="dl-grid">${data.items.filter(d => !f.lesson || d.lesson === Number(f.lesson)).map(d => `
        <a class="card dl-card" href="#dialogues?id=${d.id}">
          ${scene(d.setting, d.speakers, { compact: true })}
          <div class="dl-card-body">
            <div class="dl-card-meta"><span class="badge">Bài ${d.lesson} · 课文${d.no}</span>${done[d.id] ? `<span class="badge is-done">${icon('check', { size: 14 })}Đã luyện</span>` : ''}</div>
            <h3>${esc(d.title_vi)}</h3>
            <p class="hanzi dl-first">${esc(d.lines[0].zh)}</p>
            <p class="muted">${d.lines.length} câu · ${d.speakers.map(nameOf).map(esc).join(', ')}</p>
          </div>
        </a>`).join('')}</div>`;
    $('#dl-lesson', body).onchange = (e) => { f.lesson = e.target.value; draw(); };
  }

  // ---------------- Câu giao tiếp cơ bản ----------------
  function phrases(body) {
    body.innerHTML = `<p class="muted" style="margin:0 0 14px">Các câu dưới đây được chọn từ hội thoại trong sách, xếp theo tình huống. Bấm vào câu để nghe, bấm "Xem hội thoại" để học cả đoạn.</p>
      ${data.phrases.map(t => `
        <section class="dl-topic">
          <h3>${esc(t.name)}</h3>
          <div class="dl-phrases">${t.items.map((p, k) => `
            <div class="card dl-phrase">
              <button type="button" class="btn btn-icon speak-btn" data-t="${t.id}" data-k="${k}" aria-label="Nghe">${icon('audio-lines', { size: 18 })}</button>
              <div><div class="hanzi zh">${esc(p.zh)}</div><div class="pinyin">${esc(p.pinyin)}</div><div class="muted">${esc(p.vi)}</div></div>
              <a class="dl-link" href="#dialogues?id=${p.from}">Xem hội thoại ${icon('arrow-right', { size: 14 })}</a>
            </div>`).join('')}</div>
        </section>`).join('')}`;
    body.onclick = (e) => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      const p = data.phrases.find(t => t.id === b.dataset.t).items[Number(b.dataset.k)];
      speak(audioOf(p));
    };
  }

  // ---------------- Luyện phản xạ ----------------
  function drill(body) {
    const pool = dialogueTemplates(data).filter(t => !f.lesson || t.lesson <= Number(f.lesson));
    body.innerHTML = `
      <div class="card mascot-panel">${baozi('cheer', { size: 96, cls: 'bz-hover' })}
        <div><b>Luyện phản xạ giao tiếp</b><p class="muted">Chọn câu đáp phù hợp, nghe và chọn câu đúng, hiểu nghĩa câu. Tất cả câu đều lấy từ hội thoại trong sách.</p>
          <div class="toolbar" style="margin:12px 0 0"><label class="field sm"><span>Đến bài</span><select class="input" id="dl-upto">${lessonOptions(lessons, f.lesson, 'Tất cả 15 bài')}</select></label>
            <button class="btn btn-primary" id="dl-go" type="button">${icon('play', { size: 18 })}<span>Bắt đầu 12 câu</span></button></div></div>
      </div>`;
    $('#dl-upto', body).onchange = (e) => { f.lesson = e.target.value; };
    $('#dl-go', body).onclick = () => {
      const p = dialogueTemplates(data).filter(t => !f.lesson || t.lesson <= Number(f.lesson));
      const pick = [...shuffle(p.filter(t => t.kind === 'dl_reply')).slice(0, 5), ...shuffle(p.filter(t => t.kind === 'dl_listen')).slice(0, 4), ...shuffle(p.filter(t => t.kind === 'dl_meaning')).slice(0, 3)];
      runPractice(root, shuffle(pick), { level: ctx.level, title: 'Luyện phản xạ giao tiếp', source: 'dialogues', onExit: () => { f.tab = 'drill'; list(); } });
    };
    void pool;
  }

  // ---------------- Chi tiết một hội thoại ----------------
  function detail(d) {
    const idx = data.items.indexOf(d);
    const prev = data.items[idx - 1], next = data.items[idx + 1];
    let role = null; // người học đóng vai
    ctx.actions.innerHTML = `<a class="btn btn-ghost btn-sm" href="#dialogues${d.lesson ? '?lesson=' + d.lesson : ''}">${icon('arrow-left', { size: 18 })}<span>Danh sách hội thoại</span></a>`;
    root.innerHTML = `
      <div class="dl-detail">
        <div class="dl-stage">${scene(d.setting, d.speakers)}
          <div class="dl-caption"><span class="badge is-brand">Bài ${d.lesson} · 课文${d.no}</span><b>${esc(d.title_vi)}</b>
            <span class="hanzi">${esc(d.scene_zh)}</span><span class="muted">${esc(d.scene_vi)}</span></div>
        </div>
        <div class="dl-controls">
          <button class="btn btn-primary" id="dl-all" type="button">${icon('play', { size: 18 })}<span>Nghe cả bài</span></button>
          <button class="chip-btn" id="dl-py" type="button" aria-pressed="${view.py}">Pinyin</button>
          <button class="chip-btn" id="dl-vi" type="button" aria-pressed="${view.vi}">Tiếng Việt</button>
          <span class="dl-role"><span class="muted">${icon('users', { size: 16 })} Nhập vai:</span>
            ${d.speakers.map(s => `<button class="chip-btn" type="button" data-role="${esc(s)}" aria-pressed="false">${esc(nameOf(s))}</button>`).join('')}</span>
        </div>
        <p class="muted dl-role-tip" id="dl-role-tip" hidden></p>
        <div class="dl-chat" id="dl-chat"></div>
        <section class="dl-ext">
          <div class="dl-ext-head">${baozi('think', { size: 64 })}<div><h3>Thử nói tương tự</h3><p class="muted">Cùng mẫu câu, đổi tình huống và từ khác (chỉ dùng từ HSK 1). <span class="badge is-review">Bản nháp chờ duyệt</span></p></div></div>
          <div class="dl-chat is-ext" id="dl-ext"></div>
        </section>
        <div class="dl-foot">
          <button class="btn btn-secondary" id="dl-quiz" type="button">${icon('clipboard-list', { size: 18 })}<span>Luyện nhanh hội thoại này</span></button>
          <button class="btn ${done[d.id] ? 'btn-secondary' : 'btn-primary'}" id="dl-done" type="button">${icon('check', { size: 18 })}<span>${done[d.id] ? 'Đã luyện' : 'Đánh dấu đã luyện'}</span></button>
        </div>
        <div class="nav-row">
          ${prev ? `<a class="btn btn-ghost" href="#dialogues?id=${prev.id}">${icon('arrow-left', { size: 18 })}<span>${esc(prev.title_vi)}</span></a>` : '<span></span>'}
          ${next ? `<a class="btn btn-ghost" href="#dialogues?id=${next.id}"><span>${esc(next.title_vi)}</span>${icon('arrow-right', { size: 18 })}</a>` : '<span></span>'}
        </div>
      </div>`;
    const stage = root.querySelector('.scene');
    const bubbles = (lines, ext) => lines.map((l, i) => {
      const side = d.speakers.indexOf(l.speaker) % 2 ? 'right' : 'left';
      const hide = role && l.speaker === role && !ext;
      return `<div class="dl-line ${side}${hide ? ' is-mine' : ''}" data-i="${i}">
        <div class="dl-av">${character(l.speaker, { size: 56 })}<span>${esc(nameOf(l.speaker))}</span></div>
        <div class="dl-bubble">
          ${hide ? `<div class="dl-yourturn">${icon('message-circle', { size: 18 })}<span>Đến lượt bạn: hãy nói câu này${view.vi ? ` <i>(${esc(l.vi)})</i>` : ''}</span><button type="button" class="btn btn-secondary btn-sm" data-reveal="${i}">${icon('eye', { size: 16 })}<span>Xem đáp án</span></button></div>` : ''}
          <div class="dl-text"${hide ? ' hidden' : ''}>
            <div class="hanzi zh">${esc(l.zh)}</div>
            ${view.py ? `<div class="pinyin">${esc(l.pinyin)}</div>` : ''}
            ${view.vi ? `<div class="vi">${esc(l.vi)}</div>` : ''}
          </div>
        </div>
        <button type="button" class="btn btn-icon speak-btn" data-play="${i}" aria-label="Nghe câu này">${icon('audio-lines', { size: 18 })}</button>
      </div>`;
    }).join('');
    const drawChat = () => {
      $('#dl-chat', root).innerHTML = bubbles(d.lines, false);
      $('#dl-ext', root).innerHTML = bubbles(d.variant.lines, true);
      const tip = $('#dl-role-tip', root);
      tip.hidden = !role;
      tip.textContent = role ? `Bạn đang đóng vai ${nameOf(role)}. Bấm "Nghe cả bài": câu của người khác sẽ được đọc, đến câu của bạn hãy tự nói rồi bấm "Xem đáp án" để so sánh.` : '';
    };
    drawChat();

    const highlight = (box, i) => {
      box.querySelectorAll('.dl-line').forEach(el => el.classList.toggle('is-playing', Number(el.dataset.i) === i));
      const lines = box.id === 'dl-ext' ? d.variant.lines : d.lines;
      if (i >= 0 && box.id === 'dl-chat') setActive(stage, lines[i].speaker); else if (i < 0) setActive(stage, null);
      if (i >= 0) box.querySelector(`.dl-line[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const onChat = (box, lines) => (e) => {
      const r = e.target.closest('[data-reveal]');
      if (r) { const line = r.closest('.dl-line'); line.querySelector('.dl-text').hidden = false; r.closest('.dl-yourturn').remove(); speak(audioOf(lines[Number(r.dataset.reveal)])); return; }
      const b = e.target.closest('[data-play]');
      if (!b) return;
      const i = Number(b.dataset.play);
      highlight(box, i);
      speak(audioOf(lines[i]));
    };
    $('#dl-chat', root).onclick = onChat($('#dl-chat', root), d.lines);
    $('#dl-ext', root).onclick = onChat($('#dl-ext', root), d.variant.lines);

    let playing = false;
    const allBtn = $('#dl-all', root);
    const setPlaying = (on) => { playing = on; allBtn.innerHTML = on ? `${icon('square', { size: 18 })}<span>Dừng</span>` : `${icon('play', { size: 18 })}<span>Nghe cả bài</span>`; };
    allBtn.onclick = async () => {
      if (playing) { stop(); setPlaying(false); highlight($('#dl-chat', root), -1); return; }
      setPlaying(true);
      const box = $('#dl-chat', root);
      // Nhập vai: câu của mình không phát, chờ người học tự nói (dừng 3 giây).
      const items = d.lines.map(l => (role && l.speaker === role ? { hanzi: '', pauseOnly: true } : audioOf(l)));
      await speakAll(items.map((x) => (x.pauseOnly ? { hanzi: '' } : x)), (i) => highlight(box, i), { pause: role ? 2800 : 450 });
      setPlaying(false);
    };
    root.querySelector('#dl-py').onclick = async (e) => { view.py = !view.py; e.currentTarget.setAttribute('aria-pressed', view.py); await store.set(VIEW_KEY, view); drawChat(); };
    root.querySelector('#dl-vi').onclick = async (e) => { view.vi = !view.vi; e.currentTarget.setAttribute('aria-pressed', view.vi); await store.set(VIEW_KEY, view); drawChat(); };
    root.querySelectorAll('[data-role]').forEach(b => b.onclick = () => {
      role = role === b.dataset.role ? null : b.dataset.role;
      root.querySelectorAll('[data-role]').forEach(x => x.setAttribute('aria-pressed', x.dataset.role === role));
      stop(); setPlaying(false); drawChat();
    });
    $('#dl-done', root).onclick = async (e) => {
      done[d.id] = { at: Date.now() };
      await store.set(doneKey, done);
      await P.markStudyDay();
      await P.log(`Luyện hội thoại: ${d.title_vi}`, ctx.level, 'dialogues');
      e.currentTarget.className = 'btn btn-secondary';
      e.currentTarget.innerHTML = `${icon('check', { size: 18 })}<span>Đã luyện</span>`;
      const art = root.querySelector('.dl-ext-head');
      art.firstElementChild.outerHTML = baozi('celebrate', { size: 64, cls: 'bz-play' });
    };
    $('#dl-quiz', root).onclick = () => {
      stop();
      const pool = dialogueTemplates({ items: data.items }).filter(t => t.refs.dialogue === d.id);
      const extra = dialogueTemplates({ items: data.items }).filter(t => t.lesson === d.lesson && t.refs.dialogue !== d.id);
      const qs = shuffle(pool).slice(0, 8);
      if (qs.length < 5) qs.push(...shuffle(extra).slice(0, 5 - qs.length));
      runPractice(root, qs, { level: ctx.level, title: `Luyện nhanh: ${d.title_vi}`, source: 'dialogues', onExit: () => detail(d) });
    };
    P.markStudyDay();
    return () => stop();
  }
}

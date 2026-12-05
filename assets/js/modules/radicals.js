// Phân hệ Bộ thủ: tra cứu, tìm kiếm/lọc, chi tiết (nội dung giữ nguyên theo PowerPoint), flashcard, bài tập nhận diện và ghép bộ thủ với chữ.
import { baozi } from '../core/baozi.js';
import { esc, href, mascot } from '../core/ui.js';
import { icon } from '../core/icons.js';
import * as P from '../core/progress.js';
import { getBank } from '../core/bank.js';
import { runPractice } from '../core/practice.js';
import { $, fold, shuffle, openModal, segButtons, onSeg, loadScript } from '../core/util.js';

export async function render(root, ctx) {
  const [rad, strokes] = await Promise.all([ctx.load('radicals'), ctx.load('strokes')]);
  const items = rad.items;
  const byId = new Map(items.map(r => [r.id, r]));
  const f = { q: '', pos: '' };
  let keyHandler = null;
  const positions = [...new Set(items.map(r => r.common_position).filter(Boolean))];

  function list() {
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
    ctx.actions.innerHTML = `
      <button class="btn btn-secondary btn-sm" data-act="fc" type="button">${icon('layers', { size: 18 })} Flashcard bộ thủ</button>
      <button class="btn btn-primary btn-sm" data-act="quiz" type="button">${icon('clipboard-list', { size: 18 })} Bài tập bộ thủ</button>`;
    ctx.actions.onclick = (e) => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'fc') flashcards(); if (a === 'quiz') quiz(); };
    root.innerHTML = `
      <p class="muted" style="margin:0 0 12px">${items.length} bộ thủ theo tài liệu PowerPoint của bạn (nội dung giữ nguyên). Số nét, vị trí thường gặp và chữ ví dụ HSK 1 được tính thêm từ dữ liệu Make Me a Hanzi.</p>
      <div class="toolbar">
        <label class="field grow"><span>Tìm kiếm</span><input class="input" id="r-q" type="search" placeholder="Bộ thủ, pinyin, tên Hán Việt, nghĩa…"></label>
        <label class="field sm"><span>Vị trí thường gặp</span><select class="input" id="r-pos"><option value="">Tất cả</option>${positions.map(p => `<option>${esc(p)}</option>`).join('')}</select></label>
      </div>
      <div class="vocab-grid" id="r-grid"></div>`;
    const draw = async () => {
      const st = await P.radicalState(ctx.level);
      const q = fold(f.q);
      const list = items.filter(r => (!f.pos || r.common_position === f.pos) && (!q || fold([r.display, r.pinyin, r.han_viet, r.meaning_vi].join('|')).includes(q) || r.display.includes(f.q.trim())));
      $('#r-grid', root).innerHTML = list.map(r => {
        const s = P.STATUS[st[r.id]?.status || 'new'];
        return `<div class="card vcard" data-id="${r.id}" tabindex="0" role="button">
          <span class="hz">${esc(r.display)}</span>
          <span class="py">${esc(r.pinyin)} · ${esc(r.han_viet)}</span>
          <span class="vi">${esc(r.meaning_vi)}</span>
          <div class="meta"><span class="badge ${s.cls}">${s.label}</span>${r.stroke_count ? `<span class="muted" style="font-size:12.5px">${r.stroke_count} nét</span>` : ''}${r.common_position ? `<span class="muted" style="font-size:12.5px">· ${esc(r.common_position)}</span>` : ''}</div></div>`;
      }).join('') || '<div class="empty" style="grid-column:1/-1"><div><b>Không tìm thấy bộ thủ</b></div></div>';
    };
    $('#r-q', root).oninput = (e) => { f.q = e.target.value; draw(); };
    $('#r-pos', root).onchange = (e) => { f.pos = e.target.value; draw(); };
    $('#r-grid', root).onclick = (e) => { const c = e.target.closest('[data-id]'); if (c) detail(byId.get(c.dataset.id)); };
    $('#r-grid', root).onkeydown = (e) => { if (e.key === 'Enter' && e.target.dataset.id) detail(byId.get(e.target.dataset.id)); };
    draw();
  }

  async function detail(r) {
    const m = openModal(`
      <div class="detail-head"><div class="detail-hz" style="min-width:110px">${esc(r.display)}</div>
        <div><div class="pinyin" style="font-size:22px">${esc(r.pinyin)}</div><div style="font-weight:800">Bộ ${esc(r.han_viet)}</div><div>${esc(r.meaning_vi)}</div></div>
        <div id="r-anim" style="width:120px;height:120px;margin-left:auto"></div></div>
      <dl class="kv">
        <dt>Dạng</dt><dd><span class="hanzi">${esc([r.radical, ...r.variants].join('  '))}</span></dd>
        <dt>Số nét</dt><dd>${r.stroke_count ?? '-'}${Object.entries(r.variant_strokes || {}).map(([v, n]) => n ? ` · ${v}: ${n} nét` : '').join('')}</dd>
        <dt>Vị trí</dt><dd>${esc(r.common_position || '-')}</dd>
        ${r.mnemonic ? `<dt>Mẹo nhớ</dt><dd>${esc(r.mnemonic)}</dd>` : ''}
      </dl>
      ${r.description_blocks?.length ? `<section class="rad-desc"><h3 class="rad-desc-title">Giải thích</h3>${renderBlocks(r.description_blocks)}</section>` : ''}
      ${r.hsk1_examples?.length ? `<h3 class="rad-desc-title">Chữ HSK 1 chứa bộ này</h3><div class="btn-row">${r.hsk1_examples.map(e => `<a class="btn btn-secondary btn-sm" href="#writing?c=${encodeURIComponent(e.char)}" title="${esc(e.position || '')}"><span class="hanzi" style="font-size:20px">${esc(e.char)}</span> <span class="muted">${esc(e.word)}</span></a>`).join('')}</div>` : ''}
`, { label: 'Bộ ' + r.han_viet });
    m.el.querySelectorAll('a[href^="#writing"]').forEach(a => a.addEventListener('click', () => m.close()));
    if (strokes.chars[r.radical]) {
      await loadScript(href('assets/vendor/hanzi-writer.min.js'));
      const w = window.HanziWriter.create(m.el.querySelector('#r-anim'), r.radical, { width: 120, height: 120, padding: 6, strokeColor: '#C93636', outlineColor: '#F1E8DF', charDataLoader: (c, done) => done(strokes.chars[c]) });
      w.loopCharacterAnimation();
    }
  }

  function flashcards() {
    ctx.actions.innerHTML = `<button class="btn btn-ghost btn-sm" type="button">${icon('arrow-left', { size: 18 })}<span>Danh sách bộ thủ</span></button>`;
    ctx.actions.onclick = list;
    const deck = shuffle(items);
    let i = 0, flipped = false, result = { again: 0, hard: 0, good: 0 };
    const show = () => {
      const r = deck[i];
      root.innerHTML = `<div class="fc-wrap">
        <div class="nav-row" style="margin:0 0 8px"><span class="muted">Thẻ ${i + 1}/${deck.length}</span><span class="muted">${result.good} nhớ · ${result.hard} phân vân · ${result.again} chưa nhớ</span></div>
        <div class="fc-progress"><i style="width:${(i / deck.length) * 100}%"></i></div>
        <div class="flashcard" id="rf" tabindex="0" role="button"><div class="fc-inner">
          <div class="fc-face"><div class="big">${esc(r.display)}</div><div class="hint">Bộ gì? Nghĩa là gì? Bấm để lật</div></div>
          <div class="fc-face fc-back"><div class="big" style="font-size:56px">${esc(r.display)}</div><div class="pinyin" style="font-size:20px">${esc(r.pinyin)} · Bộ ${esc(r.han_viet)}</div><div style="font-weight:700">${esc(r.meaning_vi)}</div>${r.mnemonic ? `<div class="hint">${esc(r.mnemonic)}</div>` : ''}</div>
        </div></div>
        <div class="rate-row" id="rr" hidden><button class="btn btn-again" data-r="again" type="button">Chưa nhớ</button><button class="btn btn-hard" data-r="hard" type="button">Còn phân vân</button><button class="btn btn-good" data-r="good" type="button">Đã nhớ</button></div>
        <div class="nav-row"><button class="btn btn-ghost" id="rp" type="button"${i ? '' : ' disabled'}>${icon('arrow-left', { size: 18 })}<span>Trước</span></button><button class="btn btn-ghost" id="rn" type="button"><span>Bỏ qua</span>${icon('arrow-right', { size: 18 })}</button></div></div>`;
      const flip = () => { flipped = !flipped; $('#rf', root).classList.toggle('flipped', flipped); $('#rr', root).hidden = !flipped; };
      $('#rf', root).onclick = flip;
      $('#rp', root).onclick = () => { i--; flipped = false; show(); };
      $('#rn', root).onclick = next;
      $('#rr', root).onclick = async (e) => { const b = e.target.closest('[data-r]'); if (!b) return; result[b.dataset.r]++; await P.rateRadical(ctx.level, r.id, b.dataset.r); next(); };
      keyHandler && document.removeEventListener('keydown', keyHandler);
      keyHandler = (e) => { if (e.key === ' ') { e.preventDefault(); flip(); } else if (flipped && '123'.includes(e.key)) $(`#rr [data-r="${['again', 'hard', 'good'][e.key - 1]}"]`, root)?.click(); };
      document.addEventListener('keydown', keyHandler);
    };
    const next = async () => {
      flipped = false; i++;
      if (i < deck.length) return show();
      await P.addHistory('flashcard', { level: ctx.level, mode: 'radical', total: deck.length, ...result });
      await P.log(`Flashcard bộ thủ: ${result.good}/${deck.length} đã nhớ`, ctx.level, 'radicals');
      root.innerHTML = `<div class="fc-wrap"><div class="card" style="text-align:center"><div class="result-mascot">${baozi('celebrate', { size: 110, cls: 'bz-play' })}</div><h2>Xong ${deck.length} thẻ bộ thủ!</h2><p class="muted">${result.good} đã nhớ · ${result.hard} phân vân · ${result.again} chưa nhớ</p><button class="btn btn-primary" type="button">Về danh sách</button></div></div>`;
      root.querySelector('button').onclick = list;
    };
    show();
  }

  async function quiz() {
    ctx.actions.innerHTML = '';
    const bank = await getBank(ctx);
    root.innerHTML = `<div class="card" style="max-width:620px">
      <p style="margin:0 0 8px;font-weight:800">Dạng bài</p>${segButtons('rk', [['mix', 'Trộn'], ['r_meaning', 'Nhận diện bộ thủ'], ['r_in_char', 'Ghép bộ thủ với chữ']], 'mix')}
      <div class="btn-row" style="margin-top:16px"><button class="btn btn-primary" id="rq" type="button">Bắt đầu 15 câu</button><button class="btn btn-ghost" id="rb" type="button">${icon('arrow-left', { size: 18 })}<span>Danh sách</span></button></div></div>`;
    let kind = 'mix';
    onSeg(root, 'rk', v => { kind = v; });
    $('#rb', root).onclick = list;
    $('#rq', root).onclick = () => {
      const pool = bank.filter(t => t.skill === 'radical' && (kind === 'mix' || t.kind === kind));
      runPractice(root, shuffle(pool).slice(0, 15), { level: ctx.level, title: 'Bài tập bộ thủ', source: 'radicals', onExit: list });
    };
  }

  list();
  return () => { if (keyHandler) document.removeEventListener('keydown', keyHandler); };
}

/** Trình bày phần giải thích bộ thủ (đã tách thành khối khi build dữ liệu). */
function renderBlocks(blocks) {
  const hz = (t) => esc(t).replace(/([\u2e80-\u2fdf\u3400-\u9fff]+)/g, '<span class="hanzi">$1</span>');
  return blocks.map(b => {
    switch (b.t) {
      case 'h': return `<h4>${hz(b.text)}</h4>`;
      case 'p': return `<p>${hz(b.text)}</p>`;
      case 'ul': return `<ul>${b.items.map(i => `<li>${hz(i)}</li>`).join('')}</ul>`;
      case 'kv': return `<p class="rad-kv"><b>${hz(b.k)}:</b> ${hz(b.v)}</p>`;
      case 'note': return `<p class="rad-note">${icon('arrow-right', { size: 16 })}<span>${hz(b.text)}</span></p>`;
      case 'tip': return `<p class="rad-tip">${icon('sparkles', { size: 18 })}<span><b>Mẹo nhớ:</b> ${hz(b.text)}</span></p>`;
      case 'ex': return `<div class="rad-ex">${b.items.map(e => `<div class="rad-ex-item"><span class="hanzi zh">${esc(e.zh)}</span>${e.py ? `<span class="pinyin">${esc(e.py)}</span>` : ''}<span class="vi">${hz(e.vi)}</span></div>`).join('')}</div>`;
      case 'char': return `<div class="rad-char"><span class="hanzi zh">${esc(b.zh)}</span><div><div class="pinyin">${esc(b.py)}</div>${b.parts ? `<div class="hanzi parts">${esc(b.parts)}</div>` : ''}<div>${hz(b.vi)}</div>${b.ex ? `<div class="muted"><span class="hanzi">${esc(b.ex.zh)}</span> ${esc(b.ex.py)} - ${esc(b.ex.vi)}</div>` : ''}</div></div>`;
      default: return '';
    }
  }).join('');
}

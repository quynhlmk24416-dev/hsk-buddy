// Phân hệ Phát âm: thanh mẫu, vận mẫu, thanh điệu, quy tắc biến điệu, âm dễ nhầm, luyện nghe.
import { esc } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { speak } from '../core/audio.js';
import { getBank } from '../core/bank.js';
import { runPractice } from '../core/practice.js';
import { $, segButtons, onSeg, shuffle, sample } from '../core/util.js';

// Âm tiết minh hoạ (dạng viết pinyin, khoá trong audio-syllables của gói âm thanh)
// Cách đọc chuẩn khi dạy thanh mẫu (呼读音): b p m f + o (bo, po, mo, fo - nghe gần "bua"),
// d t n l / g k h + e (de, te... - nghe gần "tưa"), j q x + i, zh ch sh r / z c s + -i.
const INI_EX = { b: 'bo', p: 'po', m: 'mo', f: 'fo', d: 'de', t: 'te', n: 'ne', l: 'le', g: 'ge', k: 'ke', h: 'he', j: 'ji', q: 'qi', x: 'xi', zh: 'zhi', ch: 'chi', sh: 'shi', r: 'ri', z: 'zi', c: 'ci', s: 'si' };
const FIN_EX = { a: 'a', o: 'o', e: 'e', i: 'yi', u: 'wu', 'ü': 'yu', '-i[ɿ]': 'zi', '-i[ʅ]': 'zhi', er: 'er', ai: 'ai', ei: 'ei', ao: 'ao', ou: 'ou', ia: 'ya', ie: 'ye', iao: 'yao', 'iou(iu)': 'you', ua: 'wa', uo: 'wo', uai: 'wai', 'uei(ui)': 'wei', 'üe': 'yue',
  an: 'an', en: 'en', ang: 'ang', eng: 'deng', ong: 'dong', ian: 'yan', in: 'yin', iang: 'yang', ing: 'ying', iong: 'yong', uan: 'wan', 'uen(un)': 'wen', uang: 'wang', ueng: 'weng', 'üan': 'yuan', 'ün': 'yun' };
const MARK = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', v: 'ǖǘǚǜ' };
const KINDS_OF_FINALS = { don: 'Vận mẫu đơn', kep: 'Vận mẫu kép', mui: 'Vận mẫu mũi' };

/** "ma",1 → "mā" */
function mark(syl, t) {
  const s = syl.replace('ü', 'v');
  const v = ['a', 'e', 'o'].find(x => s.includes(x)) || [...s].reverse().find(x => 'iuv'.includes(x));
  return (v ? s.replace(v, MARK[v][t - 1]) : s).replace('v', 'ü');
}

export async function render(root, ctx) {
  const pron = await ctx.load('pronunciation');
  const avail = new Set(pron.syllables_available || []);
  let tab = ctx.params.get('tab') || 'initials';

  const keyOf = (syl, t) => `${syl.replace('ü', 'v')}${t}`;
  const playSyl = (syl, t = 1) => {
    const k = keyOf(syl, t);
    if (!avail.has(k)) return;
    speak({ syllable: k });
  };
  const sylBtn = (label, syl, t = 1, small = '') => avail.has(keyOf(syl, t))
    ? `<button type="button" class="py-btn" data-syl="${syl}" data-t="${t}">${esc(label)}${small ? `<small>${esc(small)}</small>` : ''}</button>`
    : `<span class="py-btn" style="opacity:.55;cursor:default" title="Chưa có bản ghi">${esc(label)}${small ? `<small>${esc(small)}</small>` : ''}</span>`;

  const TABS = [['initials', 'Thanh mẫu'], ['finals', 'Vận mẫu'], ['tones', 'Thanh điệu'], ['rules', 'Quy tắc'], ['pairs', 'Âm dễ nhầm'], ['drill', 'Luyện nghe']];
  root.innerHTML = `${segButtons('tab', TABS, tab)}<div id="pr-body" style="margin-top:18px"></div>
    <p class="note-box" style="margin-top:20px">${icon('audio-lines', { size: 16 })} ${esc(pron.tts_note)}</p>`;
  onSeg(root, 'tab', (v) => { tab = v; draw(); });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-syl]');
    if (b) playSyl(b.dataset.syl, Number(b.dataset.t));
  });

  async function draw() {
    const body = $('#pr-body', root);
    if (tab === 'initials') {
      const groups = {};
      for (const i of pron.initials) (groups[i.group] ??= []).push(i.symbol);
      body.innerHTML = `<p class="muted" style="margin:0 0 14px">21 thanh mẫu (phụ âm đầu). Khi đọc riêng, mỗi thanh mẫu được ghép với một vận mẫu theo cách dạy chuẩn: b p m f đọc kèm <b>o</b> (bō pō mō fō, nghe gần như "bua"), d t n l và g k h đọc kèm <b>e</b> (dē tē…, nghe gần như "tưa"), j q x đọc kèm <b>i</b>, zh ch sh r và z c s đọc kèm <b>-i</b>. Bấm để nghe.</p>
        <div style="display:grid;gap:16px">${Object.entries(groups).map(([g, list]) => `<div class="card"><b>Âm ${esc(g)}</b>
          <div class="py-table" style="margin-top:10px">${list.map(s => sylBtn(s, INI_EX[s], s === 'r' ? 4 : 1, mark(INI_EX[s], s === 'r' ? 4 : 1))).join('')}</div></div>`).join('')}</div>`;
    } else if (tab === 'finals') {
      body.innerHTML = `<p class="muted" style="margin:0 0 14px">38 vận mẫu. Khi đứng đầu âm tiết, i → y, u → w, ü → yu (ví dụ ia → ya, uo → wo, üe → yue).</p>
        <div style="display:grid;gap:16px">${Object.entries(KINDS_OF_FINALS).map(([k, name]) => `<div class="card"><b>${name}</b>
          <div class="py-table" style="margin-top:10px">${pron.finals[k].map(f => FIN_EX[f] ? sylBtn(f, FIN_EX[f], 1, mark(FIN_EX[f], 1)) : `<span class="py-btn">${esc(f)}</span>`).join('')}</div></div>`).join('')}</div>`;
    } else if (tab === 'tones') {
      body.innerHTML = `
        <div class="tone-row">${pron.tones.filter(t => t.tone).map(t => `<div class="card" style="text-align:center"><div style="font-size:36px;font-weight:800">${mark('ma', t.tone)}</div>
          <div class="muted" style="font-size:14px">${esc(t.vi)}</div><div class="muted" style="font-size:13px">Độ cao ${t.contour}</div>
          <div class="btn-row" style="justify-content:center;margin-top:8px">${['ma', 'ba', 'yi'].map(s => sylBtn(mark(s, t.tone), s, t.tone)).join('')}</div></div>`).join('')}</div>
        <div class="card" style="margin-top:16px"><b>Thanh nhẹ</b><p class="muted" style="margin:6px 0 0">${esc(pron.tones.find(t => t.tone === 0)?.vi || '')}. Ví dụ: māma, bàba, xièxie, nǐmen. Thanh nhẹ không có bản ghi âm tiết lẻ; hãy nghe trong từ ở phân hệ Từ vựng.</p></div>
        <div class="card" style="margin-top:16px"><b>Nghe so sánh 4 thanh</b><div class="py-table" style="margin-top:10px">${['ma', 'ba', 'da', 'shi', 'yi', 'wu'].map(s => [1, 2, 3, 4].map(t => sylBtn(mark(s, t), s, t)).join('')).join('<span style="width:100%"></span>')}</div></div>`;
    } else if (tab === 'rules') {
      body.innerHTML = `<div style="display:grid;gap:12px">${pron.rules.map(r => `<div class="card"><b>${esc(r.name)}</b><p style="margin:6px 0">${esc(r.rule)}</p>
        <div class="chips">${r.examples.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div></div>`).join('')}</div>`;
    } else if (tab === 'pairs') {
      body.innerHTML = `<p class="muted" style="margin:0 0 14px">Những cặp âm người Việt hay nhầm. Bấm lần lượt để nghe so sánh.</p>
        <div class="grid grid-3">${pron.confusable_pairs.map(([a, b]) => {
          const ex = (x) => INI_EX[x] || FIN_EX[x] || x;
          return `<div class="card" style="text-align:center"><b style="font-size:20px">${esc(a)} - ${esc(b)}</b><div class="btn-row" style="justify-content:center;margin-top:10px">${sylBtn(mark(ex(a), 1), ex(a), 1)}${sylBtn(mark(ex(b), 1), ex(b), 1)}</div></div>`;
        }).join('')}</div>`;
    } else if (tab === 'drill') {
      const bank = await getBank(ctx);
      body.innerHTML = `<div class="card" style="max-width:620px">
        <p style="margin:0 0 8px;font-weight:800">Chọn dạng luyện nghe</p>
        <div class="btn-row">
          <button class="btn btn-primary" data-d="p_tone" type="button">Nhận diện thanh điệu</button>
          <button class="btn btn-secondary" data-d="p_initial" type="button">Nhận diện thanh mẫu</button>
          <button class="btn btn-secondary" data-d="pair" type="button">Phân biệt cặp âm</button>
          <button class="btn btn-secondary" data-d="v_listen" type="button">Nghe chọn từ</button></div>
        <p class="muted" style="font-size:13.5px;margin:12px 0 0">Mỗi lượt 10 câu. Cần kết nối mạng để phát bản ghi giọng người.</p></div>`;
      body.querySelector('.btn-row').onclick = (e) => {
        const d = e.target.closest('[data-d]')?.dataset.d; if (!d) return;
        const pool = d === 'pair' ? pairDrill() : bank.filter(t => t.kind === d);
        runPractice(body, shuffle(pool).slice(0, 10), { level: ctx.level, title: 'Luyện nghe', source: 'pronunciation', onExit: draw });
      };
    }
  }

  function pairDrill() {
    const out = [];
    for (const [a, b] of pron.confusable_pairs) {
      const ex = (x) => INI_EX[x] || FIN_EX[x] || x;
      for (const t of [1, 2, 3, 4]) {
        const sa = ex(a), sb = ex(b);
        if (!avail.has(keyOf(sa, t)) || !avail.has(keyOf(sb, t))) continue;
        const target = Math.random() < 0.5 ? sa : sb;
        out.push({ id: `pair:${a}:${b}:${t}`, skill: 'pronunciation', kind: 'p_initial', lesson: null, difficulty: 3, origin: 'generated', review: 'source', make: () => ({
          prompt: `Nghe và chọn âm đúng (${a} hay ${b}?)`, listen: { syllable: keyOf(target, t) },
          options: shuffle([{ value: sa, label: mark(sa, t) }, { value: sb, label: mark(sb, t) }]), answer: target, twoCol: true,
          explanation: `Âm vừa nghe là ${mark(target, t)}.` }) });
      }
    }
    return sample(out, 10);
  }

  draw();
}

// Ngân hàng câu hỏi.
// 1) Câu hỏi TỰ SINH từ dữ liệu (từ vựng, bộ thủ, phát âm, câu ví dụ) - origin: 'generated'.
// 2) Câu hỏi BIÊN SOẠN trong data/hskN/exercises.json (ngữ pháp, đọc hiểu) - origin: 'curated'.
// Mỗi mẫu câu hỏi có id cố định → đề không lặp câu; khi không đủ câu sẽ báo rõ (xem exams.js).
import { shuffle, sample, toneOf, uniq } from './util.js';

export const SKILLS = {
  vocabulary: 'Từ vựng', grammar: 'Ngữ pháp', radical: 'Bộ thủ', pronunciation: 'Phát âm', sentence: 'Luyện câu', reading: 'Đọc hiểu', dialogue: 'Giao tiếp',
};
export const KINDS = {
  v_meaning: 'Chọn nghĩa của từ', v_hanzi: 'Chọn chữ Hán theo nghĩa', v_pinyin: 'Chọn pinyin đúng', v_listen: 'Nghe và chọn từ', v_hanviet: 'Chọn âm Hán Việt',
  p_tone: 'Nhận diện thanh điệu', p_initial: 'Nhận diện thanh mẫu',
  r_meaning: 'Nghĩa của bộ thủ', r_in_char: 'Bộ thủ trong chữ',
  s_reorder: 'Sắp xếp thành câu', s_zh_vi: 'Dịch Trung → Việt', s_vi_zh: 'Dịch Việt → Trung', s_fill: 'Điền từ còn thiếu',
  g_curated: 'Ngữ pháp', rd_curated: 'Đọc hiểu',
  dl_reply: 'Chọn câu đáp phù hợp', dl_listen: 'Nghe và chọn câu đúng', dl_meaning: 'Hiểu câu giao tiếp',
};

const opt = (value, label = value, hanzi = false) => ({ value, label, hanzi });
const PUNCT = /[。，？！、：；“”\u2014\s]/g;
const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's'];
const CONFUSE = { b: ['p', 'm', 'f'], p: ['b', 'm', 'f'], d: ['t', 'n', 'l'], t: ['d', 'n', 'l'], n: ['l', 'd', 't'], l: ['n', 'd', 'r'], g: ['k', 'h', 'j'], k: ['g', 'h', 'q'], h: ['g', 'k', 'f'],
  j: ['q', 'x', 'zh'], q: ['j', 'x', 'ch'], x: ['j', 'q', 'sh'], zh: ['z', 'ch', 'j'], ch: ['c', 'zh', 'q'], sh: ['s', 'x', 'r'], r: ['l', 'sh', 'zh'], z: ['zh', 'c', 'j'], c: ['ch', 'z', 'q'], s: ['sh', 'x', 'z'], m: ['n', 'b', 'f'], f: ['h', 'p', 'b'] };
const stripTone = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
const initialOf = (py) => { const s = stripTone(py.toLowerCase()); return INITIALS.find(i => s.startsWith(i)) || ''; };

/** Dựng toàn bộ mẫu câu hỏi cho một cấp độ. Trả về [{ id, skill, kind, lesson, difficulty, origin, review, make() }] */
export function buildBank({ vocab, radicals, exercises, dialogues }) {
  const V = vocab.items.filter(v => !v.proper_noun);
  const bank = [];
  const lessonOf = (it) => Math.min(...it.lessons);
  const others = (it, n, key) => sample(V.filter(x => x.id !== it.id && x[key] !== it[key] && x.hanzi !== it.hanzi), n);

  for (const it of V) {
    const les = lessonOf(it);
    const base = { lesson: les, lessons: it.lessons, origin: 'generated', review: 'source', refs: { vocab: it.id }, pic: it.pic };
    bank.push({ ...base, id: `v_meaning:${it.id}`, skill: 'vocabulary', kind: 'v_meaning', difficulty: 1, make: () => ({
      prompt: 'Từ này có nghĩa là gì?', big: it.hanzi, audio: it,
      options: shuffle([opt(it.meaning_vi), ...others(it, 3, 'meaning_vi').map(x => opt(x.meaning_vi))]), answer: it.meaning_vi,
      explanation: `${it.hanzi} (${it.pinyin}) - ${it.meaning_vi}.` }) });
    bank.push({ ...base, id: `v_hanzi:${it.id}`, skill: 'vocabulary', kind: 'v_hanzi', difficulty: 2, make: () => ({
      prompt: `Chữ Hán nào có nghĩa “${it.meaning_vi}”?`,
      options: shuffle([opt(it.hanzi, it.hanzi, true), ...others(it, 3, 'hanzi').map(x => opt(x.hanzi, x.hanzi, true))]), answer: it.hanzi,
      explanation: `${it.meaning_vi}: ${it.hanzi} (${it.pinyin}).` }) });
    bank.push({ ...base, id: `v_pinyin:${it.id}`, skill: 'vocabulary', kind: 'v_pinyin', difficulty: 2, make: () => {
      const wrong = uniq(others(it, 6, 'pinyin').filter(x => [...x.hanzi].length === [...it.hanzi].length).map(x => x.pinyin)).slice(0, 3);
      while (wrong.length < 3) { const x = others(it, 1, 'pinyin')[0]; if (!wrong.includes(x.pinyin)) wrong.push(x.pinyin); }
      return { prompt: 'Chọn pinyin đúng của từ:', big: it.hanzi, options: shuffle([opt(it.pinyin), ...wrong.map(w => opt(w))]), answer: it.pinyin,
        explanation: `${it.hanzi} đọc là ${it.pinyin} (${it.meaning_vi}).` };
    } });
    bank.push({ ...base, id: `v_listen:${it.id}`, skill: 'vocabulary', kind: 'v_listen', difficulty: 2, make: () => ({
      prompt: 'Nghe và chọn từ đúng', listen: it, audio: it,
      options: shuffle([opt(it.hanzi, it.hanzi, true), ...others(it, 3, 'hanzi').map(x => opt(x.hanzi, x.hanzi, true))]), answer: it.hanzi,
      explanation: `Bạn vừa nghe: ${it.hanzi} (${it.pinyin}) - ${it.meaning_vi}.` }) });
    bank.push({ ...base, id: `v_hanviet:${it.id}`, skill: 'vocabulary', kind: 'v_hanviet', difficulty: 2, review: 'draft', make: () => ({
      prompt: 'Âm Hán Việt của từ này là gì?', big: it.hanzi,
      options: shuffle([opt(it.han_viet), ...others(it, 3, 'han_viet').map(x => opt(x.han_viet))]), answer: it.han_viet,
      explanation: `${it.hanzi} - Hán Việt: ${it.han_viet} (${it.meaning_vi}).` }) });

    // Phát âm: chỉ dùng từ một âm tiết có thanh 1-4
    const syl = it.pinyin.split('/').pop();
    if ([...it.hanzi].length === 1 && !/\s/.test(syl) && toneOf(syl)) {
      const t = toneOf(syl);
      bank.push({ ...base, id: `p_tone:${it.id}`, skill: 'pronunciation', kind: 'p_tone', difficulty: 2, make: () => ({
        prompt: 'Nghe và chọn thanh điệu đúng', listen: it, audio: it, sub: `Âm tiết: ${stripTone(syl)}`,
        options: [1, 2, 3, 4].map(n => opt(String(n), `Thanh ${n}`)), answer: String(t), twoCol: true,
        explanation: `${it.hanzi} đọc là ${syl}, thanh ${t}.` }) });
      const ini = initialOf(syl);
      if (ini && CONFUSE[ini]) {
        bank.push({ ...base, id: `p_initial:${it.id}`, skill: 'pronunciation', kind: 'p_initial', difficulty: 3, make: () => {
          const rest = stripTone(syl).slice(ini.length);
          const choices = shuffle([ini, ...CONFUSE[ini]]).map(i => opt(i, i + rest));
          return { prompt: 'Nghe và chọn âm tiết đúng (chú ý thanh mẫu)', listen: it, audio: it, options: choices, answer: ini, twoCol: true,
            explanation: `${it.hanzi} đọc là ${syl}, thanh mẫu “${ini}”.` };
        } });
      }
    }
  }

  // Bộ thủ
  const R = radicals.items;
  for (const r of R) {
    const base = { lesson: null, origin: 'generated', review: 'source', refs: { radical: r.id } };
    bank.push({ ...base, id: `r_meaning:${r.id}`, skill: 'radical', kind: 'r_meaning', difficulty: 1, make: () => ({
      prompt: 'Bộ thủ này có nghĩa là gì?', big: r.display,
      options: shuffle([opt(r.meaning_vi), ...sample(R.filter(x => x.id !== r.id), 3).map(x => opt(x.meaning_vi))]), answer: r.meaning_vi,
      explanation: `${r.display} - bộ ${r.han_viet} (${r.pinyin}): ${r.meaning_vi}.` }) });
    for (const ex of (r.hsk1_examples || []).filter(e => e.char !== r.radical && !r.variants.includes(e.char)).slice(0, 4)) {
      bank.push({ ...base, id: `r_in_char:${r.id}:${ex.char}`, skill: 'radical', kind: 'r_in_char', difficulty: 2, make: () => ({
        prompt: 'Chữ này có bộ thủ nào?', big: ex.char, sub: `Trong từ: ${ex.word}`,
        options: shuffle([opt(r.id, `${r.display} · ${r.han_viet}`), ...sample(R.filter(x => x.id !== r.id && !(x.hsk1_examples || []).some(e => e.char === ex.char)), 3).map(x => opt(x.id, `${x.display} · ${x.han_viet}`))]),
        answer: r.id, explanation: `${ex.char} có bộ ${r.display} (${r.han_viet})${ex.position ? `, nằm ở ${ex.position}` : ''}.` }) });
    }
  }

  // Câu (từ câu ví dụ ngữ pháp - bản nháp)
  const S = exercises.sentences || [];
  const vocabSet = new Map(V.map(v => [v.hanzi, v]));
  for (const s of S) {
    const base = { lesson: s.lesson, origin: 'curated', review: s.review?.status || 'draft', refs: { grammar: s.grammar_id } };
    if (s.tokens.length >= 3) {
      bank.push({ ...base, id: `s_reorder:${s.id}`, skill: 'sentence', kind: 's_reorder', difficulty: s.tokens.length > 5 ? 3 : 2, make: () => ({
        prompt: 'Sắp xếp các từ thành câu đúng', sub: `Nghĩa: ${s.vi}`, tokens: shuffleNotSame(s.tokens), answer: s.zh.replace(PUNCT, ''), full: s.zh,
        explanation: `${s.zh} - ${s.pinyin}` }) });
    }
    const peers = S.filter(x => x.id !== s.id);
    bank.push({ ...base, id: `s_zh_vi:${s.id}`, skill: 'sentence', kind: 's_zh_vi', difficulty: 2, make: () => ({
      prompt: 'Chọn nghĩa tiếng Việt đúng', bigText: s.zh, sub: s.pinyin, audio: s.zh,
      options: shuffle([opt(s.vi), ...sample(peers, 3).map(x => opt(x.vi))]), answer: s.vi, explanation: `${s.zh} = ${s.vi}` }) });
    bank.push({ ...base, id: `s_vi_zh:${s.id}`, skill: 'sentence', kind: 's_vi_zh', difficulty: 2, make: () => ({
      prompt: `Câu tiếng Trung nào có nghĩa: “${s.vi}”?`,
      options: shuffle([opt(s.zh, s.zh, true), ...sample(peers, 3).map(x => opt(x.zh, x.zh, true))]), answer: s.zh, explanation: `${s.vi} → ${s.zh} (${s.pinyin})` }) });
    const cand = s.tokens.filter(t => vocabSet.has(t) && t.length <= 3);
    if (cand.length) {
      bank.push({ ...base, id: `s_fill:${s.id}`, skill: 'sentence', kind: 's_fill', difficulty: 2, make: () => {
        const w = sample(cand, 1)[0];
        const it = vocabSet.get(w);
        const dist = sample(V.filter(x => x.hanzi !== w && x.pos.some(p => it.pos.includes(p)) && !s.zh.includes(x.hanzi)), 3);
        return { prompt: 'Chọn từ điền vào chỗ trống', bigText: s.zh.replace(w, '＿＿'), sub: `Nghĩa: ${s.vi}`,
          options: shuffle([opt(w, w, true), ...dist.map(x => opt(x.hanzi, x.hanzi, true))]), answer: w, explanation: `${s.zh} (${s.pinyin})` };
      } });
    }
  }

  // Câu hỏi biên soạn: ngữ pháp, đọc hiểu
  const passages = new Map((exercises.reading || []).map(r => [r.id, r]));
  for (const q of exercises.items || []) {
    const isR = q.skill === 'reading';
    const p = passages.get(q.passage_id);
    bank.push({ id: q.id, skill: q.skill, kind: isR ? 'rd_curated' : q.skill === 'sentence' ? 's_fill' : 'g_curated', lesson: q.lesson, difficulty: q.difficulty || 2, origin: q.origin || 'curated',
      review: q.review?.status || 'draft', refs: { grammar: q.grammar_id, passage: q.passage_id }, make: () => ({
        prompt: isR ? q.prompt : (q.type === 'fill' ? 'Chọn từ điền vào chỗ trống' : q.prompt),
        bigText: q.type === 'fill' ? q.prompt : null, passage: p, sub: isR ? q.prompt_pinyin : null,
        options: shuffle(q.options.map(o => opt(o, o, /[一-鿿]/.test(o)))), answer: q.answer, explanation: q.explanation }) });
  }
  bank.push(...dialogueTemplates(dialogues));
  return bank;
}

function shuffleNotSame(tokens) {
  for (let k = 0; k < 6; k++) { const s = shuffle(tokens); if (s.join('') !== tokens.join('')) return s; }
  return [...tokens].reverse();
}

/** Kiểm tra câu trả lời. */
export function check(q, value) {
  if (q.tokens) return String(value || '').replace(PUNCT, '') === q.answer;
  return String(value) === String(q.answer);
}

/** Lọc ngân hàng. f: { skills:[], lessons:[], difficulty:'' | '1'|'2'|'3', includeDraft: bool } */
export function filterBank(bank, f = {}) {
  return bank.filter(t =>
    (!f.skills?.length || f.skills.includes(t.skill)) &&
    (!f.kinds?.length || f.kinds.includes(t.kind)) &&
    (!f.lessons?.length || t.lesson == null || (t.lessons || [t.lesson]).some(l => f.lessons.includes(l))) &&
    (!f.difficulty || String(t.difficulty) === String(f.difficulty)) &&
    (f.includeDraft !== false || t.review !== 'draft'));
}

/** Câu hỏi từ hội thoại giáo trình (chỉ dùng câu có thật trong sách). */
export function dialogueTemplates(dialogues) {
  const out = [];
  if (!dialogues) return out;
  const all = dialogues.items.flatMap(d => d.lines.map((l, i) => ({ ...l, d, i })));
  const audioOf = (l) => ({ dialogue: `${l.voice}:${l.say || l.zh}`, hanzi: l.say || l.zh });
  const near = (l, n, pool = all) => sample(pool.filter(x => x.zh !== l.zh && Math.abs(x.zh.length - l.zh.length) <= 8), n);
  for (const d of dialogues.items) {
    const base = { lesson: d.lesson, lessons: [d.lesson], origin: 'generated', review: 'source', skill: 'dialogue', refs: { dialogue: d.id } };
    d.lines.forEach((l, i) => {
      const next = d.lines[i + 1];
      const L = { ...l, d, i };
      if (next && next.speaker !== l.speaker && /[？?]$/.test(l.zh)) {
        out.push({ ...base, id: `dl_reply:${d.id}:${i}`, kind: 'dl_reply', difficulty: 2, make: () => ({
          prompt: `Chọn câu đáp phù hợp (${d.title_vi})`, bigText: l.zh, sub: l.pinyin, audio: audioOf(l),
          options: shuffle([opt(next.zh, next.zh, true), ...near(next, 3).map(x => opt(x.zh, x.zh, true))]), answer: next.zh,
          explanation: `${l.zh} - ${l.vi} → ${next.zh} (${next.vi})` }) });
      }
      if (l.zh.length >= 4) {
        out.push({ ...base, id: `dl_listen:${d.id}:${i}`, kind: 'dl_listen', difficulty: 2, make: () => ({
          prompt: 'Nghe và chọn câu đúng', listen: audioOf(l), audio: audioOf(l),
          options: shuffle([opt(l.zh, l.zh, true), ...near(L, 3, all.filter(x => x.d.lesson <= d.lesson + 1)).map(x => opt(x.zh, x.zh, true))]), answer: l.zh,
          explanation: `${l.zh} - ${l.pinyin} - ${l.vi}` }) });
        out.push({ ...base, id: `dl_meaning:${d.id}:${i}`, kind: 'dl_meaning', difficulty: 1, make: () => ({
          prompt: 'Câu này có nghĩa là gì?', bigText: l.zh, sub: l.pinyin, audio: audioOf(l),
          options: shuffle([opt(l.vi), ...sample(all.filter(x => x.vi !== l.vi), 3).map(x => opt(x.vi))]), answer: l.vi,
          explanation: `${l.zh} - ${l.vi}` }) });
      }
    });
  }
  return out;
}

export function instantiate(t) { return { ...t, ...t.make() }; }

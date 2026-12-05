// Phát âm cho HSK Buddy.
// Âm thanh nằm sẵn trong repo, gộp thành 3 file "sprite" cho mỗi cấp độ (data/hsk1/audio-*.mp3):
//  - audio-words.mp3: mỗi mục từ một đoạn. Từ đơn âm tiết dùng bản ghi giọng người (audio-cmn, CC BY-SA);
//    từ còn lại đọc bằng giọng Matcha TTS theo đúng pinyin giáo trình, đã kiểm tra lại bằng nhận dạng giọng nói.
//  - audio-sentences.mp3: câu ví dụ, câu bài tập.
//  - audio-syllables.mp3: âm tiết cho bảng phát âm (bản ghi giọng người audio-cmn).
//  - audio-dlg-NN.mp3: câu hội thoại của bài NN (giọng nam/trẻ em được đổi cao độ nhẹ từ cùng giọng đọc).
// Vị trí từng đoạn nằm trong audio-index.json. Chỉ phát MỘT âm tại một thời điểm: âm mới luôn dừng âm cũ.
// Nếu không có đoạn phù hợp → giọng đọc của trình duyệt (Web Speech API) là phương án cuối.
import { loadData, getManifest, ROOT } from './data.js';

let ctx = null;          // AudioContext dùng chung
let source = null;       // đoạn đang phát
let token = 0;           // tăng mỗi lần phát/dừng để huỷ các lần phát cũ còn đang tải
const buffers = new Map(); // url → Promise<AudioBuffer>

function audioCtx() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    // Giải mã ở 22,05 kHz (bằng tần số gốc của gói âm thanh) để tiết kiệm bộ nhớ trên điện thoại.
    try { ctx = new C({ sampleRate: 22050 }); } catch { ctx = new C(); }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

async function indexOf(level) {
  try { return await loadData(level, 'audio-index'); } catch { return null; }
}

async function buffer(level, file) {
  const m = await getManifest();
  const lv = m.levels.find(l => l.level === Number(level));
  const url = new URL(lv.path + file, ROOT);
  url.searchParams.set('v', m.data_version);
  const key = url.href;
  if (buffers.has(key)) { const b = buffers.get(key); buffers.delete(key); buffers.set(key, b); } // dùng gần nhất lên cuối
  else {
    // Chỉ giữ tối đa 4 file đã giải mã để không tốn bộ nhớ trên điện thoại
    while (buffers.size >= 4) buffers.delete(buffers.keys().next().value);
    const p = fetch(url).then(r => { if (!r.ok) throw new Error('audio ' + r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => audioCtx().decodeAudioData(ab, res, rej)));
    buffers.set(key, p);
    p.catch(() => buffers.delete(key));
  }
  return buffers.get(key);
}

/** Phát lần lượt các đoạn [[file, start, dur], ...] của một cấp độ. */
async function playClips(level, clips, my) {
  const ac = audioCtx();
  if (!ac || !clips.length) return false;
  const bufs = await Promise.all(clips.map(c => buffer(level, c[0])));
  if (my !== token) return true; // đã có lệnh phát khác → bỏ qua lặng lẽ
  let t = ac.currentTime + 0.02;
  let last = null;
  clips.forEach((c, i) => {
    const s = ac.createBufferSource();
    s.buffer = bufs[i];
    s.connect(ac.destination);
    // Lề nhỏ hai đầu (khoảng lặng giữa các đoạn là 0,4 giây) để không bao giờ mất phụ âm đầu hay đuôi âm.
    s.start(t, Math.max(0, c[1] - 0.03), c[2] + 0.08);
    t += c[2] + 0.33;
    (source ||= []).push(s);
    last = s;
  });
  ended = new Promise(res => { last.onended = res; });
  return true;
}
let ended = Promise.resolve();

/** Chờ âm đang phát kết thúc (dùng khi phát lần lượt cả bài hội thoại). */
export function whenDone() { return ended; }

/**
 * Phát lần lượt nhiều câu. onStep(i) được gọi trước mỗi câu; trả về false nếu bị dừng giữa chừng.
 * items: [{ dialogue: 'f:你好！', hanzi: '你好！' }, ...]
 */
export async function speakAll(items, onStep, { pause = 450 } = {}) {
  stop();
  const my = token;
  for (let i = 0; i < items.length; i++) {
    if (my !== token) return false;
    onStep?.(i);
    await speak(items[i], { keepToken: true });
    if (token !== my) return false;
    await whenDone();
    await new Promise(r => setTimeout(r, pause));
    if (token !== my) return false;
  }
  onStep?.(-1);
  return true;
}

function levelOf(item) {
  const m = /^hsk(\d)-/.exec(item?.id || '');
  return m ? Number(m[1]) : 1;
}

/** Nguồn âm của một mục từ: 'human' | 'tts' | null. */
export async function sourceOf(item) {
  const idx = await indexOf(levelOf(item));
  return idx?.sources?.[item.id] || null;
}

const SPLIT = /(?<=[。？！?!])/;

/**
 * Phát âm một mục từ (có id) hoặc một chuỗi chữ Hán (câu).
 * Trả về 'recording' (giọng người hoặc giọng đọc đã kiểm tra trong gói) | 'tts' (giọng trình duyệt) | 'none'.
 */
export async function speak(itemOrText, { rate = 0.85, level, keepToken = false } = {}) {
  if (keepToken) { if (source) { for (const s of source) { try { s.stop(); } catch { /* */ } } source = null; } } else stop();
  const my = token;
  const item = typeof itemOrText === 'string' ? { hanzi: itemOrText } : (itemOrText || {});
  const lvl = level || levelOf(item);
  const idx = await indexOf(lvl);
  if (my !== token) return 'recording';
  if (idx) {
    let clips = null;
    if (item.dialogue) {
      const c = idx.dialogues?.clips?.[item.dialogue];
      if (c) clips = [[idx.dialogues.files?.[c[2]] || idx.dialogues.file, c[0], c[1]]];
    }
    if (clips) { /* đã có đoạn hội thoại */ } else if (item.syllable) {
      const c = idx.syllables?.clips?.[item.syllable];
      clips = c ? [[idx.syllables.file, c[0], c[1]]] : null;
      if (!clips) return 'none';
    } else if (item.id && idx.words?.clips?.[item.id]) {
      const c = idx.words.clips[item.id];
      clips = [[idx.words.file, c[0], c[1]]];
    } else {
      const text = (item.hanzi || '').trim();
      const S = idx.sentences?.clips || {};
      const W = idx.words?.clips || {};
      if (S[text]) clips = [[idx.sentences.file, ...S[text]]];
      else if (text) {
        // Đoạn văn: ghép các câu đã có. Từ đơn lẻ (chuỗi) → tìm theo chữ Hán.
        const parts = text.split(SPLIT).map(s => s.trim()).filter(Boolean);
        if (parts.length > 1 && parts.every(p => S[p])) clips = parts.map(p => [idx.sentences.file, ...S[p]]);
        else {
          const id = idx.by_hanzi?.[text];
          if (id && W[id]) clips = [[idx.words.file, ...W[id]]];
        }
      }
    }
    if (clips) {
      try { await playClips(lvl, clips, my); return 'recording'; } catch (e) { console.warn('audio', e); }
    }
  }
  if (my !== token) return 'recording';
  return (await tts(item.hanzi, rate)) ? 'tts' : 'none';
}

export function stop() {
  token++;
  ended = Promise.resolve();
  if (source) { for (const s of source) { try { s.stop(); } catch { /* đã dừng */ } } source = null; }
  try { window.speechSynthesis?.cancel(); } catch { /* bỏ qua */ }
}

// ---------- Giọng đọc trình duyệt (phương án cuối) ----------
let voicePromise = null;
const PREFER = [/xiaoxiao/i, /yunxi/i, /xiaoyi/i, /natural/i, /google.*(普通话|mandarin|chinese)/i, /tingting|ting-ting/i, /huihui/i, /yaoyao/i];

function loadVoices() {
  if (voicePromise) return voicePromise;
  voicePromise = new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve([]);
    const pick = () => resolve(synth.getVoices());
    const v = synth.getVoices();
    if (v.length) return resolve(v);
    synth.addEventListener('voiceschanged', pick, { once: true });
    setTimeout(pick, 1500);
  });
  return voicePromise;
}

/** Giọng tiếng Trung (đại lục) tốt nhất có trên thiết bị, hoặc null. */
export async function bestChineseVoice() {
  const voices = (await loadVoices()).filter(v => /^zh[-_](CN|Hans)/i.test(v.lang) || v.lang === 'zh');
  for (const re of PREFER) { const v = voices.find(x => re.test(x.name)); if (v) return v; }
  return voices[0] || null;
}

async function tts(text, rate) {
  const synth = window.speechSynthesis;
  if (!synth || !text) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = rate;
  const v = await bestChineseVoice();
  if (v) u.voice = v;
  ended = new Promise(res => { u.onend = res; u.onerror = res; });
  synth.speak(u);
  return true;
}

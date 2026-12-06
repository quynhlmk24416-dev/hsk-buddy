// Phát âm cho HSK Buddy.
// Âm thanh nằm sẵn trong repo (data/hsk1/audio-*.mp3), chia thành nhiều file nhỏ ~0,5 MB:
//  - audio-wNN.mp3: từ vựng (ưu tiên bản ghi giọng người audio-cmn, CC BY-SA; còn lại giọng Matcha TTS đã kiểm tra).
//  - audio-sNN.mp3: câu ví dụ, câu bài tập.   - audio-yNN.mp3: âm tiết cho bảng phát âm.
//  - audio-dlg-NN.mp3: câu hội thoại của bài NN.
// Vị trí từng đoạn nằm trong audio-index.json: clips[key] = [bắt đầu, độ dài, mã file].
// Chỉ phát MỘT âm tại một thời điểm: âm mới luôn dừng âm cũ.
//
// Điện thoại (đặc biệt iPhone/iPad) chặn âm thanh nếu không "mở khoá" ngay trong thao tác chạm của người dùng,
// và Web Audio bị tắt tiếng khi gạt công tắc im lặng. Vì vậy:
//  1. Lần chạm đầu tiên trên trang sẽ mở khoá AudioContext và một thẻ <audio> dùng chung.
//  2. Báo cho Safari đây là âm thanh "playback" (navigator.audioSession) để không bị công tắc im lặng chặn.
//  3. Nếu Web Audio vẫn không chạy, cắt đúng đoạn cần nghe thành file WAV nhỏ và phát bằng thẻ <audio>.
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
    ctx = new C(); // để trình duyệt tự chọn tần số (Safari trên iPhone có lỗi với tần số tự đặt)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

const IS_APPLE = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* trình duyệt cũ */ }

// Thẻ <audio> dùng chung, được mở khoá ở lần chạm đầu tiên (iOS chỉ cho phát âm thanh do người dùng kích hoạt).
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
let el = null;
function mediaEl() {
  if (!el) { el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); }
  return el;
}
let unlocked = false;
function unlock() {
  if (unlocked) return;
  unlocked = true;
  try {
    const ac = audioCtx();
    if (ac) {
      const b = ac.createBuffer(1, 1, ac.sampleRate);
      const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0);
      ac.resume?.().catch(() => {});
    }
    const a = mediaEl(); a.src = SILENT; a.play().catch(() => {});
  } catch { /* bỏ qua */ }
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));

/** [file, start, dur] của một đoạn trong một mục của chỉ mục âm thanh. */
function at(sec, c) { return [sec.files ? sec.files[c[2]] : sec.file, c[0], c[1]]; }

/** Ghép đoạn [start, start+dur] của AudioBuffer thành file WAV (dùng cho thẻ <audio>). */
function wavUrl(buf, start, dur) {
  const sr = buf.sampleRate, d = buf.getChannelData(0);
  const a = Math.max(0, Math.floor(start * sr)), b = Math.min(d.length, Math.ceil((start + dur) * sr));
  const n = b - a, out = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  w(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, d[a + i])); out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true); }
  return URL.createObjectURL(new Blob([out], { type: 'audio/wav' }));
}
let lastUrl = null;
function playMedia(buf, start, dur) {
  const a = mediaEl();
  if (lastUrl) URL.revokeObjectURL(lastUrl);
  lastUrl = wavUrl(buf, start, dur);
  a.src = lastUrl;
  ended = new Promise(res => { a.onended = res; a.onerror = res; a.onpause = res; });
  return a.play();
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
    while (buffers.size >= (IS_APPLE ? 3 : 6)) buffers.delete(buffers.keys().next().value);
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
  if (ac.state !== 'running') { try { await ac.resume(); } catch { /* */ } }
  if (ac.state !== 'running') {
    // Web Audio chưa được phép chạy → phát bằng thẻ <audio> (lần lượt từng đoạn)
    for (let i = 0; i < clips.length; i++) {
      if (my !== token) return true;
      await playMedia(bufs[i], Math.max(0, clips[i][1] - 0.03), clips[i][2] + 0.08);
      if (i < clips.length - 1) { await ended; await new Promise(r => setTimeout(r, 300)); }
    }
    return true;
  }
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
  unlock(); audioCtx(); // gọi ngay trong thao tác chạm, trước mọi lệnh chờ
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
      if (c) clips = [at(idx.dialogues, c)];
    }
    if (clips) { /* đã có đoạn hội thoại */ } else if (item.syllable) {
      const c = idx.syllables?.clips?.[item.syllable];
      clips = c ? [at(idx.syllables, c)] : null;
      if (!clips) return 'none';
    } else if (item.id && idx.words?.clips?.[item.id]) {
      const c = idx.words.clips[item.id];
      clips = [at(idx.words, c)];
    } else {
      const text = (item.hanzi || '').trim();
      const S = idx.sentences?.clips || {};
      const W = idx.words?.clips || {};
      if (S[text]) clips = [at(idx.sentences, S[text])];
      else if (text) {
        // Đoạn văn: ghép các câu đã có. Từ đơn lẻ (chuỗi) → tìm theo chữ Hán.
        const parts = text.split(SPLIT).map(s => s.trim()).filter(Boolean);
        if (parts.length > 1 && parts.every(p => S[p])) clips = parts.map(p => at(idx.sentences, S[p]));
        else {
          const id = idx.by_hanzi?.[text];
          if (id && W[id]) clips = [at(idx.words, W[id])];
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
  try { if (el && !el.paused) el.pause(); } catch { /* */ }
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

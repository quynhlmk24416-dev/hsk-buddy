// Phát âm cho HSK Buddy.
// 1) Ưu tiên bản ghi giọng người bản ngữ của dự án audio-cmn (CC BY-SA), tải qua CDN jsDelivr,
//    phiên bản cố định trong data/manifest.json → audio.base. Không lưu file âm thanh trong repo.
// 2) Nếu từ không có bản ghi, mất mạng hoặc CDN lỗi → dùng giọng đọc của trình duyệt (Web Speech API).
//    Giới hạn: chất lượng TTS phụ thuộc thiết bị; không phải giọng nào cũng chuẩn như người bản ngữ.
import { getManifest } from './data.js';

let current = null;

/** Phát âm một mục từ (có trường audio) hoặc một chuỗi chữ Hán. Trả về 'recording' | 'tts' | 'none'. */
export async function speak(itemOrText, { rate = 0.85 } = {}) {
  stop();
  const item = typeof itemOrText === 'string' ? { hanzi: itemOrText, audio: { source: 'tts' } } : itemOrText;
  const a = item.audio || { source: 'tts' };
  if (a.source === 'audio-cmn' && a.path) {
    try {
      const m = await getManifest();
      await playUrl(m.audio.base + a.path.split('/').map(encodeURIComponent).join('/'));
      return 'recording';
    } catch { /* rơi xuống TTS */ }
  }
  return (await tts(item.hanzi, rate)) ? 'tts' : 'none';
}

export function stop() {
  if (current) { current.pause(); current = null; }
  try { window.speechSynthesis?.cancel(); } catch { /* bỏ qua */ }
}

function playUrl(url) {
  return new Promise((resolve, reject) => {
    const el = new Audio();
    el.crossOrigin = 'anonymous'; // cho phép service worker lưu bản ghi để nghe lại khi mất mạng
    current = el;
    const timer = setTimeout(() => reject(new Error('timeout')), 6000);
    el.addEventListener('playing', () => { clearTimeout(timer); resolve(); }, { once: true });
    el.addEventListener('error', () => { clearTimeout(timer); reject(new Error('audio error')); }, { once: true });
    el.src = url;
    el.play().catch((e) => { clearTimeout(timer); reject(e); });
  });
}

// ---------- Giọng đọc trình duyệt ----------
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
  synth.speak(u);
  return true;
}

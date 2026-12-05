// Tranh minh hoạ cho hội thoại: nền bối cảnh (vẽ vector theo bảng màu thương hiệu) + đồ vật (Fluent Emoji, MIT)
// + các nhân vật bánh bao đang nói chuyện. Không dùng ảnh trong giáo trình.
import { picUrl } from './pics.js';
import { character } from './baozi.js';

const P = (g) => picUrl([...g.replace(/\ufe0f/g, '')].map(c => c.codePointAt(0).toString(16)).join('-') + '.svg');
const prop = (g, x, y, s = 70, o = 1) => `<image href="${P(g)}" x="${x}" y="${y}" width="${s}" height="${s}" opacity="${o}"/>`;

const WALL = (c1, c2) => `<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="340" fill="url(#wall)"/>`;
const FLOOR = (c, line = '#00000010') => `<rect y="262" width="800" height="78" fill="${c}"/><path d="M0 262 H800" stroke="${line}" stroke-width="3"/>`;
const WINDOW = (x, y, w = 150, h = 110, sky = '#DCEFF8') => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${sky}" stroke="#E9DCCF" stroke-width="8"/><path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="#E9DCCF" stroke-width="6"/><circle cx="${x + w * .75}" cy="${y + h * .3}" r="12" fill="#FFE6A8"/></g>`;
const CLOUD = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 20 c-12 0 -14 -16 -2 -18 c2 -12 20 -14 26 -4 c8 -8 24 -2 22 10 c10 2 9 12 -2 12z" fill="#fff" opacity=".9"/>`;
const TREE = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-6" y="30" width="12" height="44" rx="4" fill="#B08463"/><circle cx="0" cy="18" r="34" fill="#A9D8BE"/><circle cx="-20" cy="34" r="22" fill="#97CDB0"/><circle cx="22" cy="32" r="22" fill="#97CDB0"/></g>`;
const LANTERN = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 -40 V-8" stroke="#A92B2B" stroke-width="2"/><ellipse cx="0" cy="12" rx="18" ry="20" fill="#E25B4E"/><rect x="-9" y="-10" width="18" height="5" rx="2" fill="#A92B2B"/><rect x="-9" y="29" width="18" height="5" rx="2" fill="#A92B2B"/><path d="M0 34 v12" stroke="#F2B544" stroke-width="3"/></g>`;
const SHELF = (x, y, w = 260) => `<g><rect x="${x}" y="${y}" width="${w}" height="12" rx="4" fill="#D9B48C"/><rect x="${x}" y="${y + 80}" width="${w}" height="12" rx="4" fill="#D9B48C"/></g>`;
const TABLE = (x, y, w = 220) => `<g><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="22" fill="#E8C9A6" stroke="#CFA67C" stroke-width="4"/><rect x="${x - 8}" y="${y + 18}" width="16" height="50" fill="#CFA67C"/></g>`;

const BG = {
  classroom: () => WALL('#F2F8F4', '#E5F1EB') + `<rect x="230" y="38" width="340" height="150" rx="14" fill="#3F6B58" stroke="#C9A27A" stroke-width="10"/><text x="400" y="128" font-family="'Noto Sans SC',sans-serif" font-size="54" fill="#F5F1E6" text-anchor="middle" opacity=".92">汉语课</text><circle cx="680" cy="80" r="30" fill="#fff" stroke="#C9A27A" stroke-width="6"/><path d="M680 80 V62 M680 80 L694 88" stroke="#5A3A2A" stroke-width="4" stroke-linecap="round"/>` + FLOOR('#EBD9C3') + prop('📚', 60, 190, 72) + prop('✏️', 720, 200, 50),
  office: () => WALL('#FBF7F2', '#F3ECE4') + WINDOW(70, 50, 180, 120) + `<rect x="300" y="196" width="300" height="16" rx="6" fill="#D9B48C"/>` + prop('💻', 410, 120, 84) + prop('☕', 540, 150, 48) + prop('🪴', 650, 150, 110) + FLOOR('#E9DDCF'),
  company: () => BG.office(),
  campus: () => `<rect width="800" height="340" fill="#DFF1F7"/>` + CLOUD(90, 40, 1.4) + CLOUD(560, 60, 1.1) + `<rect x="280" y="90" width="240" height="160" rx="8" fill="#F6E2D6"/><path d="M270 92 L400 40 L530 92Z" fill="#E97868"/><rect x="380" y="190" width="40" height="60" rx="6" fill="#C9A27A"/>${[300, 340, 440, 480].map(x => `<rect x="${x}" y="120" width="24" height="30" rx="4" fill="#DCEFF8"/>`).join('')}` + TREE(120, 170, 1.2) + TREE(690, 176, 1.1) + `<rect y="250" width="800" height="90" fill="#CFE8D8"/><path d="M300 340 L380 250 H420 L500 340Z" fill="#F3E6D5"/>` + prop('🌸', 30, 200, 56),
  street: () => `<rect width="800" height="340" fill="#E3F2F9"/>` + CLOUD(140, 30, 1.2) + `<g fill="#F3DCD0">${[[60, 110, 90, 150], [170, 70, 80, 190], [560, 90, 100, 170], [680, 120, 90, 140]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`).join('')}</g><g fill="#FFFFFF" opacity=".8">${[80, 110, 190, 220, 580, 620, 700, 730].map((x, i) => `<rect x="${x}" y="${i % 2 ? 150 : 130}" width="16" height="20" rx="3"/>`).join('')}</g>` + TREE(330, 180, .9) + TREE(470, 184, .8) + `<rect y="260" width="800" height="80" fill="#D7D2CC"/><path d="M0 300 H800" stroke="#fff" stroke-width="5" stroke-dasharray="30 24"/>`,
  home: () => WALL('#FFF4EC', '#FBE8DC') + WINDOW(90, 50, 160, 120) + `<path d="M80 44 h180 v10 h-180z" fill="#E97868"/><rect x="560" y="60" width="90" height="70" rx="6" fill="#fff" stroke="#E2B48E" stroke-width="6"/><circle cx="590" cy="88" r="10" fill="#F6C9C3"/><path d="M570 120 l25 -20 l20 14 l15 -10 l14 16z" fill="#A9D8BE"/>` + FLOOR('#EBD5BE') + `<rect x="300" y="196" width="200" height="60" rx="20" fill="#F2B8AE"/><rect x="290" y="176" width="220" height="40" rx="18" fill="#F6C9C3"/>` + prop('🪴', 690, 160, 100),
  dinner: () => WALL('#FFF4EC', '#FBE8DC') + LANTERN(160, 70) + LANTERN(640, 70) + FLOOR('#EBD5BE') + TABLE(400, 240, 300) + prop('🍲', 340, 196, 56) + prop('🥟', 410, 200, 50) + prop('🍚', 460, 204, 44),
  phone: () => `<rect width="400" height="340" fill="#FBE6E4"/><rect x="400" width="400" height="340" fill="#E5F1EB"/><path d="M400 0 V340" stroke="#fff" stroke-width="6" stroke-dasharray="14 12"/>` + prop('📱', 300, 40, 64, .9) + prop('📞', 440, 40, 60, .9),
  video: () => BG.phone(),
  shop: () => WALL('#FFF8EE', '#FCEBD8') + SHELF(90, 70) + SHELF(450, 70) + [120, 190, 260].map(x => prop('🥤', x, 22, 50)).join('') + [480, 550, 620].map(x => prop('☕', x, 22, 50)).join('') + [120, 200].map(x => prop('🛍️', x, 102, 50)).join('') + FLOOR('#E9DDCF'),
  market: () => `<rect width="800" height="340" fill="#FFF4E0"/><path d="M0 0 H800 V60 Q760 90 720 60 Q680 90 640 60 Q600 90 560 60 Q520 90 480 60 Q440 90 400 60 Q360 90 320 60 Q280 90 240 60 Q200 90 160 60 Q120 90 80 60 Q40 90 0 60Z" fill="#E97868"/>` + `<rect x="60" y="150" width="680" height="30" rx="8" fill="#C9A27A"/>` + ['🍎', '🍇', '🍊', '🍌', '🍎', '🍇'].map((g, i) => prop(g, 80 + i * 110, 92, 64)).join('') + FLOOR('#E7D8C4'),
  mall: () => WALL('#FFF6F6', '#F9E4E4') + `<path d="M80 60 H330 M560 60 H740" stroke="#B08463" stroke-width="6"/>` + ['👗', '👕', '👗', '👕'].map((g, i) => prop(g, 90 + i * 60, 66, 60)).join('') + ['👕', '👗', '👕'].map((g, i) => prop(g, 570 + i * 56, 66, 56)).join('') + prop('🛍️', 360, 170, 60) + FLOOR('#EEE2DA'),
  hospital: () => WALL('#F3F8FC', '#E6F0F7') + `<rect x="330" y="40" width="140" height="90" rx="14" fill="#fff" stroke="#D7E6F1" stroke-width="6"/><path d="M400 62 V108 M377 85 H423" stroke="#E25B4E" stroke-width="16" stroke-linecap="round"/>` + prop('💊', 100, 120, 60) + prop('🩺', 640, 110, 70) + FLOOR('#DDE7EE'),
  restaurant: () => WALL('#FFF1E6', '#FBE2D2') + LANTERN(120, 70) + LANTERN(400, 60) + LANTERN(680, 70) + FLOOR('#E9CDB2') + TABLE(400, 244, 240) + prop('🥟', 350, 200, 52) + prop('🍵', 420, 204, 46),
  cafe: () => WALL('#FBF4EC', '#F3E5D5') + `<rect x="300" y="40" width="200" height="120" rx="12" fill="#5A3A2A"/><text x="400" y="88" font-family="'Noto Sans SC',sans-serif" font-size="30" fill="#FFE9C8" text-anchor="middle">早饭</text><g stroke="#FFE9C8" stroke-width="3" stroke-linecap="round"><path d="M330 110 H470 M330 130 H440"/></g>` + FLOOR('#E5D3BE') + TABLE(400, 246, 220) + prop('🥛', 350, 200, 46) + prop('🍞', 400, 204, 46) + prop('🥚', 444, 208, 40),
  train: () => WALL('#EEF4F8', '#E2ECF2') + [60, 300, 540].map(x => `<rect x="${x}" y="50" width="200" height="120" rx="20" fill="#CDE8F2" stroke="#C6D3DC" stroke-width="10"/><path d="M${x} 150 q50 -40 100 -10 q50 30 100 -20 V160 H${x}z" fill="#A9D8BE"/>`).join('') + FLOOR('#C9D3DA'),
  airport: () => `<rect width="800" height="340" fill="#E6F3FA"/><rect x="40" y="30" width="720" height="200" rx="16" fill="#D3ECF8" stroke="#C6D3DC" stroke-width="10"/><path d="M40 130 H760 M280 30 V230 M520 30 V230" stroke="#C6D3DC" stroke-width="6"/>` + prop('✈️', 560, 60, 110) + CLOUD(120, 70, 1.2) + prop('🧳', 80, 190, 64) + FLOOR('#DCE3E8'),
};

/** Ảnh nền nhỏ (thumbnail) hoặc tranh đầy đủ có nhân vật. */
export function scene(setting, speakers = [], { active = null, compact = false } = {}) {
  const bg = (BG[setting] || BG.home)();
  const n = Math.min(speakers.length, 4);
  const size = compact ? 104 : 150;
  const xs = n === 1 ? [50] : n === 2 ? [26, 74] : n === 3 ? [20, 50, 80] : [14, 38, 62, 86];
  const chars = speakers.slice(0, 4).map((s, i) => `<div class="sc-char${active === s ? ' is-active' : ''}" data-speaker="${s}" style="left:${xs[i]}%">${character(s, { size, mood: active === s ? 'talk' : 'listen' })}</div>`).join('');
  return `<div class="scene${compact ? ' is-compact' : ''}" data-setting="${setting}" data-n="${n}"><svg class="sc-bg" viewBox="0 0 800 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bg}</svg>${chars}</div>`;
}

/** Đổi người đang nói trong tranh (không vẽ lại cả tranh). */
export function setActive(el, speaker) {
  el.querySelectorAll('.sc-char').forEach(c => {
    const on = c.dataset.speaker === speaker;
    if (on === c.classList.contains('is-active')) return;
    c.classList.toggle('is-active', on);
    c.innerHTML = character(c.dataset.speaker, { size: c.querySelector('svg')?.getAttribute('width') || 150, mood: on ? 'talk' : 'listen' });
  });
}

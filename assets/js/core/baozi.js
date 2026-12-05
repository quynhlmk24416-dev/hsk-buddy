// Mascot Baozi dạng vector (SVG) và các nhân vật cùng phong cách cho phần hội thoại.
// Dựng lại theo bảng nhận diện HSK Buddy: thân bánh bao trắng kem, viền nâu, má hồng, nón lá, sách đỏ.
// Chuyển động chỉ chạy khi rê chuột hoặc khi thêm lớp "bz-play" (ví dụ lúc trả lời đúng), không lặp liên tục.

const C = {
  line: '#5A3A2A', body: '#FFFDF8', shade: '#F4E6D8', cheek: '#F6A5A0', mouth: '#D9534F', tongue: '#F08C84',
  hat: '#F6D9A8', hatDark: '#E7B676', hatLine: '#DDA463', red: '#C93636', redDark: '#A92B2B', gold: '#F2B544',
  blue: '#5B9BD5', pink: '#F9DEDC', mint: '#E5F1EB',
};
const SW = 5; // độ dày viền

let uid = 0;

/** Thân bánh bao (có nếp gấp phía trên khi không đội nón). */
function bodyShape(id, tint) {
  return `
    <defs>
      <radialGradient id="g${id}" cx="45%" cy="35%" r="75%"><stop offset="0" stop-color="${tint || C.body}"/><stop offset=".78" stop-color="${tint || C.body}"/><stop offset="1" stop-color="${C.shade}"/></radialGradient>
      <clipPath id="c${id}"><path d="${BODY}"/></clipPath>
    </defs>
    <ellipse cx="100" cy="191" rx="62" ry="6" fill="#5A3A2A" opacity=".08"/>
    <path d="${BODY}" fill="url(#g${id})" stroke="${C.line}" stroke-width="${SW}" stroke-linejoin="round"/>`;
}
const BODY = 'M24 146 C16 106 48 64 100 62 C152 64 184 106 176 146 C172 175 142 188 100 188 C58 188 28 175 24 146 Z';
const PLEATS = `<g fill="none" stroke="${C.line}" stroke-width="3.2" stroke-linecap="round" opacity=".85">
  <path d="M100 70 q-2 9 -8 14"/><path d="M100 70 q3 9 9 13"/><path d="M86 74 q-2 7 -9 10"/><path d="M114 74 q3 7 10 9"/></g>`;

/** Nón lá. */
function hat(id) {
  const tips = [40, 66, 100, 134, 160];
  return `
    <g class="bz-hat">
      <defs><linearGradient id="h${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE8C6"/><stop offset="1" stop-color="${C.hat}"/></linearGradient></defs>
      <path d="M34 100 Q100 122 166 100 Q100 112 34 100 Z" fill="${C.hatDark}"/>
      <path d="M100 26 L14 98 Q100 122 186 98 Z" fill="url(#h${id})" stroke="${C.line}" stroke-width="${SW}" stroke-linejoin="round"/>
      <g stroke="${C.hatLine}" stroke-width="2.2" stroke-linecap="round" opacity=".8">${tips.map(x => `<path d="M100 32 L${x} ${x === 100 ? 114 : 106 + (x > 60 && x < 140 ? 4 : 0)}"/>`).join('')}</g>
      <path d="M24 101 Q100 124 176 101" fill="none" stroke="${C.hatLine}" stroke-width="2.4" opacity=".6"/>
    </g>`;
}

const cheeks = (y = 146, o = .75) => `<g class="bz-cheek" fill="${C.cheek}" opacity="${o}"><ellipse cx="62" cy="${y}" rx="12" ry="7.5"/><ellipse cx="138" cy="${y}" rx="12" ry="7.5"/></g>`;

// ---------- Mắt ----------
const EYES = {
  dot: (y = 132) => `<g class="bz-eyes"><ellipse cx="78" cy="${y}" rx="5.6" ry="7" fill="${C.line}"/><ellipse cx="122" cy="${y}" rx="5.6" ry="7" fill="${C.line}"/><circle cx="80" cy="${y - 2.5}" r="1.8" fill="#fff"/><circle cx="124" cy="${y - 2.5}" r="1.8" fill="#fff"/></g>`,
  smile: (y = 133) => `<g class="bz-eyes" fill="none" stroke="${C.line}" stroke-width="4.2" stroke-linecap="round"><path d="M70 ${y} q8 -9 16 0"/><path d="M114 ${y} q8 -9 16 0"/></g>`,
  squeeze: (y = 132) => `<g fill="none" stroke="${C.line}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"><path d="M70 ${y - 7} l13 7 l-13 7"/><path d="M130 ${y - 7} l-13 7 l13 7"/></g>`,
  closed: (y = 134) => `<g fill="none" stroke="${C.line}" stroke-width="4" stroke-linecap="round"><path d="M70 ${y} q8 6 16 0"/><path d="M114 ${y} q8 6 16 0"/></g>`,
  heart: (y = 131) => `<g fill="${C.red}">${[78, 122].map(x => `<path d="M${x} ${y + 7} c-9 -6 -10 -13 -5 -15 c3 -1 5 1 5 3 c0 -2 2 -4 5 -3 c5 2 4 9 -5 15 z"/>`).join('')}</g>`,
  wide: (y = 131) => `<g class="bz-eyes"><circle cx="78" cy="${y}" r="7" fill="${C.line}"/><circle cx="122" cy="${y}" r="7" fill="${C.line}"/><circle cx="80.5" cy="${y - 2.5}" r="2.2" fill="#fff"/><circle cx="124.5" cy="${y - 2.5}" r="2.2" fill="#fff"/></g>`,
  wink: (y = 132) => `<g class="bz-eyes"><ellipse cx="78" cy="${y}" rx="5.6" ry="7" fill="${C.line}"/><circle cx="80" cy="${y - 2.5}" r="1.8" fill="#fff"/></g><path d="M114 ${y} q8 -8 16 0" fill="none" stroke="${C.line}" stroke-width="4.2" stroke-linecap="round"/>`,
  glasses: (y = 132) => `<g fill="none" stroke="${C.line}" stroke-width="3"><circle cx="78" cy="${y}" r="12"/><circle cx="122" cy="${y}" r="12"/><path d="M90 ${y} h20"/></g>` + `<g class="bz-eyes"><ellipse cx="78" cy="${y}" rx="4.5" ry="5.5" fill="${C.line}"/><ellipse cx="122" cy="${y}" rx="4.5" ry="5.5" fill="${C.line}"/></g>`,
};
const BROWS = {
  think: `<g fill="none" stroke="${C.line}" stroke-width="3.4" stroke-linecap="round"><path d="M68 117 q9 -6 18 -2"/><path d="M114 113 q9 -2 18 4"/></g>`,
  try: `<g fill="none" stroke="${C.line}" stroke-width="3.6" stroke-linecap="round"><path d="M68 115 l18 6"/><path d="M132 115 l-18 6"/></g>`,
  worry: `<g fill="none" stroke="${C.line}" stroke-width="3.2" stroke-linecap="round"><path d="M70 119 q8 -6 16 -4"/><path d="M130 119 q-8 -6 -16 -4"/></g>`,
};

// ---------- Miệng ----------
const MOUTH = {
  smile: `<path d="M90 146 q10 10 20 0" fill="none" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/>`,
  open: `<path d="M88 144 q12 2 24 0 q-2 14 -12 14 q-10 0 -12 -14 z" fill="${C.mouth}" stroke="${C.line}" stroke-width="3.4" stroke-linejoin="round"/><path d="M93 153 q7 -5 14 0 q-7 4 -14 0z" fill="${C.tongue}"/>`,
  big: `<path d="M84 142 q16 3 32 0 q-3 22 -16 22 q-13 0 -16 -22 z" fill="${C.mouth}" stroke="${C.line}" stroke-width="3.6" stroke-linejoin="round"/><path d="M91 156 q9 -7 18 0 q-9 6 -18 0z" fill="${C.tongue}"/>`,
  small: `<path d="M95 148 q5 4 10 0" fill="none" stroke="${C.line}" stroke-width="3.6" stroke-linecap="round"/>`,
  flat: `<path d="M94 149 h12" stroke="${C.line}" stroke-width="3.6" stroke-linecap="round"/>`,
  o: `<ellipse cx="100" cy="150" rx="5" ry="6" fill="${C.mouth}" stroke="${C.line}" stroke-width="3"/>`,
  wavy: `<path d="M90 150 q3 -4 6 0 t6 0 t6 0" fill="none" stroke="${C.line}" stroke-width="3.4" stroke-linecap="round"/>`,
  sleepy: `<path d="M95 148 q5 -5 10 0 q-5 5 -10 0z" fill="${C.mouth}" stroke="${C.line}" stroke-width="2.6"/><path d="M106 151 q3 6 0 10 q-4 -2 -2 -6" fill="#9CC9EC" stroke="#5B9BD5" stroke-width="1.4"/>`,
  grin: `<path d="M86 144 q14 4 28 0 q-4 13 -14 13 q-10 0 -14 -13z" fill="#fff" stroke="${C.line}" stroke-width="3.4" stroke-linejoin="round"/><path d="M88 147 h24" stroke="${C.line}" stroke-width="1.6"/>`,
};

// ---------- Tay ----------
const hand = (x, y, r = 13, cls = '') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" fill="${C.body}" stroke="${C.line}" stroke-width="${SW - .5}"/>`;
const ARMS = {
  rest: hand(30, 158) + hand(170, 158),
  wave: hand(34, 156) + `<g class="bz-wave" style="transform-origin:160px 150px">${hand(182, 126, 13)}<path d="M192 112 l6 -6 M197 124 l3 -1" stroke="${C.gold}" stroke-width="3.4" stroke-linecap="round"/></g>`,
  up: `<g class="bz-arms-up">${hand(24, 108)}${hand(176, 108)}</g>`,
  chin: hand(34, 156) + hand(110, 166, 12),
  cheeks: hand(56, 160, 14) + hand(144, 160, 14),
  front: hand(78, 170, 13) + hand(122, 170, 13),
  fist: hand(34, 156) + hand(160, 132, 13) + `<path d="M150 124 q4 -3 8 0 M150 131 q4 -3 8 0" stroke="${C.line}" stroke-width="2" fill="none"/>`,
};

// ---------- Đạo cụ ----------
const BOOK = `<g class="bz-book"><path d="M52 140 L100 150 L148 140 L148 182 L100 192 L52 182 Z" fill="${C.red}" stroke="${C.line}" stroke-width="4" stroke-linejoin="round"/><path d="M100 150 V192" stroke="${C.redDark}" stroke-width="3.4"/><path d="M60 148 L94 155 L94 184 L60 177 Z" fill="none" stroke="#F2B544" stroke-width="1.8" opacity=".9"/><path d="M68 166 q8 -8 16 0 q-8 5 -16 0z" fill="none" stroke="#F2B544" stroke-width="1.8"/><text x="124" y="176" font-family="'Noto Sans SC',sans-serif" font-size="17" font-weight="700" fill="#F7D774" text-anchor="middle">中文</text></g>` + hand(50, 160, 13) + hand(150, 160, 13);
const PEN = `<g class="bz-pen"><path d="M150 172 L186 118" stroke="${C.line}" stroke-width="8" stroke-linecap="round"/><path d="M150 172 L186 118" stroke="${C.red}" stroke-width="4.5" stroke-linecap="round"/><path d="M186 118 l5 -8" stroke="${C.line}" stroke-width="3.4" stroke-linecap="round"/></g>` + hand(156, 164, 12);
const POMPOM = (x, y) => `<g><circle cx="${x}" cy="${y}" r="15" fill="${C.red}"/><g stroke="#E95C4F" stroke-width="3" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = a * Math.PI / 180; return `<path d="M${x} ${y} l${(17 * Math.cos(r)).toFixed(1)} ${(17 * Math.sin(r)).toFixed(1)}"/>`; }).join('')}</g></g>`;
const HEADPHONES = `<g><path d="M30 128 Q30 70 100 66 Q170 70 170 128" fill="none" stroke="${C.line}" stroke-width="7" stroke-linecap="round"/><path d="M30 128 Q30 70 100 66 Q170 70 170 128" fill="none" stroke="${C.red}" stroke-width="3.5" stroke-linecap="round"/><rect x="18" y="118" width="20" height="30" rx="9" fill="${C.red}" stroke="${C.line}" stroke-width="3.6"/><rect x="162" y="118" width="20" height="30" rx="9" fill="${C.red}" stroke="${C.line}" stroke-width="3.6"/></g>`;
const HEART = (x, y, s = 1, fill = C.red) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8 c-10 -7 -12 -15 -6 -17 c3 -1 6 1 6 4 c0 -3 3 -5 6 -4 c6 2 4 10 -6 17z" fill="${fill}"/>`;
const SPARK = (x, y, s = 1, c = C.gold) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 L2.5 -2.5 L10 0 L2.5 2.5 L0 10 L-2.5 2.5 L-10 0 L-2.5 -2.5Z" fill="${c}"/>`;
const BURST = `<g stroke="${C.gold}" stroke-width="4" stroke-linecap="round"><path d="M22 40 l10 12"/><path d="M12 62 l13 4"/><path d="M40 24 l3 13"/><path d="M178 40 l-10 12"/><path d="M188 62 l-13 4"/><path d="M160 24 l-3 13"/></g>`;
const QMARK = `<text x="168" y="44" font-family="Nunito,sans-serif" font-size="40" font-weight="800" fill="${C.blue}">?</text>`;
const ZZ = `<g font-family="Nunito,sans-serif" font-weight="800" fill="${C.blue}"><text x="160" y="40" font-size="26">Z</text><text x="178" y="22" font-size="18">z</text></g>`;
const SCRIBBLE = `<path d="M160 26 l6 10 l6 -10 l6 10 l6 -10" fill="none" stroke="#E95C4F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 34 l8 6 M22 46 l10 1" stroke="#E95C4F" stroke-width="3.4" stroke-linecap="round"/>`;
const SWEAT = `<path d="M150 112 q8 10 4 16 q-7 3 -9 -4 q0 -5 5 -12z" fill="#BFE0F5" stroke="${C.blue}" stroke-width="2"/>`;
const CONFETTI = `<g>${[[24, 30, C.red], [44, 14, C.gold], [160, 18, C.blue], [180, 40, C.red], [14, 64, '#6FB08B'], [188, 70, C.gold], [70, 8, '#6FB08B'], [134, 6, C.red]].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="8" height="5" rx="1.5" fill="${c}" transform="rotate(${(i * 37) % 90 - 45} ${x} ${y})"/>`).join('')}</g>`;
const BUBBLE = (txt) => `<g transform="translate(14 -6) scale(.92)"><path d="M120 10 h66 a10 10 0 0 1 10 10 v26 a10 10 0 0 1 -10 10 h-40 l-12 12 l2 -12 h-16 a10 10 0 0 1 -10 -10 v-26 a10 10 0 0 1 10 -10z" fill="#fff" stroke="${C.line}" stroke-width="3"/><text x="153" y="40" font-family="'Noto Sans SC',sans-serif" font-size="20" font-weight="700" fill="${C.red}" text-anchor="middle">${txt}</text></g>`;

/** Các biểu cảm/tư thế có sẵn của Baozi. */
export const POSES = {
  happy: { label: 'Vui vẻ', eyes: 'smile', mouth: 'open', arms: 'rest', extra: SPARK(30, 56, .9) + SPARK(172, 60, .7) },
  wave: { label: 'Chào bạn', eyes: 'smile', mouth: 'open', arms: 'wave' },
  read: { label: 'Đọc sách', eyes: 'smile', mouth: 'open', arms: 'none', front: BOOK },
  write: { label: 'Học tập', eyes: 'dot', mouth: 'smile', arms: 'none', front: hand(34, 156) + PEN },
  think: { label: 'Suy nghĩ', eyes: 'dot', brows: 'think', mouth: 'small', arms: 'chin', extra: QMARK },
  try: { label: 'Cố gắng', eyes: 'dot', brows: 'try', mouth: 'grin', arms: 'fist', extra: SWEAT },
  excited: { label: 'Phấn khích', eyes: 'squeeze', mouth: 'big', arms: 'cheeks', extra: BURST },
  love: { label: 'Yêu thích', eyes: 'heart', mouth: 'open', arms: 'front', extra: HEART(160, 40, 1.4) + HEART(40, 50, 1) + HEART(176, 78, .8, '#E97868') },
  confused: { label: 'Bối rối', eyes: 'wide', brows: 'worry', mouth: 'wavy', arms: 'front', blush: true, extra: SCRIBBLE },
  celebrate: { label: 'Mừng rỡ', eyes: 'squeeze', mouth: 'big', arms: 'up', extra: CONFETTI + SPARK(100, 6, .8) },
  sleepy: { label: 'Buồn ngủ', eyes: 'closed', mouth: 'sleepy', arms: 'front', extra: ZZ },
  listen: { label: 'Lắng nghe', eyes: 'closed', mouth: 'smile', arms: 'rest', over: HEADPHONES, extra: `<g fill="${C.red}" font-family="Nunito" font-size="22" font-weight="800"><text x="8" y="70">♪</text><text x="176" y="62">♫</text></g>` },
  speak: { label: 'Giao tiếp', eyes: 'wink', mouth: 'open', arms: 'wave', extra: BUBBLE('你好！') },
  cheer: { label: 'Khích lệ', eyes: 'squeeze', mouth: 'open', arms: 'none', front: POMPOM(26, 128) + POMPOM(174, 128), extra: SPARK(100, 12, .8) + SPARK(30, 70, .6) + SPARK(170, 66, .6) },
};

/**
 * SVG của Baozi. baozi('happy', { size: 120, title: 'Baozi vui vẻ', cls: 'bz-hover' })
 * Lớp gợi ý: 'bz-hover' (chuyển động nhẹ khi rê chuột), 'bz-play' (chạy một lần).
 */
export function baozi(pose = 'happy', { size = 120, title, cls = '', hat: withHat = true } = {}) {
  const p = POSES[pose] || POSES.happy;
  const id = 'bz' + (++uid);
  const eyeY = withHat ? 132 : 126;
  const parts = [
    bodyShape(id),
    withHat ? '' : PLEATS,
    p.arms && p.arms !== 'none' ? ARMS[p.arms] : '',
    `<g class="bz-face">${cheeks(eyeY + 14)}${p.blush ? `<g stroke="#E97868" stroke-width="2" opacity=".8"><path d="M56 142 l-4 6 M62 142 l-4 6 M68 142 l-4 6 M132 142 l-4 6 M138 142 l-4 6 M144 142 l-4 6"/></g>` : ''}${(EYES[p.eyes] || EYES.dot)(eyeY)}${p.brows ? BROWS[p.brows] : ''}${MOUTH[p.mouth] || MOUTH.smile}</g>`,
    p.front || '',
    withHat ? hat(id) : '',
    p.over || '',
    p.extra || '',
  ];
  return `<svg class="bz bz-${pose} ${cls}" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${title || 'Baozi ' + p.label.toLowerCase()}" xmlns="http://www.w3.org/2000/svg"><g class="bz-all">${parts.join('')}</g></svg>`;
}

// ---------- Nhân vật hội thoại (cùng thân bánh bao, khác kiểu tóc/phụ kiện; nón lá dành riêng cho Baozi) ----------
const HAIR = {
  short: (c) => `<path d="M30 118 C28 84 58 66 100 66 C142 66 172 84 170 118 C160 100 140 92 118 96 C126 88 116 82 108 90 C96 84 76 86 66 96 C52 98 38 106 30 118Z" fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`,
  side: (c) => `<path d="M29 120 C26 84 58 66 100 66 C144 66 174 86 171 122 C160 104 150 98 140 96 C120 96 92 106 64 104 C48 106 36 112 29 120Z" fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`,
  spiky: (c) => `<path d="M30 118 C28 92 44 76 62 70 L66 58 L80 68 L92 54 L102 68 L116 54 L124 70 L140 60 L140 74 C160 82 172 98 170 118 C158 104 138 98 100 100 C66 98 42 104 30 118Z" fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`,
  long: (c) => `<path d="M24 160 C14 110 40 64 100 64 C160 64 186 110 176 160 C170 150 166 130 162 116 C150 100 124 92 100 98 C76 92 50 100 38 116 C34 130 30 150 24 160Z" fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`,
  bob: (c) => `<path d="M24 140 C16 98 44 64 100 64 C156 64 184 98 176 140 C168 136 164 124 164 112 C150 104 130 100 116 104 C110 96 92 94 84 104 C64 100 46 104 36 112 C36 124 32 136 24 140Z" fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`,
  topknot: (c) => `<circle cx="100" cy="56" r="16" fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}"/>` + HAIR_BASE(c),
  pigtails: (c) => `<g fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}"><ellipse cx="26" cy="104" rx="14" ry="20" transform="rotate(-20 26 104)"/><ellipse cx="174" cy="104" rx="14" ry="20" transform="rotate(20 174 104)"/></g><g fill="${C.red}"><circle cx="36" cy="92" r="6"/><circle cx="164" cy="92" r="6"/></g>` + HAIR_BASE(c),
};
function HAIR_BASE(c) { return `<path d="M30 118 C28 84 58 66 100 66 C142 66 172 84 170 118 C158 104 140 98 120 100 C110 92 90 92 80 100 C60 98 42 104 30 118Z" fill="${c}" stroke="${C.line}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`; }

const ACC = {
  glasses: '',
  antenna: `<g><path d="M100 70 V44" stroke="${C.line}" stroke-width="4"/><circle cx="100" cy="40" r="8" fill="${C.red}" stroke="${C.line}" stroke-width="3"/></g>`,
  bow: `<g transform="translate(140 74)"><path d="M0 0 l-14 -10 v20z M0 0 l14 -10 v20z" fill="#F28B9B" stroke="${C.line}" stroke-width="2.6" stroke-linejoin="round"/><circle r="4.5" fill="#E5667C" stroke="${C.line}" stroke-width="2"/></g>`,
  tie: `<path d="M100 166 l-6 6 l6 12 l6 -12z" fill="${C.red}" stroke="${C.line}" stroke-width="2.4" stroke-linejoin="round"/>`,
  doctor: `<g><path d="M44 96 C52 70 148 70 156 96 C140 90 60 90 44 96Z" fill="#fff" stroke="${C.line}" stroke-width="3.6"/><path d="M100 76 v12 M94 82 h12" stroke="${C.red}" stroke-width="3.6" stroke-linecap="round"/></g>`,
  mask: `<g><path d="M70 140 h60 v14 q-30 14 -60 0z" fill="#CFE6F5" stroke="${C.line}" stroke-width="3"/><path d="M70 144 l-30 -8 M130 144 l30 -8" stroke="${C.line}" stroke-width="2"/></g>`,
  apron: `<path d="M64 150 h72 v28 q-36 8 -72 0z" fill="${C.mint}" stroke="${C.line}" stroke-width="3" stroke-linejoin="round"/>`,
  cap: `<g><path d="M40 104 C42 70 158 70 160 104 Z" fill="#7FC3A1" stroke="${C.line}" stroke-width="3.6" stroke-linejoin="round"/><path d="M150 98 q24 2 32 12 q-16 2 -34 -2z" fill="#6AAE8C" stroke="${C.line}" stroke-width="3"/></g>`,
  bowtie: `<g transform="translate(100 168)"><path d="M0 0 l-12 -7 v14z M0 0 l12 -7 v14z" fill="${C.red}" stroke="${C.line}" stroke-width="2.4" stroke-linejoin="round"/><circle r="3.5" fill="${C.redDark}"/></g>`,
  earring: `<g fill="${C.gold}" stroke="${C.line}" stroke-width="1.6"><circle cx="36" cy="150" r="4"/><circle cx="164" cy="150" r="4"/></g>`,
  mustache: `<path d="M86 142 q7 -6 14 0 q7 -6 14 0 q-7 4 -14 1 q-7 3 -14 -1z" fill="${C.line}"/>`,
};

/** Hồ sơ nhân vật: tóc, màu tóc, phụ kiện, sắc thân. */
export const CHARACTERS = {
  '王一飞': { hair: 'topknot', color: '#3B2A22', acc: ['glasses'], role: 'Cô giáo Vương Nhất Phi' },
  '小语': { hair: null, acc: ['antenna'], tint: '#EEF4FB', role: 'Trợ giảng AI Tiểu Ngữ' },
  '陈天中': { hair: 'spiky', color: '#2E2420', acc: [], role: 'Trần Thiên Trung (sinh viên)' },
  '白家月': { hair: 'long', color: '#E9C27A', acc: ['bow'], role: 'Bạch Gia Nguyệt (sinh viên người Pháp)' },
  '安妮': { hair: 'bob', color: '#7A4A30', acc: [], role: 'Annie (sinh viên)' },
  '李文': { hair: 'side', color: '#2E2420', acc: [], role: 'Lý Văn (sinh viên y)' },
  '王一雪': { hair: 'long', color: '#3B2A22', acc: ['earring'], role: 'Vương Nhất Tuyết (nhân viên văn phòng)' },
  '刘明': { hair: 'short', color: '#2E2420', acc: ['tie'], role: 'Lưu Minh (bác sĩ, chồng Nhất Tuyết)' },
  '杨同乐': { hair: 'side', color: '#4A3428', acc: ['tie'], role: 'Dương Đồng Lạc (đồng nghiệp)' },
  '刘小雪': { hair: 'pigtails', color: '#3B2A22', acc: [], role: 'Lưu Tiểu Tuyết (con gái)' },
  '刘小明': { hair: null, acc: ['cap'], role: 'Lưu Tiểu Minh (con trai)' },
  '胡医生': { hair: 'short', color: '#2E2420', acc: ['doctor', 'mask'], role: 'Bác sĩ Hồ' },
  '售货员': { hair: 'bob', color: '#5A3A2A', acc: ['apron'], role: 'Nhân viên bán hàng' },
  '服务员': { hair: 'short', color: '#3B2A22', acc: ['bowtie'], role: 'Nhân viên phục vụ' },
};

/** Nhân vật hội thoại. mood: 'talk' | 'listen' | 'happy' */
export function character(name, { size = 96, mood = 'listen', cls = '' } = {}) {
  if (name === '学生们') return group({ size, mood, cls });
  const ch = CHARACTERS[name] || { hair: 'short', color: '#3B2A22', acc: [] };
  const id = 'ch' + (++uid);
  const eyes = ch.acc.includes('glasses') ? EYES.glasses(128) : mood === 'happy' ? EYES.smile(128) : EYES.dot(128);
  const mouth = ch.acc.includes('mask') ? '' : mood === 'talk' ? MOUTH.open.replaceAll('144', '142').replaceAll('153', '151') : MOUTH.smile;
  const parts = [
    bodyShape(id, ch.tint),
    ch.hair ? '' : (ch.acc.includes('cap') ? '' : PLEATS),
    ARMS.rest,
    ch.acc.includes('apron') ? ACC.apron : '',
    `<g class="bz-face">${cheeks(142)}${eyes}${ch.acc.includes('mustache') ? ACC.mustache : ''}${mouth}${ch.acc.includes('mask') ? ACC.mask : ''}</g>`,
    ch.hair ? HAIR[ch.hair](ch.color) : '',
    ...ch.acc.filter(a => !['glasses', 'apron', 'mask', 'mustache'].includes(a)).map(a => ACC[a]),
  ];
  return `<svg class="bz bz-char ${mood === 'talk' ? 'is-talking' : ''} ${cls}" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${ch.role || name}" xmlns="http://www.w3.org/2000/svg"><g class="bz-all">${parts.join('')}</g></svg>`;
}

function group({ size, mood, cls }) {
  const inner = (spec) => {
    CHARACTERS._ = spec;
    const g = character('_', { mood }).match(/<g class="bz-all">([\s\S]*)<\/g><\/svg>$/)[1];
    delete CHARACTERS._;
    return g;
  };
  const a = inner({ hair: 'short', color: '#3B2A22', acc: [] });
  const b = inner({ hair: 'bob', color: '#7A4A30', acc: [] });
  const c = inner({ hair: 'spiky', color: '#4A3428', acc: [] });
  return `<svg class="bz bz-char bz-group ${mood === 'talk' ? 'is-talking' : ''} ${cls}" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="Các học sinh" xmlns="http://www.w3.org/2000/svg"><g class="bz-all"><g transform="translate(-6 40) scale(.62)">${b}</g><g transform="translate(82 40) scale(.62)">${c}</g><g transform="translate(36 70) scale(.66)">${a}</g></g></svg>`;
}

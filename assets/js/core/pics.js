// Hình minh hoạ (Fluent Emoji, MIT) gộp trong một file assets/images/pics.json để repo có ít file.
// Gọi loadPics() một lần khi mở trang; sau đó picUrl(tên) trả về ảnh dạng data URI.
import { img } from './ui.js';

let pics = null;
let loading = null;
const urls = new Map();

export function loadPics() {
  if (!loading) loading = fetch(img('pics.json')).then(r => (r.ok ? r.json() : {})).then(j => { pics = j; }).catch(() => { pics = {}; });
  return loading;
}

export function picUrl(name) {
  if (urls.has(name)) return urls.get(name);
  const svg = pics?.[name];
  const u = svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) : '';
  if (svg) urls.set(name, u);
  return u;
}

// Service worker của HSK Buddy: cho phép học khi mất mạng trong phạm vi dữ liệu đã tải.
// - Mã nguồn & ảnh: dùng bản đã lưu, đồng thời tải bản mới ở nền.
// - Dữ liệu (data/*.json): luôn hỏi mạng trước (để nút "Cập nhật dữ liệu" thấy bản mới), mất mạng thì dùng bản đã lưu.
// - Gói âm thanh (data/hsk*/audio-*.mp3): lưu lại để nghe khi mất mạng; đổi bản mới khi data_version đổi.
// Không lưu bất kỳ tiến độ cá nhân nào ở đây (tiến độ nằm trong IndexedDB).
const CACHE = 'hsk-buddy-v7';
const AUDIO = 'hsk-buddy-audio-v2';
const CORE = [
  './', 'index.html', 'pages/hsk1.html', 'pages/hsk2.html', 'pages/hsk3.html', 'pages/hsk4.html', 'pages/hsk5.html', 'pages/hsk6.html',
  'assets/css/main.css', 'assets/vendor/hanzi-writer.min.js',
  'assets/js/core/data.js', 'assets/js/core/storage.js', 'assets/js/core/ui.js', 'assets/js/core/icons.js', 'assets/js/core/update.js',
  'assets/js/core/modules.js', 'assets/js/core/audio.js', 'assets/js/core/util.js', 'assets/js/core/progress.js', 'assets/js/core/srs.js',
  'assets/js/core/questions.js', 'assets/js/core/baozi.js', 'assets/js/core/scene.js', 'assets/js/core/pics.js', 'assets/images/pics.json', 'assets/js/core/quiz.js', 'assets/js/core/practice.js', 'assets/js/core/bank.js',
  'assets/js/pages/home.js', 'assets/js/pages/level.js',
  'assets/js/modules/vocabulary.js', 'assets/js/modules/flashcard.js', 'assets/js/modules/writing.js', 'assets/js/modules/grammar.js',
  'assets/js/modules/radicals.js', 'assets/js/modules/pronunciation.js', 'assets/js/modules/sentences.js', 'assets/js/modules/exercises.js',
  'assets/js/modules/exams.js', 'assets/js/modules/dialogues.js', 'assets/js/modules/progress.js',
  'assets/images/favicon-32.png', 'assets/images/apple-touch-icon.png', 'assets/images/deco/cloud.svg', 'assets/images/deco/blossom.svg', 'assets/images/deco/scene.svg', 'assets/images/deco/lantern.svg',
  'assets/images/mascot/baozi-reading.png', 'assets/images/mascot/baozi-badge-96.png', 'assets/images/mascot/baozi-badge-64.png',
  'assets/images/mascot/baozi-excited.png', 'assets/images/mascot/baozi-thinking.png', 'assets/images/mascot/baozi-confused.png', 'assets/images/mascot/baozi-sleepy.png',
  'data/manifest.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![CACHE, AUDIO].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin !== location.origin) return;

  // Gói âm thanh: file lớn, nội dung chỉ đổi theo ?v=data_version → dùng bản đã lưu, chưa có thì tải và lưu.
  if (url.pathname.includes('/data/') && url.pathname.endsWith('.mp3')) {
    e.respondWith(caches.open(AUDIO).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) {
        c.put(req, res.clone());
        // Xoá bản cũ (khác ?v=) của cùng file để không phình bộ nhớ
        c.keys().then(ks => ks.forEach(k => { const u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) c.delete(k); }));
      }
      return res;
    }));
    return;
  }

  // Dữ liệu học (data/*.json): ưu tiên mạng để luôn nhận bản mới; mất mạng thì dùng bản đã lưu.
  if (url.pathname.includes('/data/')) {
    const key = url.origin + url.pathname;
    e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return res; })
      .catch(() => caches.match(key)));
    return;
  }

  // Mã nguồn, ảnh: dùng bản đã lưu ngay, đồng thời tải bản mới ở nền cho lần sau.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('Không có kết nối mạng và trang này chưa được lưu.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});

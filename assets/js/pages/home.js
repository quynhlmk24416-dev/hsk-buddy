import { getManifest } from '../core/data.js';
import { renderHeader, renderFooter, toast, esc, href, formatDate, showError, emptyState, setUpdateBusy } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { MODULES, READY } from '../core/modules.js';
import { checkForUpdate, localDataInfo } from '../core/update.js';
import * as store from '../core/storage.js';
import * as P from '../core/progress.js';
import { loadData } from '../core/data.js';
import { scene } from '../core/scene.js';
import { loadPics } from '../core/pics.js';
import { speakAll, stop } from '../core/audio.js';

const $ = (s) => document.querySelector(s);
const LEVEL_HAN = ['一级', '二级', '三级', '四级', '五级', '六级'];
const fillIcons = (root = document) => root.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon, { size: 20 }); });

function greet() {
  const h = new Date().getHours();
  $('#greeting').textContent = h < 11 ? 'Chào buổi sáng! 早上好' : h < 14 ? 'Chào buổi trưa! 中午好' : h < 18 ? 'Chào buổi chiều! 下午好' : 'Chào buổi tối! 晚上好';
}

async function init() {
  greet();
  fillIcons();
  let manifest = null;
  try { manifest = await getManifest(); } catch (err) { showError($('#levels'), err); }
  renderHeader('home', null, manifest);
  renderFooter(manifest);
  if (!manifest) return;

  renderLevels(manifest);
  renderTalk();
  renderLearn(manifest);
  await Promise.all([renderProgress(manifest), renderRecent(), renderDataPanel(manifest)]);

  if (!(await localDataInfo())) {
    try { await checkForUpdate(); renderDataPanel(manifest); } catch { /* không chặn trang */ }
  }
}

async function renderTalk() {
  const box = $('#talk-body');
  try {
    const [d] = await Promise.all([loadData(1, 'dialogues'), loadPics()]);
    const it = d.items[Math.floor(Math.random() * d.items.length)];
    const lines = it.lines.slice(0, 2);
    box.innerHTML = `
      <div class="card talk-card">
        <div class="talk-art">${scene(it.setting, it.speakers, { active: lines[0].speaker })}</div>
        <div class="talk-text">
          <span class="badge is-learning">Bài ${it.lesson} · ${esc(it.title_vi)}</span>
          ${lines.map(l => `<div class="talk-line"><span class="hanzi">${esc(l.zh)}</span><span class="pinyin">${esc(l.pinyin)}</span><span class="muted">${esc(l.vi)}</span></div>`).join('')}
          <div class="btn-row">
            <button class="btn btn-secondary btn-sm" id="talk-play" type="button">${icon('audio-lines', { size: 18 })}<span>Nghe thử</span></button>
            <a class="btn btn-primary btn-sm" href="${href('pages/hsk1.html#dialogues?id=' + it.id)}">Học hội thoại này ${icon('arrow-right', { size: 18 })}</a>
          </div>
        </div>
      </div>`;
    $('#talk-play').onclick = () => { stop(); speakAll(lines.map(l => ({ dialogue: `${l.voice}:${l.say || l.zh}`, hanzi: l.say || l.zh }))); };
  } catch { box.closest('section').hidden = true; }
}

async function renderProgress(m) {
  const lv = m.levels.find(l => l.level === 1);
  let sum = { learned: 0, total: lv?.files?.vocabulary?.count ?? 0, due: 0, review: 0 };
  try { const vocab = await loadData(1, 'vocabulary'); sum = await P.vocabSummary(1, vocab.items); } catch { /* vẫn hiện trạng thái trống */ }
  const exercises = (await P.history('exercise')).length;
  const exams = (await P.history('exam')).length;
  const days = await P.studyDays();
  const streak = P.streak(days);
  renderReview(sum);

  if (!sum.learned && !exercises && !exams && !days.length) {
    $('#progress-body').innerHTML = emptyState({
      face: 'excited',
      title: 'Bạn chưa bắt đầu học - cùng Baozi học bài đầu tiên nhé!',
      text: `HSK 1 có ${sum.total} mục từ trong 15 bài. Tiến độ sẽ hiện ở đây ngay khi bạn bắt đầu.`,
      action: `<a class="btn btn-primary btn-sm" href="${href('pages/hsk1.html#flashcard?lesson=1')}">Học flashcard bài 1 ${icon('arrow-right', { size: 18 })}</a>`,
    });
    return;
  }
  const cards = [
    { cls: '', ico: 'book-open', n: `${sum.learned}<small class="muted" style="font-size:15px;font-weight:700"> / ${sum.total}</small>`, label: 'Từ vựng đã học' },
    { cls: 'mint', ico: 'clipboard-list', n: exercises, label: 'Lượt bài tập' },
    { cls: 'butter', ico: 'graduation-cap', n: exams, label: 'Đề đã làm' },
    { cls: '', ico: 'flame', n: `${streak} <small class="muted" style="font-size:15px;font-weight:700">ngày</small>`, label: 'Chuỗi ngày học' },
  ];
  $('#progress-body').innerHTML = `<div class="progress-grid">${cards.map(c => `
    <a class="card progress-card ${c.cls}" href="${href('pages/hsk1.html#progress')}" style="color:inherit;text-decoration:none"><span class="p-ico">${icon(c.ico)}</span><div><b>${c.n}</b><span>${c.label}</span></div></a>`).join('')}</div>`;
}

function calcStreak(days) {
  const set = new Set(days);
  let n = 0; const d = new Date();
  const key = (x) => x.toISOString().slice(0, 10);
  if (!set.has(key(d))) d.setDate(d.getDate() - 1);
  while (set.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function renderReview(sum) {
  const n = (sum.due || 0) + (sum.review || 0);
  if (!n) return; // không có dữ liệu thì ẩn hẳn khu vực
  $('#review').hidden = false;
  $('#review-body').innerHTML = `
    <div class="card mascot-panel">
      <img src="${href('assets/images/mascot/baozi-thinking.png')}" alt="">
      <div style="flex:1"><b>${sum.due ? `${sum.due} thẻ đến hạn ôn hôm nay` : ''}${sum.due && sum.review ? ' · ' : ''}${sum.review ? `${sum.review} từ đánh dấu cần ôn` : ''}</b><p class="muted">Ôn đúng lúc giúp nhớ lâu hơn (lịch ôn SM-2).</p></div>
      <a class="btn btn-primary btn-sm" href="${href('pages/hsk1.html#flashcard')}">Ôn ngay</a>
    </div>`;
}

function renderLevels(m) {
  $('#levels').innerHTML = m.levels.map(lv => {
    const ready = lv.status !== 'not_available';
    const f = lv.files || {};
    const meta = ready ? `${f.vocabulary?.count ?? 0} mục từ · ${f.grammar?.count ?? 0} ngữ pháp · ${f.radicals?.count ?? 0} bộ thủ` : 'Chưa có dữ liệu';
    const badge = ready ? '<span class="badge is-learning">Đang triển khai</span>' : '<span class="badge">Sắp mở</span>';
    return `
      <a class="card level-card${ready ? ' is-active' : ' is-locked'}" data-han="${['一','二','三','四','五','六'][lv.level - 1]}" href="${href(`pages/hsk${lv.level}.html`)}">
        <div class="lv-top"><span class="level-num">HSK<strong>${lv.level}</strong></span><span class="lv-han">${LEVEL_HAN[lv.level - 1]}</span></div>
        ${badge}
        <div class="meta">${meta}</div>
      </a>`;
  }).join('');
}

function renderLearn(m) {
  const lv = m.levels.find(l => l.level === 1);
  const list = MODULES.filter(x => x.id !== 'progress' && x.id !== 'sentences');
  P.startStudyTimer();
  $('#learn-grid').innerHTML = list.map(x => {
    const ready = READY.has(x.id);
    const hasData = !x.data || (lv?.files?.[x.data]?.count ?? 1) > 0;
    const badge = ready ? '<span class="badge is-done">Mở</span>' : `<span class="badge">${hasData ? 'Sắp mở' : 'Chờ dữ liệu'}</span>`;
    return `
      <a class="card module${ready ? '' : ' is-locked'}" href="${href(`pages/hsk1.html#${x.id}`)}">
        <span class="m-ico">${icon(x.icon)}</span>
        <div class="m-body"><h3>${x.name}</h3><p>${x.desc}</p>${badge}</div>
      </a>`;
  }).join('');
}

async function renderRecent() {
  const items = await store.recentActivity(6);
  $('#recent').innerHTML = items.length
    ? `<ul class="recent">${items.map(i => `<li><span>${esc(i.label)}</span><span class="muted">${formatDate(i.at)}</span></li>`).join('')}</ul>`
    : emptyState({ face: 'sleepy', title: 'Chưa có hoạt động nào', text: 'Các phiên học, ôn tập và làm đề gần nhất sẽ xuất hiện ở đây.' });
}

async function renderDataPanel(m) {
  const local = await localDataInfo();
  $('#data-info').innerHTML = `
    <dt>Phiên bản trên máy chủ</dt><dd>${esc(m.data_version)}</dd>
    <dt>Phiên bản đang dùng</dt><dd>${local ? esc(local.version) : 'chưa ghi nhận'}</dd>
    <dt>Dữ liệu cập nhật lúc</dt><dd>${formatDate(local?.updatedAt || m.updated_at)}</dd>
    <dt>Lần kiểm tra gần nhất</dt><dd>${formatDate(local?.checkedAt)}</dd>`;
}

async function runUpdate(btn) {
  const btns = [btn, $('#btn-update'), document.querySelector('[data-update-btn]')].filter(Boolean);
  btns.forEach(b => setUpdateBusy(b, true));
  try {
    const r = await checkForUpdate();
    if (r.status === 'current') toast(`Dữ liệu đã là bản mới nhất (${r.version}).`, 'ok');
    else toast(`Đã cập nhật dữ liệu lên phiên bản ${r.version} (${r.files} file). Tiến độ học của bạn được giữ nguyên.`, 'ok');
    await renderDataPanel(await getManifest({ fresh: true }));
  } catch (err) {
    toast(`Cập nhật thất bại: ${err.message}. Kiểm tra kết nối mạng rồi thử lại.`, 'err');
  } finally {
    btns.forEach(b => setUpdateBusy(b, false));
  }
}

document.addEventListener('hsk:update', (e) => { e.preventDefault(); runUpdate(e.detail.button); });
$('#btn-update').addEventListener('click', (e) => runUpdate(e.currentTarget));

init();

// Phân hệ Tiến độ: thống kê, chủ đề/bài còn yếu, thời gian học, lịch sử, sao lưu & khôi phục.
import { esc, mascot, toast } from '../core/ui.js';
import { icon } from '../core/icons.js';
import * as P from '../core/progress.js';
import { SKILLS } from '../core/questions.js';
import { $, pct, fmtDuration, openModal } from '../core/util.js';

export async function render(root, ctx) {
  const [vocab, lessons] = await Promise.all([ctx.load('vocabulary'), ctx.load('lessons')]);
  const items = vocab.items;

  async function draw() {
    P.clearCache();
    const [sum, vs, ws, days, time, exHist, examHist, fcHist] = await Promise.all([
      P.vocabSummary(ctx.level, items), P.vocabState(ctx.level), P.writingState(ctx.level), P.studyDays(), P.studyTime(),
      P.history('exercise'), P.history('exam'), P.history('flashcard')]);
    const ex = exHist.filter(h => h.level === ctx.level), exams = examHist.filter(h => h.level === ctx.level), fc = fcHist.filter(h => h.level === ctx.level);
    const totalTime = Object.values(time).reduce((a, b) => a + b, 0);
    const todayKey = new Date().toLocaleDateString('sv-SE');
    const last7 = [...Array(7)].map((_, k) => { const d = new Date(); d.setDate(d.getDate() - (6 - k)); const key = d.toLocaleDateString('sv-SE'); return { key, label: d.toLocaleDateString('vi-VN', { weekday: 'short' }), sec: time[key] || 0 }; });
    const max7 = Math.max(60, ...last7.map(d => d.sec));

    // Điểm theo bài: từ bài tập + đề (câu có gắn bài) và tỉ lệ đúng của từ vựng
    const lessonAcc = {};
    for (const h of [...ex, ...exams]) for (const it of h.items || []) if (it.lesson) { lessonAcc[it.lesson] ??= { r: 0, t: 0 }; lessonAcc[it.lesson].t++; if (it.ok) lessonAcc[it.lesson].r++; }
    const weakLessons = Object.entries(lessonAcc).filter(([, v]) => v.t >= 3).map(([l, v]) => ({ l: Number(l), p: pct(v.r, v.t), ...v })).sort((a, b) => a.p - b.p);
    const topicAcc = {};
    for (const it of items) { const s = vs[it.id]; if (!s || !(s.right || s.wrong)) continue; topicAcc[it.topic] ??= { r: 0, w: 0 }; topicAcc[it.topic].r += s.right || 0; topicAcc[it.topic].w += s.wrong || 0; }
    const weakTopics = Object.entries(topicAcc).map(([t, v]) => ({ t, p: pct(v.r, v.r + v.w), n: v.r + v.w })).filter(x => x.n >= 3).sort((a, b) => a.p - b.p).slice(0, 5);
    const hardWords = items.filter(it => (vs[it.id]?.wrong || 0) > 0).sort((a, b) => (vs[b.id].wrong - vs[b.id].right) - (vs[a.id].wrong - vs[a.id].right)).slice(0, 12);
    const favs = items.filter(it => vs[it.id]?.fav);
    const empty = !sum.learned && !ex.length && !exams.length && !Object.keys(ws).length;

    ctx.actions.innerHTML = `<button class="btn btn-secondary btn-sm" data-act="export" type="button">Xuất tiến độ (JSON)</button>
      <label class="btn btn-secondary btn-sm" style="cursor:pointer">Nhập tiến độ<input type="file" accept="application/json,.json" data-act="import" hidden></label>`;
    root.innerHTML = `
      ${empty ? `<div class="empty" style="margin-bottom:16px"><img src="${mascot('excited')}" alt=""><div><b>Chưa có dữ liệu tiến độ</b><p>Hãy học vài thẻ flashcard hoặc làm một bài tập - số liệu sẽ xuất hiện ở đây. Không có số liệu giả.</p></div></div>` : ''}
      <div class="progress-grid">
        <div class="card progress-card"><span class="p-ico">${icon('book-open')}</span><div><b>${sum.learned}<small class="muted" style="font-size:15px"> / ${sum.total}</small></b><span>Từ đã học</span></div></div>
        <div class="card progress-card butter"><span class="p-ico">${icon('calendar-days')}</span><div><b>${sum.review + sum.due}</b><span>Cần ôn (${sum.due} đến hạn)</span></div></div>
        <div class="card progress-card mint"><span class="p-ico">${icon('flame')}</span><div><b>${P.streak(days)} <small class="muted" style="font-size:15px">ngày</small></b><span>Chuỗi ngày học · ${days.length} ngày tổng</span></div></div>
        <div class="card progress-card"><span class="p-ico">${icon('chart-no-axes-combined')}</span><div><b>${fmtDuration(time[todayKey] || 0)}</b><span>Hôm nay · tổng ${fmtDuration(totalTime)}</span></div></div>
      </div>

      <div class="grid grid-2" style="margin-top:16px">
        <div class="card"><b>Từ vựng</b>
          <div class="lesson-bars" style="margin-top:10px">
            ${[['known', 'Đã nhớ', 'mint'], ['learning', 'Đang học', ''], ['review', 'Cần ôn tập', ''], ['new', 'Chưa học', '']].map(([k, l, c]) => `<div class="row"><span>${l}</span><div class="bar ${c}"><i style="width:${pct(sum[k], sum.total)}%"></i></div><span>${sum[k]}</span></div>`).join('')}
          </div>
          <p class="muted" style="font-size:14px;margin:10px 0 0">${sum.fav} từ yêu thích · Flashcard: ${fc.length} phiên</p></div>
        <div class="card"><b>Thời gian học 7 ngày qua</b>
          <div style="display:flex;gap:8px;align-items:flex-end;height:120px;margin-top:12px">${last7.map(d => `<div style="flex:1;text-align:center"><div title="${fmtDuration(d.sec)}" style="height:${Math.max(3, (d.sec / max7) * 90)}px;background:${d.key === todayKey ? 'var(--color-brand)' : 'var(--color-brand-soft)'};border-radius:6px 6px 2px 2px"></div><div class="muted" style="font-size:12px;margin-top:4px">${d.label}</div></div>`).join('')}</div>
          <p class="muted" style="font-size:13px;margin:8px 0 0">Tính khi trang HSK Buddy đang mở và đang hiển thị.</p></div>
      </div>

      <div class="grid grid-2" style="margin-top:16px">
        <div class="card"><b>Bài / chủ đề còn yếu</b>
          ${weakLessons.length || weakTopics.length ? `
            ${weakLessons.length ? `<div class="lesson-bars" style="margin-top:10px">${weakLessons.slice(0, 6).map(x => `<div class="row"><a href="#exercises?lesson=${x.l}">Bài ${x.l}</a><div class="bar ${x.p >= 70 ? 'mint' : ''}"><i style="width:${x.p}%"></i></div><span>${x.p}% (${x.r}/${x.t})</span></div>`).join('')}</div>` : ''}
            ${weakTopics.length ? `<p style="margin:12px 0 6px;font-weight:700;font-size:14px">Theo chủ đề từ vựng</p><div class="chips">${weakTopics.map(x => `<span class="chip">${esc(x.t)} · ${x.p}%</span>`).join('')}</div>` : ''}`
            : '<p class="muted" style="font-size:14px">Cần ít nhất 3 câu đã làm cho mỗi bài để đánh giá.</p>'}</div>
        <div class="card"><b>Từ hay sai</b>
          ${hardWords.length ? `<div class="btn-row" style="margin-top:10px">${hardWords.map(it => `<a class="btn btn-secondary btn-sm" href="#vocabulary?id=${it.id}"><span class="hanzi">${esc(it.hanzi)}</span> <span class="muted">${vs[it.id].wrong} lần sai</span></a>`).join('')}</div>
            <a class="btn btn-primary btn-sm" style="margin-top:10px" href="#flashcard">Ôn bằng flashcard</a>` : '<p class="muted" style="font-size:14px">Chưa có.</p>'}</div>
      </div>

      <div class="grid grid-2" style="margin-top:16px">
        <div class="card"><b>Luyện viết</b><p class="muted" style="margin:6px 0 0">${Object.keys(ws).length} chữ đã luyện · ${Object.values(ws).filter(w => w.ok).length} chữ viết đạt</p>
          <div class="btn-row" style="margin-top:8px">${Object.entries(ws).sort((a, b) => b[1].last - a[1].last).slice(0, 16).map(([c, w]) => `<a class="char-btn${w.ok ? ' done' : ''}" style="display:grid;place-items:center" href="#writing?c=${encodeURIComponent(c)}">${c}</a>`).join('')}</div></div>
        <div class="card"><b>Từ yêu thích</b>${favs.length ? `<div class="btn-row" style="margin-top:10px">${favs.slice(0, 20).map(it => `<a class="btn btn-secondary btn-sm" href="#vocabulary?id=${it.id}"><span class="hanzi">${esc(it.hanzi)}</span></a>`).join('')}</div>` : '<p class="muted" style="font-size:14px">Bấm ♥ ở thẻ từ vựng để thêm.</p>'}</div>
      </div>

      <div class="card" style="margin-top:16px"><b>Kết quả bài tập & đề</b>
        ${ex.length || exams.length ? `<table class="table-plain" style="margin-top:8px"><tr><th>Thời gian</th><th>Loại</th><th>Nội dung</th><th>Kết quả</th></tr>
          ${[...ex.map(h => ({ ...h, t: 'Bài tập', res: `${h.right}/${h.total}` })), ...exams.map(h => ({ ...h, t: 'Đề', res: `${h.score}/100` }))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)
            .map(h => `<tr><td>${new Date(h.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${h.t}</td><td>${esc(h.title || '')}</td><td><b>${h.res}</b></td></tr>`).join('')}</table>` : '<p class="muted" style="font-size:14px">Chưa có.</p>'}</div>

      <div class="card" style="margin-top:16px"><b>Sao lưu & khôi phục</b>
        <p class="muted" style="font-size:14px;margin:6px 0 10px">Tiến độ chỉ lưu trong trình duyệt này. Xuất file JSON để sao lưu, hoặc nhập vào trình duyệt/thiết bị khác. Cập nhật dữ liệu học không làm mất tiến độ.</p>
        <div class="btn-row"><button class="btn btn-primary btn-sm" data-act="export" type="button">Xuất tiến độ</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer">Nhập tiến độ<input type="file" accept="application/json,.json" data-act="import" hidden></label>
          <button class="btn btn-ghost btn-sm" data-act="reset" type="button">Xoá toàn bộ tiến độ…</button></div></div>`;
  }

  async function doExport() {
    const data = await P.exportProgress();
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hsk-buddy-tien-do-${new Date().toLocaleDateString('sv-SE')}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Đã xuất file sao lưu tiến độ.', 'ok');
  }
  async function doImport(file) {
    let json;
    try { json = JSON.parse(await file.text()); } catch { return toast('File không đọc được (không phải JSON).', 'err'); }
    const m = openModal(`<h3 style="margin-top:0">Nhập tiến độ</h3><p>File sao lưu ngày ${esc(new Date(json.exportedAt || Date.now()).toLocaleString('vi-VN'))}.</p>
      <p><b>Gộp</b>: giữ dữ liệu mới hơn của từng mục (khuyến nghị). <b>Thay thế</b>: ghi đè tiến độ hiện tại bằng file.</p>
      <div class="btn-row"><button class="btn btn-primary" data-m="merge" type="button">Gộp</button><button class="btn btn-secondary" data-m="replace" type="button">Thay thế</button></div>`, { label: 'Nhập tiến độ' });
    m.el.onclick = async (e) => {
      const mode = e.target.closest('[data-m]')?.dataset.m; if (!mode) return;
      try { await P.importProgress(json, mode); m.close(); toast('Đã nhập tiến độ.', 'ok'); draw(); }
      catch (err) { toast(err.message, 'err'); }
    };
  }
  const onClick = async (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'export') doExport();
    if (a === 'reset') {
      const m = openModal(`<h3 style="margin-top:0">Xoá toàn bộ tiến độ?</h3><p>Mọi trạng thái từ vựng, lịch ôn, lịch sử bài tập, đề và thời gian học trên trình duyệt này sẽ bị xoá. Không thể hoàn tác. Nên xuất file sao lưu trước.</p>
        <div class="btn-row"><button class="btn btn-primary" data-ok type="button">Xoá</button><button class="btn btn-secondary" data-no type="button">Huỷ</button></div>`, { label: 'Xoá tiến độ' });
      m.el.querySelector('[data-ok]').onclick = async () => { await P.resetProgress(); m.close(); toast('Đã xoá tiến độ.', 'ok'); draw(); };
      m.el.querySelector('[data-no]').onclick = () => m.close();
    }
  };
  const onChange = (e) => { if (e.target.matches('[data-act="import"]') && e.target.files[0]) { doImport(e.target.files[0]); e.target.value = ''; } };
  root.addEventListener('click', onClick); ctx.actions.addEventListener('click', onClick);
  root.addEventListener('change', onChange); ctx.actions.addEventListener('change', onChange);
  await draw();
}

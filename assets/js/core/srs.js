// Lặp lại ngắt quãng theo thuật toán SM-2 (SuperMemo 2), rút gọn cho 3 mức tự đánh giá.
// rating: 'again' (chưa nhớ) | 'hard' (còn phân vân) | 'good' (đã nhớ)
const Q = { again: 1, hard: 3, good: 5 };
const DAY = 24 * 60 * 60 * 1000;

export function newCard() {
  return { ef: 2.5, interval: 0, reps: 0, due: null, lapses: 0 };
}

/** Trả về trạng thái thẻ mới sau khi chấm. now: timestamp (ms). */
export function review(card = newCard(), rating, now = Date.now()) {
  const q = Q[rating] ?? 3;
  const c = { ...newCard(), ...card };
  if (q < 3) {
    c.reps = 0;
    c.interval = 0;
    c.lapses += 1;
    c.due = now + 10 * 60 * 1000; // ôn lại sau 10 phút (trong phiên)
  } else {
    c.reps += 1;
    if (c.reps === 1) c.interval = q === 3 ? 1 : 1;
    else if (c.reps === 2) c.interval = q === 3 ? 3 : 6;
    else c.interval = Math.round(c.interval * c.ef * (q === 3 ? 0.8 : 1));
    c.due = startOfDay(now) + c.interval * DAY;
  }
  c.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  c.last = now;
  return c;
}

export function isDue(card, now = Date.now()) {
  return !!card?.due && card.due <= now;
}

export function startOfDay(t = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime();
}

export function describeDue(card, now = Date.now()) {
  if (!card?.due) return 'Chưa học';
  const days = Math.round((startOfDay(card.due) - startOfDay(now)) / DAY);
  if (card.due <= now) return 'Đến hạn ôn';
  if (days <= 0) return 'Ôn lại hôm nay';
  if (days === 1) return 'Ôn lại ngày mai';
  return `Ôn lại sau ${days} ngày`;
}

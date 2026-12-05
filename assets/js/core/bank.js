// Tải dữ liệu cần thiết và dựng ngân hàng câu hỏi (dùng chung giữa các phân hệ, có bộ nhớ đệm).
import { buildBank } from './questions.js';

const cache = new Map();
export async function getBank(ctx) {
  if (!cache.has(ctx.level)) {
    cache.set(ctx.level, Promise.all([ctx.load('vocabulary'), ctx.load('radicals'), ctx.load('exercises'), ctx.load('dialogues').catch(() => null)])
      .then(([vocab, radicals, exercises, dialogues]) => buildBank({ vocab, radicals, exercises, dialogues })));
  }
  return cache.get(ctx.level);
}

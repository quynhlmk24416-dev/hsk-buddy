// Phân hệ Luyện câu: dịch Việt ↔ Trung, sắp xếp câu, điền từ, chọn cấu trúc ngữ pháp đúng, đọc hiểu theo ngữ cảnh.
import { icon } from '../core/icons.js';
import { practiceSetup } from './exercises.js';

export async function render(root, ctx) {
  return practiceSetup(root, ctx, {
    skills: ['sentence', 'grammar', 'reading'],
    kinds: ['s_vi_zh', 's_zh_vi', 's_reorder', 's_fill', 'g_curated', 'rd_curated'],
    title: 'Luyện câu', source: 'sentences',
    intro: `<div class="draft-note">${icon('sparkles', { size: 18 })}<span>Câu luyện được tạo từ câu ví dụ ngữ pháp và bài đọc ngắn (bản nháp biên soạn, chỉ dùng từ HSK 1). Mỗi câu đều có đáp án và giải thích.</span></div>`,
  });
}

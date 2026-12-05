// Danh sách phân hệ học tập của mỗi cấp độ (icon theo mục 6 của Design System).
// "data": file dữ liệu cần có trong manifest; READY: phân hệ đã xây xong giao diện.
export const MODULES = [
  { id: 'vocabulary',    icon: 'book-open',              name: 'Từ vựng',    desc: 'Tra cứu, lọc theo bài, đánh dấu đã học', data: 'vocabulary',    phase: 3, showCount: true },
  { id: 'flashcard',     icon: 'layers',                 name: 'Flashcard',  desc: 'Ôn tập lặp lại ngắt quãng',               data: 'vocabulary',    phase: 3 },
  { id: 'writing',       icon: 'pencil',                 name: 'Luyện viết', desc: 'Thứ tự nét, viết theo mẫu, tự viết',      data: 'vocabulary',    phase: 3 },
  { id: 'grammar',       icon: 'notebook-pen',           name: 'Ngữ pháp',   desc: 'Cấu trúc, ví dụ, lỗi thường gặp',         data: 'grammar',       phase: 3, showCount: true },
  { id: 'radicals',      icon: 'grid-2x2',               name: 'Bộ thủ',     desc: 'Hình dạng, nghĩa, mẹo nhớ',               data: 'radicals',      phase: 3, showCount: true },
  { id: 'pronunciation', icon: 'audio-lines',            name: 'Phát âm',    desc: 'Thanh mẫu, vận mẫu, thanh điệu',          data: 'pronunciation', phase: 3 },
  { id: 'dialogues',     icon: 'messages-square',        name: 'Giao tiếp',  desc: 'Hội thoại có tranh, nhập vai, câu mẫu',   data: 'dialogues',     phase: 7, showCount: true },
  { id: 'sentences',     icon: 'message-square-text',    name: 'Luyện câu',  desc: 'Dịch, sắp xếp, điền từ',                  data: 'exercises',     phase: 3, showCount: false },
  { id: 'exercises',     icon: 'clipboard-list',         name: 'Bài tập',    desc: 'Tự chấm điểm, có giải thích',             data: 'exercises',     phase: 4 },
  { id: 'exams',         icon: 'graduation-cap',         name: 'Luyện đề',   desc: 'Đề cố định và đề ngẫu nhiên',             data: null,            phase: 4 },
  { id: 'progress',      icon: 'chart-no-axes-combined', name: 'Tiến độ',    desc: 'Thống kê, sao lưu và khôi phục',          data: null,            phase: 6 },
];

export const READY = new Set(['vocabulary', 'flashcard', 'writing', 'grammar', 'radicals', 'pronunciation', 'dialogues', 'sentences', 'exercises', 'exams', 'progress']);

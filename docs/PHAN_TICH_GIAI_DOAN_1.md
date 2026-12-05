# Giai đoạn 1 – Phân tích tài liệu (HSK 1 · chuẩn HSK 3.0)

Cập nhật: 04/12/2026 (bản 2) · Trạng thái: **dữ liệu nguồn đã đối chiếu xong, còn 1 việc cần quyết định về triển khai (mục 6)**

## Quyết định của người dùng (04/12/2026)
1. Đối chiếu thủ công toàn bộ khung 生词 trước khi dùng. → **Đã làm xong.**
2. Nội dung PowerPoint là chuẩn, giữ nguyên, không sửa. → **Đã áp dụng.**
3. Website chỉ để một mình người dùng sử dụng (private). → Audio/video được đưa vào dự án. Riêng cách triển khai cần chọn lại, xem mục 6.

## 1. Nguồn dữ liệu

### 1.1. Giáo trình 新HSK教程 1 (FLTRP 2025, chuẩn HSK 3.0)
- File scan 144 trang, không có lớp chữ. Sách gồm 15 bài.
- **Bảng từ 词语表 (tr.122–128):** 307 từ, trong đó 8 từ siêu cương (★), và 12 tên riêng. Bỏ 8 từ siêu cương còn 299 từ, khớp với mức khoảng 300 từ của HSK 3.0 cấp 1.
- **Khung 生词:** đã đọc thủ công **45 khung 生词** của 15 bài, cộng bảng số đếm ở phần 数字的表达 (bài 4, tr.20–21). Kết quả là **344 nghĩa** của 319 mục từ.
  - Mỗi nghĩa có: bài học, từ loại, nghĩa tiếng Anh nguyên văn và số trang trong sách.
  - 100% từ trong bảng từ đều tìm được trong khung 生词 của đúng bài học được ghi. Pinyin trong khung 生词 khớp hoàn toàn với bảng từ.
  - 21 từ có nhiều nghĩa ở các bài khác nhau. Ví dụ: 在 *ở* (bài 7), *tại* (bài 8), *đang* (bài 11); 上 có 3 nghĩa; 要 có 3 nghĩa. Mỗi nghĩa được lưu riêng, gắn với bài học của nó.
  - Các số đếm 零–十, 百, 千, 两 không có trong khung 生词 mà được dạy ở phần ngữ pháp 数字的表达. Nguồn của chúng ghi rõ là phần này.
  - 6 cụm từ mà sách không ghi từ loại (你好, 不客气, 没关系, 下雨, 做饭, 打电话) được giữ đúng như sách, tức là không có từ loại.
- **Ngữ pháp:** 40 điểm, thuộc bài 2–15 (lấy theo mục lục). Nội dung chi tiết sẽ trích ở bước sau.

### 1.2. PowerPoint "70 bộ thủ và ngữ âm"
- **Slide 4–69:** 69 bộ thủ. Toàn bộ văn bản được giữ nguyên như file gốc, đúng theo quyết định của bạn.
- **Slide 70–132:** phần ngữ âm, scan từ giáo trình 汉语教程 (Hán ngữ) Quyển 1, bài 1–5.
  - Dùng: kiến thức pinyin (thanh mẫu, vận mẫu, thanh điệu, quy tắc biến điệu, quy tắc viết).
  - Không đưa vào từ vựng HSK 1: các từ của giáo trình Hán ngữ trong những slide này.
- **Media:** 40 file (20 mp3 + 20 mp4, tổng 86 MB), đã trích vào `assets/audio/pronunciation/` và gắn nhãn theo slide.
  - 20 video là video khẩu hình: so sánh t–d, g–k, an–ang, z–zh… và cách phát âm j, z/c/s, zh/ch/sh/r.
  - Nhãn của 20 file mp3 được suy ra từ nội dung slide chứa chúng. Mình chưa nghe từng file nên nhãn mp3 cần kiểm tra lại.

## 2. Dữ liệu hiện có

| File | Nội dung | Trạng thái |
|---|---|---|
| `vocabulary.json` | 319 mục từ, 344 nghĩa | Hanzi, pinyin, bài học, từ loại, nghĩa tiếng Anh: ✅ đối chiếu sách. Nghĩa tiếng Việt: dịch từ nghĩa tiếng Anh của sách, **cần bạn duyệt** |
| `grammar.json` | 40 điểm ngữ pháp | Tên điểm ✅, nội dung ⏳ |
| `radicals.json` | 69 bộ thủ | Giữ nguyên PowerPoint ✅. Số nét và vị trí: để trống (nguồn không có) |
| `pronunciation.json` | 21 thanh mẫu, 38 vận mẫu, 5 thanh, 10 quy tắc, 40 media | ✅ |
| `exercises.json`, `exams.json` | Rỗng | Giai đoạn 4 |
| `manifest.json` | Phiên bản dữ liệu 0.1.0; HSK 2–6 ở trạng thái `not_available` | ✅ |

Trường `example` (câu ví dụ) và `topic` (chủ đề) của từ vựng sẽ được bổ sung khi trích bài khóa. Câu ví dụ lấy từ chính bài học để không vượt quá phạm vi cấp độ.

## 3. Công nghệ đề xuất (miễn phí)
- **Thứ tự nét chữ:** Hanzi Writer (MIT) + dữ liệu Make Me a Hanzi. Dữ liệu nét của 263 chữ Hán HSK 1 được tải sẵn vào dự án để chạy offline.
- **Phát âm:** audio/video gốc từ PowerPoint, cộng giọng đọc Web Speech API của trình duyệt (miễn phí) cho từ và câu không có audio. Website sẽ hiển thị ghi chú về giới hạn chất lượng của giọng đọc này.
- **Lưu tiến độ:** IndexedDB, tách riêng khỏi dữ liệu học; có xuất/nhập file JSON.
- **Lặp lại ngắt quãng:** thuật toán SM-2 viết bằng JavaScript.
- **Website:** HTML/CSS/JS thuần, không cần bước build.

## 4. Ngân hàng câu hỏi
Thiết kế giữ nguyên như bản 1:
- Mỗi câu hỏi có `origin` (official / curated / generated) và `review_status`.
- Chỉ câu đã duyệt (`approved`) mới được đưa vào đề.
- Khi không đủ câu theo bộ lọc, bộ tạo đề thông báo rõ thay vì lặp câu.

## 5. Ghi chú nguồn
- 小朋友: sách in "xiǎopéngyǒu" ở cả bảng từ và khung 生词. Dữ liệu giữ đúng theo sách.

## 6. ⚠️ Cần quyết định: "private, chỉ mình tôi dùng" và "miễn phí" không đi cùng được với GitHub Pages
- GitHub Pages với **repo private** chỉ có ở gói **trả phí** (GitHub Pro trở lên).
- Kể cả khi trả phí, trang web vẫn **công khai trên internet**. Muốn giới hạn người xem phải dùng gói GitHub Enterprise Cloud.

Các phương án miễn phí:

| Phương án | Chỉ mình bạn truy cập? | Dùng trên điện thoại? | Ghi chú |
|---|---|---|---|
| **A. Repo private + chạy trên máy** (mở bằng file khởi động có sẵn) | ✅ | ❌ (chỉ trên máy tính) | Đơn giản nhất, không phụ thuộc dịch vụ nào |
| **B. Repo private + Cloudflare Pages + Cloudflare Access** (đăng nhập bằng email của bạn) | ✅ | ✅ | Gói miễn phí hiện cho phép; cần tài khoản Cloudflare. Mình sẽ kiểm tra kỹ điều kiện gói free trước khi hướng dẫn |
| **C. Repo public + GitHub Pages**, bỏ audio/video gốc khỏi repo | ❌ (ai có link đều xem được) | ✅ | Đúng với đề bài gốc, nhưng audio phải tách riêng, chỉ giữ trên máy |

Mã nguồn website giống nhau ở cả 3 phương án (chỉ là file tĩnh), nên có thể chuyển phương án sau này mà không phải viết lại.

## Cập nhật 04/12/2026 — Âm thanh
- Theo quyết định của người dùng: **không đưa audio/video trích từ PowerPoint lên repo** (40 file, 86 MB đã gỡ khỏi dự án và khỏi `pronunciation.json`).
- Thay bằng bản ghi giọng người bản ngữ của **audio-cmn** (CC BY-SA, pin commit `f759a0f`), tải qua jsDelivr:
  - Từ một âm tiết có thanh 1–4: dùng bản ghi âm tiết khớp đúng pinyin của giáo trình (tránh sai âm đọc của chữ đa âm như 只 zhī, 还 hái).
  - Từ nhiều âm tiết: dùng bản ghi từ HSK.
  - 282/319 mục từ HSK 1 có bản ghi; 37 mục còn lại (gồm 6 trợ từ thanh nhẹ 吧 的 了 吗 们 呢) dùng giọng máy của trình duyệt.
- Trường `audio` của mỗi mục từ: `{source: 'audio-cmn', type: 'syllable'|'word', path}` hoặc `{source: 'tts'}`.

## Cập nhật 04/12/2026 — Triển khai
- Sau khi bỏ audio trích từ PowerPoint, người dùng chọn **repo public + GitHub Pages** (đúng đề bài gốc). Bỏ Cloudflare Pages và lớp khóa mật khẩu (`functions/_middleware.js`).
- Website vẫn đặt `noindex` để không xuất hiện trên công cụ tìm kiếm. Hướng dẫn: `docs/TRIEN_KHAI_GITHUB_PAGES.md`.

## Cập nhật 05/12/2026 — Bỏ nghĩa tiếng Anh, thêm âm Hán Việt
- Bỏ toàn bộ nội dung tiếng Anh chép từ giáo trình: `meaning_en` (từ vựng), `title_en` (tên bài), `name_en` (ngữ pháp). Giữ nguyên các trường khác.
- Thêm `han_viet` cho cả 319 mục từ, tra theo **Thiều Chửu, Hán Việt tự điển (1942)**: chọn âm khớp với pinyin của từng chữ.
- 5 chữ (爸, 妹, 哪, 你, 她) không có trong bản dữ liệu Thiều Chửu nên lấy từ bảng phiên âm của cộng đồng dịch thuật; mục từ có ghi nguồn này.
- 23 chữ được chuẩn hoá sang âm hiện đại thông dụng vì Thiều Chửu ghi nhiều âm hoặc dùng chính tả cũ (生 sanh→sinh, 机 ky→cơ, 上 thướng→thượng, 只 zhī→chích, 说→thuyết, 读→độc, 觉→giác, 要→yếu, 么→ma…). Mỗi mục từ ghi rõ thay đổi trong `han_viet_normalized`.
- `verified.han_viet = false`: người dùng cần duyệt.

## Cập nhật 05/12/2026 — Hoàn thành Giai đoạn 3–7
- Ngữ pháp: 40 điểm có công thức, ý nghĩa, cách dùng, vị trí, 2–3 ví dụ, lỗi sai, bài tập. Đây là **bản nháp AI biên soạn**. Mọi câu đều được kiểm tra tự động để chỉ dùng chữ trong từ vựng HSK 1 (kể cả tên nhân vật của giáo trình).
- Pinyin câu ví dụ được ghép từ pinyin đã đối chiếu với giáo trình, có áp dụng biến điệu 一/不. Riêng chữ 班 trong 下了班 lấy từ thư viện pypinyin.
- 6 bài đọc ngắn kèm 12 câu hỏi (bản nháp). 166/319 mục từ có câu ví dụ lấy từ các câu này. Những từ còn lại để trống, không tạo câu giả.
- Bộ thủ: số nét, vị trí thường gặp và chữ ví dụ HSK 1 (58/69 bộ có ví dụ) được tính từ Make Me a Hanzi. Phần chữ của PowerPoint giữ nguyên.
- Ngân hàng câu hỏi có 2.395 câu: từ vựng 1.535, phát âm 256, bộ thủ 191, luyện câu 321, ngữ pháp 80, đọc hiểu 12. Đề ngẫu nhiên không lặp câu và báo rõ khi thiếu.
- Đề cố định: chưa có. `exams.json` đã có sẵn cấu trúc; chỉ đề có `status: approved` mới hiển thị.

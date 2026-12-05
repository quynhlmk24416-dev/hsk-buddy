# HSK Buddy - website học tiếng Trung cá nhân (HSK 3.0)

HSK Buddy là website tĩnh (HTML/CSS/JavaScript + JSON), không cần backend, chi phí 0 đồng, chạy trên GitHub Pages. Bắt đầu từ HSK 1; HSK 2-6 bổ sung bằng cách thêm thư mục `data/hskN/` và khai báo trong `data/manifest.json`, không phải viết lại hệ thống.

- **Triển khai và cập nhật:** [`docs/TRIEN_KHAI_GITHUB_PAGES.md`](docs/TRIEN_KHAI_GITHUB_PAGES.md)
- **Phân tích tài liệu và nguồn dữ liệu:** [`docs/PHAN_TICH_GIAI_DOAN_1.md`](docs/PHAN_TICH_GIAI_DOAN_1.md)
- **Agent dữ liệu (chạy trên máy):** [`agent/README.md`](agent/README.md)
- **Chạy trên máy:** `start-local.bat` (Windows) hoặc `./start-local.sh` (macOS/Linux) → http://localhost:8000

## Tính năng (HSK 1)
| Phân hệ | Nội dung |
|---|---|
| Từ vựng | 319 mục từ: Hanzi, pinyin, âm Hán Việt, nghĩa, từ loại, chủ đề, bài học, ví dụ. Tìm theo chữ Hán, pinyin (không cần gõ dấu), nghĩa hoặc Hán Việt. Lọc theo bài, chủ đề, từ loại, trạng thái. Sắp xếp theo bài hoặc ngẫu nhiên. Đánh dấu yêu thích, đã nhớ, cần ôn. Nghe phát âm. |
| Flashcard | 3 chiều học (Hán → nghĩa, nghĩa → Hán, pinyin → Hán). Học theo bài, chủ đề, từ yêu thích, từ chưa nhớ hoặc thẻ đến hạn ôn. Lật thẻ, trộn thẻ, tự chấm 3 mức, lịch ôn theo SM-2, lưu lịch sử, phím tắt. |
| Luyện viết | 4 chế độ: quan sát thứ tự nét, viết theo mẫu (tự kiểm nét), tự viết, nhớ chữ từ nghĩa. Viết được bằng chuột hoặc cảm ứng. Dữ liệu nét có sẵn nên dùng được khi offline. |
| Ngữ pháp | 40 điểm ngữ pháp: công thức, ý nghĩa, cách dùng, vị trí, ví dụ có pinyin và nghĩa, lỗi sai thường gặp, bài tập vận dụng. |
| Bộ thủ | 69 bộ thủ theo PowerPoint: tra cứu, số nét, vị trí, chữ HSK 1 có bộ đó, hoạt hình nét viết, flashcard, bài tập nhận diện và bài ghép bộ thủ với chữ. |
| Giao tiếp | 45 hội thoại của giáo trình có tranh minh hoạ, nghe từng câu/cả bài, nhập vai, "Thử nói tương tự", câu giao tiếp cơ bản theo chủ đề, luyện phản xạ. |
| Phát âm | Thanh mẫu, vận mẫu, thanh điệu, quy tắc biến điệu, các cặp âm dễ nhầm (bản ghi giọng người). Luyện nghe: nhận diện thanh điệu, thanh mẫu, phân biệt cặp âm, nghe chọn từ. |
| Luyện câu | Dịch Việt ↔ Trung, sắp xếp câu, điền từ, chọn cấu trúc đúng, đọc hiểu. |
| Bài tập | 6 nhóm kiến thức. Lọc theo bài và độ khó. Tự chấm, có giải thích, làm lại câu sai, thống kê theo dạng bài. |
| Luyện đề | Đề ngẫu nhiên theo số câu, dạng câu, bài, độ khó và thời gian. Có đồng hồ đếm ngược, đánh dấu câu cần xem lại, nộp bài, phân tích theo dạng, lịch sử. Hệ thống báo rõ khi ngân hàng không đủ câu. Có sẵn chỗ cho đề cố định (chính thức hoặc tự biên soạn đã duyệt). |
| Tiến độ | Từ đã học, từ cần ôn, chuỗi ngày học, thời gian học, bài và chủ đề còn yếu, từ hay sai, sao lưu và khôi phục bằng file JSON. |

Các tính năng cốt lõi chạy hoàn toàn bằng JavaScript, không cần AI, và vẫn dùng được khi mất mạng (nhờ service worker) với dữ liệu đã tải.

## Cấu trúc
```text
hsk-learning/
├── index.html · sw.js (học offline) · .nojekyll
├── pages/hsk1.html … hsk6.html     Mỗi cấp độ một trang; các phân hệ mở theo địa chỉ #id (vd: #flashcard?lesson=3)
├── assets/
│   ├── css/main.css                Design system HSK Buddy (token màu, chữ, bo góc…)
│   ├── js/core/                    data · storage (IndexedDB) · progress · srs (SM-2) · questions · quiz · practice · audio · ui · icons · util
│   ├── js/modules/                 vocabulary · flashcard · writing · grammar · radicals · pronunciation · sentences · exercises · exams · progress
│   ├── js/pages/                   home · level
│   ├── vendor/                     Hanzi Writer + giấy phép
│   └── images/                     mascot Baozi, hoạ tiết, favicon
├── data/
│   ├── manifest.json               Phiên bản dữ liệu, danh sách file từng cấp độ, nguồn âm thanh
│   └── hsk1/                       lessons · vocabulary · grammar · radicals · pronunciation · exercises · exams · strokes
├── agent/                          Agent dữ liệu (Python, chạy trên máy)
└── docs/
```

## Trạng thái dữ liệu (cần bạn duyệt)
| Dữ liệu | Trạng thái |
|---|---|
| Hanzi, pinyin, bài học, từ loại | ✅ Đã đối chiếu với giáo trình (bảng từ và khung 生词) |
| Bộ thủ (nội dung chữ) | ✅ Giữ nguyên theo PowerPoint |
| Nghĩa tiếng Việt, âm Hán Việt | ⏳ Bản nháp: Hán Việt tra Thiều Chửu, đã chuẩn hoá về âm hiện đại |
| Ngữ pháp, câu ví dụ, bài đọc, bài tập biên soạn | ⏳ Bản nháp do AI biên soạn, chỉ dùng từ HSK 1, có nhãn "Bản nháp" trên website |
| Số nét, vị trí, chữ ví dụ của bộ thủ | ⏳ Tính tự động từ Make Me a Hanzi |
| Đề cố định | Chưa có (không tạo đề giả) |

## Nguồn và giấy phép
- **Giáo trình:** 新HSK教程 1 (FLTRP 2025), dùng để xác định phạm vi kiến thức. Không đưa nghĩa tiếng Anh của sách lên repo.
- **Âm thanh:** đóng gói sẵn trong `data/hsk1/audio-*.mp3` (khoảng 12 MB, gồm 15 file hội thoại theo bài). Âm tiết lẻ và từ một âm tiết: bản ghi giọng người của [audio-cmn](https://github.com/hugolpz/audio-cmn) (CC BY-SA). Từ nhiều âm tiết và câu: giọng Matcha TTS (icefall, Apache-2.0, chạy bằng [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)) đọc theo đúng pinyin giáo trình, mỗi đoạn đã được kiểm tra lại bằng nhận dạng giọng nói. Mỗi lần chỉ phát một âm. Giọng của trình duyệt chỉ là phương án cuối.
- **Thứ tự nét:** [Hanzi Writer](https://hanziwriter.org) (MIT) với dữ liệu Make Me a Hanzi (Arphic Public License).
- **Âm Hán Việt:** Thiều Chửu, *Hán Việt tự điển* (1942).
- **Icon:** Lucide (ISC). **Font:** Nunito, Noto Sans SC (Google Fonts, có font dự phòng).

## Tiến độ dự án
| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 1 | Phân tích tài liệu, trích xuất dữ liệu | ✅ |
| 2 | Nền tảng: trang chủ, trang HSK, điều hướng, đọc JSON, nút cập nhật | ✅ |
| 3 | Từ vựng, flashcard, luyện viết, ngữ pháp, bộ thủ, phát âm, luyện câu | ✅ |
| 4 | Bài tập, luyện đề, chấm điểm, giải thích, lịch sử | ✅ |
| 5 | Agent dữ liệu chạy cục bộ (kiểm tra, tạo nháp, duyệt, tăng phiên bản) | ✅ |
| 6 | Tiến độ, xuất/nhập JSON, cập nhật dữ liệu không mất tiến độ | ✅ |
| 7 | Kiểm thử tự động (máy tính, điện thoại, địa chỉ con của GitHub Pages, offline) | ✅ |

- **Hình minh hoạ:** [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT) cho 251 từ vựng và đồ vật trong tranh hội thoại (`assets/images/pics/`). Mascot Baozi vector và các nhân vật hội thoại nằm trong `assets/js/core/baozi.js`, tranh bối cảnh trong `assets/js/core/scene.js`.

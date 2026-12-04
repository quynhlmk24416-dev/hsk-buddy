# HSK Buddy — website học tiếng Trung cá nhân (HSK 3.0)

HSK Buddy là website tĩnh (HTML/CSS/JavaScript + JSON), không cần backend, chi phí 0 đồng. Bắt đầu từ HSK 1; HSK 2–6 sẽ bổ sung dần mà không phải viết lại hệ thống.

- **Triển khai:** GitHub Pages (miễn phí), repo **public**, làm hoàn toàn trên trình duyệt → xem [`docs/TRIEN_KHAI_GITHUB_PAGES.md`](docs/TRIEN_KHAI_GITHUB_PAGES.md)
- **Phân tích tài liệu & thiết kế dữ liệu:** [`docs/PHAN_TICH_GIAI_DOAN_1.md`](docs/PHAN_TICH_GIAI_DOAN_1.md)
- **Chạy trên máy:** `start-local.bat` (Windows) hoặc `./start-local.sh` (macOS/Linux) → http://localhost:8000

## Cấu trúc
```text
hsk-learning/
├── index.html                 Trang chủ
├── pages/hsk1.html … hsk6.html  Mỗi cấp độ một trang (dùng chung assets/js/pages/level.js)
├── assets/
│   ├── css/main.css           Giao diện chung
│   ├── js/core/               data.js (đọc JSON qua manifest) · storage.js (tiến độ, IndexedDB)
│   │                          update.js (nút cập nhật) · audio.js (phát âm) · icons.js · ui.js · modules.js
│   ├── js/pages/              home.js · level.js
│   ├── images/              mascot/ (Baozi đội nón lá), deco/ (mây, hoa đào), favicon
├── data/
│   ├── manifest.json          Phiên bản dữ liệu + danh sách file của từng cấp độ
│   └── hsk1/                  lessons · vocabulary · grammar · radicals · pronunciation · exercises · exams
└── docs/
```

## Âm thanh
Bản ghi giọng người từ [audio-cmn](https://github.com/hugolpz/audio-cmn) (CC BY-SA: âm tiết — Chen Wang; từ HSK — Yue Tan, shtooka.net), tải qua jsDelivr; thiếu bản ghi hoặc mất mạng thì dùng giọng đọc của trình duyệt. Repo không chứa file âm thanh.

## Nguyên tắc dữ liệu
- Mỗi cấp độ một thư mục `data/hskN/`; cấp chưa có dữ liệu ghi `"status": "not_available"` trong manifest → website hiển thị "Chưa cập nhật", không có dữ liệu giả.
- Mỗi mục dữ liệu có `source` (sách/slide, trang) và `verified` / `review_status`.
- Tiến độ học lưu trong trình duyệt (IndexedDB `hsk-progress`), tách khỏi dữ liệu → cập nhật dữ liệu không làm mất tiến độ.
- Khi đổi dữ liệu: tăng `data_version` trong `data/manifest.json`.

## Tiến độ dự án
| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 1 | Phân tích tài liệu, trích xuất dữ liệu | ✅ |
| 2 | Nền tảng: trang chủ, trang HSK, điều hướng, đọc JSON, nút cập nhật, giọng đọc | ✅ |
| 3 | Từ vựng, flashcard, luyện viết, ngữ pháp, bộ thủ, phát âm, luyện câu | ⏳ |
| 4 | Bài tập, luyện đề | ⏳ |
| 5 | Agent hỗ trợ dữ liệu (chạy cục bộ) | ⏳ |
| 6 | Tiến độ, xuất/nhập, cập nhật dữ liệu | ⏳ |
| 7 | Kiểm thử & hoàn thiện | ⏳ |

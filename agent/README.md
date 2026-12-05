# Agent dữ liệu HSK Buddy (chạy trên máy, miễn phí)

Agent giúp **kiểm tra, tạo và duyệt** dữ liệu học. Website **không cần** Agent để chạy: flashcard, luyện viết, bài tập, tạo đề, chấm điểm và theo dõi tiến độ đều hoạt động bằng JavaScript thuần.

## Yêu cầu
- **Python 3.9+**. Chỉ dùng thư viện chuẩn, không phải `pip install` gì.
- Tuỳ chọn, đều miễn phí:
  - **tesseract-ocr** (kèm gói `chi_sim`) và **poppler**: dùng để OCR trang giáo trình (lệnh `extract`).
  - **[Ollama](https://ollama.com)** chạy mô hình mở trên máy, ví dụ `ollama pull qwen2.5:7b`: dùng cho lệnh `generate --llm`.
- **Không dùng API trả phí**, không cần API key. Nếu không cài Ollama, lệnh `generate` vẫn tạo câu hỏi bằng mẫu có sẵn.

## Quy trình
```
extract (OCR, tuỳ chọn) → bạn biên tập JSON → generate → validate → review → bump → commit & push
```
Các lệnh chạy từ thư mục gốc dự án:

| Lệnh | Việc làm |
|---|---|
| `python agent/hsk_agent.py validate --level 1` | Kiểm tra dữ liệu và ghi báo cáo `agent/output/report_hsk1.md` |
| `python agent/hsk_agent.py generate --level 1 --count 20` | Tạo câu điền từ nháp từ các câu ví dụ |
| `python agent/hsk_agent.py generate --level 1 --llm --lesson 5 --count 10` | Nhờ mô hình chạy cục bộ viết câu mới, tự đánh dấu chữ ngoài phạm vi |
| `python agent/hsk_agent.py review --level 1` | Duyệt từng câu: `a` duyệt · `r` bỏ · `s` để sau · `q` thoát |
| `python agent/hsk_agent.py bump` | Tăng `data_version` và cập nhật số lượng trong `manifest.json` |
| `python agent/hsk_agent.py extract --pdf sach.pdf --pages 17-20` | OCR trang sách ra `agent/output/ocr/` |

Lệnh `validate` kiểm tra:
- Trường bắt buộc.
- Mục từ trùng nhau.
- Đáp án có nằm trong các lựa chọn không.
- Lựa chọn bị trùng.
- Câu hỏi trùng hoặc gần trùng.
- Chữ Hán vượt phạm vi từ vựng của cấp độ.
- Mục chưa duyệt.

## Nguyên tắc an toàn dữ liệu
- Câu do Agent tạo luôn nằm ở `agent/output/*.draft.json` (thư mục này không được commit) cho đến khi bạn duyệt.
- Chỉ lệnh `review` mới ghi vào `data/hskN/exercises.json`, và chỉ ghi những câu bạn đã bấm `a`. Trước khi ghi, file cũ được sao lưu vào `agent/output/`.
- Câu có chữ ngoài phạm vi cấp độ không thể duyệt cho đến khi được sửa.
- Agent không tự đẩy dữ liệu lên GitHub. Bạn tự kiểm tra rồi commit/push (xem `docs/TRIEN_KHAI_GITHUB_PAGES.md`).
- Tiến độ học của bạn nằm trong trình duyệt, Agent không đụng tới.

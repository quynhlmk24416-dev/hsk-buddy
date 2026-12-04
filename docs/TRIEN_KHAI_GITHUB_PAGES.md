# Hướng dẫn đưa HSK Buddy lên GitHub Pages (miễn phí, làm hoàn toàn trên trình duyệt)

Làm một lần, khoảng 10 phút. Không cần cài phần mềm, không cần thẻ thanh toán.

```
Thư mục hsk-learning ──(kéo thả trên github.com)──► GitHub repo PUBLIC ──(tự động)──► https://<tên-github>.github.io/<tên-repo>/
```

## Cần biết trước
- **Repo public:** ai cũng xem được mã nguồn, dữ liệu JSON và website, không cần đăng nhập.
- **Tiến độ học không công khai:** tiến độ lưu trong trình duyệt của từng người, không nằm trên GitHub.
- **Website không xuất hiện trên Google:** các trang có thẻ `noindex`, nên chỉ người có link mới vào được.
- **Không có file âm thanh trong repo:** phát âm dùng bản ghi của audio-cmn qua CDN, thiếu bản ghi thì dùng giọng máy của trình duyệt (xem mục cuối).

| Giới hạn GitHub Pages (miễn phí) | Dự án dùng |
|---|---|
| Website tối đa 1 GB | khoảng 2 MB |
| Băng thông khoảng 100 GB/tháng (giới hạn mềm) | Rất ít, chỉ có file chữ và ảnh nhỏ |
| Khoảng 10 lần build/giờ (giới hạn mềm) | Mỗi lần bạn lưu thay đổi là 1 lần build |

---

## Bước 1 — Tạo repository public
1. Đăng nhập [github.com](https://github.com). Nếu chưa có tài khoản thì tạo mới, miễn phí.
2. Bấm **+** (góc trên bên phải) → **New repository**.
   - Repository name: `hsk-buddy`
   - Chọn **Public**
   - Không tick thêm README, .gitignore hay license.
3. Bấm **Create repository**.

## Bước 2 — Tải code lên (kéo thả)
1. Giải nén file zip, rồi mở thư mục `hsk-learning`. Bạn phải thấy `index.html`, `assets`, `data`, `pages`, `docs`…
2. Trên trang repo vừa tạo, bấm link **uploading an existing file**.
3. Bấm **Ctrl+A** để chọn **toàn bộ nội dung bên trong** thư mục `hsk-learning`, rồi kéo thả vào trang GitHub. Không kéo chính thư mục `hsk-learning`. Nên dùng Chrome hoặc Edge.
4. Chờ tải xong. Ô *Commit changes* gõ `Khởi tạo HSK Buddy`, rồi bấm **Commit changes**.
5. Kiểm tra: `index.html` phải nằm ngay ở trang đầu của repo.

Các file ẩn `.gitignore` và `.nojekyll` có thể không được tải lên khi kéo thả. Thiếu chúng website vẫn chạy bình thường.

## Bước 3 — Bật GitHub Pages
1. Trong repo, bấm tab **Settings**.
2. Ở menu trái (mục *Code and automation*), bấm **Pages**.
3. Ở phần **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main`, thư mục `/ (root)`
   - Bấm **Save**.
4. Chờ 1–2 phút rồi tải lại trang Settings → Pages. Khi xuất hiện dòng **"Your site is live at https://<tên-github>.github.io/hsk-buddy/"**, bấm **Visit site**.

Mở địa chỉ này trên điện thoại rồi chọn "Thêm vào màn hình chính" để mở nhanh như một app.

---

## Cập nhật về sau (cũng làm trên trình duyệt)
**Sửa một file:** mở file trên github.com → bấm biểu tượng ✏️ → sửa → **Commit changes**.

**Thay hoặc thêm file:** vào thư mục cần thay → **Add file → Upload files** → kéo file mới vào (trùng tên thì file cũ bị ghi đè) → **Commit changes**.

**Khi đổi dữ liệu học** (`data/...`):
1. Mở `data/manifest.json` và tăng `data_version` (ví dụ `0.1.1-draft` → `0.1.2`), sửa luôn `updated_at`.
2. Khoảng 1 phút sau, website tự cập nhật.
3. Mở website và bấm **Cập nhật dữ liệu** để tải dữ liệu mới. Tiến độ học được giữ nguyên.

Theo dõi việc triển khai ở tab **Actions** của repo: dấu ✅ xanh là đã lên mạng.

## Chạy trên máy (không cần mạng)
- **Windows:** nháy đúp `start-local.bat` (cần [Python 3](https://www.python.org/downloads/)).
- **macOS/Linux:** chạy `./start-local.sh`.
- Trình duyệt sẽ mở `http://localhost:8000`.
- Không mở `index.html` bằng cách nháy đúp, vì trình duyệt sẽ chặn việc đọc file JSON.

## Âm thanh phát âm
- Phát âm dùng bản ghi giọng người bản ngữ của [audio-cmn](https://github.com/hugolpz/audio-cmn) (giấy phép CC BY-SA), tải qua CDN miễn phí jsDelivr. Phiên bản được cố định trong `data/manifest.json` → `audio.base`.
- Các mục dùng giọng máy của trình duyệt:
  - Từ chưa có bản ghi (37/319 ở HSK 1, gồm các trợ từ thanh nhẹ 了, 的, 吗…).
  - Mọi từ, khi bạn đang mất mạng.
- Chất lượng giọng máy tùy thiết bị. Edge trên Windows và Chrome trên Android thường có giọng tiếng Trung tốt.
- Audio/video trong file PowerPoint chỉ để dùng riêng trên máy, không đưa lên repo.

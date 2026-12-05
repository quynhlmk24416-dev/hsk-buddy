# Hướng dẫn đưa HSK Buddy lên GitHub Pages (miễn phí, làm hoàn toàn trên trình duyệt)

Làm một lần, khoảng 10 phút. Không cần cài phần mềm, không cần thẻ thanh toán.

```
Thư mục hsk-learning ──(kéo thả trên github.com)──► GitHub repo PUBLIC ──(tự động)──► https://<tên-github>.github.io/<tên-repo>/
```

## Cần biết trước
- **Repo public:** ai cũng xem được mã nguồn, dữ liệu JSON và website, không cần đăng nhập.
- **Tiến độ học không công khai:** tiến độ lưu trong trình duyệt của từng người, không nằm trên GitHub.
- **Website không xuất hiện trên Google:** các trang có thẻ `noindex`, nên chỉ người có link mới vào được.
- **Âm thanh nằm sẵn trong repo** (các file `data/hsk1/audio-*.mp3`, khoảng 12 MB), nên nghe được cả khi mất mạng (xem mục Âm thanh phát âm).

| Giới hạn GitHub Pages (miễn phí) | Dự án dùng |
|---|---|
| Website tối đa 1 GB | khoảng 16 MB |
| Băng thông khoảng 100 GB/tháng (giới hạn mềm) | Rất ít: mỗi thiết bị tải gói âm thanh một lần rồi lưu lại |
| Khoảng 10 lần build/giờ (giới hạn mềm) | Mỗi lần bạn lưu thay đổi là 1 lần build |

---

## Bước 1 - Tạo repository public
1. Đăng nhập [github.com](https://github.com). Nếu chưa có tài khoản thì tạo mới, miễn phí.
2. Bấm **+** (góc trên bên phải) → **New repository**.
   - Repository name: `hsk-buddy`
   - Chọn **Public**
   - Không tick thêm README, .gitignore hay license.
3. Bấm **Create repository**.

## Bước 2 — Tải code lên (kéo thả, chia 2 lần)
GitHub chỉ nhận **tối đa 100 file mỗi lần tải lên**. Dự án có khoảng 100 file nên hãy chia làm 2 lần:

1. Giải nén file zip, rồi mở thư mục `hsk-learning`. Bạn phải thấy `index.html`, `assets`, `data`, `pages`, `docs`…
2. **Lần 1:** trên trang repo, bấm **Add file → Upload files** (repo mới thì bấm link **uploading an existing file**). Kéo **chỉ thư mục `assets`** vào trang. Gõ `Tải assets` ở ô *Commit changes*, rồi bấm **Commit changes**.
3. **Lần 2:** lại bấm **Add file → Upload files**. Chọn **tất cả các mục còn lại** trong `hsk-learning` (mọi thứ trừ `assets`: thư mục `data`, `pages`, `docs`, `agent` và các file `index.html`, `sw.js`, `README.md`…), kéo thả vào trang, rồi bấm **Commit changes**.
4. Kiểm tra: `index.html` phải nằm ngay ở trang đầu của repo, cạnh các thư mục `assets`, `data`, `pages`.

Mẹo:
- Kéo cả **thư mục** vào trang thì GitHub giữ nguyên cấu trúc thư mục con. Nên dùng Chrome hoặc Edge.
- Nếu GitHub báo quá 100 file, hãy chia nhỏ thêm, ví dụ tải `data` riêng một lần.
- File trùng tên sẽ bị ghi đè, nên tải lại nhiều lần cũng không sao.
- Các file ẩn `.gitignore` và `.nojekyll` có thể không được tải lên khi kéo thả. Thiếu chúng website vẫn chạy bình thường.

## Bước 3 - Bật GitHub Pages
1. Trong repo, bấm tab **Settings**.
2. Ở menu trái (mục *Code and automation*), bấm **Pages**.
3. Ở phần **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main`, thư mục `/ (root)`
   - Bấm **Save**.
4. Chờ 1-2 phút rồi tải lại trang Settings → Pages. Khi xuất hiện dòng **"Your site is live at https://<tên-github>.github.io/hsk-buddy/"**, bấm **Visit site**.

Mở địa chỉ này trên điện thoại rồi chọn "Thêm vào màn hình chính" để mở nhanh như một app.

---

## Cập nhật về sau (cũng làm trên trình duyệt)
**Sửa một file:** mở file trên github.com → bấm biểu tượng ✏️ → sửa → **Commit changes**.

**Thay hoặc thêm file:** vào thư mục cần thay → **Add file → Upload files** → kéo file mới vào (trùng tên thì file cũ bị ghi đè) → **Commit changes**. Mỗi lần tối đa 100 file; nhiều hơn thì chia theo thư mục như Bước 2.

**Khi đổi dữ liệu học** (`data/...`), có thể dùng Agent để kiểm tra trước: `python agent/hsk_agent.py validate` (xem `agent/README.md`).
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
- Toàn bộ âm thanh HSK 1 nằm trong `data/hsk1/`: `audio-words.mp3` (319 mục từ), `audio-sentences.mp3` (câu ví dụ, câu bài tập), `audio-syllables.mp3` (bảng phát âm), cùng file vị trí `audio-index.json`.
- Từ một âm tiết và bảng phát âm dùng bản ghi giọng người bản ngữ của [audio-cmn](https://github.com/hugolpz/audio-cmn) (CC BY-SA).
- Từ nhiều âm tiết và câu dùng giọng Matcha TTS (giọng nữ chuẩn, Apache-2.0), đọc theo đúng pinyin trong giáo trình. Mỗi đoạn đã được máy nhận dạng giọng nói nghe lại để đối chiếu; đoạn nào lệch được đọc lại hoặc thay bằng bản ghi người.
- Hội thoại ở phân hệ Giao tiếp tách thành từng file theo bài (`audio-dlg-01.mp3` … `audio-dlg-15.mp3`), mở bài nào chỉ tải bài đó.
- Mỗi lần chỉ phát một âm: bấm nghe từ mới thì âm cũ dừng ngay, không bị chồng tiếng.
- Lần đầu bấm nghe, trình duyệt tải gói âm thanh (vài MB) rồi lưu lại; lần sau nghe ngay, kể cả khi mất mạng.
- Audio/video trong file PowerPoint chỉ để dùng riêng trên máy, không đưa lên repo.

## Đổi địa chỉ website cho gọn
Địa chỉ có dạng `https://<tên-tài-khoản>.github.io/<tên-repo>/`. Có 2 cách miễn phí để rút gọn:

**Cách 1 - Đặt tên repo ngắn hơn** (ví dụ `hsk`) → `https://<tên-tài-khoản>.github.io/hsk/`
- Vào repo → **Settings → General** → ô **Repository name** → sửa → **Rename**.
- Đợi 1-2 phút để GitHub Pages triển khai lại.
- Link cũ sẽ **không tự chuyển hướng**: GitHub chuyển hướng repo khi đổi tên, nhưng địa chỉ website của repo thì không.

**Cách 2 - Bỏ hẳn phần đuôi:** đặt tên repo đúng bằng `<tên-tài-khoản>.github.io` → `https://<tên-tài-khoản>.github.io/`
- Mỗi tài khoản chỉ có **một** website kiểu này.
- Đổi tên theo các bước như Cách 1, rồi kiểm tra lại **Settings → Pages** (Branch `main`, `/ (root)`).

Website dùng đường dẫn tương đối nên chạy được ở cả hai kiểu địa chỉ, không cần sửa code. Muốn bỏ chữ `github.io` thì phải mua tên miền riêng (có phí), không nằm trong phạm vi miễn phí của dự án.

Tiến độ học lưu theo địa chỉ website. Đổi từ `…/hsk-buddy/` sang `…/hsk/` vẫn cùng tên miền `<tên-tài-khoản>.github.io` nên tiến độ được giữ. Nếu sau này đổi sang tên miền khác thì hãy dùng **Xuất tiến độ** trước (sẽ có ở Giai đoạn 6).

## Học khi mất mạng
- Lần đầu mở website (khi có mạng), trình duyệt sẽ lưu sẵn mã nguồn và dữ liệu. Lần sau mất mạng vẫn học được flashcard, luyện viết, bài tập và làm đề.
- Gói âm thanh được lưu lại sau lần nghe đầu tiên, sau đó nghe được cả khi mất mạng.
- Sau khi bạn đẩy code mới lên, trình duyệt có thể cần **tải lại trang 2 lần** mới hiện giao diện mới, vì lần đầu vẫn dùng bản đã lưu.

## Sao lưu tiến độ
Vào **Thống kê** (hoặc HSK 1 → Tiến độ) → **Xuất tiến độ** để tải file JSON về. Muốn chuyển sang thiết bị khác thì vào cùng chỗ đó trên thiết bị mới, chọn **Nhập tiến độ** → **Gộp**.

## Link gọn (thanh địa chỉ luôn hiện trang gốc)
- Khi bạn chuyển trang hay mở phân hệ, thanh địa chỉ vẫn chỉ hiện địa chỉ gốc, ví dụ `https://<tên-tài-khoản>.github.io/hsk-buddy/`.
- Website tự nhớ vị trí thật đang mở, nên nút **Quay lại/Tiến tới** và **tải lại trang** vẫn về đúng chỗ.
- Hạn chế: không lưu bookmark hay gửi link thẳng tới một phân hệ cụ thể được, vì link nào cũng mở vào trang chủ. Link sâu kiểu cũ (`…/pages/hsk1.html#flashcard`) vẫn mở đúng phân hệ, rồi tự rút gọn trên thanh địa chỉ.
- Code xử lý nằm trong `assets/js/core/ui.js` (hàm `enableCleanUrl`, `navigate`) và đoạn script nhỏ trong thẻ `<head>` của mỗi trang HTML.

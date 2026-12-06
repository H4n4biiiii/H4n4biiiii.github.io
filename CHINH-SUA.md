# zano v5 — Chỉnh sửa website

## Cập nhật từ v4
Dừng Live Server, sao lưu thư mục website đang dùng. Giải nén gói PATCH-v5 vào thư mục chứa index.html và xác nhận thay thế các file trùng. Patch không chứa content/, posts.js, selected-posts.json, assets/ hoặc article.css nên giữ nguyên Markdown, danh sách bài, hình ảnh và font bài viết bạn đã chỉnh. Nếu đã tự sửa index.html, app.js hoặc style.css, hãy đối chiếu với bản sao lưu trước khi ghi đè. Mở lại Live Server, Ctrl+F5. Không cần đồng bộ HackMD lại chỉ để thêm JINE.

## File nào chỉnh gì?
- config.js: tên, nickname, role, bio, interests, achievements, projects, contacts, avatar, ứng dụng desktop, vị trí và trạng thái mở ban đầu, JINE welcome/stickers/reply. Sửa chuỗi giữa dấu nháy, phần tử trong mảng []; giữ dấu phẩy giữa các phần tử.
- index.html: cấu trúc cửa sổ, thêm loại ứng dụng mới. config.js chỉ điều khiển app đã có, không sinh app hoàn toàn mới.
- style.css: màu UI (--ink, --pink, --cyan, --lav...), font pixel (--font), kích thước khung, nền và icon, JINE (đoạn cuối file).
- article.css: font bài viết (--article-font, --code-font, --article-size). Sau khi chỉnh chạy python scripts/sync_hackmd.py --render-local để cập nhật HTML đã render.
- assets/: ảnh và icon. Thay ảnh cùng tên hoặc sửa đường dẫn avatar trong config.js. Các ảnh trích từ screenshot dùng cho prototype; cần có quyền sử dụng phù hợp trước khi public.
- selected-posts.json: nguồn danh sách các bài HackMD được phép đồng bộ. posts.js là index sinh tự động, không chỉnh trực tiếp nếu muốn giữ thay đổi sau khi sync.
- content/: Markdown (.md) và HTML (.html) do script tạo. Chỉnh Markdown cục bộ rồi render-local; sync API sẽ ghi đè Markdown đã chỉnh theo nội dung HackMD.
- scripts/sync_hackmd.py: logic đồng bộ. v5 bỏ giới hạn cứng 15 bài nhưng vẫn chỉ lấy note ID đã chọn và kiểm tra public/published khi sync API.

## Thêm hoặc xoá bài
Thêm: lấy bản ghi của note đã publish/guest trong API notes, tạo một object cùng cấu trúc trong selected-posts.json (id, shortId, title, type, tags, url, updated, description, ctf, local: false). type dùng PWN, REV, Malware, Windows, CTF để khớp các bộ lọc hiện tại. Giữ id và shortId thật. Chạy python scripts/sync_hackmd.py và kiểm tra kết quả.
Xoá: bỏ object khỏi selected-posts.json, xoá cả content/<shortId>.md và .html, sau đó chạy python scripts/sync_hackmd.py --render-local để cập nhật posts.js. Việc ẩn bài khỏi index không tự xoá file cũ khỏi hosting hoặc lịch sử Git; kiểm tra các bản sao trước khi deploy.

## JINE
Đây là chat mô phỏng trong phiên hiện tại, không backend, không gửi cho chủ trang và không lưu nội dung sau khi tải lại. Có thể sửa lời chào, sticker, phản hồi trong SITE.jine. Thêm liên kết GitHub/email ở SITE.contacts; không điền API token hoặc thông tin bí mật vào config.js. Tắt JINE bằng contact.enabled=false, hoặc startup=false nếu chỉ muốn mở bằng icon.

## V6 — Calendar, Media Player, Quick Notes, Social Media, Task Manager

- `config.js` → `apps.calendar/media/notes/social`: bật tắt và chỉnh vị trí [x,y,w,h].
- `config.js` → `widgets.calendarLocale`: `vi-VN` hoặc `en-US`.
- `widgets.taskMode`: `demo` (CPU/RAM/C: giả lập) hoặc `portfolio` (số bài và cửa sổ thật). Nút Portfolio chuyển chế độ trực tiếp. Screen Time là thời gian phiên trang web.
- `widgets.notes`: ghi chú mặc định; chỉnh trực tiếp Quick Notes được lưu ở localStorage, riêng cho từng trình duyệt/origin, không đồng bộ máy khác. Clear xóa ghi chú cục bộ.
- `widgets.mascot` / `widgets.sunsetSidebar`: ẩn mascot / đổi nền phải.
- Media Player: bấm + và chọn một hoặc nhiều file nhạc local, không upload file; nút Play, Prev, Next, seek hoạt động với audio browser hỗ trợ. Playlist local phải chọn lại sau reload. Để cấu hình nhạc mặc định, tạo `assets/music/`, đặt file có quyền sử dụng vào đó rồi sửa `widgets.playlist`:

```js
playlist: [
  { title: 'Track name', artist: 'Artist', src: 'assets/music/track.mp3', cover: 'assets/media-cover.png' }
]
```

- Social Feed lấy danh sách từ `posts.js`; không gọi API mạng xã hội.
- Giao diện widget: `widgets.css`, chức năng: `widgets.js`.
- Nguồn tham khảo: https://github.com/lezzthanthree/Needy-Streamer-Overload (Rainmeter), và ảnh do người dùng cung cấp. Một số ảnh crop dùng cho prototype, cần thay bằng tài nguyên có quyền sử dụng khi public. Không kèm file nhạc.

### Nâng cấp từ v5
Giải nén FULL vào thư mục mới. Sao lưu v5. Chép `content/`, `posts.js` và `selected-posts.json` từ website đang chạy sang v6 để giữ nội dung đã đồng bộ. Chuyển các tùy chỉnh cá nhân từ config cũ vào config mới (không chép đè nguyên file config cũ vì thiếu cấu hình widget). Nếu có ảnh tự thay hoặc CSS tùy chỉnh, chuyển từng phần tương ứng. Chạy `python -m http.server 8000` tại thư mục có `index.html`, truy cập http://localhost:8000. Không cần sync lại nếu đã có content.

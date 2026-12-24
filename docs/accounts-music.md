# Tài khoản và âm nhạc

Trong mục **Tài khoản**, chọn **Tiếp tục bằng tên** để dùng tên hiển thị trên trình duyệt hiện tại. Tên được lưu trong hồ sơ khách. Có thể đổi hoặc xóa tên mà vẫn giữ tin đã lưu, ngày tập và nhạc yêu thích. Đồng bộ giữa các thiết bị dùng đăng nhập Google.

## Cấu hình Google

Ứng dụng vẫn chạy ở chế độ khách nếu thiếu cấu hình. Để bật đăng nhập, tạo OAuth Client loại Web application theo [hướng dẫn OpenID Connect của Google](https://developers.google.com/identity/openid-connect/openid-connect). Cấu hình màn hình đồng ý và thêm người thử nghiệm nếu ứng dụng đang ở chế độ thử nghiệm. Ứng dụng dùng các quyền `openid email profile`.

Thêm đúng địa chỉ vào **Authorized redirect URIs** theo môi trường.

| Môi trường | Callback |
| --- | --- |
| FastAPI phục vụ bản build | `http://127.0.0.1:8000/api/v1/auth/google/callback` |
| Vite qua proxy | `http://localhost:5173/api/v1/auth/google/callback` |
| Railway | `https://morning-glassfrontend-production.up.railway.app/api/v1/auth/google/callback` |

Trong Railway → service → Variables, đặt `APP_BASE_URL` bằng origin thực tế, ví dụ `https://morning-glassfrontend-production.up.railway.app`. Sao chép `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` từ OAuth Client. Đặt `SESSION_SECRET` riêng cho mỗi môi trường bằng kết quả của `openssl rand -hex 32`. Giữ bí mật trên backend. Dùng một replica và volume tại `/app/.data` cho SQLite. Triển khai lại rồi kiểm tra `/api/v1/auth/me` trả về `enabled: true`.

Ở local, sao chép .env.example thành .env nếu chưa có. Điền bốn giá trị và dùng đúng origin của trang đang mở. Nạp biến từ file do chính bạn quản lý trước khi chạy backend.

```bash
set -a
source .env
set +a
.venv/bin/python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

## Phiên và đồng bộ

Các đường dẫn dưới đây có tiền tố `/api/v1`. [Authlib](https://docs.authlib.org/en/latest/client/starlette.html) xử lý Authorization Code với PKCE. Google xác nhận danh tính, máy chủ liên kết bằng `sub` và lưu tên, email. Cookie tạm cho OAuth có hạn 10 phút. Cookie phiên HttpOnly, SameSite=Lax có hạn 30 ngày, bật Secure với HTTPS. SQLite lưu mã băm phiên.

| API | Mục đích |
| --- | --- |
| GET /auth/google và /auth/google/callback | Chuyển hướng đăng nhập và tạo phiên |
| GET /auth/me | Trả trạng thái cấu hình và thông tin tài khoản hiện tại |
| POST /auth/logout | Hủy phiên trên máy này |
| GET /sync | Đọc hồ sơ cùng revision |
| PATCH /sync | Gửi revision và tối đa 50 thao tác có UUID mỗi lần |
| POST /sync/import | Nhập dữ liệu khách sau khi đồng ý |

Đồng bộ và đăng xuất yêu cầu header X-Morning-User trùng id của phiên. Khi ghi, Origin phải khớp APP_BASE_URL. Migration [002](../backend/migrations/002_accounts_and_sync.sql) bổ sung các bảng tài khoản vào devices.db. Sao lưu riêng tư cả volume.

- Hồ sơ khách gồm settings, saved, training, workouts và favorites. Lần đầu trên mỗi máy, người dùng có thể nhập hoặc bỏ qua. Nhập chỉ bổ sung mục chưa có và chỉ lấy cài đặt nếu tài khoản chưa có thay đổi. Đăng xuất trở về dữ liệu khách.
- Mục tiêu luyện tập `trainingGoalDays` nằm trong settings. PATCH đồng bộ buổi tập theo UUID qua `workouts` và nhận danh sách UUID cần xóa qua `removedWorkouts`. Bản ghi đã xóa giữ dấu để lần nhập sau không khôi phục nhầm.
- Đồng bộ tên hiển thị, số tin, giờ về, chủ đề, tốc độ đọc, tin theo URL, ngày tập giờ Việt Nam và mã bài yêu thích. Giờ báo, bật Push, mô hình Ollama và trạng thái nghe nhạc nằm trên máy.
- Mỗi thay đổi được lưu tạm ở localStorage theo khóa mg:pending kèm id tài khoản và mã thao tác. Khi mất mạng ở tab đang mở, ứng dụng thử lại khi có mạng, khi mở lại tab, khi bấm Làm mới hoặc Đồng bộ ngay và mỗi 15 phút khi tab hiển thị. Đăng xuất giữ thao tác chưa gửi cho lần đăng nhập lại cùng tài khoản. Tránh xóa dữ liệu trình duyệt khi còn thay đổi chưa gửi.
- Máy chủ xử lý từng trường và từng mục theo thứ tự nhận trong giao dịch SQLite. Thao tác gửi lại cùng UUID chỉ áp dụng một lần. Khi revision khác, phản hồi có merged=true. Bản ghi đã bỏ được đánh dấu để lần nhập sau không khôi phục nhầm.

## Âm thanh

[Catalog](../frontend/src/features/music/catalog.json) và [nguồn bản thu](../frontend/public/music/CREDITS.md) phải được cập nhật cùng nhau. Giữ ổn định id để bảo toàn danh sách yêu thích. MP3 được tải khi phát. Coffee Jazz là luồng Web Audio liên tục, chọn thủ công trong Jazz để tránh chặn danh sách tự phát. Trình phát giảm âm khi đọc bản tin. Khóa music giữ bài, vị trí, âm lượng và chế độ phát trên thiết bị. Sau khi tải lại, bấm phát để tiếp tục.

## Kiểm thử

Sau khi build, chạy từ thư mục gốc với Chrome đã cài đặt.

```bash
.venv/bin/python -m pytest -q
npm run test:unit
.venv/bin/python -m backend.tests.browser_accounts
```

Bài kiểm thử trình duyệt tự mở máy chủ loopback với SQLite tạm và hai phiên mẫu. Chạy thêm `npm test` khi server cổng 8000 đang phục vụ bản build có nguồn tin. Sau khi cấu hình Google thật, kiểm tra đăng nhập trên hai máy, lưu một bài và bấm Đồng bộ ngay ở máy còn lại.

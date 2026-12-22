# Triển khai Morning Glass bằng Docker và Railway

[Chỉ mục](README.md) · [Dockerfile](../Dockerfile) · [Biến môi trường mẫu](../.env.example)

Dùng một service ở thư mục gốc repository. Tầng Node 24 cài npm workspace rồi build giao diện. Tầng Python 3.12 chỉ nhận bản build, backend, migration và dữ liệu dùng chung. FastAPI phục vụ cả web và API tại cùng một địa chỉ. Chạy một replica và một Uvicorn worker để không gửi trùng thông báo.

## Chạy thử trên máy

Chạy từ thư mục chứa Dockerfile. Thay email ví dụ bằng địa chỉ liên hệ của bạn nếu dùng Push.

```bash
docker build -t morning-glass:local .
docker run --rm --name morning-glass-local \
  -p 127.0.0.1:8080:8000 \
  -e VAPID_SUBJECT=mailto:you@example.com \
  -v morning-glass-local-data:/app/.data \
  morning-glass:local
```

Mở [giao diện](http://127.0.0.1:8080) và [health check](http://127.0.0.1:8080/health). Dừng bằng Ctrl+C. Volume có tên vẫn còn khi container dừng. Docker mặc định chạy UID 10001. Dùng volume riêng cho Docker để tránh xung đột quyền hoặc chạy trùng scheduler với ứng dụng local.

## Cấu hình Railway

1. Đưa các thay đổi vào nhánh `main` trên GitHub. Đăng nhập Railway bằng tài khoản có quyền repository. Tại [New Project](https://railway.com/new), chọn GitHub và cấp quyền cho `haryluong1/morning-glass`.
2. Chọn một service từ repo, nhánh `main`, Root Directory để mặc định ở gốc. Không chọn riêng workspace `frontend`. Railway [tự phát hiện Dockerfile](https://docs.railway.com/builds/dockerfiles). Để trống lệnh build và start tùy chỉnh. Kiểm tra log có bước build Docker.
3. Trên canvas, thêm một [volume](https://docs.railway.com/volumes) cho service với Mount Path **`/app/.data`** trước khi đăng ký bất kỳ thiết bị nào. Railway gắn ổ dưới quyền root. Theo hướng dẫn của Railway, đặt `RAILWAY_RUN_UID=0` trong Variables để ghi được vào ổ của nền tảng khi dùng image không chạy root. Thiết lập này ghi đè UID của image trên Railway.
4. Trong Variables, đặt `VAPID_SUBJECT=mailto:dia-chi-cua-ban@example.com` với email liên hệ thực. Không cần tự đặt `PORT`. Docker dùng 8000 mặc định cho local, còn trên Railway Uvicorn lắng nghe `0.0.0.0` và giá trị `PORT` của service.
5. Trong Settings → Deploy, đặt [Healthcheck Path](https://docs.railway.com/deployments/healthchecks) là `/health`. Chọn một replica và áp dụng các thay đổi. Trong Settings → Networking → Public Networking, chọn [Generate Domain](https://docs.railway.com/networking/public-networking) để nhận HTTPS.
6. Mở domain vừa tạo. Kiểm tra `/` hiển thị giao diện, `/health` trả `{"status":"ok"}` và `/api/v1/feed/vn` có `data`. Khi thử redeploy, kiểm tra khóa công khai tại `/api/v1/key` không thay đổi. Nếu đổi khóa, kiểm tra volume trước khi đăng ký lại.

Không commit `.data/`, `.env`, file khóa hay database. SQLite và khóa VAPID mới được tạo khi server khởi động lần đầu vào volume trống. Cài đặt, bài đã lưu và đăng ký thông báo của localhost không tự chuyển sang domain mới.

## Giới hạn của bản deploy

- [Railway Free](https://docs.railway.com/pricing/free-plan) có thể cho service ngủ khi không có lưu lượng ra ngoài. Scheduler hiện chạy trong FastAPI và chỉ xử lý lịch trùng phút. Nếu service ngủ suốt phút đã hẹn, app sẽ bỏ lỡ thông báo. Health check không thay thế scheduler bên ngoài. Để gửi ổn định, cần dịch vụ chạy liên tục hoặc bổ sung tác vụ ngoài có xác thực và xử lý gửi bù.
- Nếu nguồn ngoài trả dữ liệu rỗng, kiểm tra log và quyền kết nối outbound của tài khoản Trial. `/health` chỉ kiểm tra ứng dụng đã khởi động, không gọi nguồn tin.
- Domain Railway là địa chỉ công khai. API quản lý đăng ký chưa giới hạn tần suất và chưa xác minh quyền sở hữu endpoint. Cân nhắc giới hạn truy cập khi thử nghiệm. Xem [hướng dẫn bảo trì](maintenance.md) trước khi chia sẻ rộng rãi.

## Bật đồng bộ

Làm theo [hướng dẫn Google OAuth](accounts-music.md) để khai báo callback và bốn biến phía server. Sao lưu volume trước khi nâng cấp. Migration 002 chạy tự động. Khi đổi domain, cập nhật cả APP_BASE_URL và callback ở Google.

# Morning Glass

Bản tin cá nhân cho Hà Nội, viết bằng React, TypeScript và FastAPI. Ứng dụng dùng múi giờ Việt Nam. Người dùng có thể chọn từ 1 đến 20 tin, theo dõi lịch võ thuật, lưu bài, nghe radio, nghe Lofi, Piano, Jazz hoặc âm thanh thiên nhiên và đánh dấu ngày tập. Có thể dùng chế độ khách hoặc đăng nhập Google để đồng bộ cài đặt, bài đã lưu, ngày tập và nhạc yêu thích. Giờ báo riêng trên từng thiết bị.

[Xem cách bật đăng nhập Google](docs/accounts-music.md) · [Nguồn và giấy phép 12 bản thu](frontend/public/music/CREDITS.md)

## Tài liệu dự án

[Chạy Docker và triển khai Railway](docs/deployment.md) · [Dockerfile](Dockerfile) · [Biến môi trường](.env.example)

Dev mới bắt đầu từ [hướng dẫn tiếp quản](docs/README.md). Các tài liệu chi tiết gồm [kiến trúc và cấu trúc mã](docs/architecture.md), [API và dữ liệu](docs/api-data.md), [bảo trì, kiểm thử và đánh giá rủi ro](docs/maintenance.md).

## Chạy trên máy

Chạy các lệnh bên dưới từ thư mục gốc. Dự án được kiểm tra với Python 3.12 và Node.js 25. Cần có npm và mô-đun venv. Trên Ubuntu, cài python3-venv nếu thiếu. Nếu nâng cấp từ cấu trúc một thư mục cũ, chạy lại `npm ci` để liên kết workspace `frontend`.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci
```

```bash
npm run build
.venv/bin/python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

Mở [Morning Glass](http://127.0.0.1:8000). Để sửa giao diện, chạy thêm `npm run dev` ở terminal khác. Vite chuyển /api về cổng 8000. Chạy lại build để cập nhật giao diện tại cổng 8000. Mỗi cổng có vùng lưu dữ liệu riêng.

## Hướng đọc mã

| Phần | Điểm vào | Trách nhiệm |
| --- | --- | --- |
| Frontend | [App.tsx](frontend/src/App.tsx) | Điều hướng giữa năm trang, kết nối các hook, duy trì âm thanh khi đổi trang. |
| Logic nghiệp vụ | [features](frontend/src/features) | Chọn tin, lọc trận đấu, thời tiết, radio, cài đặt, thông báo và tập luyện. |
| Backend | [main.py](backend/app/main.py) | Khởi tạo FastAPI, SQLite, service, vòng gửi và ứng dụng tĩnh. |
| API | [routes.py](backend/app/api/v1/routes.py) | Các route `/api/v1` và alias tương thích `/api`. Xem [Swagger UI](http://127.0.0.1:8000/docs). |
| Cấu hình chung | [fighters.json](shared/fighters.json) | Danh sách võ sĩ dùng cho cả truy vấn RSS và bộ lọc trong app. |

Các lệnh cũ dùng `uvicorn app:app` và `pip install -r requirements.txt` vẫn được hỗ trợ. Backend tự áp dụng [migration SQLite](backend/migrations/001_devices.sql) khi khởi động. Tệp `.data/devices.db`, khóa `.data/push.pem` và cache vẫn ở thư mục gốc.

## Âm thanh

Coffee Jazz sử dụng Web Audio. Web Speech đọc bằng giọng trên thiết bị, một số trình duyệt có thể dùng dịch vụ trực tuyến. Khi chạy trên localhost hoặc 127.0.0.1, có thể điền tên mô hình Ollama đã cài trong Cài đặt. Trình duyệt gọi cổng 11434 trên máy người nghe. Nếu mô hình không sẵn sàng, app đọc kịch bản gốc.

## Thông báo trên điện thoại

Mặc định tắt, giờ gợi ý 06:00, về nhà 19:00. Mở Cài đặt, bật nhận thông báo, chọn giờ, lưu và cấp quyền. Tắt trước khi xóa dữ liệu trang để gỡ đăng ký. Khi dùng trên máy tính, localhost chỉ phục vụ chính máy đó.

Để dùng chung trên Android và iPhone, cần một tên miền HTTPS trỏ tới backend chạy liên tục. Trên iPhone từ iOS 16.4, thêm trang vào Màn hình chính rồi mở từ biểu tượng. Mỗi thiết bị tự cấp quyền. Thông báo gồm thời tiết và tin trong nước khi có dữ liệu. Danh sách cá nhân hóa xuất hiện khi mở app. Thời gian nhận còn phụ thuộc mạng và hệ điều hành. Nếu máy chủ tắt trong phút đã hẹn, app không gửi bù.

Khi tự triển khai, chạy một worker, đặt biến VAPID_SUBJECT thành mailto kèm địa chỉ liên hệ thật, giữ thư mục .data trên ổ lưu trữ bền vững. Không chia sẻ .data vì chứa khóa VAPID và đăng ký thiết bị. Cần giới hạn tần suất đăng ký và kiểm tra điều khoản nguồn tin trước khi mở dịch vụ công cộng. Google News RSS được dùng cho trình đọc tin cá nhân phi thương mại. Không phân phối lại các bộ nhớ đệm. Giá vàng hiển thị qua tin báo và liên kết PNJ. Kết quả trận đấu mở tại trang của giải hoặc ESPN.

## Kiểm thử

```bash
.venv/bin/python -m pytest -q
npm run test:unit
npm test
```

Bài kiểm thử trình duyệt cần Google Chrome, server tại cổng 8000 và nguồn tin khả dụng hoặc đã có bộ nhớ đệm. Kiểm thử lịch gửi thay thế dịch vụ chuyển phát bằng hàm giả. Chưa kiểm chứng chuyển phát thật trên Android hoặc iOS.

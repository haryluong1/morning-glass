# API và dữ liệu

[Chỉ mục](README.md) · [Kiến trúc](architecture.md) · [Bảo trì](maintenance.md)

Các ví dụ JSON dưới đây là dữ liệu minh họa. Xem [routes.py](../backend/app/api/v1/routes.py) để đối chiếu các route và [providers/feeds.py](../backend/app/providers/feeds.py) để đối chiếu cách đọc nguồn.

## HTTP API

Xem [API tài khoản và đồng bộ](accounts-music.md). Frontend và backend dùng cùng origin khi serve từ `dist/`. Khi phát triển, Vite chuyển tiếp `/api`.

| Phương thức | Đường dẫn | Kết quả |
| --- | --- | --- |
| GET | `/health` | Trả HTTP 200 và `{"status":"ok"}` sau khi ứng dụng đã khởi động, không gọi nguồn ngoài. |
| GET | `/api/v1/feed/{key}` | JSON của một nguồn. Khóa ngoài danh sách trả 404. |
| GET | `/api/v1/key` | Chuỗi JSON chứa khóa VAPID công khai ở dạng Base64 URL-safe, bỏ dấu đệm. |
| POST | `/api/v1/device` | Tạo đăng ký hoặc cập nhật `info`, `alarm` theo `endpoint`. Trả JSON `true`. |
| DELETE | `/api/v1/device` | Nhận body cùng dạng với POST. Xóa theo `endpoint`. Trả `true` kể cả khi không tìm thấy. |

Frontend gọi `/api/v1`. PWA cũ có thể tiếp tục dùng `/api/feed/{key}`, `/api/key` và `/api/device`. Hai tiền tố dùng chung handler, service và cơ sở dữ liệu. Swagger chỉ công bố v1 để tránh trùng tài liệu.

### Danh mục nguồn

| Khóa | Nguồn | Dạng của `data` |
| --- | --- | --- |
| `weather` | Open-Meteo Forecast, Hà Nội | Đối tượng có `current`, `hourly` với dự báo hai ngày |
| `air` | Open-Meteo Air Quality | Đối tượng có `current.time`, `us_aqi` và `pm2_5` trong `current` |
| `vn`, `world`, `tech`, `sport`, `fun` | RSS VnExpress, sau đó Thanh Niên khi nguồn chính thiếu ảnh hoặc không trả tin, rồi Google News nếu cả hai thiếu tin | Mảng tin theo chuyên mục |
| `fight`, `young`, `gold` | RSS Google News tiếng Việt | Mảng tin theo truy vấn |
| `fighter-<id>` | RSS Google News theo tên võ sĩ trong danh mục dùng chung | Mảng tin riêng tải khi theo dõi |
| `one` | Trang sự kiện ONE | Mảng sự kiện, có mốc thời gian |
| `ufc` | Bảng lịch MMA ESPN | Mảng sự kiện UFC, chỉ có ngày từ nguồn |

Để kiểm tra một nguồn riêng khi server đang chạy, dùng lệnh sau.

```bash
curl -fsS http://127.0.0.1:8000/api/v1/feed/vn | python3 -m json.tool --no-ensure-ascii
```

Ví dụ phản hồi tin tức mới lấy hoặc còn hạn cache.

```json
{
  "updated": 1800000000,
  "data": [
    {
      "title": "Tiêu đề minh họa",
      "url": "https://example.org/news/1",
      "source": "Báo ví dụ",
      "summary": "Phần dẫn của bài.",
      "image": "",
      "date": 1799999400
    }
  ]
}
```

- `news()` đọc tối đa 25 mục đầu, bỏ mục thiếu tiêu đề hoặc URL HTTPS, sắp xếp theo ngày giảm dần. Thiếu ngày thì `date = 0`. `summary` và `image` có thể rỗng.
- `topic` được thêm tại `collect()` ở frontend. Trong [types/feeds.ts](../frontend/src/types/feeds.ts), `Article` mô tả tin thô và `Story` là tin đã gắn chủ đề. Kiểu `Feeds` cho phép thiếu `updated` khi không có cache.
- Mỗi sự kiện chỉ có `title`, `url` và `date`. Với ESPN, backend dùng năm trong tiêu đề trang và quy ngày sang 00:00 giờ Hà Nội. Trang Võ thuật có thể xếp một sự kiện vào nhóm đã qua ngay từ đầu ngày, trước khi trận đấu kết thúc. Không dùng mốc này làm giờ nhắc trận.
- Với thời tiết, các mảng `hourly.time`, `temperature_2m`, `weather_code`, `precipitation_probability` và `apparent_temperature` dùng chung chỉ số. `outfit()` tìm giờ hiện tại rồi xét đến giờ về, chuyển sang hôm sau nếu giờ về đã qua. Các ngưỡng nhiệt độ cảm nhận là 15, 21 và 26 °C. Xác suất mưa cao nhất từ 40% sẽ thêm gợi ý áo mưa.

### Cache và thời gian

| Tình huống | Phản hồi của `get_feed()` |
| --- | --- |
| Cache dưới 900 giây hoặc tải lại thành công | `data` và `updated`, thường không có `stale` |
| Tải lỗi hoặc không có kết quả, còn cache cũ | Giữ `data` và `updated` cũ, thêm `stale: true` |
| Chưa từng có dữ liệu và lần tải thất bại | Có thể chỉ có `{"stale": true}` |

`updated` là thời điểm bắt đầu lần lấy dữ liệu thành công, khác ngày xuất bản `date`. Cả hai dùng **giây Unix**. Khi tạo `Date` trong JavaScript cần nhân 1000. Các chuỗi giờ dự báo dùng giờ Việt Nam. `localDate()` cộng 7 giờ để cắt chuỗi ngày và giờ hiển thị. Không dùng chuỗi đã cộng này như một mốc UTC thật.

Mỗi khóa có một `asyncio.Lock` và mốc thử lại trong RAM, chỉ có hiệu lực trong cùng tiến trình. Sau khi bắt đầu tải, mốc thử lại cách 90 giây. Bản cache mới đi qua file `.tmp` rồi thay thế file JSON. Dữ liệu nguồn và cache được kiểm tra theo khóa bằng [schema Pydantic](../backend/app/schemas/feeds.py). Cache không đọc được hoặc sai schema sẽ bị bỏ qua. Khi nguồn lỗi và còn cache hợp lệ, app nhận lại bản cũ.

### Đăng ký Push

Body dùng `Content-Type: application/json`. Dữ liệu minh họa dưới đây chỉ thể hiện hình dạng, không dùng để đăng ký thiết bị thật.

```json
{
  "endpoint": "https://fcm.googleapis.com/example",
  "keys": {
    "auth": "<browser-auth>",
    "p256dh": "<browser-public-key>"
  },
  "alarm": "06:00"
}
```

- `Device` giới hạn độ dài `endpoint` 4096, `auth` 100, `p256dh` 150. `alarm` phải có hai chữ số giờ và phút theo định dạng 24 giờ. Thiếu trường bắt buộc hoặc sai định dạng sẽ trả 422.
- POST kiểm tra URL HTTPS thuộc `fcm.googleapis.com`, `updates.push.services.mozilla.com` hoặc `web.push.apple.com`. URL không được hỗ trợ thường trả 400.
- DELETE dùng cùng model nhưng câu lệnh SQL chỉ so khớp endpoint. Backend chưa xác minh quyền sở hữu đăng ký và chưa giới hạn tần suất. Không đưa endpoint hoặc khóa đăng ký thật vào issue, log hay dữ liệu test.
- `VAPID_SUBJECT` được đọc qua môi trường tiến trình. Giá trị mặc định là `mailto:admin@example.org`. Ứng dụng chưa tự nạp file `.env`.

## Dữ liệu lưu lâu dài

### Trình duyệt

Bảng dưới mô tả hồ sơ khách. Các khóa âm thanh và đồng bộ được mô tả trong [tài liệu tài khoản](accounts-music.md).

| Khóa localStorage | Giá trị JSON | Vòng đời |
| --- | --- | --- |
| `settings` | `name`, `model`, `count`, `alarm`, `home`, `topics`, `followed`, `enabled`, `rate` | Khởi tạo từ `initial`, cập nhật khi lưu cài đặt |
| `saved` | Mảng `Story` đã gắn `topic` | Thêm hoặc bỏ theo URL |
| `training` | Mảng ngày dạng `YYYY-MM-DD` | Ghi nhận nhanh ngày tập |
| `workouts` | Mảng buổi tập có `id`, `day`, `exercises` và `notes` | Ghi, sửa hoặc xóa buổi tập chi tiết ở chế độ khách |

Dữ liệu tách theo giao thức, host và cổng. Ví dụ `localhost` và `127.0.0.1` là hai nơi lưu khác nhau. Đăng ký Push do trình duyệt quản lý riêng qua `PushManager`. Cờ `settings.enabled` không chứng minh quyền thông báo vẫn còn hiệu lực.

### Máy chủ

- `.data/<key>.json` là cache có thể tạo lại khi có mạng.
- `.data/push.pem` là khóa riêng của ứng dụng. Giữ ổn định qua các lần triển khai. Việc thay khóa có thể đòi hỏi đăng ký lại.
- `.data/devices.db` chứa đăng ký thiết bị và dữ liệu đồng bộ. Migration 002 bổ sung tài khoản, phiên và ngày tập đánh dấu nhanh. Migration 003 bổ sung buổi tập chi tiết theo tài khoản.

```sql
CREATE TABLE IF NOT EXISTS devices(
    endpoint TEXT PRIMARY KEY,
    info TEXT,
    alarm TEXT,
    sent TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS devices_alarm ON devices(alarm);
```

`info` chứa JSON của đăng ký gồm endpoint và keys. `alarm` lưu giờ địa phương. `sent` lưu ngày đã gửi thành công theo giờ Việt Nam. Đổi giờ sau khi đã gửi trong ngày vẫn giữ `sent`. Khi khởi động, [migrate()](../backend/app/database/sqlite.py) đọc `PRAGMA user_version` và thực thi các tập tin SQL còn thiếu trong [backend/migrations](../backend/migrations). Phiên bản 001 giữ lại bảng cũ, bổ sung chỉ mục theo giờ và đặt phiên bản 1. Mỗi tập tin và lần tăng phiên bản nằm trong cùng giao dịch. Các thay đổi tiếp theo dùng file mới đánh số liên tiếp, ví dụ `003_example.sql`. Không sửa migration đã triển khai và không tự mở giao dịch trong file SQL. Sao lưu riêng tư cơ sở dữ liệu và khóa khi chuyển máy, không đưa `.data/` vào mã nguồn.

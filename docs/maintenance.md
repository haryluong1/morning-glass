# Bảo trì và đánh giá khả năng bàn giao

[Chỉ mục](README.md) · [Kiến trúc](architecture.md) · [API và dữ liệu](api-data.md)

Dev có thể sửa một màn hình, thay parser hay thay đổi cách chọn tin mà không cần sửa tất cả các phần còn lại. Nên bắt đầu từ [bản đồ tính năng](architecture.md#tìm-nơi-sửa-theo-tính-năng). Các giới hạn quan trọng khi đưa lên máy chủ chung vẫn là quyền quản lý đăng ký, lịch gửi chạy trong một tiến trình và sự phụ thuộc vào cấu trúc trang báo.

## Chuyển từ cấu trúc cũ

| Trước đây | Vị trí hiện tại |
| --- | --- |
| `main.tsx` | [main.tsx](../frontend/src/main.tsx) gắn React, [App.tsx](../frontend/src/App.tsx) điều phối, các màn hình trong [pages](../frontend/src/pages), các hook dùng chung trong [hooks](../frontend/src/hooks). |
| `model.ts` | [types/feeds.ts](../frontend/src/types/feeds.ts), [news/brief.ts](../frontend/src/features/news/brief.ts), [weather/outfit.ts](../frontend/src/features/weather/outfit.ts), [utils/date.ts](../frontend/src/utils/date.ts) và [WordCard](../frontend/src/components/WordCard.tsx). |
| `sound.ts`, `radio.ts` | [radio](../frontend/src/features/radio) xử lý lời đọc và nhạc, [notification](../frontend/src/features/notification) quản lý Push. |
| `feeds.py` | [providers](../backend/app/providers) đọc nguồn, [services/feeds.py](../backend/app/services/feeds.py) lưu tạm và hẹn thử lại. |
| `app.py` | Điểm vào cũ vẫn hoạt động. [main.py](../backend/app/main.py) khởi tạo ứng dụng. Các API, schema, service, scheduler và repository nằm trong [backend/app](../backend/app). |
| `test_app.py`, `check.mjs` | [backend/tests](../backend/tests) và [frontend/tests](../frontend/tests). |

Khi nâng cấp, giữ nguyên thư mục `.data/`, sao lưu riêng tư SQLite và khóa VAPID. Chạy `npm ci` tại gốc để liên kết workspace. Build lại giao diện và khởi động **một** tiến trình backend mới tại cùng địa chỉ. Kiểm tra `/docs` có API v1 và `/api/feed/vn` vẫn phục vụ PWA cũ. Phiên bản SQLite tăng tự động khi khởi động. Xem [cơ chế migration](api-data.md#máy-chủ).

## Ví dụ thay đổi

### Thêm võ sĩ Việt Nam

1. Thêm tên vào mảng [shared/fighters.json](../shared/fighters.json). Backend tạo truy vấn RSS từ file này. Frontend dùng cùng danh sách để chọn bài và tạo nút lọc.
2. Khởi động lại backend để nạp truy vấn. Với giao diện do FastAPI phục vụ, chạy `npm run build` để đưa danh sách mới vào bundle. Cache `young` có thể còn hiệu lực trong 15 phút.
3. Kiểm tra `GET /api/v1/feed/young`, sau đó mở Võ thuật và chọn tên mới. Nút lọc chỉ tìm tên trong tiêu đề đã tải. Nên thử thêm tin trùng tiêu đề ở hai nguồn và một tin không liên quan trong [bài test chọn tin](../frontend/tests/features.test.mjs).

### Thêm chuyên mục RSS

1. Đăng ký khóa trong [sources.py](../backend/app/providers/sources.py). Kiểm tra tên báo trong [news.py](../backend/app/providers/news.py) vì parser dùng tên VnExpress khi nguồn không ghi tên. Với dạng dữ liệu khác, thêm nhánh tại `providers/feeds.py` và định nghĩa schema tương ứng.
2. Thêm nhãn vào `labels` trong [types/feeds.ts](../frontend/src/types/feeds.ts). Khi thêm một chủ đề thông thường, `topics` sẽ cập nhật danh sách tải, bộ lọc và cài đặt. Kiểm tra quy tắc xoay vị trí 5–7 ở `selectBrief()`.
3. Thử cả hồ sơ mới và hồ sơ có `settings.topics` từ trước. Danh sách chủ đề đã lưu sẽ không tự chọn mục mới. Thử feed rỗng, thiếu ảnh và tiêu đề trùng. Đối chiếu trang chủ với kịch bản radio.

### Đổi schema SQLite

Thêm một file SQL có số thứ tự kế tiếp trong [backend/migrations](../backend/migrations). Trình chạy tự quản lý giao dịch và `PRAGMA user_version`. Thay câu SQL trong [repository](../backend/app/repositories/devices.py), cập nhật kiểu dữ liệu, test nâng cấp từ schema trước đó và test khởi tạo mới. Kiểm tra chạy lại migration không làm mất bản ghi. Luôn thử trên DB tạm trước.

## Chẩn đoán nhanh

| Triệu chứng | Kiểm tra theo thứ tự |
| --- | --- |
| Trang gốc 404 nhưng Swagger mở | Chạy `npm run build`, kiểm tra `dist/index.html`, khởi động lại Uvicorn. |
| API v1 trả 404 nhưng API cũ hoạt động | Xác nhận đã khởi động lại backend với đúng môi trường Python và mã mới. |
| Thấy giao diện cũ | Kiểm tra cổng Vite hay cổng 8000. Sau khi sửa `frontend/public/sw.js`, kiểm tra thêm phiên bản service worker đang hoạt động. |
| Thiếu tin hoặc giờ dự báo cũ | Xem từng yêu cầu `/api/v1/feed/{key}`. So sánh `updated`, `stale`, ngày bài và `current.time`. Nếu API đã có bài, kiểm tra `collect`, `cfg.topics` và `selectBrief`. |
| Cache lỗi | Xem cảnh báo `Ignoring invalid cache` hoặc `Failed to refresh`. Backend bỏ qua cache hỏng và thử tải lại. Không xóa cả `.data/`. |
| Thiếu lịch ONE hoặc UFC | Kiểm tra HTML, năm trong tiêu đề ESPN và định dạng ngày. Tách mẫu nhỏ để tái hiện với `events()`. |
| Cài đặt mất hoặc sai | So sánh origin. Kiểm tra từng khóa localStorage trên hồ sơ thử nghiệm. `useStored` hợp nhất các trường mặc định và xử lý lỗi JSON nhưng chưa kiểm tra kiểu từng trường. |
| Không có tiếng radio | Thử phát sau thao tác nhấn, kiểm tra giọng tiếng Việt trên thiết bị. Để trống tên mô hình để tách lỗi Web Speech khỏi lỗi Ollama. |
| Không nhận Push | Kiểm tra HTTPS hoặc localhost, quyền, service worker và POST. Kiểm tra giờ Việt Nam, server trong phút đặt và ngày `sent`. Đổi giờ trong ngày không đặt lại ngày đã gửi. |
| Push khác trang chủ | `tick()` sử dụng tin đầu của `vn` nếu nguồn chưa cũ. Chỉ trình duyệt có danh sách sở thích. |

## Kiểm thử

Chạy từ thư mục gốc sau khi [cài đặt](../README.md#chạy-trên-máy).

```bash
.venv/bin/python -m pytest -q
npm run test:unit
npm run build
```

Để thử giao diện, giữ server đã build tại `127.0.0.1:8000`, mở terminal thứ hai và chạy `npm test`. Cần Google Chrome và đủ tin từ mạng hoặc cache. Muốn thử Vite, chạy `npm run dev -- --host 127.0.0.1` và dùng `MORNING_TEST_URL=http://127.0.0.1:5173/ npm test` nếu Vite chạy ở cổng 5173.

| Bộ kiểm tra | Phạm vi |
| --- | --- |
| [test_devices.py](../backend/tests/test_devices.py) | Migration từ bảng cũ, hai tiền tố API, đăng ký, giờ sai, trùng lịch và hủy đăng ký. Dùng dịch vụ gửi giả. |
| [test_feeds.py](../backend/tests/test_feeds.py) | RSS, ONE, ESPN, cache lỗi, dữ liệu thiếu trường và hai yêu cầu đồng thời. |
| [features.test.mjs](../frontend/tests/features.test.mjs) | Chọn tin, lọc võ sĩ, kịch bản radio, trang phục, giờ Việt Nam và lịch sự kiện. Dùng Node hỗ trợ chạy TypeScript trực tiếp. |
| [check.mjs](../frontend/tests/check.mjs) | Chrome 1360, 390, 320 px. Điều hướng, nhạc, lưu tin, lọc võ sĩ, đổi số tin, đánh dấu tập và mô phỏng thông điệp `morning`. Ảnh thử nghiệm ở `/tmp/glass<width>.jpg`. |

Khi thay đổi Push, thử trên thiết bị được phép dùng. Đặt giờ vài phút phía trước, đóng tab, kiểm tra thông báo và nhấn để về trang chủ. Tắt đăng ký sau khi thử. Không dùng endpoint thật trong test.

## Việc còn lại trước khi mở rộng

- **Bàn giao nhóm** — xác nhận nơi lưu Git, kiểm tra dựng từ bản sao sạch, chuẩn hóa quy tắc định dạng và CI. Giữ `.data/` ngoài mã nguồn.
- **Độ ổn định** — tách dữ liệu Playwright khỏi mạng, kiểm thử trình đọc thật và thông báo trên Android/iPhone.
- **Trước khi mở đăng ký công khai** — xác minh quyền cập nhật hoặc hủy đăng ký, giới hạn tần suất và kiểm tra điều khoản từng nguồn.
- **Trước khi tăng số worker** — tách scheduler hoặc thêm cơ chế nhận việc độc quyền. Kiểm tra hai tiến trình xử lý cùng lịch chỉ gửi một lần và xác định cách xử lý phút bị lỡ.

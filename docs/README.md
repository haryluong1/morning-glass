# Morning Glass cho người tiếp quản dự án

Morning Glass là ứng dụng web cá nhân cho người đọc bản tin sáng tại Hà Nội. Người dùng có thể nghe bản tin, xem thời tiết, theo dõi võ thuật và đặt giờ nhận Web Push. Chế độ khách lưu dữ liệu trên trình duyệt. [Đăng nhập Google](accounts-music.md) cho phép đồng bộ dữ liệu cá nhân giữa các thiết bị.

| Việc cần làm | Bắt đầu ở đâu |
| --- | --- |
| Cài môi trường và chạy ứng dụng | [README gốc](../README.md#chạy-trên-máy) |
| Build Docker, cấu hình volume và kiểm tra Railway | [Triển khai](deployment.md) |
| Tìm file phụ trách một tính năng, hiểu luồng dữ liệu | [Kiến trúc và cấu trúc mã](architecture.md) |
| Xem khóa nguồn tin, định dạng JSON, bảng SQLite và localStorage | [API và dữ liệu](api-data.md) |
| Sửa lỗi, thêm nguồn, kiểm thử, lên kế hoạch tách mã | [Bảo trì và đánh giá khả năng bàn giao](maintenance.md) |

Thư mục `docs/` chứa tài liệu Markdown trong mã nguồn. Đường dẫn [localhost:8000/docs](http://127.0.0.1:8000/docs) mở Swagger UI do FastAPI sinh ra khi backend đang chạy. Swagger mô tả các route và đầu vào. Các dạng dữ liệu mà frontend thực sự đọc được ghi trong [API và dữ liệu](api-data.md).

## Buổi đầu tiếp quản

1. Chạy các lệnh trong README gốc **từ thư mục gốc dự án**. Build trước khi khởi động Uvicorn nếu muốn dùng giao diện ở cổng 8000. Khi chỉ sửa frontend, dùng Vite và giữ backend ở cổng 8000.
2. Mở [nguồn tin trong nước](http://127.0.0.1:8000/api/v1/feed/vn) và [thời tiết](http://127.0.0.1:8000/api/v1/feed/weather). Kiểm tra `data`, `updated` và `stale`. HTTP 200 vẫn có thể đi kèm dữ liệu cũ.
3. Trong một hồ sơ trình duyệt thử nghiệm, đổi số tin từ 5 xuống 3 và tải lại. Theo dõi `settings` trong DevTools → Application → Local Storage. Khi có đủ tin, trang Hôm nay hiển thị 3 bài, còn trang Tin tức vẫn cho phép duyệt các chuyên mục khác.
4. Chọn một tiêu đề trong phản hồi API. Theo nó qua `providers/news.py → services/feeds.py → api/v1/routes.py → useFeeds → collect → selectBrief → StoryList`. So sánh nội dung hiển thị với `buildScript()` dùng cho radio.
5. Chạy kiểm thử theo [hướng dẫn bảo trì](maintenance.md#kiểm-thử). Không cần đăng ký Push thật để chạy các bài kiểm thử hiện có.

## Phạm vi hiện tại

| Khu vực | Hành vi cần giữ khi sửa |
| --- | --- |
| Hôm nay | Thời tiết và AQI tại Hà Nội, gợi ý trang phục, âm lịch, một số ngày lễ, từ tiếng Anh xoay vòng và đánh dấu ngày tập. |
| Tin tức | Mặc định 5 tin, cấu hình từ 1 đến 20. Có thể ít hơn khi nguồn thiếu dữ liệu. Giá vàng là tin thị trường và liên kết PNJ. |
| Võ thuật | Tin về các giải và hai võ sĩ Việt Nam, lịch ONE và UFC. Mở trang nguồn để xem kết quả. |
| Đã lưu | Lưu bản sao bài tóm tắt trong hồ sơ khách hoặc tài khoản, dùng URL để nhận diện. |
| Cài đặt | Mặc định 06:00, giờ về 19h, Push tắt. Cần lưu để áp dụng. |
| Âm thanh | Có 12 bản thu và Coffee Jazz trực tiếp. Nhạc chỉ phát khi người dùng bật. Radio mặc định đọc kịch bản có sẵn. Ollama là tùy chọn khi chạy trên máy cục bộ. |
| Chạy nền | Backend kiểm tra lịch Push. Trình duyệt tạo bản tin cá nhân hóa khi mở app. Service worker chưa lưu giao diện để dùng ngoại tuyến. |

Khi thay đổi hành vi, cập nhật cùng lúc mã, test và trang tài liệu tương ứng. Ví dụ, nếu thay đổi định dạng ngày của một sự kiện, cập nhật cả ví dụ API và quy tắc phân loại sự kiện.

# Kiến trúc và cấu trúc mã

[Chỉ mục](README.md) · [API và dữ liệu](api-data.md) · [Bảo trì](maintenance.md)

Morning Glass là một ứng dụng React và một backend FastAPI phân lớp. Trình duyệt giữ hồ sơ khách, chọn bản tin và phát âm thanh. Máy chủ đồng bộ hồ sơ Google, lấy dữ liệu từ các nguồn ngoài, quản lý đăng ký Push và chạy lịch gửi. Các module dùng chung một tiến trình backend và một SQLite.

```mermaid
flowchart LR
    subgraph Browser["Trình duyệt"]
        App["App.tsx và pages"] --> Hooks["hooks"]
        Hooks --> Features["features"]
        Hooks <--> Store[("localStorage")]
        Features --> Audio["Web Speech và Web Audio"]
        Features -.-> Ollama["Ollama tùy chọn"]
        Hooks --> Client["services/api.ts"]
        Features --> Client
        SW["public/sw.js"] --> App
    end
    subgraph Server["FastAPI"]
        Routes["api/v1/routes.py"] --> News["FeedService"]
        Routes --> Notifications
        Job["scheduler/worker.py"] --> Notifications
        Notifications --> News
        Notifications --> Repo["DeviceRepository"]
        News --> Providers["providers/feeds.py"]
        Notifications --> Push["PushProvider"]
    end
    Client -->|"/api/v1"| Routes
    Repo --> DB[("devices.db")]
    News <--> Cache[("JSON theo nguồn")]
    Providers --> Sources["Open-Meteo, RSS, ONE, ESPN"]
    Push --> Delivery["Dịch vụ Web Push"]
    Delivery --> SW
```

## Bản đồ mã nguồn

```text
.
├── frontend/
│   ├── index.html, vite.config.js, tsconfig.json, package.json
│   ├── public/                  Nền, icon, manifest và service worker
│   ├── src/
│   │   ├── main.tsx             Gắn React vào #root, nạp font và CSS
│   │   ├── App.tsx              Điều hướng và trạng thái dùng giữa các trang
│   │   ├── components/          Header, Greeting, WordCard
│   │   ├── pages/               Home, News, Fighting, Saved, Settings
│   │   ├── features/            news, fighting, weather, radio, notification,
│   │   │                        training và settings
│   │   ├── hooks/               Clock, dashboard, tải nguồn và lưu hồ sơ
│   │   ├── services/api.ts      HTTP client, tiền tố /api/v1
│   │   ├── config/settings.ts   Giá trị mặc định và kiểu Settings
│   │   ├── types/feeds.ts       Chủ đề, kiểu tin và dữ liệu dự báo
│   │   ├── utils/date.ts        Chuyển đổi ngày giờ
│   │   └── style.css            CSS và bố cục responsive
│   └── tests/                   Kiểm thử logic Node và Playwright
├── backend/
│   ├── app/
│   │   ├── main.py              create_app và vòng đời server
│   │   ├── api/v1/              Route HTTP
│   │   ├── core/config.py       Đường dẫn, múi giờ, thời hạn cache
│   │   ├── schemas/             Kiểm tra đầu vào và đầu ra bằng Pydantic
│   │   ├── models/              Dữ liệu thiết bị đến hạn gửi
│   │   ├── services/            Cache nguồn, đăng ký và gửi thông báo
│   │   ├── providers/           Giao tiếp bên ngoài và phân tích HTML, RSS, JSON
│   │   ├── repositories/        Câu lệnh SQL cho thiết bị
│   │   ├── database/            Kết nối SQLite và chạy migration
│   │   └── scheduler/           Vòng lặp chạy lịch
│   ├── migrations/              SQL có phiên bản
│   ├── tests/                   pytest với thư mục dữ liệu tạm
│   └── requirements.txt
├── shared/fighters.json         Danh sách tên dùng chung
├── app.py, requirements.txt     Hỗ trợ các lệnh cũ
├── package.json, package-lock.json
└── docs/
```

## Khởi động và đường dẫn

Npm workspace ở thư mục gốc chuyển các lệnh chạy, build và test tới `frontend`. Vite cho phép đọc mã giao diện, thư viện và `shared/`. Trong chế độ phát triển, các yêu cầu `/api` được chuyển qua cổng 8000. Bản build được ghi vào `dist/` ở gốc như trước. Sửa file trong `frontend/public/` rồi build lại để thay đổi tài sản tĩnh.

[create_app()](../backend/app/main.py) kết nối các lớp và gắn cùng một router cho hai tiền tố API. Nếu có `dist/index.html` khi nạp ứng dụng, FastAPI phục vụ luôn giao diện. Nếu chạy server trước lần build đầu, hãy khởi động lại sau khi build. [config.py](../backend/app/core/config.py) tính đường dẫn từ vị trí mã nguồn. Không cần di chuyển `.data/` vào `backend/`.

Khi bắt đầu vòng đời ứng dụng, backend tạo thư mục dữ liệu nếu thiếu, chạy migration, chuẩn bị khóa và khởi động tác vụ nền. Khi dừng server, tác vụ được hủy. Kiểm thử dùng `create_app(tmp_path, start_scheduler=False)` để tránh chạm dữ liệu thật và gửi thông báo ngoài ý muốn.

## Tìm nơi sửa theo tính năng

| Nhiệm vụ | Điểm vào | Ghi chú |
| --- | --- | --- |
| Thêm trang | [Header](../frontend/src/components/Header.tsx), [App](../frontend/src/App.tsx) | Khai báo tên trang, nhãn và icon trong `navigation`, tạo component trong `pages/` và gắn vào App. Điều hướng dùng tên trang. Tải lại về Hôm nay. |
| Thay mặc định | [settings.ts](../frontend/src/config/settings.ts), [useStored](../frontend/src/hooks/useStored.ts) | Cấu hình lưu trước đó ghi đè giá trị mặc định. Giữ tên ba khóa lưu để duy trì hồ sơ cũ. |
| Sửa form | [SettingsPage](../frontend/src/pages/SettingsPage.tsx), [useSettingsForm](../frontend/src/features/settings/useSettingsForm.ts) | Chỉnh bản nháp rồi lưu. Nếu thao tác Push lỗi, các thay đổi khác trong lần lưu đó cũng chưa được áp dụng. |
| Cập nhật tin | [useFeeds](../frontend/src/hooks/useFeeds.ts), [brief.ts](../frontend/src/features/news/brief.ts) | Phân biệt dữ liệu thô, danh sách xen kẽ và bản tin sau khi lọc. |
| Sửa võ thuật | [fighters.json](../shared/fighters.json), [events.ts](../frontend/src/features/fighting/events.ts), [events.py](../backend/app/providers/events.py) | Tên võ sĩ, lọc bài và phân tích lịch là ba việc riêng. |
| Gợi ý trang phục | [outfit.ts](../frontend/src/features/weather/outfit.ts) | Đầu vào gồm dự báo và giờ về. Hà Nội hiện còn được dùng trong nguồn dữ liệu, phần hiển thị, radio và Push. |
| Tài khoản | [Account.tsx](../frontend/src/features/account/Account.tsx), [sync.ts](../frontend/src/features/account/sync.ts), [API](../backend/app/api/v1/account.py) | [Phiên, hàng đợi và nhập dữ liệu khách](accounts-music.md). |
| Nhạc | [useMusic.ts](../frontend/src/features/music/useMusic.ts), [MusicPage.tsx](../frontend/src/features/music/MusicPage.tsx) | Trình phát, playlist, điều khiển và nguồn bản thu. |
| Radio | [script.ts](../frontend/src/features/radio/script.ts), [useRadio](../frontend/src/features/radio/useRadio.ts) | Kịch bản, giọng đọc và Coffee Jazz tách riêng. App giữ trình phát khi đổi trang. |
| Tập luyện | [TrainingCard](../frontend/src/features/training/TrainingCard.tsx) | Ngày tập được lưu ở trình duyệt hiện tại. |
| Đổi nguồn | [sources.py](../backend/app/providers/sources.py), [providers/feeds.py](../backend/app/providers/feeds.py) | URL, parser, kiểm tra schema và cache thuộc các bước khác nhau. |

## Luồng bản tin sáng

1. `useFeeds` tải song song 12 nguồn khi mở trang, sau mỗi 15 phút, khi trang hiện lại hoặc khi người dùng làm mới. Mỗi kết quả cập nhật riêng. Lần gọi mới trong lúc đang tải được gộp vào lượt hiện tại.
2. FastAPI kiểm tra khóa trong `URLS`. [FeedService](../backend/app/services/feeds.py) đọc cache và gọi provider khi cần. Dữ liệu phải qua [schema theo nguồn](../backend/app/schemas/feeds.py) trước khi được lưu. Xem [quy tắc cache](api-data.md#cache-và-thời-gian).
3. [useDashboard](../frontend/src/hooks/useDashboard.ts) kết hợp dữ liệu và cấu hình. `collect()` lọc tên võ sĩ trong nhóm `young`, đưa bài vào `fight`, gắn `topic`, giữ lần đầu của mỗi tiêu đề rồi xen kẽ nhóm theo thứ tự `labels`.
4. `selectBrief()` lọc theo chuyên mục đã chọn, xoay các vị trí 5–7 theo ngày khi chọn đủ chủ đề rồi lấy tối đa `count` tin. Bộ lọc trong trang Tin tức độc lập với bước này.
5. Danh sách trên trang chủ và `buildScript()` dùng cùng bản tin. Kịch bản còn có thời tiết, AQI và sự kiện sắp tới nếu có. `announce()` chỉ gọi Ollama khi người dùng cấu hình và chạy ở localhost hoặc 127.0.0.1. Khi lỗi hoặc quá 45 giây, ứng dụng đọc kịch bản gốc.

## Luồng thông báo

1. [push.ts](../frontend/src/features/notification/push.ts) xin quyền khi bật, chờ service worker, dùng lại đăng ký hoặc lấy khóa công khai để tạo đăng ký mới. Bật hoặc đổi giờ gửi POST. Tắt gửi DELETE rồi hủy đăng ký trình duyệt nếu có.
2. [worker.py](../backend/app/scheduler/worker.py) gọi `Notifications.tick()` theo giờ Việt Nam và chờ 15 giây sau mỗi lượt. [DeviceRepository](../backend/app/repositories/devices.py) chọn đăng ký trùng phút và chưa gửi trong ngày.
3. [Notifications](../backend/app/services/notifications.py) chỉ tải `weather` và `vn` khi có đăng ký đến hạn. Backend không có sở thích từng thiết bị. Khi gửi thành công, ghi ngày vào `sent`. Nếu dịch vụ Push trả 404 hoặc 410, xóa đăng ký. Lỗi khác có thể được thử lại trong phút đã hẹn.
4. [Service worker](../frontend/public/sw.js) hiện thông báo. Khi nhấn, nó mở trang gốc hoặc gửi thông điệp `morning` cho tab đang có. [useNotifications](../frontend/src/features/notification/useNotifications.ts) chuyển về Hôm nay và làm mới.

**Chạy một worker Uvicorn.** Mỗi tiến trình có vòng gửi độc lập. Hai tiến trình có thể đọc cùng một đăng ký trước khi ghi `sent`. Nếu cả phút hẹn bị bỏ lỡ, hệ thống chưa gửi bù.

import json
from urllib.parse import quote

from ..core.config import ROOT

FIGHTERS = json.loads((ROOT / "shared/fighters.json").read_text(encoding="utf-8"))
LOCATION = "latitude=21.0285&longitude=105.8542&timezone=Asia%2FHo_Chi_Minh"
ESPN = "https://www.espn.com/mma/schedule"
URLS = {
    "weather": (
        f"https://api.open-meteo.com/v1/forecast?{LOCATION}"
        "&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m"
        "&hourly=temperature_2m,precipitation_probability,weather_code,apparent_temperature"
        "&forecast_days=2"
    ),
    "air": f"https://air-quality-api.open-meteo.com/v1/air-quality?{LOCATION}&current=us_aqi,pm2_5",
    "one": "https://www.onefc.com/events/",
    "ufc": ESPN,
}
for key, slug in {
    "vn": "thoi-su",
    "world": "the-gioi",
    "tech": "khoa-hoc-cong-nghe",
    "sport": "the-thao",
    "fun": "giai-tri",
}.items():
    URLS[key] = f"https://vnexpress.net/rss/{slug}.rss"

# Publisher thumbnails remain available when VnExpress is unreachable.
THANH_NIEN_URLS = {
    key: f"https://thanhnien.vn/rss/{slug}.rss"
    for key, slug in {
        "vn": "thoi-su",
        "world": "the-gioi",
        "tech": "cong-nghe",
        "sport": "the-thao",
        "fun": "giai-tri",
    }.items()
}

FALLBACK_URLS = {
    key: f"https://news.google.com/rss/headlines/section/topic/{topic}?hl=vi&gl=VN&ceid=VN:vi"
    for key, topic in {
        "vn": "NATION",
        "world": "WORLD",
        "tech": "TECHNOLOGY",
        "sport": "SPORTS",
        "fun": "ENTERTAINMENT",
    }.items()
}

for key, query in {
    "young": " OR ".join(f'"{name}"' for name in FIGHTERS) + " MMA",
    "fight": 'UFC OR "ONE Championship" OR "Muay Thái" OR "LION Championship"',
    "gold": '"giá vàng" SJC',
}.items():
    URLS[key] = (
        f"https://news.google.com/rss/search?q={quote(query)}&hl=vi&gl=VN&ceid=VN:vi"
    )

for fighter in json.loads(
    (ROOT / "shared/watch-fighters.json").read_text(encoding="utf-8")
):
    names = " OR ".join(f'"{name}"' for name in (fighter["name"], *fighter["aliases"]))
    query = f"({names})"
    URLS["fighter-" + fighter["id"]] = (
        f"https://news.google.com/rss/search?q={quote(query)}&hl=vi&gl=VN&ceid=VN:vi"
    )

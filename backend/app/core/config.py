from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[3]
DATA = ROOT / ".data"
DIST = ROOT / "dist"
MIGRATIONS = ROOT / "backend" / "migrations"
VN = ZoneInfo("Asia/Ho_Chi_Minh")
CACHE_SECONDS = 900
RETRY_SECONDS = 90
POLL_SECONDS = 15

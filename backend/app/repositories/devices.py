from datetime import datetime
from pathlib import Path

from ..database.sqlite import connect
from ..models.device import ScheduledDevice


class DeviceRepository:
    def __init__(self, path: Path):
        self.path = path

    def save(self, endpoint: str, info: str, alarm: str) -> None:
        # Keep sent when the same browser edits its alarm after delivery.
        with connect(self.path) as db:
            db.execute(
                """INSERT INTO devices(endpoint, info, alarm) VALUES (?, ?, ?)
                   ON CONFLICT(endpoint) DO UPDATE SET
                       info = excluded.info, alarm = excluded.alarm""",
                (endpoint, info, alarm),
            )

    def remove(self, endpoint: str) -> None:
        with connect(self.path) as db:
            db.execute("DELETE FROM devices WHERE endpoint = ?", (endpoint,))

    def due(self, now: datetime) -> list[ScheduledDevice]:
        with connect(self.path) as db:
            rows = db.execute(
                "SELECT endpoint, info FROM devices WHERE alarm = ? AND sent != ?",
                (now.strftime("%H:%M"), now.date().isoformat()),
            )
            return [ScheduledDevice(*row) for row in rows]

    def mark_sent(self, endpoint: str, day: str) -> None:
        with connect(self.path) as db:
            db.execute("UPDATE devices SET sent = ? WHERE endpoint = ?", (day, endpoint))

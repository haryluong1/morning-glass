from datetime import datetime, timedelta
from uuid import uuid4

import pytest
from pydantic import ValidationError

from backend.app.core.config import MIGRATIONS, VN
from backend.app.database.sqlite import connect, migrate
from backend.app.repositories.accounts import Accounts
from backend.app.schemas.account import Operation, Workout


def sample_workout():
    return {
        "id": str(uuid4()),
        "day": datetime.now(VN).date().isoformat(),
        "notes": "Tập buổi sáng",
        "exercises": [
            {"kind": "martial", "name": "Bao cát", "rounds": 4, "roundSeconds": 180},
            {"kind": "cardio", "name": "Chạy", "durationMinutes": 20, "distanceKm": 2.5},
            {"kind": "strength", "name": "Squat", "sets": 3, "reps": 10, "weightKg": 20},
        ],
    }


def test_workout_validation():
    row = sample_workout()
    assert Workout.model_validate(row).notes == row["notes"]
    future = (datetime.now(VN).date() + timedelta(days=1)).isoformat()
    for overrides in (
        {"day": future},
        {"exercises": []},
        {"exercises": [{"name": "X", "kind": "strength", "sets": 0, "reps": 3}]},
        {"exercises": [{"name": " ", "kind": "cardio", "durationMinutes": 15}]},
        {"exercises": [{"name": "X", "kind": "martial", "rounds": 3, "roundSeconds": 0}]},
    ):
        with pytest.raises(ValidationError):
            Workout.model_validate({**row, **overrides})


def test_workout_migration_sync_and_tombstones(tmp_path):
    path = tmp_path / "devices.db"
    with connect(path) as db:
        for file in ("001_devices.sql", "002_accounts_and_sync.sql"):
            db.executescript((MIGRATIONS / file).read_text(encoding="utf-8"))
        db.execute("PRAGMA user_version = 2")

    repo = Accounts(path)
    first = repo.login({"sub": "first", "email": "first@example.org"})
    second = repo.login({"sub": "second", "email": "second@example.org"})
    uid = repo.current(first)["id"]
    other_uid = repo.current(second)["id"]
    with connect(path) as db:
        db.execute("INSERT INTO training_logs VALUES(?,?,1)", (uid, "2026-12-20"))
    migrate(path)
    assert repo.sync(uid)["training"] == ["2026-12-20"]
    assert repo.sync(uid)["workouts"] == []

    def sync(*, importing=False, **fields):
        operation = Operation(id=uuid4(), **fields)
        return repo.sync(uid, (operation,), importing=importing)

    row, same_day = sample_workout(), sample_workout()
    result = sync(workouts=[row], settings={"trainingGoalDays": 4})
    assert result["settings"]["trainingGoalDays"] == 4
    assert result["workouts"][0]["id"] == row["id"]
    assert len(sync(workouts=[same_day], importing=True)["workouts"]) == 2
    assert repo.sync(other_uid)["workouts"] == []

    edited = {**row, "notes": "Đã sửa"}
    result = sync(workouts=[edited])
    assert len(result["workouts"]) == 2
    assert next(item for item in result["workouts"] if item["id"] == row["id"])["notes"] == "Đã sửa"
    assert sync(removedWorkouts=[row["id"]])["workouts"][0]["id"] == same_day["id"]
    assert len(sync(workouts=[row], importing=True)["workouts"]) == 1
    assert len(sync(workouts=[edited])["workouts"]) == 1
    assert repo.sync(uid)["training"] == ["2026-12-20"]

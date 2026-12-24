import hashlib
import json
import secrets
import time
from pathlib import Path
from uuid import uuid4

from ..database.sqlite import connect
from ..schemas.account import Operation

SESSION_TTL = 30 * 86400


def digest(token: str):
    return hashlib.sha256(token.encode()).hexdigest()


class Accounts:
    def __init__(self, path: Path):
        self.path = path

    def login(self, claims, previous=""):
        token = secrets.token_urlsafe(32)
        now = int(time.time())
        with connect(self.path) as db:
            db.execute(
                "DELETE FROM sessions WHERE token_hash=? OR expires<=?",
                (digest(previous), now),
            )
            uid = db.execute(
                """INSERT INTO users(id,google_sub,email,name) VALUES(?,?,?,?)
                ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,name=excluded.name
                RETURNING id""",
                (str(uuid4()), claims["sub"], claims["email"], claims.get("name", "")),
            ).fetchone()[0]
            db.execute(
                "INSERT INTO sessions VALUES(?,?,?)",
                (digest(token), uid, now + SESSION_TTL),
            )
        return token

    def current(self, token):
        if not token:
            return None
        with connect(self.path) as db:
            row = db.execute(
                """SELECT id,name,email FROM users JOIN sessions ON users.id=sessions.user_id
                WHERE token_hash=? AND expires>?""",
                (digest(token), time.time()),
            ).fetchone()
        return dict(zip(("id", "name", "email"), row)) if row else None

    def logout(self, token):
        with connect(self.path) as db:
            db.execute("DELETE FROM sessions WHERE token_hash=?", (digest(token),))

    def sync(
        self,
        uid: str,
        operations: tuple[Operation, ...] = (),
        *,
        importing=False,
        base=None,
    ):
        with connect(self.path) as db:
            db.execute("BEGIN IMMEDIATE" if operations else "BEGIN")
            rev = db.execute(
                "SELECT revision FROM users WHERE id=?", (uid,)
            ).fetchone()[0]
            conflict = base is not None and base != rev
            for op in operations:
                inserted = db.execute(
                    "INSERT OR IGNORE INTO sync_operations VALUES(?,?)",
                    (uid, str(op.id)),
                )
                if not inserted.rowcount:
                    continue
                rev += 1
                self._apply(db, uid, op, rev, importing)
                db.execute("UPDATE users SET revision=? WHERE id=?", (rev, uid))
            return self._snapshot(db, uid, rev, conflict)

    @staticmethod
    def _apply(db, uid, op, revision, importing):
        # Imports only add missing records. Tombstones prevent old guest data resurfacing.
        prefs = op.settings.model_dump(exclude_none=True)
        if prefs and (not importing or revision == 1):
            db.execute(
                """INSERT INTO user_settings VALUES(?,?)
            ON CONFLICT(user_id) DO UPDATE SET preferences=json_patch(preferences,excluded.preferences)""",
                (uid, json.dumps(prefs)),
            )
        for row in op.saved:
            db.execute(
                "INSERT OR IGNORE INTO saved_articles VALUES(?,?,?,?)"
                if importing
                else "INSERT OR REPLACE INTO saved_articles VALUES(?,?,?,?)",
                (uid, row.url, row.model_dump_json(), revision),
            )
        if not importing:
            db.executemany(
                "INSERT OR REPLACE INTO saved_articles VALUES(?,?,NULL,?)",
                ((uid, url, revision) for url in op.removed),
            )
        db.executemany(
            "INSERT OR IGNORE INTO workout_logs VALUES(?,?,?)"
            if importing
            else """INSERT INTO workout_logs VALUES(?,?,?)
            ON CONFLICT(user_id,workout_id) DO UPDATE SET workout=excluded.workout
            WHERE workout_logs.workout IS NOT NULL""",
            (
                (uid, str(workout.id), workout.model_dump_json(exclude_none=True))
                for workout in op.workouts
            ),
        )
        if not importing:
            db.executemany(
                """INSERT INTO workout_logs VALUES(?,?,NULL)
                ON CONFLICT(user_id,workout_id) DO UPDATE SET workout=NULL""",
                ((uid, str(workout_id)) for workout_id in op.removedWorkouts),
            )
        for table, items in (
            ("training_logs", op.training),
            ("favorite_tracks", op.favorites),
        ):
            action = "IGNORE" if importing else "REPLACE"
            db.executemany(
                f"INSERT OR {action} INTO {table} VALUES(?,?,?)",
                (
                    (uid, str(key), active)
                    for key, active in items.items()
                    if active or not importing
                ),
            )

    @staticmethod
    def _snapshot(db, uid, rev, conflict):
        prefs = db.execute(
            "SELECT preferences FROM user_settings WHERE user_id=?", (uid,)
        ).fetchone()

        def values(query):
            return [row[0] for row in db.execute(query, (uid,))]

        articles = values(
            "SELECT article FROM saved_articles WHERE user_id=? AND article IS NOT NULL ORDER BY revision DESC,rowid"
        )
        return dict(
            revision=rev,
            merged=conflict,
            settings=json.loads(prefs[0]) if prefs else {},
            saved=[json.loads(item) for item in articles],
            training=values(
                "SELECT day FROM training_logs WHERE user_id=? AND active=1 ORDER BY day"
            ),
            workouts=[
                json.loads(item)
                for item in values(
                    "SELECT workout FROM workout_logs WHERE user_id=? AND workout IS NOT NULL ORDER BY rowid DESC"
                )
            ],
            favorites=values(
                "SELECT track FROM favorite_tracks WHERE user_id=? AND active=1 ORDER BY track"
            ),
        )

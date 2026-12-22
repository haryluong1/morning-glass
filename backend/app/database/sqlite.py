import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
from pathlib import Path

from ..core.config import MIGRATIONS


@contextmanager
def connect(path: Path) -> Iterator[sqlite3.Connection]:
    with closing(sqlite3.connect(path)) as db, db:
        db.execute("PRAGMA foreign_keys = ON")
        yield db


def migrate(path: Path) -> None:
    """Apply ordered SQL scripts and version each change in the same transaction."""
    scripts = sorted(MIGRATIONS.glob("[0-9][0-9][0-9]_*.sql"))
    with connect(path) as db:
        current = db.execute("PRAGMA user_version").fetchone()[0]
        if not scripts or current > len(scripts):
            raise RuntimeError("Missing migrations or unsupported database version")
        for version, script in enumerate(scripts, 1):
            if int(script.name[:3]) != version:
                raise RuntimeError(f"Unexpected migration order at {script.name}")
            if version > current:
                sql = script.read_text(encoding="utf-8")
                db.executescript(
                    f"BEGIN IMMEDIATE;\n{sql}\nPRAGMA user_version = {version};\nCOMMIT;"
                )

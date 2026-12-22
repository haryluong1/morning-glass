-- Existing installations already have this table, with user_version = 0.
CREATE TABLE IF NOT EXISTS devices (
    endpoint TEXT PRIMARY KEY,
    info TEXT,
    alarm TEXT,
    sent TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS devices_alarm ON devices(alarm);

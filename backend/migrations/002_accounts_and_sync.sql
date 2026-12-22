CREATE TABLE users(
    id TEXT PRIMARY KEY,
    google_sub TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE sessions(
    token_hash TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    expires INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE TABLE user_settings(
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    preferences TEXT NOT NULL
);
CREATE TABLE saved_articles(
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    url TEXT NOT NULL, article TEXT, revision INTEGER NOT NULL,
    PRIMARY KEY(user_id,url)
);
CREATE TABLE training_logs(
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    day TEXT NOT NULL, active INTEGER NOT NULL,
    PRIMARY KEY(user_id,day)
);
CREATE TABLE favorite_tracks(
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    track TEXT NOT NULL, active INTEGER NOT NULL,
    PRIMARY KEY(user_id,track)
);
CREATE TABLE sync_operations(
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    operation_id TEXT NOT NULL,
    PRIMARY KEY(user_id,operation_id)
);

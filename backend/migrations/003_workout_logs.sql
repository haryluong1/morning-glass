CREATE TABLE workout_logs(
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workout_id TEXT NOT NULL,
    workout TEXT,
    PRIMARY KEY(user_id, workout_id)
);

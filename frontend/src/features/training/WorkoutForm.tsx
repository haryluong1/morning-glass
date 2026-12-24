import { useRef, useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import {
  exerciseKinds,
  parseRoundTime,
  roundTime,
  type Exercise,
  type ExerciseKind,
  type Workout,
} from "./workouts";

function exerciseDraft(key: number, exercise?: Exercise) {
  return {
    key,
    kind: exercise?.kind ?? "martial",
    name: exercise?.name ?? "",
    sets: exercise?.kind === "strength" ? String(exercise.sets) : "",
    reps: exercise?.kind === "strength" ? String(exercise.reps) : "",
    weight:
      exercise?.kind === "strength" ? String(exercise.weightKg ?? "") : "",
    rounds: exercise?.kind === "martial" ? String(exercise.rounds) : "",
    roundTime:
      exercise?.kind === "martial" ? roundTime(exercise.roundSeconds) : "",
    minutes:
      exercise?.kind === "cardio" ? String(exercise.durationMinutes) : "",
    distance:
      exercise?.kind === "cardio" ? String(exercise.distanceKm ?? "") : "",
  };
}
type Draft = ReturnType<typeof exerciseDraft>;

function exerciseFromDraft(draft: Draft): Exercise | null {
  const name = draft.name.trim();
  if (!name) return null;
  switch (draft.kind) {
    case "strength":
      return {
        kind: draft.kind,
        name,
        sets: Number(draft.sets),
        reps: Number(draft.reps),
        ...(draft.weight === "" ? {} : { weightKg: Number(draft.weight) }),
      };
    case "martial": {
      const roundSeconds = parseRoundTime(draft.roundTime);
      return roundSeconds
        ? { kind: draft.kind, name, rounds: Number(draft.rounds), roundSeconds }
        : null;
    }
    case "cardio":
      return {
        kind: draft.kind,
        name,
        durationMinutes: Number(draft.minutes),
        ...(draft.distance === ""
          ? {}
          : { distanceKm: Number(draft.distance) }),
      };
  }
}

export function WorkoutForm({
  today,
  workout,
  onSave,
  onCancel,
}: {
  today: string;
  workout?: Workout;
  onSave: (workout: Workout) => boolean;
  onCancel: () => void;
}) {
  const [day, setDay] = useState(workout?.day ?? today);
  const [notes, setNotes] = useState(workout?.notes ?? "");
  const [drafts, setDrafts] = useState(
    () =>
      workout?.exercises.map((exercise, i) => exerciseDraft(i, exercise)) ?? [
        exerciseDraft(0),
      ],
  );
  const key = useRef(drafts.length);
  const [error, setError] = useState("");

  function update(id: number, patch: Partial<Draft>) {
    setDrafts((rows) =>
      rows.map((row) => (row.key === id ? { ...row, ...patch } : row)),
    );
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const exercises: Exercise[] = [];
    for (const [index, draft] of drafts.entries()) {
      const exercise = exerciseFromDraft(draft);
      if (!exercise) {
        setError(
          draft.name.trim()
            ? `Bài ${index + 1} cần thời gian hiệp hợp lệ, ví dụ 3:00.`
            : `Nhập tên cho bài ${index + 1}.`,
        );
        return;
      }
      exercises.push(exercise);
    }
    if (
      !onSave({
        id: workout?.id ?? crypto.randomUUID(),
        day,
        notes: notes.trim(),
        exercises,
      })
    ) {
      setError("Chưa lưu được buổi tập. Vui lòng thử lại.");
    }
  }

  return (
    <form className="glass workout-form" onSubmit={submit}>
      <h2>{workout ? "Sửa buổi tập" : "Ghi buổi tập"}</h2>
      <label className="workout-day">
        Ngày tập
        <input
          autoFocus
          type="date"
          min="1900-01-01"
          max={today}
          required
          value={day}
          onChange={(event) => setDay(event.target.value)}
        />
      </label>
      {drafts.map((draft, index) => (
        <fieldset key={draft.key} className="exercise-fields">
          <legend>Bài {index + 1}</legend>
          <div className="exercise-grid">
            <label className="exercise-name">
              Tên bài
              <input
                value={draft.name}
                maxLength={100}
                required
                onChange={(event) =>
                  update(draft.key, { name: event.target.value })
                }
              />
            </label>
            <label className="exercise-name">
              Loại bài
              <select
                value={draft.kind}
                onChange={(event) =>
                  update(draft.key, {
                    kind: event.target.value as ExerciseKind,
                  })
                }
              >
                {Object.entries(exerciseKinds).map(([kind, label]) => (
                  <option value={kind} key={kind}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {draft.kind === "strength" && (
              <>
                <label>
                  Số hiệp
                  <input
                    type="number"
                    min={1}
                    max={99}
                    required
                    value={draft.sets}
                    onChange={(event) =>
                      update(draft.key, { sets: event.target.value })
                    }
                  />
                </label>
                <label>
                  Số lần mỗi hiệp
                  <input
                    type="number"
                    min={1}
                    max={999}
                    required
                    value={draft.reps}
                    onChange={(event) =>
                      update(draft.key, { reps: event.target.value })
                    }
                  />
                </label>
                <label>
                  Mức tạ (kg, tuỳ chọn)
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step="any"
                    value={draft.weight}
                    onChange={(event) =>
                      update(draft.key, { weight: event.target.value })
                    }
                  />
                </label>
              </>
            )}
            {draft.kind === "martial" && (
              <>
                <label>
                  Số hiệp
                  <input
                    type="number"
                    min={1}
                    max={99}
                    required
                    value={draft.rounds}
                    onChange={(event) =>
                      update(draft.key, { rounds: event.target.value })
                    }
                  />
                </label>
                <label>
                  Thời gian mỗi hiệp
                  <input
                    inputMode="text"
                    placeholder="3:00"
                    maxLength={5}
                    required
                    value={draft.roundTime}
                    onChange={(event) =>
                      update(draft.key, { roundTime: event.target.value })
                    }
                  />
                </label>
              </>
            )}
            {draft.kind === "cardio" && (
              <>
                <label>
                  Thời lượng (phút)
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    required
                    value={draft.minutes}
                    onChange={(event) =>
                      update(draft.key, { minutes: event.target.value })
                    }
                  />
                </label>
                <label>
                  Quãng đường (km, tuỳ chọn)
                  <input
                    type="number"
                    min={0.01}
                    max={1000}
                    step="any"
                    value={draft.distance}
                    onChange={(event) =>
                      update(draft.key, { distance: event.target.value })
                    }
                  />
                </label>
              </>
            )}
          </div>
          {drafts.length > 1 && (
            <button
              type="button"
              className="remove-exercise"
              aria-label={`Bỏ bài ${index + 1}`}
              onClick={() =>
                setDrafts((rows) => rows.filter((row) => row.key !== draft.key))
              }
            >
              <Trash2 size={14} />
              Bỏ bài
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        className="training-secondary"
        disabled={drafts.length >= 30}
        onClick={() => {
          const next = exerciseDraft(key.current++);
          setDrafts((rows) => [...rows, next]);
        }}
      >
        <Plus size={16} /> Thêm bài tập
      </button>
      <label className="workout-notes">
        Ghi chú (tuỳ chọn)
        <textarea
          rows={3}
          maxLength={1000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="training-actions">
        <button type="submit" className="primary">
          <Check size={16} /> Lưu buổi tập
        </button>
        <button type="button" className="training-secondary" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </form>
  );
}

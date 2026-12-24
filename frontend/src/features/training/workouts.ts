export const exerciseKinds = {
  martial: "Võ thuật",
  cardio: "Cardio",
  strength: "Thể lực",
};

export type ExerciseKind = keyof typeof exerciseKinds;
export type Exercise = { name: string } & (
  | { kind: "strength"; sets: number; reps: number; weightKg?: number }
  | { kind: "martial"; rounds: number; roundSeconds: number }
  | { kind: "cardio"; durationMinutes: number; distanceKm?: number }
);
export type Workout = {
  id: string;
  day: string;
  notes: string;
  exercises: Exercise[];
};

const dayMs = 86_400_000;

// Work with date-only keys and UTC arithmetic. The caller gives us today's
// key in Vietnam time, so the browser's local timezone has no effect here.
export function weekDays(day: string) {
  const date = new Date(day + "T00:00:00Z");
  const first = date.getTime() - ((date.getUTCDay() + 6) % 7) * dayMs;
  return Array.from({ length: 7 }, (_, index) =>
    new Date(first + index * dayMs).toISOString().slice(0, 10),
  );
}

export function activeTrainingDays(
  quickDays: string[],
  workouts: Workout[],
  today?: string,
) {
  const days = [...quickDays, ...workouts.map((workout) => workout.day)];
  return new Set(today ? days.filter((day) => day <= today) : days);
}

export function roundTime(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function parseRoundTime(value: string) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  const seconds = Number(match[1]) * 60 + Number(match[2]);
  return seconds > 0 && seconds <= 3600 ? seconds : null;
}

export function exerciseDetail(exercise: Exercise): string {
  switch (exercise.kind) {
    case "strength":
      return (
        `${exercise.sets} hiệp × ${exercise.reps} lần` +
        (exercise.weightKg === undefined
          ? ""
          : ` · ${exercise.weightKg.toLocaleString("vi-VN")} kg`)
      );
    case "martial":
      return `${exercise.rounds} hiệp × ${roundTime(exercise.roundSeconds)}`;
    case "cardio":
      return (
        `${exercise.durationMinutes} phút` +
        (exercise.distanceKm === undefined
          ? ""
          : ` · ${exercise.distanceKm.toLocaleString("vi-VN")} km`)
      );
  }
}

import { useState } from "react";
import { CalendarDays, Check, ChevronDown, Dumbbell, Plus } from "lucide-react";
import { useAccount } from "../features/account/Account";
import { MealPlanner } from "../features/training/MealPlanner";
import { WorkoutForm } from "../features/training/WorkoutForm";
import {
  activeTrainingDays,
  exerciseDetail,
  exerciseKinds,
  weekDays,
  type Workout,
} from "../features/training/workouts";
import "../features/training/training.css";

const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function formatDay(day: string) {
  return day.split("-").reverse().join("/");
}

export function TrainingPage({ today }: { today: string }) {
  const {
    user,
    cfg,
    setCfg,
    workouts,
    saveWorkout,
    removeWorkout,
    log,
    record,
  } = useAccount();
  const [section, setSection] = useState<"journal" | "meals">("journal");
  const [editor, setEditor] = useState<"new" | Workout | null>(null);
  const [pendingDelete, confirmDelete] = useState<string | null>(null);
  const [limit, setLimit] = useState(10);
  const [message, show] = useState("");
  const days = activeTrainingDays(log, workouts, today);
  const week = weekDays(today);
  const completed = week.filter((day) => days.has(day)).length;
  const goal = cfg.trainingGoalDays;
  const byDay = new Map<string, Workout[]>();
  for (const workout of workouts) {
    const group = byDay.get(workout.day);
    if (group) group.push(workout);
    else byDay.set(workout.day, [workout]);
  }
  const history = [...days].sort((a, b) => b.localeCompare(a));

  function openEditor(workout: "new" | Workout) {
    setEditor(workout);
    confirmDelete(null);
    show("");
  }

  function save(workout: Workout) {
    if (!saveWorkout(workout)) return false;
    setEditor(null);
    show("Đã lưu buổi tập.");
    return true;
  }

  function remove(id: string) {
    if (removeWorkout(id)) {
      confirmDelete(null);
      if (editor && editor !== "new" && editor.id === id) setEditor(null);
      show("Đã xóa buổi tập.");
    } else {
      show("Chưa xóa được buổi tập.");
    }
  }

  return (
    <>
      <div
        className="chips training-sections"
        role="group"
        aria-label="Chọn nội dung luyện tập"
      >
        <button
          className={section === "journal" ? "active" : ""}
          aria-pressed={section === "journal"}
          onClick={() => setSection("journal")}
        >
          Nhật ký tập
        </button>
        <button
          className={section === "meals" ? "active" : ""}
          aria-pressed={section === "meals"}
          onClick={() => setSection("meals")}
        >
          Bữa ăn
        </button>
      </div>
      {section === "meals" ? (
        <MealPlanner profile={user?.id ?? "guest"} />
      ) : (
        <div className="training-board">
          <div className="training-compose">
            <section className="glass training-week">
              <h2>
                <Dumbbell /> Mục tiêu tuần
              </h2>
              <p className="training-period">
                {formatDay(week[0])} – {formatDay(week[6])}
              </p>
              <p className="training-count">
                <strong>
                  {completed}/{goal}
                </strong>{" "}
                ngày tập
              </p>
              <progress
                value={Math.min(completed, goal)}
                max={goal}
                aria-label="Tiến độ mục tiêu tuần"
              />
              <ol
                className="training-days"
                aria-label="Ngày tập trong tuần này"
              >
                {week.map((day, index) => (
                  <li
                    key={day}
                    data-done={days.has(day)}
                    aria-current={day === today ? "date" : undefined}
                  >
                    <span>{weekdays[index]}</span>
                    <span
                      className="training-day-dot"
                      aria-label={
                        formatDay(day) +
                        (days.has(day) ? ", đã tập" : ", chưa ghi tập")
                      }
                    >
                      {days.has(day) ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        Number(day.slice(8))
                      )}
                    </span>
                  </li>
                ))}
              </ol>
              <label className="training-goal-label">
                Số ngày tập mỗi tuần
                <select
                  value={goal}
                  onChange={(event) => {
                    show(
                      setCfg({
                        ...cfg,
                        trainingGoalDays: Number(event.target.value),
                      })
                        ? "Đã lưu mục tiêu tuần."
                        : "Chưa lưu được mục tiêu tuần.",
                    );
                  }}
                >
                  {Array.from({ length: 7 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1} ngày
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="primary"
                onClick={() => openEditor("new")}
                disabled={editor === "new"}
              >
                <Plus size={18} /> Ghi buổi tập
              </button>
              <p className="training-status" role="status">
                {message}
              </p>
            </section>
            {editor && (
              <WorkoutForm
                key={editor === "new" ? "new" : editor.id}
                today={today}
                workout={editor === "new" ? undefined : editor}
                onSave={save}
                onCancel={() => setEditor(null)}
              />
            )}
          </div>

          <section className="glass training-history">
            <h2>
              <CalendarDays /> Lịch sử luyện tập
            </h2>
            {history.length === 0 && (
              <p>Buổi tập bạn lưu sẽ xuất hiện ở đây.</p>
            )}
            {history.slice(0, limit).map((day) => (
              <div className="training-history-day" key={day}>
                <h3>
                  {formatDay(day)}
                  {day === today && <small> · Hôm nay</small>}
                </h3>
                {byDay.get(day)?.map((workout) => (
                  <details className="workout-entry" key={workout.id}>
                    <summary>
                      <span>
                        <strong>{workout.exercises[0].name}</strong>
                        <small>{workout.exercises.length} bài tập</small>
                      </span>
                      <ChevronDown size={17} aria-hidden="true" />
                    </summary>
                    <ul>
                      {workout.exercises.map((exercise, index) => (
                        <li key={index}>
                          <strong>{exercise.name}</strong>
                          <small>
                            {exerciseKinds[exercise.kind]} ·{" "}
                            {exerciseDetail(exercise)}
                          </small>
                        </li>
                      ))}
                    </ul>
                    {workout.notes && (
                      <p className="workout-note">{workout.notes}</p>
                    )}
                    {pendingDelete === workout.id ? (
                      <div className="training-actions">
                        <p>Xóa buổi tập này?</p>
                        <button
                          type="button"
                          className="training-danger"
                          onClick={() => remove(workout.id)}
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          className="training-secondary"
                          onClick={() => confirmDelete(null)}
                        >
                          Giữ lại
                        </button>
                      </div>
                    ) : (
                      <div className="training-actions">
                        <button
                          type="button"
                          className="training-secondary"
                          onClick={() => openEditor(workout)}
                        >
                          Sửa buổi tập
                        </button>
                        <button
                          type="button"
                          className="training-danger"
                          onClick={() => confirmDelete(workout.id)}
                        >
                          Xóa buổi tập
                        </button>
                      </div>
                    )}
                  </details>
                ))}
                {!byDay.has(day) && (
                  <div className="training-quick">
                    <small>
                      <Check size={15} /> Đã đánh dấu
                    </small>
                    <button
                      type="button"
                      onClick={() => {
                        show(
                          record(log.filter((marked) => marked !== day))
                            ? "Đã bỏ đánh dấu."
                            : "Chưa bỏ được đánh dấu.",
                        );
                      }}
                    >
                      Bỏ đánh dấu
                    </button>
                  </div>
                )}
              </div>
            ))}
            {history.length > limit && (
              <button
                type="button"
                className="training-secondary"
                onClick={() => setLimit(limit + 10)}
              >
                Xem thêm
              </button>
            )}
          </section>
        </div>
      )}
    </>
  );
}

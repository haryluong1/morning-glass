import { ChevronRight, Dumbbell, Check } from "lucide-react";
import { useAccount } from "../account/Account";
import { activeTrainingDays } from "./workouts";
export function TrainingCard({
  day,
  onOpen,
}: {
  day: string;
  onOpen: () => void;
}) {
  const { log, record, workouts } = useAccount();
  const done = log.includes(day);
  const detailedToday = workouts.some((workout) => workout.day === day);
  const recentlyActive = [...activeTrainingDays(log, workouts, day)].filter(
    (date) => Date.parse(day) - Date.parse(date) < 7 * 86400000,
  );
  return (
    <section className="glass">
      <div className="row">
        <h2>
          <Dumbbell /> Luyện tập
        </h2>
        <button onClick={onOpen}>
          Nhật ký <ChevronRight size={16} />
        </button>
      </div>
      <p>{recentlyActive.length}/7 ngày gần đây</p>
      {detailedToday ? (
        <p>Đã có buổi tập hôm nay.</p>
      ) : (
        <button
          className="primary"
          aria-pressed={done}
          onClick={() =>
            record(done ? log.filter((d) => d !== day) : [...log, day])
          }
        >
          <Check size={16} />
          {done ? "Đã tập hôm nay" : "Ghi nhận buổi tập"}
        </button>
      )}
    </section>
  );
}

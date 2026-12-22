import { Dumbbell, Check } from "lucide-react";
import { useStored } from "../../hooks/useStored";
export function TrainingCard({ day }: { day: string }) {
  const [log, record] = useStored<string[]>("training", []);
  const done = log.includes(day);
  return (
    <section className="glass">
      <h2>
        <Dumbbell />
        Tập luyện
      </h2>
      <p>
        {
          log.filter((d) => Date.parse(day) - Date.parse(d) < 7 * 86400000)
            .length
        }
        /7 ngày gần đây
      </p>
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
    </section>
  );
}

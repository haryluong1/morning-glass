import { BookOpen, Volume2 } from "lucide-react";
export const words = [
  ["resilience", "khả năng phục hồi", "Resilience grows with practice."],
  ["discipline", "tính kỷ luật", "Discipline builds good habits."],
  [
    "footwork",
    "kỹ thuật di chuyển chân",
    "She works on her footwork every day.",
  ],
  ["composure", "sự điềm tĩnh", "He kept his composure under pressure."],
  ["breakthrough", "bước đột phá", "The team made a breakthrough."],
  ["momentum", "đà tiến bộ", "Keep the momentum going."],
  ["consistency", "sự nhất quán", "Consistency matters more than speed."],
  ["endurance", "sức bền", "Running improves endurance."],
  ["agility", "sự nhanh nhẹn", "Boxers need agility."],
  ["curiosity", "sự tò mò", "Curiosity leads to discovery."],
  ["contender", "ứng cử viên tranh đai", "She is a top contender."],
  ["focus", "sự tập trung", "Training takes focus."],
  ["balance", "sự cân bằng", "Keep your balance."],
  ["progress", "sự tiến bộ", "Small steps lead to progress."],
];
export function WordCard({
  day,
  speak,
}: {
  day: string;
  speak: (lines: string[], lang: string) => void;
}) {
  const word = words[Math.floor(Date.parse(day) / 86400000) % words.length];
  return (
    <section className="glass">
      <h2>
        <BookOpen />
        Từ vựng hôm nay
      </h2>
      <h2 className="word">
        {word[0]}
        <button aria-label="Phát âm" onClick={() => speak([word[0]], "en-US")}>
          <Volume2 size={18} />
        </button>
      </h2>
      {word[1]}
      <p>{word[2]}</p>
    </section>
  );
}

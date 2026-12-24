import { useState } from "react";
import { Target, Utensils } from "lucide-react";
import { useStored } from "../../hooks/useStored";

const occasions = {
  breakfast: "Bữa sáng",
  main: "Bữa trưa hoặc tối",
  snack: "Bữa phụ",
};
const meals = [
  {
    id: "eggs",
    occasion: "breakfast",
    title: "Bánh mì trứng và sữa",
    dishes: [
      ["Bánh mì trứng", 20000],
      ["Sữa tươi", 9000],
      ["Chuối", 4000],
    ],
  },
  {
    id: "oats",
    occasion: "breakfast",
    title: "Yến mạch chuối và sữa chua",
    dishes: [
      ["Yến mạch nấu sữa", 21000],
      ["Chuối", 4000],
      ["Sữa chua", 7000],
    ],
  },
  {
    id: "chicken",
    occasion: "main",
    title: "Cơm gà trứng và rau",
    dishes: [
      ["Cơm", 8000],
      ["Gà nướng", 22000],
      ["Trứng", 7000],
      ["Rau và canh", 8000],
    ],
  },
  {
    id: "fish",
    occasion: "main",
    title: "Cơm cá kho và canh",
    dishes: [
      ["Cơm", 8000],
      ["Cá kho", 25000],
      ["Rau luộc", 7000],
      ["Canh", 6000],
    ],
  },
  {
    id: "tofu",
    occasion: "main",
    title: "Cơm đậu phụ sốt và trứng",
    dishes: [
      ["Cơm", 8000],
      ["Đậu phụ sốt cà", 15000],
      ["Trứng", 7000],
      ["Rau", 7000],
    ],
  },
  {
    id: "yogurt",
    occasion: "snack",
    title: "Sữa chua, chuối và hạt",
    dishes: [
      ["Sữa chua", 8000],
      ["Chuối", 4000],
      ["Hạt rang", 10000],
    ],
  },
  {
    id: "milk",
    occasion: "snack",
    title: "Sữa và bánh mì bơ đậu phộng",
    dishes: [
      ["Sữa tươi", 9000],
      ["Bánh mì bơ đậu phộng", 15000],
    ],
  },
] as const;

const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});
const kilos = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const defaults = { target: 60, current: null as number | null, budget: 50000 };
type Occasion = keyof typeof occasions;

export function MealPlanner({ profile }: { profile: string }) {
  const [prefs, setPrefs] = useStored("meal-planner:" + profile, defaults);
  const [occasion, setOccasion] = useState<Occasion>("main");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [selectedId, select] = useState("");
  const [goalSaved, setGoalSaved] = useState(false);
  const [activeBudget, setActiveBudget] = useState(prefs.budget);
  const options = meals.filter(
    (meal) =>
      meal.occasion === occasion &&
      meal.dishes.reduce((sum, [, price]) => sum + price, 0) <= activeBudget,
  );
  const meal = options.find((item) => item.id === selectedId) ?? options[0];
  const difference =
    prefs.current === null ? null : Math.max(0, prefs.target - prefs.current);
  const total = meal?.dishes.reduce(
    (sum, [, price], i) => sum + Number(prices[meal.id + ":" + i] ?? price),
    0,
  );

  return (
    <div className="training-board meal-board">
      <section className="glass">
        <h2>
          <Target /> Mục tiêu cân nặng
        </h2>
        <p className="training-count">
          <strong>{kilos.format(prefs.target)} kg</strong>
        </p>
        {difference !== null && (
          <p>
            {difference > 0
              ? `Còn ${kilos.format(difference)} kg đến mục tiêu bạn đặt.`
              : "Bạn đã đạt mốc cân nặng đã đặt."}
          </p>
        )}
        <form
          onChange={() => setGoalSaved(false)}
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const current = String(data.get("current"));
            setPrefs((previous) => ({
              ...previous,
              target: Number(data.get("target")),
              current: current ? Number(current) : null,
            }));
            setGoalSaved(true);
          }}
        >
          <label className="meal-field">
            Cân nặng hiện tại (kg)
            <input
              name="current"
              type="number"
              min="1"
              max="500"
              step="0.1"
              defaultValue={prefs.current ?? ""}
            />
          </label>
          <label className="meal-field">
            Cân nặng mong muốn (kg)
            <input
              name="target"
              type="number"
              min="1"
              max="500"
              step="0.1"
              defaultValue={prefs.target}
              required
            />
          </label>
          <button className="primary">Lưu mục tiêu cân nặng</button>
          {goalSaved && (
            <p role="status" className="training-status">
              Đã lưu mục tiêu cân nặng.
            </p>
          )}
        </form>
      </section>
      <section className="glass">
        <h2>
          <Utensils /> Gợi ý bữa ăn
        </h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const budget = Number(data.get("budget"));
            setOccasion(data.get("occasion") as Occasion);
            setActiveBudget(budget);
            setPrefs((previous) => ({ ...previous, budget }));
            select("");
          }}
        >
          <label className="meal-field">
            Chọn bữa
            <select name="occasion" defaultValue={occasion}>
              {Object.entries(occasions).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="meal-field">
            Ngân sách mỗi bữa (đ)
            <input
              name="budget"
              type="number"
              min="1"
              max="5000000"
              step="1"
              defaultValue={prefs.budget}
              required
            />
          </label>
          <button className="primary">Gợi ý món</button>
        </form>
        {meal ? (
          <>
            <label className="meal-field">
              Thực đơn
              <select
                value={meal.id}
                onChange={(event) => select(event.target.value)}
              >
                {options.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <ul className="meal-dishes">
              {meal.dishes.map(([name, price], index) => {
                const key = meal.id + ":" + index;
                return (
                  <li key={key}>
                    <label className="meal-price">
                      {name}
                      <input
                        aria-label={"Giá " + name + " (đ)"}
                        type="number"
                        min="0"
                        max="5000000"
                        step="1"
                        value={prices[key] ?? price}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          if (
                            value === "" ||
                            (/^\d+$/.test(value) && Number(value) <= 5000000)
                          )
                            setPrices((previous) => ({
                              ...previous,
                              [key]: value,
                            }));
                        }}
                      />
                    </label>
                  </li>
                );
              })}
            </ul>
            <p className="meal-total" aria-live="polite">
              Tổng chi ước tính <strong>{money.format(total ?? 0)}</strong>
            </p>
            {total !== undefined && total > activeBudget && (
              <p>Vượt ngân sách {money.format(total - activeBudget)}.</p>
            )}
          </>
        ) : (
          <p className="training-status">
            Chưa có thực đơn trong ngân sách này. Hãy đổi bữa hoặc chỉnh ngân
            sách.
          </p>
        )}
        <p className="training-status">
          Giá minh họa theo một phần. Bạn có thể sửa theo giá ở quán. Thực đơn
          là gợi ý món ăn chung, tiến độ dựa trên số cân bạn ghi.
        </p>
      </section>
    </div>
  );
}

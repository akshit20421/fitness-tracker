import { useState, useEffect, useRef } from "react";

const STORAGE_KEY = "fittrack_data_v1";

const defaultData = {
  profile: { name: "Athlete", age: 25, weight: 70, height: 175, goal: "maintain", tdee: 2200 },
  logs: [],
  waterLogs: {},
  sleepLogs: {},
  weightLogs: [],
};

const FOOD_DB = [
  { name: "Grilled Chicken Breast", cal: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: "Brown Rice (1 cup)", cal: 216, protein: 5, carbs: 45, fat: 1.8 },
  { name: "Banana", cal: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { name: "Whole Egg", cal: 78, protein: 6, carbs: 0.6, fat: 5 },
  { name: "Greek Yogurt (150g)", cal: 100, protein: 17, carbs: 6, fat: 0.7 },
  { name: "Oats (100g)", cal: 389, protein: 17, carbs: 66, fat: 7 },
  { name: "Salmon (100g)", cal: 208, protein: 20, carbs: 0, fat: 13 },
  { name: "Broccoli (100g)", cal: 34, protein: 2.8, carbs: 7, fat: 0.4 },
  { name: "Almonds (30g)", cal: 174, protein: 6, carbs: 6, fat: 15 },
  { name: "Sweet Potato", cal: 103, protein: 2.3, carbs: 24, fat: 0.1 },
  { name: "Whey Protein Shake", cal: 120, protein: 24, carbs: 3, fat: 1.5 },
  { name: "Apple", cal: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { name: "Paneer (100g)", cal: 265, protein: 18, carbs: 4, fat: 20 },
  { name: "Dal (1 cup cooked)", cal: 230, protein: 18, carbs: 40, fat: 0.8 },
  { name: "Chapati (1)", cal: 120, protein: 3, carbs: 18, fat: 3.7 },
];

const EXERCISES = [
  { name: "Running", met: 9.8, category: "Cardio" },
  { name: "Cycling", met: 7.5, category: "Cardio" },
  { name: "Swimming", met: 8.0, category: "Cardio" },
  { name: "Jump Rope", met: 12.3, category: "Cardio" },
  { name: "HIIT", met: 10.0, category: "Cardio" },
  { name: "Walking", met: 3.5, category: "Cardio" },
  { name: "Weight Training", met: 5.0, category: "Strength" },
  { name: "Push-ups", met: 3.8, category: "Strength" },
  { name: "Pull-ups", met: 4.5, category: "Strength" },
  { name: "Squats", met: 5.0, category: "Strength" },
  { name: "Deadlift", met: 6.0, category: "Strength" },
  { name: "Yoga", met: 2.5, category: "Flexibility" },
  { name: "Pilates", met: 3.0, category: "Flexibility" },
  { name: "Stretching", met: 2.3, category: "Flexibility" },
];

const today = () => new Date().toISOString().split("T")[0];

function useData() {
  const [data, setData] = useState(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      return s ? { ...defaultData, ...JSON.parse(s) } : defaultData;
    } catch { return defaultData; }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const update = (key, val) => setData(d => ({ ...d, [key]: typeof val === "function" ? val(d[key]) : val }));
  return [data, update, setData];
}

const todayLogs = (logs, date = today()) => logs.filter(l => l.date === date);
const macroTotals = (items) => items.reduce((a, i) => ({ cal: a.cal + i.cal, protein: a.protein + i.protein, carbs: a.carbs + i.carbs, fat: a.fat + i.fat }), { cal: 0, protein: 0, carbs: 0, fat: 0 });

function Ring({ value, max, color, size = 80, label, sub }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(value / max, 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={10} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
          strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 0.6s ease" }} />
        <text x={size / 2} y={size / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill={color}>{Math.round(value)}</text>
      </svg>
      <div style={{ fontSize: 11, color: "var(--color-text-secondary)", textAlign: "center", lineHeight: 1.3 }}>
        <div style={{ fontWeight: 500 }}>{label}</div>
        <div>{sub}</div>
      </div>
    </div>
  );
}

function ProgressBar({ value, max, color }) {
  return (
    <div style={{ background: "#e5e7eb", borderRadius: 99, height: 6, overflow: "hidden" }}>
      <div style={{ width: `${Math.min((value / max) * 100, 100)}%`, background: color, height: "100%", borderRadius: 99, transition: "width 0.5s ease" }} />
    </div>
  );
}

const TABS = ["Dashboard", "Diet", "Exercise", "Water", "Sleep", "Weight", "Profile"];
const TAB_ICONS = { Dashboard: "ti-dashboard", Diet: "ti-salad", Exercise: "ti-barbell", Water: "ti-droplet", Sleep: "ti-moon", Weight: "ti-scale", Profile: "ti-user" };

export default function FitnessTracker() {
  const [data, update] = useData();
  const [tab, setTab] = useState("Dashboard");
  const [foodSearch, setFoodSearch] = useState("");
  const [customFood, setCustomFood] = useState({ name: "", cal: "", protein: "", carbs: "", fat: "" });
  const [mealType, setMealType] = useState("Breakfast");
  const [exSearch, setExSearch] = useState("");
  const [exDuration, setExDuration] = useState(30);
  const [selectedDate, setSelectedDate] = useState(today());
  const [waterGoal] = useState(2500);
  const [sleepEntry, setSleepEntry] = useState({ hours: 7, quality: "Good" });
  const [weightEntry, setWeightEntry] = useState("");
  const [showAddFood, setShowAddFood] = useState(false);
  const [showCustomFood, setShowCustomFood] = useState(false);

  const todayDiet = todayLogs(data.logs.filter(l => l.type === "food"), selectedDate);
  const todayEx = todayLogs(data.logs.filter(l => l.type === "exercise"), selectedDate);
  const macros = macroTotals(todayDiet);
  const calBurned = todayEx.reduce((s, e) => s + e.burned, 0);
  const waterToday = data.waterLogs[selectedDate] || 0;
  const sleepToday = data.sleepLogs[selectedDate];
  const netCal = macros.cal - calBurned;
  const calGoal = data.profile.tdee || 2200;

  const addFood = (food) => {
    const entry = { ...food, id: Date.now(), type: "food", date: selectedDate, meal: mealType };
    update("logs", l => [...l, entry]);
    setShowAddFood(false);
    setFoodSearch("");
  };

  const addExercise = (ex) => {
    const burned = Math.round((ex.met * data.profile.weight * exDuration) / 60);
    update("logs", l => [...l, { ...ex, id: Date.now(), type: "exercise", date: selectedDate, duration: exDuration, burned }]);
    setExSearch("");
  };

  const addWater = (ml) => {
    update("waterLogs", w => ({ ...w, [selectedDate]: Math.max(0, (w[selectedDate] || 0) + ml) }));
  };

  const addSleep = () => {
    update("sleepLogs", s => ({ ...s, [selectedDate]: sleepEntry }));
  };

  const addWeight = () => {
    if (!weightEntry) return;
    update("weightLogs", w => [...w.filter(x => x.date !== selectedDate), { date: selectedDate, weight: parseFloat(weightEntry) }].sort((a, b) => a.date.localeCompare(b.date)));
    update("profile", p => ({ ...p, weight: parseFloat(weightEntry) }));
    setWeightEntry("");
  };

  const removeLog = (id) => update("logs", l => l.filter(x => x.id !== id));

  const filteredFoods = FOOD_DB.filter(f => f.name.toLowerCase().includes(foodSearch.toLowerCase()));
  const filteredEx = EXERCISES.filter(e => e.name.toLowerCase().includes(exSearch.toLowerCase()));

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split("T")[0];
  });

  const weekCalories = last7Days.map(d => macroTotals(data.logs.filter(l => l.type === "food" && l.date === d)).cal);
  const maxWeekCal = Math.max(...weekCalories, calGoal);

  const weekSleep = last7Days.map(d => data.sleepLogs[d]?.hours || 0);
  const weightTrend = data.weightLogs.slice(-14);

  const getBMI = () => {
    const h = data.profile.height / 100;
    return (data.profile.weight / (h * h)).toFixed(1);
  };

  const getBMIStatus = (bmi) => {
    if (bmi < 18.5) return { label: "Underweight", color: "#3b82f6" };
    if (bmi < 25) return { label: "Normal", color: "#22c55e" };
    if (bmi < 30) return { label: "Overweight", color: "#f59e0b" };
    return { label: "Obese", color: "#ef4444" };
  };

  const bmi = parseFloat(getBMI());
  const bmiStatus = getBMIStatus(bmi);

  const colors = { cal: "#f97316", protein: "#8b5cf6", carbs: "#3b82f6", fat: "#f59e0b", water: "#06b6d4", sleep: "#6366f1", weight: "#10b981" };

  const S = {
    app: { fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "var(--color-background-tertiary)", paddingBottom: 80 },
    header: { background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)", padding: "20px 20px 16px", position: "sticky", top: 0, zIndex: 100 },
    headerInner: { maxWidth: 680, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between" },
    logo: { fontSize: 20, fontWeight: 700, color: "#f97316", letterSpacing: -0.5 },
    dateBar: { background: "var(--color-background-primary)", borderBottom: "0.5px solid var(--color-border-tertiary)", padding: "10px 20px", display: "flex", justifyContent: "center", alignItems: "center", gap: 12 },
    main: { maxWidth: 680, margin: "0 auto", padding: "16px 16px 0" },
    section: { marginBottom: 16 },
    card: { background: "var(--color-background-primary)", borderRadius: 16, border: "0.5px solid var(--color-border-tertiary)", padding: "16px", marginBottom: 12 },
    cardTitle: { fontSize: 13, fontWeight: 600, color: "var(--color-text-secondary)", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 12 },
    grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
    grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 },
    statCard: { background: "var(--color-background-secondary)", borderRadius: 12, padding: "14px", textAlign: "center" },
    statNum: { fontSize: 22, fontWeight: 700, lineHeight: 1.1, marginBottom: 2 },
    statLabel: { fontSize: 11, color: "var(--color-text-secondary)", fontWeight: 500 },
    btn: { background: "#f97316", color: "#fff", border: "none", borderRadius: 10, padding: "10px 18px", fontWeight: 600, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 },
    btnSm: { background: "var(--color-background-secondary)", color: "var(--color-text-primary)", border: "0.5px solid var(--color-border-secondary)", borderRadius: 8, padding: "6px 12px", fontWeight: 500, fontSize: 13, cursor: "pointer" },
    btnOutline: { background: "transparent", color: "#f97316", border: "1.5px solid #f97316", borderRadius: 10, padding: "8px 16px", fontWeight: 600, fontSize: 14, cursor: "pointer" },
    input: { width: "100%", padding: "10px 12px", borderRadius: 10, border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 14, boxSizing: "border-box" },
    logItem: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "0.5px solid var(--color-border-tertiary)" },
    tag: (color) => ({ background: color + "20", color: color, fontSize: 11, fontWeight: 600, borderRadius: 6, padding: "2px 8px" }),
    tabBar: { position: "fixed", bottom: 0, left: 0, right: 0, background: "var(--color-background-primary)", borderTop: "0.5px solid var(--color-border-tertiary)", display: "flex", justifyContent: "space-around", padding: "8px 0 12px", zIndex: 200 },
    tabItem: (active) => ({ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, cursor: "pointer", padding: "4px 8px", borderRadius: 8, background: active ? "#f9731615" : "transparent" }),
    tabIcon: (active) => ({ fontSize: 20, color: active ? "#f97316" : "var(--color-text-tertiary)" }),
    tabLabel: (active) => ({ fontSize: 10, fontWeight: active ? 600 : 400, color: active ? "#f97316" : "var(--color-text-tertiary)" }),
    waterBtn: { width: 64, height: 64, borderRadius: "50%", background: "#06b6d420", border: "2px solid #06b6d4", color: "#06b6d4", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
    macroRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 10 },
  };

  const renderDashboard = () => (
    <div>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <div style={S.card}>
        <div style={S.cardTitle}>today's summary</div>
        <div style={{ display: "flex", justifyContent: "space-around", marginBottom: 16 }}>
          <Ring value={macros.cal} max={calGoal} color={colors.cal} label="Calories" sub={`/ ${calGoal}`} />
          <Ring value={macros.protein} max={Math.round(data.profile.weight * 1.6)} color={colors.protein} label="Protein" sub="grams" />
          <Ring value={waterToday} max={waterGoal} color={colors.water} label="Water" sub="ml" />
          <Ring value={sleepToday?.hours || 0} max={8} color={colors.sleep} label="Sleep" sub="hrs" />
        </div>
        <div style={{ display: "flex", gap: 8, padding: "12px", background: "var(--color-background-secondary)", borderRadius: 12 }}>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>Eaten</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: colors.cal }}>{Math.round(macros.cal)}</div>
          </div>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>Burned</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#22c55e" }}>{Math.round(calBurned)}</div>
          </div>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>Net</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: netCal > calGoal ? "#ef4444" : "#f97316" }}>{Math.round(netCal)}</div>
          </div>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>Remaining</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#8b5cf6" }}>{Math.max(0, Math.round(calGoal - netCal))}</div>
          </div>
        </div>
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>macros breakdown</div>
        <div style={S.macroRow}>
          <div style={{ width: 10, height: 10, borderRadius: 3, background: colors.protein, flexShrink: 0 }} />
          <div style={{ flex: 1, fontSize: 13 }}>Protein</div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{Math.round(macros.protein)}g</div>
          <div style={{ width: 120 }}><ProgressBar value={macros.protein} max={Math.round(data.profile.weight * 1.6)} color={colors.protein} /></div>
        </div>
        <div style={S.macroRow}>
          <div style={{ width: 10, height: 10, borderRadius: 3, background: colors.carbs, flexShrink: 0 }} />
          <div style={{ flex: 1, fontSize: 13 }}>Carbs</div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{Math.round(macros.carbs)}g</div>
          <div style={{ width: 120 }}><ProgressBar value={macros.carbs} max={250} color={colors.carbs} /></div>
        </div>
        <div style={S.macroRow}>
          <div style={{ width: 10, height: 10, borderRadius: 3, background: colors.fat, flexShrink: 0 }} />
          <div style={{ flex: 1, fontSize: 13 }}>Fat</div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{Math.round(macros.fat)}g</div>
          <div style={{ width: 120 }}><ProgressBar value={macros.fat} max={80} color={colors.fat} /></div>
        </div>
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>weekly calories</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80, paddingBottom: 4 }}>
          {weekCalories.map((cal, i) => {
            const isToday = last7Days[i] === today();
            const h = Math.max(4, (cal / maxWeekCal) * 72);
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                <div style={{ width: "100%", height: h, borderRadius: "4px 4px 2px 2px", background: isToday ? "#f97316" : "#f9731650", transition: "height 0.4s ease" }} />
                <div style={{ fontSize: 9, color: "var(--color-text-tertiary)" }}>{["Su","Mo","Tu","We","Th","Fr","Sa"][new Date(last7Days[i] + "T12:00:00").getDay()]}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={S.grid2}>
        <div style={S.card}>
          <div style={S.cardTitle}>bmi</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: bmiStatus.color }}>{bmi}</div>
          <div style={{ fontSize: 13, color: bmiStatus.color, fontWeight: 600 }}>{bmiStatus.label}</div>
        </div>
        <div style={S.card}>
          <div style={S.cardTitle}>weight</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: colors.weight }}>{data.profile.weight}<span style={{ fontSize: 14, fontWeight: 500 }}>kg</span></div>
          {weightTrend.length > 1 && (
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
              {(data.profile.weight - weightTrend[0].weight) > 0 ? "▲" : "▼"} {Math.abs((data.profile.weight - weightTrend[0].weight).toFixed(1))}kg
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderDiet = () => (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, overflowX: "auto", paddingBottom: 4 }}>
        {["Breakfast", "Lunch", "Dinner", "Snacks"].map(m => (
          <button key={m} style={{ ...S.btnSm, flexShrink: 0, background: mealType === m ? "#f97316" : undefined, color: mealType === m ? "#fff" : undefined, border: mealType === m ? "none" : undefined }} onClick={() => setMealType(m)}>{m}</button>
        ))}
      </div>

      <div style={S.card}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={S.cardTitle}>{mealType}</div>
          <button style={S.btn} onClick={() => setShowAddFood(!showAddFood)}>
            <i className="ti ti-plus" /> Add Food
          </button>
        </div>

        {showAddFood && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input style={{ ...S.input, flex: 1 }} placeholder="Search food..." value={foodSearch} onChange={e => setFoodSearch(e.target.value)} />
              <button style={S.btnSm} onClick={() => setShowCustomFood(!showCustomFood)}><i className="ti ti-pencil" /></button>
            </div>
            {showCustomFood && (
              <div style={{ background: "var(--color-background-secondary)", borderRadius: 12, padding: 12, marginBottom: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Custom Food</div>
                <div style={S.grid2}>
                  <input style={S.input} placeholder="Name" value={customFood.name} onChange={e => setCustomFood(f => ({ ...f, name: e.target.value }))} />
                  <input style={S.input} type="number" placeholder="Calories" value={customFood.cal} onChange={e => setCustomFood(f => ({ ...f, cal: e.target.value }))} />
                  <input style={S.input} type="number" placeholder="Protein (g)" value={customFood.protein} onChange={e => setCustomFood(f => ({ ...f, protein: e.target.value }))} />
                  <input style={S.input} type="number" placeholder="Carbs (g)" value={customFood.carbs} onChange={e => setCustomFood(f => ({ ...f, carbs: e.target.value }))} />
                </div>
                <input style={{ ...S.input, marginTop: 8 }} type="number" placeholder="Fat (g)" value={customFood.fat} onChange={e => setCustomFood(f => ({ ...f, fat: e.target.value }))} />
                <button style={{ ...S.btn, marginTop: 8, width: "100%", justifyContent: "center" }} onClick={() => { if (customFood.name && customFood.cal) { addFood({ name: customFood.name, cal: parseFloat(customFood.cal), protein: parseFloat(customFood.protein || 0), carbs: parseFloat(customFood.carbs || 0), fat: parseFloat(customFood.fat || 0) }); setCustomFood({ name: "", cal: "", protein: "", carbs: "", fat: "" }); setShowCustomFood(false); } }}>Add Custom</button>
              </div>
            )}
            <div style={{ maxHeight: 200, overflowY: "auto", borderRadius: 10, border: "0.5px solid var(--color-border-tertiary)" }}>
              {filteredFoods.map(f => (
                <div key={f.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderBottom: "0.5px solid var(--color-border-tertiary)", cursor: "pointer", background: "var(--color-background-primary)" }} onClick={() => addFood(f)}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{f.name}</div>
                    <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>P:{f.protein}g C:{f.carbs}g F:{f.fat}g</div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: colors.cal }}>{f.cal} cal</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {todayDiet.filter(l => l.meal === mealType).length === 0 && (
          <div style={{ textAlign: "center", padding: "24px", color: "var(--color-text-tertiary)", fontSize: 13 }}>No foods logged yet</div>
        )}
        {todayDiet.filter(l => l.meal === mealType).map(item => (
          <div key={item.id} style={S.logItem}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{item.name}</div>
              <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>P:{Math.round(item.protein)}g · C:{Math.round(item.carbs)}g · F:{Math.round(item.fat)}g</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ fontWeight: 700, color: colors.cal }}>{Math.round(item.cal)}</div>
              <button onClick={() => removeLog(item.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-tertiary)", fontSize: 16 }}>×</button>
            </div>
          </div>
        ))}
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>daily totals</div>
        <div style={S.grid2}>
          {[["Calories", Math.round(macros.cal), calGoal + " goal", colors.cal], ["Protein", Math.round(macros.protein) + "g", Math.round(data.profile.weight * 1.6) + "g goal", colors.protein], ["Carbs", Math.round(macros.carbs) + "g", "250g goal", colors.carbs], ["Fat", Math.round(macros.fat) + "g", "80g goal", colors.fat]].map(([label, val, sub, c]) => (
            <div key={label} style={S.statCard}>
              <div style={{ ...S.statNum, color: c }}>{val}</div>
              <div style={S.statLabel}>{label}</div>
              <div style={{ fontSize: 10, color: "var(--color-text-tertiary)", marginTop: 2 }}>{sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderExercise = () => (
    <div>
      <div style={S.card}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={S.cardTitle}>add exercise</div>
        </div>
        <div style={{ marginBottom: 8 }}>
          <label style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4, display: "block" }}>Duration: {exDuration} min</label>
          <input type="range" min={5} max={180} step={5} value={exDuration} onChange={e => setExDuration(+e.target.value)} style={{ width: "100%" }} />
        </div>
        <input style={S.input} placeholder="Search exercise..." value={exSearch} onChange={e => setExSearch(e.target.value)} />
        <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["Cardio", "Strength", "Flexibility"].map(cat => (
            <span key={cat} style={S.tag(cat === "Cardio" ? colors.cal : cat === "Strength" ? colors.protein : colors.sleep)}>{cat}</span>
          ))}
        </div>
        <div style={{ maxHeight: 220, overflowY: "auto", borderRadius: 10, border: "0.5px solid var(--color-border-tertiary)", marginTop: 10 }}>
          {filteredEx.map(ex => {
            const burned = Math.round((ex.met * data.profile.weight * exDuration) / 60);
            return (
              <div key={ex.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderBottom: "0.5px solid var(--color-border-tertiary)", cursor: "pointer", background: "var(--color-background-primary)" }} onClick={() => addExercise(ex)}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{ex.name}</div>
                  <span style={S.tag(ex.category === "Cardio" ? colors.cal : ex.category === "Strength" ? colors.protein : colors.sleep)}>{ex.category}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#22c55e" }}>{burned}</div>
                  <div style={{ fontSize: 10, color: "var(--color-text-secondary)" }}>cal burnt</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>today's exercises</div>
        {todayEx.length === 0 && <div style={{ textAlign: "center", padding: 24, color: "var(--color-text-tertiary)", fontSize: 13 }}>No exercises logged</div>}
        {todayEx.map(ex => (
          <div key={ex.id} style={S.logItem}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{ex.name}</div>
              <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>{ex.duration} min · {ex.category}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ fontWeight: 700, color: "#22c55e" }}>-{Math.round(ex.burned)} cal</div>
              <button onClick={() => removeLog(ex.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-tertiary)", fontSize: 16 }}>×</button>
            </div>
          </div>
        ))}
        {todayEx.length > 0 && (
          <div style={{ ...S.statCard, marginTop: 12 }}>
            <div style={{ ...S.statNum, color: "#22c55e" }}>{Math.round(calBurned)} cal</div>
            <div style={S.statLabel}>Total burned today</div>
          </div>
        )}
      </div>
    </div>
  );

  const renderWater = () => (
    <div>
      <div style={{ ...S.card, textAlign: "center" }}>
        <div style={S.cardTitle}>water intake</div>
        <div style={{ position: "relative", width: 160, height: 160, margin: "0 auto 16px" }}>
          <svg width={160} height={160} viewBox="0 0 160 160">
            <circle cx={80} cy={80} r={70} fill="none" stroke="#e5e7eb" strokeWidth={14} />
            <circle cx={80} cy={80} r={70} fill="none" stroke="#06b6d4" strokeWidth={14}
              strokeDasharray={439.82} strokeDashoffset={439.82 * (1 - Math.min(waterToday / waterGoal, 1))}
              strokeLinecap="round" transform="rotate(-90 80 80)"
              style={{ transition: "stroke-dashoffset 0.6s ease" }} />
            <text x={80} y={72} textAnchor="middle" fontSize={24} fontWeight={800} fill="#06b6d4">{waterToday}</text>
            <text x={80} y={90} textAnchor="middle" fontSize={13} fill="#9ca3af">ml</text>
            <text x={80} y={108} textAnchor="middle" fontSize={11} fill="#9ca3af">{Math.round((waterToday / waterGoal) * 100)}% of goal</text>
          </svg>
        </div>
        <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 16 }}>Goal: {waterGoal}ml</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          {[100, 200, 250, 350, 500].map(ml => (
            <button key={ml} style={S.waterBtn} onClick={() => addWater(ml)}>+{ml}ml</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12, justifyContent: "center" }}>
          <button style={{ ...S.btnSm, color: "#ef4444" }} onClick={() => addWater(-100)}>-100ml</button>
          <button style={{ ...S.btnSm, color: "#ef4444" }} onClick={() => update("waterLogs", w => ({ ...w, [selectedDate]: 0 }))}>Reset</button>
        </div>
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>this week</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 80 }}>
          {last7Days.map((d, i) => {
            const w = data.waterLogs[d] || 0;
            const h = Math.max(4, (w / waterGoal) * 72);
            const isToday = d === today();
            return (
              <div key={d} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                <div style={{ width: "100%", height: h, borderRadius: "4px 4px 2px 2px", background: isToday ? "#06b6d4" : "#06b6d450" }} />
                <div style={{ fontSize: 9, color: "var(--color-text-tertiary)" }}>{["Su","Mo","Tu","We","Th","Fr","Sa"][new Date(d + "T12:00:00").getDay()]}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderSleep = () => (
    <div>
      <div style={S.card}>
        <div style={S.cardTitle}>log sleep</div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 6, display: "block" }}>Hours slept: <strong>{sleepEntry.hours}h</strong></label>
          <input type="range" min={0} max={12} step={0.5} value={sleepEntry.hours} onChange={e => setSleepEntry(s => ({ ...s, hours: parseFloat(e.target.value) }))} style={{ width: "100%" }} />
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 8 }}>Sleep quality</div>
          <div style={{ display: "flex", gap: 8 }}>
            {["Poor", "Fair", "Good", "Great"].map(q => (
              <button key={q} style={{ flex: 1, padding: "8px", borderRadius: 10, border: sleepEntry.quality === q ? "2px solid #6366f1" : "0.5px solid var(--color-border-tertiary)", background: sleepEntry.quality === q ? "#6366f120" : "var(--color-background-primary)", cursor: "pointer", fontSize: 12, fontWeight: sleepEntry.quality === q ? 700 : 400, color: sleepEntry.quality === q ? "#6366f1" : "var(--color-text-primary)" }} onClick={() => setSleepEntry(s => ({ ...s, quality: q }))}>{q}</button>
            ))}
          </div>
        </div>
        <button style={{ ...S.btn, width: "100%", justifyContent: "center" }} onClick={addSleep}>
          <i className="ti ti-moon" /> Save Sleep Log
        </button>
        {sleepToday && (
          <div style={{ marginTop: 12, padding: "12px", background: "#6366f115", borderRadius: 12, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#6366f1" }}>Logged for today</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#6366f1" }}>{sleepToday.hours}h</div>
            <div style={{ fontSize: 13, color: "#6366f1" }}>{sleepToday.quality} quality</div>
          </div>
        )}
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>sleep this week</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 80 }}>
          {weekSleep.map((h, i) => {
            const barH = Math.max(4, (h / 10) * 72);
            const isToday = last7Days[i] === today();
            const goodSleep = h >= 7;
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                <div style={{ width: "100%", height: barH, borderRadius: "4px 4px 2px 2px", background: isToday ? "#6366f1" : goodSleep ? "#6366f170" : "#f5a62360" }} />
                <div style={{ fontSize: 9, color: "var(--color-text-tertiary)" }}>{["Su","Mo","Tu","We","Th","Fr","Sa"][new Date(last7Days[i] + "T12:00:00").getDay()]}</div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
          <div style={S.statCard}>
            <div style={{ ...S.statNum, color: "#6366f1", fontSize: 18 }}>{(weekSleep.reduce((a, b) => a + b, 0) / 7).toFixed(1)}h</div>
            <div style={S.statLabel}>Avg/night</div>
          </div>
          <div style={S.statCard}>
            <div style={{ ...S.statNum, color: "#22c55e", fontSize: 18 }}>{weekSleep.filter(h => h >= 7).length}/7</div>
            <div style={S.statLabel}>Good nights</div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderWeight = () => (
    <div>
      <div style={S.card}>
        <div style={S.cardTitle}>log weight</div>
        <div style={{ display: "flex", gap: 8 }}>
          <input style={{ ...S.input, flex: 1 }} type="number" step="0.1" placeholder={`Current: ${data.profile.weight} kg`} value={weightEntry} onChange={e => setWeightEntry(e.target.value)} />
          <button style={S.btn} onClick={addWeight}><i className="ti ti-plus" /></button>
        </div>
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>weight trend</div>
        {weightTrend.length < 2 ? (
          <div style={{ textAlign: "center", padding: 24, color: "var(--color-text-tertiary)", fontSize: 13 }}>Log more entries to see trend</div>
        ) : (
          <div style={{ position: "relative" }}>
            <svg width="100%" viewBox={`0 0 ${Math.max(weightTrend.length * 36, 300)} 120`} preserveAspectRatio="none">
              {(() => {
                const minW = Math.min(...weightTrend.map(w => w.weight)) - 2;
                const maxW = Math.max(...weightTrend.map(w => w.weight)) + 2;
                const pts = weightTrend.map((w, i) => {
                  const x = (i / (weightTrend.length - 1)) * (Math.max(weightTrend.length * 36, 300) - 20) + 10;
                  const y = 110 - ((w.weight - minW) / (maxW - minW)) * 90;
                  return [x, y];
                });
                const path = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(" ");
                const fill = `${path} L${pts[pts.length-1][0]},120 L${pts[0][0]},120 Z`;
                return (
                  <>
                    <path d={fill} fill="#10b98120" />
                    <path d={path} stroke="#10b981" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    {pts.map(([x, y], i) => (
                      <g key={i}>
                        <circle cx={x} cy={y} r={4} fill="#10b981" />
                        <text x={x} y={y - 8} textAnchor="middle" fontSize={9} fill="#10b981" fontWeight={600}>{weightTrend[i].weight}</text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          {weightTrend.slice(-5).reverse().map(w => (
            <div key={w.date} style={{ ...S.statCard, flex: 1, minWidth: 80 }}>
              <div style={{ ...S.statNum, fontSize: 16, color: colors.weight }}>{w.weight}</div>
              <div style={{ fontSize: 10, color: "var(--color-text-tertiary)" }}>{w.date.slice(5)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderProfile = () => {
    const [prof, setProf] = useState({ ...data.profile });
    const save = () => update("profile", prof);
    return (
      <div>
        <div style={S.card}>
          <div style={S.cardTitle}>personal info</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[["Name", "name", "text"], ["Age", "age", "number"], ["Weight (kg)", "weight", "number"], ["Height (cm)", "height", "number"]].map(([label, key, type]) => (
              <div key={key}>
                <label style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4, display: "block" }}>{label}</label>
                <input style={S.input} type={type} value={prof[key]} onChange={e => setProf(p => ({ ...p, [key]: type === "number" ? parseFloat(e.target.value) || 0 : e.target.value }))} />
              </div>
            ))}
            <div>
              <label style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4, display: "block" }}>Goal</label>
              <select style={S.input} value={prof.goal} onChange={e => setProf(p => ({ ...p, goal: e.target.value }))}>
                <option value="lose">Lose Weight</option>
                <option value="maintain">Maintain Weight</option>
                <option value="gain">Gain Muscle</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4, display: "block" }}>Daily Calorie Goal (TDEE)</label>
              <input style={S.input} type="number" value={prof.tdee} onChange={e => setProf(p => ({ ...p, tdee: parseInt(e.target.value) || 2200 }))} />
            </div>
            <button style={{ ...S.btn, justifyContent: "center" }} onClick={save}><i className="ti ti-check" /> Save Profile</button>
          </div>
        </div>

        <div style={S.card}>
          <div style={S.cardTitle}>health metrics</div>
          <div style={S.grid2}>
            <div style={S.statCard}>
              <div style={{ ...S.statNum, color: bmiStatus.color }}>{bmi}</div>
              <div style={S.statLabel}>BMI</div>
              <div style={{ fontSize: 11, color: bmiStatus.color, fontWeight: 600 }}>{bmiStatus.label}</div>
            </div>
            <div style={S.statCard}>
              <div style={{ ...S.statNum, color: colors.protein }}>{Math.round(data.profile.weight * 1.6)}g</div>
              <div style={S.statLabel}>Protein Goal</div>
            </div>
            <div style={S.statCard}>
              <div style={{ ...S.statNum, color: colors.cal }}>{data.profile.tdee}</div>
              <div style={S.statLabel}>Calorie Goal</div>
            </div>
            <div style={S.statCard}>
              <div style={{ ...S.statNum, color: colors.water }}>{waterGoal}ml</div>
              <div style={S.statLabel}>Water Goal</div>
            </div>
          </div>
        </div>

        <div style={S.card}>
          <div style={S.cardTitle}>data</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={{ ...S.btnSm, flex: 1 }} onClick={() => { const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "fittrack_data.json"; a.click(); }}>
              <i className="ti ti-download" /> Export Data
            </button>
            <button style={{ ...S.btnSm, flex: 1, color: "#ef4444" }} onClick={() => { if (confirm("Clear all data?")) { localStorage.removeItem(STORAGE_KEY); window.location.reload(); } }}>
              <i className="ti ti-trash" /> Clear All
            </button>
          </div>
        </div>
      </div>
    );
  };

  const RENDERS = { Dashboard: renderDashboard, Diet: renderDiet, Exercise: renderExercise, Water: renderWater, Sleep: renderSleep, Weight: renderWeight, Profile: renderProfile };

  return (
    <div style={S.app}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      <link href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.0.0/tabler-icons.min.css" rel="stylesheet" />
      <div style={S.header}>
        <div style={S.headerInner}>
          <div>
            <div style={S.logo}>⚡ FitTrack</div>
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>Hello, {data.profile.name}</div>
          </div>
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} style={{ background: "#1e293b", border: "0.5px solid #334155", color: "#e2e8f0", borderRadius: 8, padding: "6px 10px", fontSize: 13 }} />
        </div>
      </div>

      <div style={S.main}>
        {(RENDERS[tab] || renderDashboard)()}
      </div>

      <div style={S.tabBar}>
        {TABS.map(t => (
          <div key={t} style={S.tabItem(tab === t)} onClick={() => setTab(t)}>
            <i className={`ti ${TAB_ICONS[t]}`} style={S.tabIcon(tab === t)} />
            <span style={S.tabLabel(tab === t)}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

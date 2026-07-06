import { useState, useEffect, useRef } from "react";

// ─── Utility helpers ────────────────────────────────────────────────────────
const calcBMR = (w, h, a, g) =>
  g === "male"
    ? 88.36 + 13.4 * w + 4.8 * h - 5.7 * a
    : 447.6 + 9.25 * w + 3.1 * h - 4.33 * a;

const calcBMI = (w, h) => (w / ((h / 100) ** 2)).toFixed(1);

const bmiLabel = (b) =>
  b < 18.5 ? ["Underweight", "#60a5fa"] :
  b < 25   ? ["Healthy", "#00E5CC"]     :
  b < 30   ? ["Overweight", "#fbbf24"]  :
              ["Obese", "#FF6B6B"];

const ACTIVITY = [
  { label: "Sedentary",       mult: 1.2  },
  { label: "Lightly active",  mult: 1.375 },
  { label: "Moderately active",mult: 1.55 },
  { label: "Very active",     mult: 1.725 },
  { label: "Extra active",    mult: 1.9  },
];

const EXERCISE_LIST = [
  { name: "Running",    icon: "🏃", cal: 600 },
  { name: "Cycling",   icon: "🚴", cal: 500 },
  { name: "Swimming",  icon: "🏊", cal: 450 },
  { name: "Yoga",      icon: "🧘", cal: 200 },
  { name: "Weightlifting", icon: "🏋️", cal: 350 },
  { name: "HIIT",      icon: "⚡", cal: 700 },
  { name: "Walking",   icon: "🚶", cal: 280 },
  { name: "Pilates",   icon: "🤸", cal: 250 },
];

// ─── Circular Progress Ring ──────────────────────────────────────────────────
function Ring({ pct, color, size = 90, stroke = 8, children }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * Math.min(pct, 100) / 100;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1e293b" strokeWidth={stroke} />
        <circle
          cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.6s cubic-bezier(.4,2,.6,1)" }}
        />
      </svg>
      <div style={{
        position: "absolute", inset: 0,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        fontSize: 11, fontWeight: 700, color, lineHeight: 1.2
      }}>
        {children}
      </div>
    </div>
  );
}


function AnimNum({ val }) {
  const [disp, setDisp] = useState(0);
  useEffect(() => {
    let start = 0, end = Math.round(val), step = Math.ceil(end / 30);
    const t = setInterval(() => {
      start += step;
      if (start >= end) { setDisp(end); clearInterval(t); }
      else setDisp(start);
    }, 20);
    return () => clearInterval(t);
  }, [val]);
  return <span>{disp}</span>;
}


function WaterDrop({ filled }) {
  return (
    <svg width="28" height="36" viewBox="0 0 28 36" fill="none">
      <path
        d="M14 0 C14 0 0 18 0 24 C0 31.18 6.27 36 14 36 C21.73 36 28 31.18 28 24 C28 18 14 0 14 0Z"
        fill={filled ? "#00E5CC" : "#1e293b"} stroke={filled ? "#00E5CC" : "#334155"} strokeWidth="1"
        style={{ transition: "fill 0.3s" }}
      />
    </svg>
  );
}


export default function FitnessTracker() {
  const [page, setPage] = useState("setup");
  const [profile, setProfile] = useState({ name:"", age:"", gender:"male", height:"", weight:"", activity:1.55 });
  const [nutrition, setNutrition] = useState({ calories:0, protein:0, carbs:0, fat:0, fiber:0 });
  const [water, setWater] = useState(0); // glasses (250ml each)
  const [exercises, setExercises] = useState([]);
  const [exForm, setExForm] = useState({ type: EXERCISE_LIST[0].name, mins: "" });
  const [foodForm, setFoodForm] = useState({ name:"", cal:"", protein:"", carbs:"", fat:"", fiber:"" });
  const [meals, setMeals] = useState([]);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();

  const showToast = (msg, color = "#00E5CC") => {
    setToast({ msg, color });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  };


  const p = profile;
  const bmr = p.weight && p.height && p.age ? calcBMR(+p.weight, +p.height, +p.age, p.gender) : 0;
  const tdee = Math.round(bmr * p.activity);
  const bmi  = p.weight && p.height ? +calcBMI(+p.weight, +p.height) : 0;
  const [bmiText, bmiColor] = bmiLabel(bmi);
  const goalProtein  = Math.round(+p.weight * 2);
  const goalCarbs    = Math.round(tdee * 0.45 / 4);
  const goalFat      = Math.round(tdee * 0.28 / 9);
  const goalFiber    = 30;
  const goalWater    = Math.max(8, Math.round(+p.weight * 0.033 / 0.25));
  const calBurned    = exercises.reduce((s,e) => s + e.burned, 0);
  const netCal       = nutrition.calories - calBurned;

  const addFood = () => {
    const f = foodForm;
    if (!f.name || !f.cal) return showToast("Enter food name & calories", "#FF6B6B");
    const entry = {
      name: f.name, cal: +f.cal||0, protein: +f.protein||0,
      carbs: +f.carbs||0, fat: +f.fat||0, fiber: +f.fiber||0,
      time: new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})
    };
    setMeals(m => [entry, ...m]);
    setNutrition(n => ({
      calories: n.calories + entry.cal, protein: n.protein + entry.protein,
      carbs: n.carbs + entry.carbs, fat: n.fat + entry.fat, fiber: n.fiber + entry.fiber
    }));
    setFoodForm({ name:"", cal:"", protein:"", carbs:"", fat:"", fiber:"" });
    showToast(`✓ ${entry.name} logged`);
  };

  const addExercise = () => {
    if (!exForm.mins) return showToast("Enter duration", "#FF6B6B");
    const ex = EXERCISE_LIST.find(e => e.name === exForm.type);
    const burned = Math.round(ex.cal * +exForm.mins / 60);
    setExercises(arr => [{
      ...exForm, burned, icon: ex.icon,
      time: new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})
    }, ...arr]);
    setExForm(f => ({ ...f, mins: "" }));
    showToast(`🔥 ${burned} kcal burned`);
  };

  const handleSetup = () => {
    const { name, age, height, weight } = profile;
    if (!name || !age || !height || !weight) return showToast("Fill all fields", "#FF6B6B");
    setPage("dashboard");
  };


  if (page === "setup") return (
    <div style={S.root}>
      <style>{CSS}</style>
      {toast && <Toast {...toast} />}
      <div style={{ ...S.centeredWrap, minHeight: "100vh" }}>
        <div style={S.setupCard}>
          <div style={{ textAlign:"center", marginBottom: 32 }}>
            <div style={S.logo}>⚡ FitPulse</div>
            <p style={{ color:"#8B9BB4", marginTop: 8, fontSize: 15 }}>Your intelligent fitness companion</p>
          </div>

          <div style={S.inputGrid}>
            {[
              ["Full Name", "name", "text", "e.g. Alex Morgan"],
              ["Age",       "age",  "number", "years"],
              ["Height",    "height","number","cm"],
              ["Weight",    "weight","number","kg"],
            ].map(([label, key, type, ph]) => (
              <div key={key} style={S.formGroup}>
                <label style={S.label}>{label}</label>
                <input
                  type={type} placeholder={ph} value={profile[key]}
                  onChange={e => setProfile(prev => ({ ...prev, [key]: e.target.value }))}
                  style={S.input}
                  className="fit-input"
                />
              </div>
            ))}

            <div style={S.formGroup}>
              <label style={S.label}>Gender</label>
              <div style={{ display:"flex", gap: 10 }}>
                {["male","female","other"].map(g => (
                  <button key={g} onClick={() => setProfile(p => ({ ...p, gender: g }))}
                    style={{ ...S.toggleBtn, ...(profile.gender===g ? S.toggleActive : {}) }}>
                    {g.charAt(0).toUpperCase()+g.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div style={S.formGroup}>
              <label style={S.label}>Activity Level</label>
              <select value={profile.activity}
                onChange={e => setProfile(p => ({ ...p, activity: +e.target.value }))}
                style={{ ...S.input, cursor:"pointer" }}>
                {ACTIVITY.map(a => <option key={a.mult} value={a.mult}>{a.label}</option>)}
              </select>
            </div>
          </div>

          <button onClick={handleSetup} style={S.ctaBtn} className="cta-btn">
            Start Tracking →
          </button>
        </div>
      </div>
    </div>
  );

  // ══════════════════════════════════════════════════════════════════
  //  DASHBOARD
  // ══════════════════════════════════════════════════════════════════
  return (
    <div style={S.root}>
      <style>{CSS}</style>
      {toast && <Toast {...toast} />}

      {/* NAV */}
      <nav style={S.nav}>
        <div style={S.logo}>⚡ FitPulse</div>
        <div style={{ display:"flex", alignItems:"center", gap: 16 }}>
          <span style={{ color:"#8B9BB4", fontSize: 14 }}>Hey, <span style={{ color:"#00E5CC", fontWeight:700 }}>{profile.name}</span></span>
          <button onClick={() => setPage("setup")} style={S.navBtn}>Edit Profile</button>
        </div>
      </nav>

      <div style={S.dashWrap}>

        {/* ── ROW 1: VITALS ── */}
        <div style={S.sectionTitle}>📊 Vitals Overview</div>
        <div style={S.cardRow}>
          {[
            { label:"Daily Goal",  val: tdee,   unit:"kcal", color:"#00E5CC", icon:"🎯" },
            { label:"Net Calories",val: netCal, unit:"kcal", color: netCal > tdee ? "#FF6B6B" : "#00E5CC", icon:"⚖️" },
            { label:"Burned",      val: calBurned, unit:"kcal", color:"#f97316", icon:"🔥" },
            { label:"BMI",         val: bmi,    unit: bmiText,  color: bmiColor, icon:"📐" },
          ].map(card => (
            <div key={card.label} style={S.vitalCard}>
              <div style={{ fontSize: 24, marginBottom: 6 }}>{card.icon}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: card.color, fontFamily:"'Rajdhani',sans-serif" }}>
                <AnimNum val={+card.val || 0} />
              </div>
              <div style={{ fontSize: 11, color: card.color, fontWeight:600, letterSpacing:1, textTransform:"uppercase" }}>{card.unit}</div>
              <div style={{ fontSize: 12, color: "#8B9BB4", marginTop: 4 }}>{card.label}</div>
            </div>
          ))}
        </div>

        {/* ── ROW 2: MACRO RINGS ── */}
        <div style={S.sectionTitle}>🥗 Nutrition Tracker</div>
        <div style={S.card}>
          <div style={{ display:"flex", flexWrap:"wrap", gap: 24, alignItems:"flex-start" }}>
            {/* Macro rings */}
            <div style={{ display:"flex", gap: 20, flexWrap:"wrap" }}>
              {[
                { label:"Calories", cur: nutrition.calories, goal: tdee,         color:"#00E5CC", unit:"kcal" },
                { label:"Protein",  cur: nutrition.protein,  goal: goalProtein,   color:"#a78bfa", unit:"g"    },
                { label:"Carbs",    cur: nutrition.carbs,    goal: goalCarbs,     color:"#fbbf24", unit:"g"    },
                { label:"Fat",      cur: nutrition.fat,      goal: goalFat,       color:"#f97316", unit:"g"    },
                { label:"Fiber",    cur: nutrition.fiber,    goal: goalFiber,     color:"#34d399", unit:"g"    },
              ].map(m => (
                <div key={m.label} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap: 6 }}>
                  <Ring pct={goal2pct(m.cur, m.goal)} color={m.color} size={88} stroke={9}>
                    <span style={{ fontSize: 13, fontWeight:800, color: m.color }}>{m.cur}</span>
                    <span style={{ fontSize: 9, color:"#8B9BB4" }}>{m.unit}</span>
                  </Ring>
                  <span style={{ fontSize: 11, color:"#8B9BB4", fontWeight:600 }}>{m.label}</span>
                  <span style={{ fontSize: 10, color:"#4a5568" }}>/ {m.goal}{m.unit}</span>
                </div>
              ))}
            </div>

            {/* Food log form */}
            <div style={{ flex: 1, minWidth: 260 }}>
              <div style={{ color:"#00E5CC", fontWeight:700, marginBottom: 12, fontSize: 13, letterSpacing:1 }}>+ LOG FOOD</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap: 8 }}>
                {[
                  ["Food name","name","text",2], ["Calories","cal","number",1],
                  ["Protein (g)","protein","number",1], ["Carbs (g)","carbs","number",1],
                  ["Fat (g)","fat","number",1], ["Fiber (g)","fiber","number",1],
                ].map(([ph, key, type, cols]) => (
                  <input
                    key={key} type={type} placeholder={ph}
                    value={foodForm[key]}
                    onChange={e => setFoodForm(f => ({ ...f, [key]: e.target.value }))}
                    style={{ ...S.smallInput, gridColumn:`span ${cols}` }}
                    className="fit-input"
                  />
                ))}
              </div>
              <button onClick={addFood} style={{ ...S.addBtn, marginTop: 10, width:"100%" }}>Log Meal</button>
            </div>
          </div>

          {/* Meal log */}
          {meals.length > 0 && (
            <div style={{ marginTop: 20, borderTop:"1px solid #1e293b", paddingTop: 16 }}>
              <div style={{ color:"#8B9BB4", fontSize: 12, fontWeight:600, letterSpacing:1, marginBottom: 10 }}>TODAY'S MEALS</div>
              <div style={{ display:"flex", flexDirection:"column", gap: 6, maxHeight: 200, overflowY:"auto" }}>
                {meals.map((m, i) => (
                  <div key={i} style={S.mealRow}>
                    <span style={{ color:"#F0F4F8", fontWeight:600 }}>{m.name}</span>
                    <div style={{ display:"flex", gap: 12, fontSize: 11 }}>
                      <span style={{ color:"#00E5CC" }}>{m.cal} kcal</span>
                      <span style={{ color:"#a78bfa" }}>P:{m.protein}g</span>
                      <span style={{ color:"#fbbf24" }}>C:{m.carbs}g</span>
                      <span style={{ color:"#f97316" }}>F:{m.fat}g</span>
                      <span style={{ color:"#8B9BB4" }}>{m.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── ROW 3: EXERCISE + WATER ── */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap: 20 }}>
          {/* Exercise */}
          <div>
            <div style={S.sectionTitle}>🏋️ Exercise Log</div>
            <div style={{ ...S.card, minHeight: 220 }}>
              <div style={{ display:"flex", gap: 10, flexWrap:"wrap", marginBottom: 12 }}>
                <select value={exForm.type}
                  onChange={e => setExForm(f => ({ ...f, type: e.target.value }))}
                  style={{ ...S.smallInput, flex:1 }}>
                  {EXERCISE_LIST.map(e => (
                    <option key={e.name} value={e.name}>{e.icon} {e.name}</option>
                  ))}
                </select>
                <input type="number" placeholder="mins" value={exForm.mins}
                  onChange={e => setExForm(f => ({ ...f, mins: e.target.value }))}
                  style={{ ...S.smallInput, width: 70 }} className="fit-input" />
                <button onClick={addExercise} style={S.addBtn}>+</button>
              </div>

              <div style={{ display:"flex", flexDirection:"column", gap: 8, maxHeight: 240, overflowY:"auto" }}>
                {exercises.length === 0 && (
                  <div style={{ color:"#4a5568", fontSize: 13, textAlign:"center", paddingTop: 20 }}>No exercises logged yet</div>
                )}
                {exercises.map((ex, i) => (
                  <div key={i} style={S.exRow}>
                    <span style={{ fontSize: 20 }}>{ex.icon}</span>
                    <div>
                      <div style={{ color:"#F0F4F8", fontWeight:600, fontSize: 13 }}>{ex.type}</div>
                      <div style={{ color:"#8B9BB4", fontSize: 11 }}>{ex.mins} min · {ex.time}</div>
                    </div>
                    <div style={{ marginLeft:"auto", textAlign:"right" }}>
                      <div style={{ color:"#f97316", fontWeight:800, fontSize: 15 }}>-{ex.burned}</div>
                      <div style={{ color:"#8B9BB4", fontSize: 10 }}>kcal</div>
                    </div>
                  </div>
                ))}
              </div>

              {exercises.length > 0 && (
                <div style={{ marginTop: 12, borderTop:"1px solid #1e293b", paddingTop: 10, display:"flex", justifyContent:"space-between" }}>
                  <span style={{ color:"#8B9BB4", fontSize: 12 }}>Total burned</span>
                  <span style={{ color:"#f97316", fontWeight:800 }}>{calBurned} kcal</span>
                </div>
              )}
            </div>
          </div>

          {/* Water */}
          <div>
            <div style={S.sectionTitle}>💧 Hydration</div>
            <div style={{ ...S.card, minHeight: 220 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 36, fontWeight:800, color:"#00E5CC", fontFamily:"'Rajdhani',sans-serif" }}>
                    {water}<span style={{ fontSize: 16, color:"#8B9BB4" }}>/{goalWater}</span>
                  </div>
                  <div style={{ color:"#8B9BB4", fontSize: 12 }}>glasses of water (250ml)</div>
                </div>
                <Ring pct={goal2pct(water, goalWater)} color="#00E5CC" size={76} stroke={8}>
                  <span style={{ fontSize: 14, fontWeight:800 }}>{Math.round(goal2pct(water,goalWater))}%</span>
                </Ring>
              </div>

              <div style={{ display:"flex", flexWrap:"wrap", gap: 6, marginBottom: 16 }}>
                {Array.from({ length: goalWater }).map((_, i) => (
                  <div key={i} onClick={() => setWater(i+1 === water ? i : i+1)}
                    style={{ cursor:"pointer", transform: i < water ? "scale(1.1)" : "scale(1)", transition:"transform 0.2s" }}>
                    <WaterDrop filled={i < water} />
                  </div>
                ))}
              </div>

              <div style={{ display:"flex", gap: 8 }}>
                <button onClick={() => setWater(w => Math.min(w+1, goalWater))} style={{ ...S.addBtn, flex:1 }}>+ Glass</button>
                <button onClick={() => setWater(w => Math.max(w-1, 0))}
                  style={{ ...S.addBtn, flex:1, background:"#1e293b", color:"#8B9BB4" }}>- Glass</button>
              </div>

              <div style={{ marginTop: 12, color:"#8B9BB4", fontSize: 11, textAlign:"center" }}>
                {water >= goalWater ? "🎉 Hydration goal reached!" : `${(goalWater - water) * 250}ml to go`}
              </div>
            </div>
          </div>
        </div>

        {/* ── PROGRESS SUMMARY ── */}
        <div style={S.sectionTitle}>📈 Daily Progress</div>
        <div style={S.card}>
          {[
            { label:"Calories",  cur: nutrition.calories, goal: tdee,       color:"#00E5CC", unit:"kcal" },
            { label:"Protein",   cur: nutrition.protein,  goal: goalProtein, color:"#a78bfa", unit:"g"    },
            { label:"Carbs",     cur: nutrition.carbs,    goal: goalCarbs,   color:"#fbbf24", unit:"g"    },
            { label:"Fat",       cur: nutrition.fat,      goal: goalFat,     color:"#f97316", unit:"g"    },
            { label:"Fiber",     cur: nutrition.fiber,    goal: goalFiber,   color:"#34d399", unit:"g"    },
            { label:"Water",     cur: water,              goal: goalWater,   color:"#60a5fa", unit:"glasses"},
          ].map(item => (
            <div key={item.label} style={{ marginBottom: 14 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom: 5 }}>
                <span style={{ color:"#F0F4F8", fontSize: 13, fontWeight:600 }}>{item.label}</span>
                <span style={{ color:"#8B9BB4", fontSize: 12 }}>{item.cur} / {item.goal} {item.unit}</span>
              </div>
              <div style={{ background:"#1e293b", borderRadius: 99, height: 8, overflow:"hidden" }}>
                <div style={{
                  height:"100%", borderRadius: 99,
                  width: `${Math.min(goal2pct(item.cur, item.goal), 100)}%`,
                  background: item.color,
                  transition: "width 0.6s cubic-bezier(.4,2,.6,1)",
                  boxShadow: `0 0 8px ${item.color}66`
                }} />
              </div>
            </div>
          ))}
        </div>

      </div>{/* /dashWrap */}
    </div>
  );
}

function goal2pct(cur, goal) { return goal > 0 ? Math.round((cur / goal) * 100) : 0; }

function Toast({ msg, color }) {
  return (
    <div style={{
      position:"fixed", top: 20, right: 20, zIndex: 999,
      background:"#0f172a", border:`1px solid ${color}`,
      color: color, padding:"10px 20px", borderRadius: 10,
      fontWeight:700, fontSize: 14, boxShadow:`0 0 20px ${color}44`,
      animation: "fadeIn 0.3s ease"
    }}>{msg}</div>
  );
}


const S = {
  root: { minHeight:"100vh", background:"#0B1120", color:"#F0F4F8", fontFamily:"'Inter',sans-serif" },
  centeredWrap: { display:"flex", alignItems:"center", justifyContent:"center", padding: 24 },
  setupCard: {
    background:"#0f172a", border:"1px solid #1e293b", borderRadius: 20,
    padding: 40, width:"100%", maxWidth: 540,
    boxShadow: "0 0 60px #00E5CC11"
  },
  logo: { fontSize: 26, fontWeight: 900, color:"#00E5CC", fontFamily:"'Rajdhani',sans-serif", letterSpacing: 2 },
  inputGrid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap: 16, marginBottom: 24 },
  formGroup: { display:"flex", flexDirection:"column", gap: 6 },
  label: { fontSize: 12, color:"#8B9BB4", fontWeight:600, letterSpacing: 1, textTransform:"uppercase" },
  input: {
    background:"#1e293b", border:"1px solid #334155", borderRadius: 10, padding:"10px 14px",
    color:"#F0F4F8", fontSize: 14, outline:"none", width:"100%", boxSizing:"border-box",
  },
  smallInput: {
    background:"#1e293b", border:"1px solid #334155", borderRadius: 8, padding:"8px 12px",
    color:"#F0F4F8", fontSize: 13, outline:"none", boxSizing:"border-box",
  },
  toggleBtn: {
    flex:1, padding:"8px 0", background:"#1e293b", border:"1px solid #334155",
    color:"#8B9BB4", borderRadius: 8, cursor:"pointer", fontSize: 13, fontWeight:600,
    transition:"all 0.2s"
  },
  toggleActive: { background:"#00E5CC22", border:"1px solid #00E5CC", color:"#00E5CC" },
  ctaBtn: {
    width:"100%", padding:"14px 0", background:"linear-gradient(135deg,#00E5CC,#0ea5e9)",
    border:"none", borderRadius: 12, color:"#0B1120", fontWeight:900, fontSize: 16,
    cursor:"pointer", letterSpacing:1, fontFamily:"'Rajdhani',sans-serif",
    transition:"transform 0.15s, box-shadow 0.15s"
  },
  nav: {
    display:"flex", justifyContent:"space-between", alignItems:"center",
    padding:"16px 32px", background:"#0f172a", borderBottom:"1px solid #1e293b",
    position:"sticky", top:0, zIndex:50
  },
  navBtn: {
    background:"transparent", border:"1px solid #334155", color:"#8B9BB4",
    padding:"6px 14px", borderRadius: 8, cursor:"pointer", fontSize: 12, fontWeight:600
  },
  dashWrap: { padding: "24px 28px", maxWidth: 1100, margin:"0 auto" },
  sectionTitle: { color:"#8B9BB4", fontSize: 12, fontWeight:700, letterSpacing:2, textTransform:"uppercase", margin:"22px 0 10px" },
  cardRow: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap: 14 },
  vitalCard: {
    background:"#0f172a", border:"1px solid #1e293b", borderRadius: 14,
    padding: "18px 16px", textAlign:"center",
    transition:"border-color 0.2s", cursor:"default"
  },
  card: {
    background:"#0f172a", border:"1px solid #1e293b", borderRadius: 14, padding: 22,
  },
  addBtn: {
    background:"linear-gradient(135deg,#00E5CC22,#0ea5e922)", border:"1px solid #00E5CC55",
    color:"#00E5CC", padding:"8px 16px", borderRadius: 8, cursor:"pointer",
    fontSize: 13, fontWeight:700, transition:"all 0.2s"
  },
  mealRow: {
    display:"flex", justifyContent:"space-between", alignItems:"center",
    background:"#1e293b", borderRadius: 8, padding:"8px 12px"
  },
  exRow: {
    display:"flex", gap: 12, alignItems:"center",
    background:"#1e293b", borderRadius: 8, padding:"10px 12px"
  },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700;800&family=Inter:wght@400;500;600;700;800&display=swap');
  * { box-sizing: border-box; margin:0; padding:0; }
  body { background: #0B1120; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: #0f172a; }
  ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
  .fit-input:focus { border-color: #00E5CC !important; box-shadow: 0 0 0 2px #00E5CC22; }
  .cta-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 30px #00E5CC44; }
  select option { background: #1e293b; color: #F0F4F8; }
  @keyframes fadeIn { from { opacity:0; transform: translateY(-8px); } to { opacity:1; transform:none; } }
`;

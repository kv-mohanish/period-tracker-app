import { useState, useEffect, useCallback } from "react";
import { createLocalApi } from "./local-api.js";

// ── Config ────────────────────────────────────────────────────────────────────
// Set VITE_API_URL in frontend/.env to point to your backend
const API = createLocalApi(localStorage);

// ── Helpers ───────────────────────────────────────────────────────────────────
const today = () => new Date().toLocaleDateString("sv-SE");
const fmt = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const addDays = (d, n) => {
  const dt = new Date(d + "T00:00:00Z");
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
};

const MOODS = [
  { key: "great",   emoji: "🌸", label: "Great"   },
  { key: "good",    emoji: "😊", label: "Good"    },
  { key: "meh",     emoji: "😐", label: "Meh"     },
  { key: "sad",     emoji: "😢", label: "Sad"     },
  { key: "anxious", emoji: "😰", label: "Anxious" },
  { key: "angry",   emoji: "😤", label: "Angry"   },
];

const SYMPTOMS = ["Cramps", "Bloating", "Headache", "Fatigue", "Nausea", "Back pain", "Breast tenderness", "Spotting"];

const FLOW_COLORS = { light: "#f9a8d4", medium: "#ec4899", heavy: "#9d174d" };

// ── Prediction engine ─────────────────────────────────────────────────────────
function computePredictions(cycles, settings) {
  if (!cycles.length) return null;
  const sorted = [...cycles].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const last = sorted[sorted.length - 1];
  const cycleLen = settings.avgCycleLength;
  const periodLen = settings.avgPeriodLength;
  const nextStart = addDays(last.startDate, cycleLen);
  const nextEnd   = addDays(nextStart, periodLen - 1);
  const fertileStart = addDays(nextStart, -18);
  const fertileEnd   = addDays(nextStart, -11);
  const ovulation    = addDays(nextStart, -14);
  return { nextStart, nextEnd, fertileStart, fertileEnd, ovulation };
}

function getDayStatus(dateStr, cycles, predictions) {
  for (const c of cycles) {
    const end = c.endDate || addDays(c.startDate, 4);
    if (dateStr >= c.startDate && dateStr <= end) return { type: "period", flow: c.flow };
  }
  if (!predictions) return null;
  if (dateStr >= predictions.nextStart && dateStr <= predictions.nextEnd) return { type: "predicted" };
  if (dateStr === predictions.ovulation) return { type: "ovulation" };
  if (dateStr >= predictions.fertileStart && dateStr <= predictions.fertileEnd) return { type: "fertile" };
  return null;
}

// ── Mini calendar ─────────────────────────────────────────────────────────────
function MiniCalendar({ cycles, predictions, moods }) {
  const [viewDate, setViewDate] = useState(new Date());
  const year  = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = today();

  const moodMap = {};
  moods.forEach(m => { moodMap[m.date] = m; });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const changeMonth = (delta) => {
    const dt = new Date(viewDate);
    dt.setMonth(dt.getMonth() + delta);
    setViewDate(dt);
  };

  const monthName = viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "20px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <button onClick={() => changeMonth(-1)} style={navBtn}>‹</button>
        <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: "#fce7f3" }}>{monthName}</span>
        <button onClick={() => changeMonth(1)} style={navBtn}>›</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, textAlign: "center" }}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
          <div key={d} style={{ fontSize: 10, color: "#f9a8d4", opacity: 0.6, paddingBottom: 4 }}>{d}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} />;
          const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
          const status = getDayStatus(dateStr, cycles, predictions);
          const mood = moodMap[dateStr];
          const isToday = dateStr === todayStr;

          let bg = "transparent";
          let color = "#fce7f3";
          let border = "none";

          if (status?.type === "period") bg = FLOW_COLORS[status.flow] || "#ec4899";
          else if (status?.type === "predicted") bg = "rgba(236,72,153,0.25)";
          else if (status?.type === "fertile") bg = "rgba(52,211,153,0.25)";
          else if (status?.type === "ovulation") bg = "#34d399";

          if (isToday) border = "2px solid #f9a8d4";

          return (
            <div key={dateStr} style={{
              position: "relative", borderRadius: "50%", width: 30, height: 30,
              margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "center",
              background: bg, color, border, fontSize: 11, cursor: "default",
              fontWeight: isToday ? 700 : 400,
            }}>
              {d}
              {mood && (
                <span style={{ position: "absolute", bottom: -2, right: -2, fontSize: 8 }}>
                  {MOODS.find(m => m.key === mood.mood)?.emoji}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {/* Legend */}
      <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap", fontSize: 10, color: "#f9a8d4", opacity: 0.7 }}>
        {[
          { color: "#ec4899", label: "Period" },
          { color: "rgba(236,72,153,0.35)", label: "Predicted" },
          { color: "rgba(52,211,153,0.35)", label: "Fertile" },
          { color: "#34d399", label: "Ovulation" },
        ].map(({ color, label }) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: color }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Button styles ─────────────────────────────────────────────────────────────
const navBtn = {
  background: "rgba(249,168,212,0.15)", border: "none", color: "#f9a8d4",
  borderRadius: 8, padding: "4px 12px", cursor: "pointer", fontSize: 18,
};
const pill = (active) => ({
  padding: "6px 14px", borderRadius: 20, border: "1.5px solid rgba(249,168,212,0.3)",
  background: active ? "rgba(236,72,153,0.4)" : "rgba(255,255,255,0.06)",
  color: "#fce7f3", cursor: "pointer", fontSize: 13, transition: "all 0.2s",
});

// ── Main App ──────────────────────────────────────────────────────────────────
export default function PeriodTracker() {
  const [tab, setTab]           = useState("home");
  const [cycles, setCycles]     = useState([]);
  const [moods, setMoods]       = useState([]);
  const [settings, setSettings] = useState({ name: "Her", avgCycleLength: 28, avgPeriodLength: 5 });
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState(null);

  // Log period form
  const [logForm, setLogForm]   = useState({ startDate: today(), endDate: "", flow: "medium", symptoms: [], notes: "" });
  // Mood form
  const [moodForm, setMoodForm] = useState({ date: today(), mood: "good", energy: 3, notes: "" });
  // Active cycle (for ending)
  const activeCycle = cycles.find(c => !c.endDate);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  // ── Fetch all data ────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const [c, m, s] = await Promise.all([
        API("/cycles"),
        API("/moods"),
        API("/settings"),
      ]);
      setCycles(c);
      setMoods(m);
      setSettings(s);
    } catch {
      showToast("⚠️ Could not load browser data");
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, [loadData]);

  const predictions = computePredictions(cycles, settings);

  // ── Days until next period ────────────────────────────────────────────────
  const daysUntil = predictions ? daysBetween(today(), predictions.nextStart) : null;
  const isOnPeriod = !!activeCycle;
  const currentDayOfPeriod = isOnPeriod ? daysBetween(activeCycle.startDate, today()) + 1 : null;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const startPeriod = async () => {
    try {

    if (activeCycle) return showToast("A cycle is already active — end it first");
    if (!logForm.startDate || logForm.startDate > today()) return showToast("Select a valid start date.");
    const res = await API("/cycles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startDate: logForm.startDate, flow: logForm.flow, symptoms: logForm.symptoms, notes: logForm.notes }),
    });
    const newCycle = res;
    setCycles(prev => [newCycle, ...prev]);
    showToast("🌸 Period started!");
    } catch (error) { showToast(error.message || "Could not save changes"); }
  };

  const endPeriod = async () => {
    try {

    if (!activeCycle) return;
    const res = await API(`/cycles/${activeCycle._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endDate: today() }),
    });
    const updated = res;
    setCycles(prev => prev.map(c => c._id === updated._id ? updated : c));
    showToast("✅ Period ended");
    } catch (error) { showToast(error.message || "Could not save changes"); }
  };

  const logMood = async () => {
    try {

    const res = await API("/moods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(moodForm),
    });
    const saved = res;
    setMoods(prev => {
      const without = prev.filter(m => m.date !== saved.date);
      return [saved, ...without];
    });
    showToast("💕 Mood logged!");
    } catch (error) { showToast(error.message || "Could not save changes"); }
  };

  const saveSettings = async () => {
    try {

    const res = await API("/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const saved = res;
    setSettings(saved);
    showToast("💾 Settings saved");
    } catch (error) { showToast(error.message || "Could not save changes"); }
  };

  const deleteCycle = async (id) => {
    try {

    await API(`/cycles/${id}`, { method: "DELETE" });
    setCycles(prev => prev.filter(c => c._id !== id));
    showToast("🗑️ Cycle deleted");
    } catch (error) { showToast(error.message || "Could not save changes"); }
  };

  const toggleSymptom = (s) => {
    setLogForm(prev => ({
      ...prev,
      symptoms: prev.symptoms.includes(s) ? prev.symptoms.filter(x => x !== s) : [...prev.symptoms, s],
    }));
  };

  // ── Styles ────────────────────────────────────────────────────────────────
  const screen = {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #1a0a14 0%, #2d0a20 40%, #1a0d2e 100%)",
    fontFamily: "'DM Sans', sans-serif",
    color: "#fce7f3",
    position: "relative",
    maxWidth: 430,
    margin: "0 auto",
    paddingBottom: 90,
  };

  const card = {
    background: "rgba(255,255,255,0.06)",
    borderRadius: 20,
    padding: 20,
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(249,168,212,0.1)",
  };

  const input = {
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(249,168,212,0.2)",
    borderRadius: 12,
    padding: "10px 14px",
    color: "#fce7f3",
    fontSize: 14,
    width: "100%",
    boxSizing: "border-box",
    outline: "none",
  };

  const btn = (variant = "primary") => ({
    padding: "12px 24px",
    borderRadius: 14,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
    width: "100%",
    background: variant === "primary"
      ? "linear-gradient(135deg, #ec4899, #9d174d)"
      : variant === "danger"
      ? "rgba(239,68,68,0.2)"
      : "rgba(255,255,255,0.1)",
    color: variant === "danger" ? "#fca5a5" : "#fff",
    border: variant === "danger" ? "1px solid rgba(239,68,68,0.3)" : "none",
  });

  // ── Render home ───────────────────────────────────────────────────────────
  const renderHome = () => (
    <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header */}
      <div style={{ textAlign: "center", paddingTop: 10 }}>
        <div style={{ fontSize: 28, marginBottom: 4 }}>🌸</div>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, margin: 0, background: "linear-gradient(135deg, #f9a8d4, #ec4899)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          Hey, {settings.name}
        </h1>
      </div>

      {/* Status card */}
      <div style={{ ...card, textAlign: "center", background: isOnPeriod
        ? "linear-gradient(135deg, rgba(157,23,77,0.4), rgba(236,72,153,0.2))"
        : "rgba(255,255,255,0.06)" }}>
        {isOnPeriod ? (
          <>
            <div style={{ fontSize: 14, color: "#f9a8d4", marginBottom: 6 }}>Day {currentDayOfPeriod} of your period</div>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 42 }}>🩸</div>
            <div style={{ fontSize: 13, color: "#f9a8d4", opacity: 0.7, marginTop: 8 }}>
              Started {fmt(activeCycle.startDate)} · {activeCycle.flow} flow
            </div>
            <button onClick={endPeriod} style={{ ...btn("danger"), marginTop: 16, width: "auto", padding: "8px 20px" }}>
              End period
            </button>
          </>
        ) : daysUntil !== null ? (
          <>
            <div style={{ fontSize: 13, color: "#f9a8d4", marginBottom: 6 }}>Next period in</div>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 56, lineHeight: 1 }}>{daysUntil}</div>
            <div style={{ fontSize: 14, color: "#f9a8d4", opacity: 0.7 }}>days</div>
            <div style={{ fontSize: 12, color: "#f9a8d4", opacity: 0.5, marginTop: 8 }}>
              ~{fmt(predictions.nextStart)} – {fmt(predictions.nextEnd)}
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 40 }}>🌙</div>
            <div style={{ fontSize: 14, color: "#f9a8d4", marginTop: 8 }}>Log your first cycle to get predictions</div>
          </>
        )}
      </div>

      {/* Fertile / Ovulation alerts */}
      {predictions && !isOnPeriod && (
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ ...card, flex: 1, textAlign: "center", padding: 14 }}>
            <div style={{ fontSize: 20 }}>🌿</div>
            <div style={{ fontSize: 11, color: "#34d399", marginTop: 4 }}>Fertile window</div>
            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>{fmt(predictions.fertileStart)} – {fmt(predictions.fertileEnd)}</div>
          </div>
          <div style={{ ...card, flex: 1, textAlign: "center", padding: 14 }}>
            <div style={{ fontSize: 20 }}>💎</div>
            <div style={{ fontSize: 11, color: "#a78bfa", marginTop: 4 }}>Ovulation</div>
            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>{fmt(predictions.ovulation)}</div>
          </div>
        </div>
      )}

      {/* Calendar */}
      <MiniCalendar cycles={cycles} predictions={predictions} moods={moods} />

      {/* Today's mood quick-log */}
      <div style={card}>
        <div style={{ fontSize: 14, marginBottom: 12, color: "#f9a8d4" }}>How are you feeling today?</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }}>
          {MOODS.map(m => (
            <button key={m.key} onClick={() => { setMoodForm(p => ({ ...p, mood: m.key, date: today() })); }}
              style={{ background: moodForm.mood === m.key ? "rgba(236,72,153,0.3)" : "rgba(255,255,255,0.05)",
                border: moodForm.mood === m.key ? "1.5px solid #ec4899" : "1.5px solid transparent",
                borderRadius: 12, padding: "8px 4px", cursor: "pointer", flex: 1, fontSize: 20 }}>
              {m.emoji}
            </button>
          ))}
        </div>
        <button onClick={logMood} style={{ ...btn(), marginTop: 12 }}>Log mood</button>
      </div>
    </div>
  );

  // ── Render log ────────────────────────────────────────────────────────────
  const renderLog = () => (
    <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <h2 style={{ fontFamily: "'Playfair Display', serif", margin: "10px 0 0", fontSize: 22 }}>Log Period</h2>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 6 }}>Start Date</label>
        <input type="date" value={logForm.startDate} onChange={e => setLogForm(p => ({ ...p, startDate: e.target.value }))}
          style={input} />
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 10 }}>Flow intensity</label>
        <div style={{ display: "flex", gap: 10 }}>
          {["light","medium","heavy"].map(f => (
            <button key={f} onClick={() => setLogForm(p => ({ ...p, flow: f }))} style={{ ...pill(logForm.flow === f), flex: 1 }}>
              {f === "light" ? "🩷 Light" : f === "medium" ? "❤️ Medium" : "🔴 Heavy"}
            </button>
          ))}
        </div>
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 10 }}>Symptoms</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {SYMPTOMS.map(s => (
            <button key={s} onClick={() => toggleSymptom(s)} style={pill(logForm.symptoms.includes(s))}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 6 }}>Notes</label>
        <textarea value={logForm.notes} onChange={e => setLogForm(p => ({ ...p, notes: e.target.value }))}
          placeholder="How are you feeling..." rows={3}
          style={{ ...input, resize: "none", fontFamily: "'DM Sans', sans-serif" }} />
      </div>

      <button onClick={startPeriod} style={btn()}>🌸 Start Period</button>

      {/* History */}
      <h3 style={{ fontFamily: "'Playfair Display', serif", margin: "8px 0 0", fontSize: 18 }}>History</h3>
      {cycles.length === 0 && <div style={{ color: "#f9a8d4", opacity: 0.5, fontSize: 14 }}>No cycles logged yet</div>}
      {cycles.map(c => (
        <div key={c._id} style={{ ...card, position: "relative" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{fmt(c.startDate)} {c.endDate ? `→ ${fmt(c.endDate)}` : "→ ongoing"}</div>
              <div style={{ fontSize: 12, color: "#f9a8d4", opacity: 0.7, marginTop: 4 }}>
                {c.flow} flow{c.endDate ? ` · ${daysBetween(c.startDate, c.endDate) + 1} days` : ""}
              </div>
              {c.symptoms?.length > 0 && (
                <div style={{ fontSize: 11, color: "#f9a8d4", opacity: 0.5, marginTop: 4 }}>
                  {c.symptoms.join(", ")}
                </div>
              )}
            </div>
            <button onClick={() => deleteCycle(c._id)}
              style={{ background: "none", border: "none", color: "#f9a8d4", opacity: 0.4, cursor: "pointer", fontSize: 16 }}>
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  // ── Render mood ───────────────────────────────────────────────────────────
  const renderMood = () => (
    <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <h2 style={{ fontFamily: "'Playfair Display', serif", margin: "10px 0 0", fontSize: 22 }}>Mood Journal</h2>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 6 }}>Date</label>
        <input type="date" value={moodForm.date} onChange={e => setMoodForm(p => ({ ...p, date: e.target.value }))} style={input} />
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 10 }}>Mood</label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {MOODS.map(m => (
            <button key={m.key} onClick={() => setMoodForm(p => ({ ...p, mood: m.key }))}
              style={{ ...pill(moodForm.mood === m.key), display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: 12 }}>
              <span style={{ fontSize: 24 }}>{m.emoji}</span>
              <span style={{ fontSize: 11 }}>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 10 }}>
          Energy level: {moodForm.energy}/5
        </label>
        <input type="range" min={1} max={5} value={moodForm.energy}
          onChange={e => setMoodForm(p => ({ ...p, energy: +e.target.value }))}
          style={{ width: "100%", accentColor: "#ec4899" }} />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.5 }}>
          <span>Exhausted</span><span>Energised</span>
        </div>
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 6 }}>Notes</label>
        <textarea value={moodForm.notes} onChange={e => setMoodForm(p => ({ ...p, notes: e.target.value }))}
          placeholder="What's on your mind..." rows={3}
          style={{ ...input, resize: "none", fontFamily: "'DM Sans', sans-serif" }} />
      </div>

      <button onClick={logMood} style={btn()}>💕 Save Mood</button>

      <h3 style={{ fontFamily: "'Playfair Display', serif", margin: "8px 0 0", fontSize: 18 }}>Recent Moods</h3>
      {moods.slice(0, 10).map(m => (
        <div key={m._id || m.date} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <span style={{ fontSize: 22 }}>{MOODS.find(x => x.key === m.mood)?.emoji}</span>
            <span style={{ fontSize: 13, marginLeft: 10, opacity: 0.7 }}>{fmt(m.date)}</span>
          </div>
          <div style={{ fontSize: 12, color: "#f9a8d4", opacity: 0.5 }}>⚡ {m.energy}/5</div>
        </div>
      ))}
    </div>
  );

  // ── Render settings ───────────────────────────────────────────────────────
  const renderSettings = () => (
    <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <h2 style={{ fontFamily: "'Playfair Display', serif", margin: "10px 0 0", fontSize: 22 }}>Settings</h2>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 6 }}>Name</label>
        <input value={settings.name} onChange={e => setSettings(p => ({ ...p, name: e.target.value }))} style={input} />
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 6 }}>
          Average cycle length: <strong>{settings.avgCycleLength} days</strong>
        </label>
        <input type="range" min={21} max={45} value={settings.avgCycleLength}
          onChange={e => setSettings(p => ({ ...p, avgCycleLength: +e.target.value }))}
          style={{ width: "100%", accentColor: "#ec4899" }} />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.5 }}>
          <span>21 days</span><span>45 days</span>
        </div>
      </div>

      <div style={card}>
        <label style={{ fontSize: 12, color: "#f9a8d4", display: "block", marginBottom: 6 }}>
          Average period length: <strong>{settings.avgPeriodLength} days</strong>
        </label>
        <input type="range" min={2} max={10} value={settings.avgPeriodLength}
          onChange={e => setSettings(p => ({ ...p, avgPeriodLength: +e.target.value }))}
          style={{ width: "100%", accentColor: "#ec4899" }} />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.5 }}>
          <span>2 days</span><span>10 days</span>
        </div>
      </div>

      <button onClick={saveSettings} style={btn()}>💾 Save Settings</button>

      {/* API status */}
      <div style={{ ...card, borderColor: "rgba(52,211,153,0.2)" }}>
        <div style={{ fontSize: 12, color: "#34d399", marginBottom: 4 }}>🟢 Backend connection</div>
        <div style={{ fontSize: 11, opacity: 0.6 }}>API: {API}</div>
        <div style={{ fontSize: 11, opacity: 0.6 }}>{cycles.length} cycle(s) · {moods.length} mood(s) in MongoDB</div>
      </div>
    </div>
  );

  // ── Tab bar ───────────────────────────────────────────────────────────────
  const TABS = [
    { id: "home",     icon: "🏠", label: "Home"     },
    { id: "log",      icon: "🩸", label: "Log"      },
    { id: "mood",     icon: "💕", label: "Mood"     },
    { id: "settings", icon: "⚙️", label: "Settings" },
  ];

  if (loading) return (
    <div style={{ ...screen, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40 }}>🌸</div>
        <div style={{ color: "#f9a8d4", marginTop: 12, fontSize: 14 }}>Loading…</div>
      </div>
    </div>
  );

  return (
    <>
      <div style={screen}>
        <p role="note" style={{ margin: 0, padding: "10px 16px", color: "#fce7f3", fontSize: 12, textAlign: "center" }}>Local demo only. Estimates are not medical advice or contraception guidance. Use fictional entries.</p>
        {/* Decorative blobs */}
        <div style={{ position: "fixed", top: -80, right: -60, width: 250, height: 250, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(236,72,153,0.15) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "fixed", bottom: 100, left: -80, width: 200, height: 200, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(157,23,77,0.2) 0%, transparent 70%)", pointerEvents: "none" }} />

        {/* Content */}
        {tab === "home"     && renderHome()}
        {tab === "log"      && renderLog()}
        {tab === "mood"     && renderMood()}
        {tab === "settings" && renderSettings()}

        {/* Tab bar */}
        <div style={{
          position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
          width: "100%", maxWidth: 430,
          background: "rgba(26,10,20,0.95)", backdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(249,168,212,0.1)",
          display: "flex", padding: "8px 0 20px",
        }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, background: "none", border: "none", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              color: tab === t.id ? "#ec4899" : "#f9a8d4",
              opacity: tab === t.id ? 1 : 0.45,
              transition: "all 0.2s",
            }}>
              <span style={{ fontSize: 20 }}>{t.icon}</span>
              <span style={{ fontSize: 10, fontWeight: 600 }}>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Toast */}
        {toast && (
          <div style={{
            position: "fixed", bottom: 90, left: "50%", transform: "translateX(-50%)",
            background: "rgba(30,10,25,0.95)", border: "1px solid rgba(249,168,212,0.3)",
            borderRadius: 14, padding: "10px 20px", fontSize: 13, color: "#fce7f3",
            backdropFilter: "blur(10px)", whiteSpace: "nowrap", zIndex: 100,
          }}>
            {toast}
          </div>
        )}
      </div>
    </>
  );
}

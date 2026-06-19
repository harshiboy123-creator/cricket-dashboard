import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const SCHEDULE = {
  Monday: { type: "cricket", label: "Cricket training" },
  Tuesday: { type: "gym", label: "Gym — strength" },
  Wednesday: { type: "cricket", label: "Cricket training" },
  Thursday: { type: "run", label: "Sprint session" },
  Friday: { type: "rest", label: "Rest & recover" },
  Saturday: { type: "match", label: "Match day" },
  Sunday: { type: "match", label: "Match day" },
};

function StatCard({ label, value, unit, color, avg, avgLabel, icon }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "16px 18px", flex: 1, minWidth: 130 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: "#666", textTransform: "uppercase", letterSpacing: 1 }}>{label}</span>
        <span style={{ fontSize: 16 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 300, color: color || "#fff", letterSpacing: -1 }}>
        {value ?? "—"}<span style={{ fontSize: 13, color: "#555", marginLeft: 2, fontWeight: 400 }}>{unit}</span>
      </div>
      {avg && <div style={{ fontSize: 11, color: "#444", marginTop: 6 }}>last 7 days avg {avg}{unit} {avgLabel}</div>}
    </div>
  );
}

function MiniChart({ data, dataKey, color, gradientId }) {
  return (
    <ResponsiveContainer width="100%" height={100}>
      <AreaChart data={data} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.4} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="date" hide />
        <YAxis hide />
        <Tooltip contentStyle={{ background: "#111", border: "none", borderRadius: 8, fontSize: 11 }} />
        <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todaySchedule = SCHEDULE[today];
  const dateStr = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).toUpperCase();

  useEffect(() => {
    async function fetchData() {
      const { data: latest } = await supabase
        .from("whoop_data").select("*").order("date", { ascending: false }).limit(1).single();
      const { data: hist } = await supabase
        .from("whoop_data").select("*").order("date", { ascending: true }).limit(14);
      setData(latest);
      setHistory(hist || []);
      setLoading(false);
    }
    fetchData();
  }, []);

  const recoveryColor = !data ? "#fff" :
    data.recovery_score >= 67 ? "#00E5A0" :
    data.recovery_score >= 34 ? "#F5A623" : "#FF4D4D";

  if (loading) return (
    <div style={{ background: "#0d0d0f", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: "#444", fontFamily: "system-ui" }}>Loading...</p>
    </div>
  );

  const avg7 = (key) => {
    const vals = history.slice(-7).map(d => d[key]).filter(Boolean);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  };

  const recoveryAvg = avg7("recovery_score");
  const hrvAvg = avg7("hrv_rmssd");
  const hrAvg = avg7("resting_heart_rate");

  return (
    <div style={{ background: "#0d0d0f", minHeight: "100vh", fontFamily: "'Inter', system-ui, sans-serif", color: "#fff", padding: "28px 24px", maxWidth: 900, margin: "0 auto" }}>

      {/* Top bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <div>
          <p style={{ margin: 0, fontSize: 11, color: "#555", letterSpacing: 2, textTransform: "uppercase" }}>{dateStr}</p>
          <h1 style={{ margin: "4px 0 0", fontSize: 22, fontWeight: 300, letterSpacing: -0.5 }}>Overview</h1>
          <p style={{ margin: "2px 0 0", fontSize: 12, color: "#444" }}>Your training & wellness — the whole picture</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "6px 14px", fontSize: 12, color: "#888" }}>
            🏏 {todaySchedule?.label}
          </div>
          <div style={{ background: "rgba(0,229,160,0.1)", border: "1px solid rgba(0,229,160,0.2)", borderRadius: 20, padding: "6px 14px", fontSize: 12, color: "#00E5A0", cursor: "pointer" }}>
            ⟳ SYNC
          </div>
        </div>
      </div>

      {/* Stat cards row */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <StatCard label="Recover" value={data?.recovery_score} unit="%" color={recoveryColor} avg={recoveryAvg} avgLabel={recoveryAvg > data?.recovery_score ? "↓" : "↑"} icon="💛" />
        <StatCard label="Resting HR" value={data?.resting_heart_rate} unit="bpm" color="#ff6b9d" avg={hrAvg} avgLabel={hrAvg < data?.resting_heart_rate ? "↑" : "↓"} icon="🩷" />
        <StatCard label="HRV" value={data?.hrv_rmssd} unit="ms" color="#00E5A0" avg={hrvAvg} avgLabel={hrvAvg > data?.hrv_rmssd ? "↓" : "↑"} icon="💚" />
        <StatCard label="Sleep" value={data?.sleep_score} unit="%" color="#7B6FF0" icon="🌙" />
        <StatCard label="Strain" value={data?.strain} unit="" color="#F5A623" icon="⚡" />
        <StatCard label="Body battery" value={data?.recovery_score} unit="/10" color="#4FC3F7" avg={recoveryAvg ? Math.round(recoveryAvg / 10) : null} avgLabel="avg" icon="🔋" />
      </div>

      {/* Charts grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>

        {/* Recovery + HRV */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px 18px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 1 }}>Recovery — HRV & HR</p>
          <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
            <span style={{ fontSize: 11, color: "#00E5A0" }}>● HRV</span>
            <span style={{ fontSize: 11, color: "#ff6b9d" }}>● Recovery</span>
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <AreaChart data={history} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00E5A0" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00E5A0" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff6b9d" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ff6b9d" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#444" }} tickFormatter={d => d.slice(5)} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: "#111", border: "none", borderRadius: 8, fontSize: 11 }} />
              <Area type="monotone" dataKey="hrv_rmssd" stroke="#00E5A0" strokeWidth={2} fill="url(#g1)" dot={false} name="HRV ms" />
              <Area type="monotone" dataKey="recovery_score" stroke="#ff6b9d" strokeWidth={2} fill="url(#g2)" dot={false} name="Recovery %" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Sleep */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px 18px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 1 }}>Sleep score</p>
          <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
            <span style={{ fontSize: 11, color: "#7B6FF0" }}>● Sleep %</span>
          </div>
          <MiniChart data={history} dataKey="sleep_score" color="#7B6FF0" gradientId="g3" />
        </div>

        {/* Strain */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px 18px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 1 }}>Daily strain</p>
          <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
            <span style={{ fontSize: 11, color: "#F5A623" }}>● Strain</span>
          </div>
          <MiniChart data={history} dataKey="strain" color="#F5A623" gradientId="g4" />
        </div>

        {/* Nutrition */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px 18px" }}>
          <p style={{ margin: "0 0 12px", fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 1 }}>Today's nutrition</p>
          <p style={{ margin: "0 0 10px", fontSize: 11, color: "#444" }}>
            {todaySchedule?.type === "match" ? "Match day — high carb" :
             todaySchedule?.type === "gym" ? "Gym day — high protein" :
             todaySchedule?.type === "rest" ? "Rest day — slight deficit" : "Training day — balanced"}
          </p>
          {[
            { label: "Calories", value: todaySchedule?.type === "match" ? "2,650" : todaySchedule?.type === "rest" ? "2,100" : "2,350", color: "#F5A623" },
            { label: "Protein", value: "168g", color: "#00E5A0" },
            { label: "Carbs", value: todaySchedule?.type === "match" ? "320g" : todaySchedule?.type === "rest" ? "180g" : "250g", color: "#7B6FF0" },
            { label: "Fat", value: "65g", color: "#ff6b9d" },
            { label: "Water", value: "3.2L", color: "#4FC3F7" },
          ].map(n => (
            <div key={n.label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid rgba(255,255,255,0.04)", fontSize: 12 }}>
              <span style={{ color: "#555" }}>{n.label}</span>
              <span style={{ color: n.color, fontWeight: 500 }}>{n.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly schedule */}
      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px 20px" }}>
        <p style={{ margin: "0 0 14px", fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 1 }}>Weekly schedule</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
          {Object.entries(SCHEDULE).map(([day, info]) => {
            const isToday = day === today;
            const colors = { cricket: "#7B6FF0", gym: "#00E5A0", run: "#4FC3F7", match: "#FF4D4D", rest: "#444" };
            const color = colors[info.type];
            return (
              <div key={day} style={{ textAlign: "center" }}>
                <p style={{ margin: "0 0 6px", fontSize: 10, color: isToday ? "#fff" : "#444", fontWeight: isToday ? 600 : 400 }}>{day.slice(0, 3).toUpperCase()}</p>
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: isToday ? color : "rgba(255,255,255,0.04)", border: `1px solid ${isToday ? color : "rgba(255,255,255,0.08)"}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 4px" }}>
                  <span style={{ fontSize: 9, fontWeight: 600, color: isToday ? "#fff" : "#555" }}>
                    {info.type === "cricket" ? "CR" : info.type === "gym" ? "GY" : info.type === "run" ? "RN" : info.type === "match" ? "MT" : "R"}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 9, color: "#444" }}>{info.label.split(" ")[0]}</p>
              </div>
            );
          })}
        </div>
      </div>

      <p style={{ textAlign: "center", color: "#2a2a2a", fontSize: 10, marginTop: 20, letterSpacing: 1 }}>
        LAST SYNCED {data?.date?.toUpperCase()} · RUN NODE SYNC.JS TO UPDATE
      </p>
    </div>
  );
}
import React, { useState } from "react";
import { DayLog } from "../types";
import { Award, Target, Flame, TrendingUp, Calendar, LayoutGrid } from "lucide-react";

interface VisualChartsProps {
  logs: DayLog[];
  isDarkMode?: boolean;
}

export default function VisualCharts({ logs, isDarkMode = true }: VisualChartsProps) {
  // Safe defaults if empty
  const activeLogs = logs && logs.length > 0 ? logs : getMockYearLogs();
  
  // Calculate analytics
  const totalDaysTracked = activeLogs.length;
  const averageCompletionScore = Math.round(
    activeLogs.reduce((sum, log) => sum + log.score, 0) / (totalDaysTracked || 1)
  );
  
  // Weekly current streak
  let currentStreak = 0;
  // Sort logs in reverse chronological order to find streak
  const sortedLogs = [...activeLogs].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  
  for (const log of sortedLogs) {
    if (log.score >= 70) {
      currentStreak++;
    } else {
      break;
    }
  }

  // Calculate workout achievements
  const totalExcMinutes = activeLogs.reduce((sum, l) => sum + l.exerciseMinutes, 0);

  // SVG dimensions for Weekly Line Chart
  const lineChartWidth = 520;
  const lineChartHeight = 220;
  const padding = 40;

  // Render 7-day trend values
  const recentSevenDays = [...activeLogs]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-7);

  // Pad to 7 items if not enough data
  while (recentSevenDays.length < 7) {
    const dummyDate = new Date();
    dummyDate.setDate(dummyDate.getDate() - (7 - recentSevenDays.length));
    const dateStr = dummyDate.toISOString().split("T")[0];
    recentSevenDays.unshift({
      date: dateStr,
      totalTasks: 5,
      completedTasks: 0,
      score: 0,
      exerciseMinutes: 0,
      prayersCompleted: [],
    });
  }

  // Calculate coordinates for SVG path
  const points = recentSevenDays.map((log, idx) => {
    const x = padding + (idx * (lineChartWidth - padding * 2)) / 6;
    // Map score 0-100 to height (0 = height-padding, 100 = padding)
    const y = lineChartHeight - padding - (log.score / 100) * (lineChartHeight - padding * 2);
    return { x, y, score: log.score, date: log.date };
  });

  const pathD = points.length > 0 
    ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ")
    : "";

  const areaD = points.length > 0 
    ? `${pathD} L ${points[points.length - 1].x} ${lineChartHeight - padding} L ${points[0].x} ${lineChartHeight - padding} Z`
    : "";

  const cardClass = isDarkMode
    ? "bg-[#111] border border-white/5 text-slate-100 rounded-3xl p-6 shadow-md"
    : "bg-white border border-black/5 text-slate-800 rounded-3xl p-6 shadow-md";

  return (
    <div className="space-y-6">
      {/* SCORES SUMMARY METRICS */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Monthly Average", val: `${averageCompletionScore}%`, icon: <TrendingUp className="w-5 h-5 text-indigo-400" />, bColor: "bg-indigo-500/10" },
          { label: "7-Day Streak", val: `${currentStreak} Days`, icon: <Flame className="w-5 h-5 text-emerald-400" />, bColor: "bg-emerald-500/10" },
          { label: "Total Exercise", val: `${totalExcMinutes} Min`, icon: <Award className="w-5 h-5 text-orange-400" />, bColor: "bg-orange-500/10" },
          { label: "Days Tracked", val: `${totalDaysTracked} Days`, icon: <Target className="w-5 h-5 text-amber-400" />, bColor: "bg-amber-500/10" }
        ].map((item, idx) => (
          <div key={idx} className={`border rounded-3xl p-5 flex items-center space-x-4 shadow-sm transition ${isDarkMode ? "bg-[#111] border-white/5" : "bg-white border-black/5"}`}>
            <div className={`p-3 rounded-2xl ${item.bColor}`}>
              {item.icon}
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold">{item.label}</p>
              <h3 className={`text-xl font-extrabold mt-0.5 font-display ${isDarkMode ? "text-white" : "text-slate-950"}`}>{item.val}</h3>
            </div>
          </div>
        ))}
      </section>

      {/* CHARTS CONTAINER GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LINE TREND SECTION */}
        <section className={`${cardClass} col-span-1 lg:col-span-2 space-y-4`}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/10">
            <h3 className="text-sm font-bold flex items-center gap-2 font-display">
              <TrendingUp className="w-4.5 h-4.5 text-indigo-400" /> 7-Day Achievement Trend
            </h3>
            <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-xl border border-indigo-500/20 font-bold font-mono">Active</span>
          </div>

          {/* SVG RENDERING FOR LINE CHART */}
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`}
              className="w-full h-auto text-slate-400 mt-2"
            >
              {/* Grid Lines */}
              {[0, 25, 50, 75, 100].map((score) => {
                const y = lineChartHeight - padding - (score / 100) * (lineChartHeight - padding * 2);
                return (
                  <g key={score}>
                    <line
                      x1={padding}
                      y1={y}
                      x2={lineChartWidth - padding}
                      y2={y}
                      stroke={isDarkMode ? "#1e293b" : "#e2e8f0"}
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                    <text
                      x={padding - 10}
                      y={y + 4}
                      fill="#64748b"
                      fontSize={9}
                      textAnchor="end"
                      fontFamily="JetBrains Mono"
                      fontWeight="bold"
                    >
                      {score}%
                    </text>
                  </g>
                );
              })}

              {/* Area Under Curve */}
              {areaD && (
                <path
                  d={areaD}
                  fill="url(#indigoGrad)"
                  opacity={0.15}
                />
              )}

              {/* Line path */}
              {pathD && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              )}

              {/* Decorative gradients */}
              <defs>
                <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Custom dots */}
              {points.map((p, idx) => (
                <g key={idx} className="group cursor-pointer">
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={5}
                    fill={isDarkMode ? "#1e1b4b" : "#fff"}
                    stroke="#6366f1"
                    strokeWidth={2}
                  />
                  {/* Tooltip text box */}
                  <text
                    x={p.x}
                    y={p.y - 12}
                    fill="#a5b4fc"
                    fontSize={10}
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono"
                  >
                    {p.score}%
                  </text>
                  <text
                    x={p.x}
                    y={lineChartHeight - 14}
                    fill="#64748b"
                    fontSize={9}
                    textAnchor="middle"
                    fontFamily="Inter"
                    fontWeight="bold"
                  >
                    {p.date.substring(5)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </section>

        {/* MONTHLY CONSTELLATION / HEATMAP */}
        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/10">
            <h3 className="text-sm font-bold flex items-center gap-2 font-display">
              <Calendar className="w-4.5 h-4.5 text-emerald-400" /> 30-Day Matrix
            </h3>
            <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20 font-mono font-bold">Grid View</span>
          </div>

          <div className="grid grid-cols-6 gap-2 pt-2">
            {/* Generate blocks representing the last 30 days grid */}
            {activeLogs.slice(0, 30).map((log, index) => {
              const bgIntensity =
                log.score === 0
                  ? (isDarkMode ? "bg-black border-white/5" : "bg-slate-100 border-black/5")
                  : log.score < 30
                  ? "bg-indigo-950/40 text-indigo-400 border-indigo-900/30"
                  : log.score < 60
                  ? "bg-indigo-900/20 text-indigo-300 border-indigo-800/20"
                  : log.score < 85
                  ? "bg-emerald-950/40 text-emerald-450 border-emerald-900/30"
                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

              return (
                <div
                  key={log.date}
                  className={`aspect-square flex flex-col items-center justify-center rounded-xl border text-xs font-bold font-mono select-none group relative transition duration-300 ${bgIntensity}`}
                  title={`${log.date}: Score ${log.score}%`}
                >
                  <span>{new Date(log.date).getDate()}</span>
                  <div className="hidden group-hover:block absolute bottom-full mb-1 bg-slate-950 text-white rounded-lg p-1 text-[10px] whitespace-nowrap z-10 border border-slate-800">
                    {log.date}: {log.score}%
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-3 border-t border-slate-800/20">
            <span>Low</span>
            <div className="flex gap-1">
              <span className={`w-2.5 h-2.5 rounded ${isDarkMode ? "bg-black border-white/5" : "bg-slate-100 border-black/5 border"}`} />
              <span className="w-2.5 h-2.5 rounded bg-indigo-950/40 border border-indigo-900/30" />
              <span className="w-2.5 h-2.5 rounded bg-indigo-900/20 border border-indigo-800/20" />
              <span className="w-2.5 h-2.5 rounded bg-emerald-950/40 border border-emerald-900/30" />
              <span className="w-2.5 h-2.5 rounded bg-emerald-500/10 border border-emerald-500/20" />
            </div>
            <span>High</span>
          </div>
        </section>
      </div>
    </div>
  );
}

// Generates a mock dataset of completed log blocks for the previous 30 days, establishing a pristine look from day one
function getMockYearLogs(): DayLog[] {
  const result: DayLog[] = [];
  const today = new Date();

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    
    // Generate scores with some randomness for look & feel
    const randomMultiplier = Math.sin(i * 0.5) * 20 + 75;
    const score = Math.max(10, Math.min(100, Math.floor(randomMultiplier)));
    
    result.push({
      date: dateStr,
      totalTasks: 6,
      completedTasks: Math.floor((score / 100) * 6),
      score,
      exerciseMinutes: score > 50 ? 30 : 0,
      prayersCompleted: score > 40 ? ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] : ["Fajr", "Maghrib"],
    });
  }

  return result;
}

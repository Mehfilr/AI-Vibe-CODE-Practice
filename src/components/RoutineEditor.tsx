import React, { useState } from "react";
import { ScheduleItem, CalendarConflict } from "../types";
import {
  CheckCircle,
  Circle,
  Calendar,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  BookOpen,
  Dumbbell,
  Clock,
  Briefcase,
  Moon,
  Compass,
  Check,
  Award,
  Zap
} from "lucide-react";

interface RoutineEditorProps {
  schedule: ScheduleItem[];
  calendarConflicts: { [id: string]: CalendarConflict[] };
  googleUser: any;
  isSyncing: boolean;
  needsAuth: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onRefreshCalendar: () => void;
  onToggleTaskCompletion: (id: string) => void;
  onExportToGoogleCalendar: () => void;
  onResolveConflicts: () => void;
  isDarkMode: boolean;
  prayerTimes: any[];
}

export default function RoutineEditor({
  schedule,
  calendarConflicts,
  googleUser,
  isSyncing,
  needsAuth,
  onLogin,
  onLogout,
  onRefreshCalendar,
  onToggleTaskCompletion,
  onExportToGoogleCalendar,
  onResolveConflicts,
  isDarkMode,
  prayerTimes,
}: RoutineEditorProps) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [exportingProgress, setExportingProgress] = useState<string | null>(null);

  // Statistics
  const totalTasks = schedule.filter((item) => item.category !== "sleep").length;
  const completedTasks = schedule.filter((item) => item.category !== "sleep" && item.isCompleted).length;
  const ratio = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const getCategoryDetails = (category: string) => {
    switch (category) {
      case "sleep":
        return {
          barColor: "bg-slate-500",
          textColor: "text-slate-400",
          bgColor: "bg-white/[0.02]",
          borderColor: "border-white/5",
          icon: <Moon className="w-4 h-4 text-slate-500" />
        };
      case "work":
        return {
          barColor: "bg-indigo-500",
          textColor: "text-indigo-200",
          bgColor: "bg-indigo-500/5",
          borderColor: "border-indigo-500/10",
          icon: <Briefcase className="w-4 h-4 text-indigo-400" />
        };
      case "prayer":
        return {
          barColor: "bg-emerald-500",
          textColor: "text-emerald-200",
          bgColor: "bg-emerald-500/5",
          borderColor: "border-emerald-500/10",
          icon: <Compass className="w-4 h-4 text-emerald-400" />
        };
      case "exercise":
        return {
          barColor: "bg-orange-500",
          textColor: "text-orange-200",
          bgColor: "bg-orange-500/5",
          borderColor: "border-orange-500/10",
          icon: <Dumbbell className="w-4 h-4 text-orange-400" />
        };
      case "study":
        return {
          barColor: "bg-amber-500",
          textColor: "text-amber-200",
          bgColor: "bg-amber-500/5",
          borderColor: "border-amber-500/10",
          icon: <BookOpen className="w-4 h-4 text-amber-400" />
        };
      case "personal":
        return {
          barColor: "bg-purple-500",
          textColor: "text-purple-200",
          bgColor: "bg-purple-500/5",
          borderColor: "border-purple-500/10",
          icon: <Award className="w-4 h-4 text-purple-400" />
        };
      default:
        return {
          barColor: "bg-indigo-500",
          textColor: "text-slate-300",
          bgColor: "bg-white/[0.03]",
          borderColor: "border-white/5",
          icon: <Clock className="w-4 h-4 text-indigo-400" />
        };
    }
  };

  const handleExportClick = () => {
    setShowConfirmModal(true);
  };

  const confirmExport = async () => {
    setShowConfirmModal(false);
    setExportingProgress("Saving routine events to your Google Calendar...");
    try {
      await onExportToGoogleCalendar();
      setExportingProgress("Success! Routine events exported.");
      setTimeout(() => setExportingProgress(null), 3000);
    } catch (e: any) {
      alert("Failed to export: " + e.message);
      setExportingProgress(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* EXPORTING STATUS TOAST */}
      {exportingProgress && (
        <div className="fixed top-4 right-4 bg-indigo-950 border border-indigo-500/30 text-indigo-300 px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2 animate-pulse z-50">
          <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin" />
          <span className="text-sm font-medium">{exportingProgress}</span>
        </div>
      )}

      {/* CONFIRM EXPORT MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111] border border-white/10 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-up">
            <h3 className="text-lg font-bold text-white flex items-center gap-2 font-display">
              <Calendar className="w-5 h-5 text-indigo-400" /> Export Schedule Events
            </h3>
            <p className="text-sm text-slate-300">
              Are you sure you want to export your <b>{schedule.length}</b> generated daily routine blocks to your primary Google Calendar (as calendar meetings)?
            </p>
            <div className="bg-[#0a0a0a] border border-white/5 rounded-2xl p-3 text-xs text-slate-400 font-mono">
              Events will be labeled like <span className="text-indigo-400">"[Routine] Study Focus"</span> to avoid mixing with your normal work meetings.
            </div>
            <div className="flex justify-end gap-3 text-sm font-medium pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="py-2 px-4 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition border border-white/5"
              >
                Cancel
              </button>
              <button
                onClick={confirmExport}
                className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition flex items-center gap-1.5 font-semibold"
              >
                <Check className="w-4 h-4" /> Export Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BENTO LAYOUT CONTAINERS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Routine Schedule Timetable (takes 8 cols) */}
        <div className="lg:col-span-8 flex flex-col bg-[#111] border border-white/5 rounded-3xl p-6 shadow-md">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/5">
            <div>
              <h2 className="text-lg font-bold text-white font-display">Today's Routine</h2>
              <p className="text-xs text-slate-400 mt-1">Checkoff high-impact tasks as you progress today.</p>
            </div>

            <div className="flex items-center gap-3">
              {Object.keys(calendarConflicts).length > 0 && (
                <button
                  onClick={onResolveConflicts}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-bold transition duration-200 animate-pulse"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Resolve Conflicts
                </button>
              )}
              <span className="px-3 py-1 bg-white/5 border border-white/5 rounded-full text-xs font-mono text-slate-300">
                {new Date().toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {schedule.length === 0 ? (
              <div className="text-center py-12 bg-[#0a0a0a] border border-white/5 rounded-3xl">
                <Compass className="w-10 h-10 text-slate-600 mx-auto mb-3 animate-spin" />
                <p className="text-slate-400 text-sm">Routine schedule loading...</p>
                <p className="text-xs text-slate-600 mt-1">Please wait or configure your parameters.</p>
              </div>
            ) : (
              schedule.map((task) => {
                const config = getCategoryDetails(task.category);
                const conflicts = calendarConflicts[task.id];
                const isSleep = task.category === "sleep";

                return (
                  <div
                    key={task.id}
                    className={`flex items-center gap-4 p-4 ${config.bgColor} border ${config.borderColor} rounded-2xl transition group hover:border-white/10 ${
                      task.isCompleted ? "opacity-60" : ""
                    }`}
                  >
                    {/* Tick action */}
                    {!isSleep ? (
                      <button
                        onClick={() => onToggleTaskCompletion(task.id)}
                        className="text-slate-500 hover:text-indigo-400 transition flex-shrink-0 cursor-pointer"
                        id={`complete-${task.id}`}
                      >
                        {task.isCompleted ? (
                          <CheckCircle className="w-5.5 h-5.5 text-emerald-400" />
                        ) : (
                          <Circle className="w-5.5 h-5.5 text-slate-600 hover:text-slate-400" />
                        )}
                      </button>
                    ) : (
                      <div className="w-5.5 h-5.5 rounded-full bg-slate-950 flex items-center justify-center flex-shrink-0 border border-white/5">
                        <Moon className="w-3 h-3 text-slate-500" />
                      </div>
                    )}

                    {/* Start hour time block */}
                    <div className="w-12 text-xs font-mono text-slate-500 font-bold flex-shrink-0 text-center">
                      {task.startTime}
                    </div>

                    {/* Vertical Category Color Bar marker */}
                    <div className={`w-1 h-8 ${config.barColor} rounded-full flex-shrink-0`}></div>

                    {/* Main title and badges */}
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-semibold truncate ${task.isCompleted ? "line-through text-slate-500" : "text-slate-200"}`}>
                          {task.title}
                        </p>
                        {task.prayerName && (
                          <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded text-[9px] font-bold tracking-tight uppercase">
                            Muslim Prayer
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-medium">
                        {task.durationMinutes} mins &bull; {task.category}
                      </p>
                    </div>

                    {/* Right indicators and warnings */}
                    <div className="flex items-center gap-2">
                      {conflicts && conflicts.length > 0 && (
                        <div
                          className="flex items-center space-x-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase animate-pulse"
                          title={conflicts.map((c) => c.summary).join(", ")}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          <span className="hidden sm:inline">Conflict</span>
                        </div>
                      )}
                      <div className="text-slate-500 group-hover:text-slate-300 transition duration-200">
                        {config.icon}
                      </div>
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Bento cards widgets container (takes 4 cols) */}
        <div className="lg:col-span-4 space-y-6">

          {/* CARD 1: Prayer time schedule bento component */}
          <div className="bg-gradient-to-br from-[#1c122c]/40 to-[#111] border border-white/10 rounded-3xl p-5 shadow-lg relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-display">Prayer Schedule</h3>
              <Compass className="w-4.5 h-4.5 text-amber-400" />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {prayerTimes && prayerTimes.length > 0 ? (
                prayerTimes.map((p) => (
                  <div key={p.name} className="bg-white/[0.03] border border-white/5 p-2 rounded-xl">
                    <span className="text-[10px] text-slate-500 block uppercase font-mono font-medium">{p.name}</span>
                    <span className="text-xs font-mono font-bold text-slate-200">{p.timeString}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 col-span-2 text-center py-2">Loading prayers...</p>
              )}
            </div>
          </div>

          {/* CARD 2: Success scorecard bento with progress circular meter */}
          <div className="bg-[#111] border border-white/5 rounded-3xl p-5 flex flex-col items-center justify-center text-center shadow-md">
            <div className="relative flex items-center justify-center">
              <svg className="w-24 h-24 transform -rotate-90 text-indigo-500">
                <circle cx="48" cy="48" r="40" stroke="#1c1917" strokeWidth="8" fill="transparent" className="opacity-10"/>
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (ratio / 100) * 251.2}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <span className="absolute text-xl font-extrabold font-display text-white">{ratio}%</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-200">Goal Progress</p>
            <p className="text-xs text-slate-500">{completedTasks} of {totalTasks} high-impact tasks</p>
            <p className="text-[10px] text-emerald-400 mt-1 font-mono">+12% vs last Monday</p>
          </div>

          {/* CARD 3: Google Account Sync console */}
          <div className="bg-[#111] border border-white/5 rounded-3xl p-5 flex flex-col justify-between shadow-md">
            <div>
              <h3 className="text-sm font-bold text-white font-display">Sync Manager</h3>
              <p className="text-[11px] text-slate-500 mt-1">
                {googleUser
                  ? `Authenticated: ${googleUser.email}`
                  : "Sync offline calendar conflicts and publish routines automatically."}
              </p>
            </div>
            
            <div className="mt-4">
              {needsAuth ? (
                <button
                  onClick={onLogin}
                  className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-xs font-bold text-white transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  id="link-calendar-btn"
                >
                  <svg className="w-3.5 h-3.5 mr-1" viewBox="0 0 18 18">
                    <path fill="#FFC107" d="M17.1,8.9c0-0.5-0.1-1-0.2-1.5H9v3h4.6c-0.2,1.1-0.8,2-1.8,2.6v2.2h2.9C16.4,13.7,17.1,11.5,17.1,8.9z"/>
                    <path fill="#FF3D00" d="M9,17.2c2.2,0,4.1-0.7,5.5-2l-2.9-2.2c-0.8,0.5-1.7,0.8-2.6,0.8c-2,0-3.8-1.4-4.4-3.3H1.5v2.3C2.9,15.6,5.8,17.2,9,17.2z"/>
                    <path fill="#4CAF50" d="M4.6,10.6c-0.1-0.4-0.2-0.8-0.2-1.2s0.1-0.8,0.2-1.2V5.9H1.5C0.9,7,0.5,8.2,0.5,9.6s0.4,2.6,1,3.7L4.6,10.6z"/>
                    <path fill="#1976D2" d="M9,3.8c1.2,0,2.3,0.4,3.1,1.2l2.3-2.3C13.1,1.5,11.2,0.8,9,0.8C5.8,0.8,2.9,2.4,1.5,5.2l3.1,2.3C5.2,5.2,7,3.8,9,3.8z"/>
                  </svg>
                  <span>Link Google Calendar</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <button
                      onClick={onRefreshCalendar}
                      disabled={isSyncing}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-bold rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 transition"
                      id="refresh-calendar-btn"
                    >
                      <RefreshCw className={`w-3 h-3 ${isSyncing ? "animate-spin" : ""}`} />
                      Refresh
                    </button>
                    <button
                      onClick={handleExportClick}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-md"
                      id="export-calendar-btn"
                    >
                      Export
                    </button>
                  </div>
                  <button
                    onClick={onLogout}
                    className="w-full text-center py-1.5 text-[10px] font-bold text-rose-400 hover:text-rose-300 transition"
                  >
                    Disconnect Calendar
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* CARD 4: Solved Weekly Achievement Badge styled block */}
          <div className="bg-emerald-500 text-slate-950 rounded-3xl p-5 flex flex-col justify-center items-center text-center shadow-lg relative overflow-hidden">
            <div className="absolute right-0 bottom-0 w-16 h-16 bg-white/10 rounded-full translate-x-4 translate-y-4"></div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-950">Weekly Achievement</p>
            <p className="text-4xl font-black font-display my-1">
              {ratio >= 80 ? "A+" : ratio >= 50 ? "A" : "B"}
            </p>
            <p className="text-xs font-semibold leading-tight text-emerald-950/80 px-2">
              {ratio >= 80 
                ? "Perfect! You're unlocking maximum focus hours today." 
                : "Complete tasks to boost your score quotient!"}
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}

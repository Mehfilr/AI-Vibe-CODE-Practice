import React, { useState, useEffect } from "react";
import { UserProfile, Goal, RecurringTask, ScheduleItem, DayLog, CalendarConflict } from "./types";
import { fetchPrayerTimes, getBackupPrayerTimes } from "./utils/prayerTimes";
import { generateDailySchedule } from "./utils/scheduleGenerator";
import { initAuth, googleSignIn, logout } from "./utils/firebaseAuth";
import { fetchTodayCalendarEvents, getScheduleConflicts, exportToGoogleCalendar } from "./utils/googleCalendar";

// Components
import ProfileSettings from "./components/ProfileSettings";
import RoutineEditor from "./components/RoutineEditor";
import VisualCharts from "./components/VisualCharts";
import ExerciseMotivator from "./components/ExerciseMotivator";
import PrayerAlerts from "./components/PrayerAlerts";

import {
  Sparkles,
  Calendar,
  Settings,
  Dumbbell,
  Compass,
  BarChart3,
  Moon,
  Sun,
  Clock,
  MapPin,
  Trophy,
  Coffee,
  Heart
} from "lucide-react";

// Default Initial Parameters
const DEFAULT_PROFILE: UserProfile = {
  sleepStart: "22:30",
  sleepEnd: "05:30",
  officeStart: "09:00",
  officeEnd: "17:00",
  workDays: [1, 2, 3, 4, 5],
  peakFocus: "morning",
  city: "Kuala Lumpur",
  country: "Malaysia",
  calcMethod: 3, // Muslim World League
  exercisesPerWeek: 3,
  lastStretchNotification: 0,
};

const DEFAULT_GOALS: Goal[] = [
  { id: "g1", title: "Coding & System Architect Study", category: "study", durationMinutes: 90, completedDaysCount: 0 },
  { id: "g2", title: "Read Tech Articles & Books", category: "study", durationMinutes: 45, completedDaysCount: 0 },
  { id: "g3", title: "Physical Cardio or Core training", category: "exercise", durationMinutes: 30, completedDaysCount: 0 },
];

const DEFAULT_RECURRING: RecurringTask[] = [
  { id: "r1", title: "Inbox Zero & Email Review", durationMinutes: 30, daysOfWeek: [1, 2, 3, 4, 5], timeSlotPreference: "morning", category: "routine" },
  { id: "r2", title: "Team Coordination Standup", durationMinutes: 30, daysOfWeek: [1, 2, 4], timeSlotPreference: "morning", category: "work" },
  { id: "r3", title: "Personal Mindfulness & Tea", durationMinutes: 20, daysOfWeek: [0, 1, 2, 3, 4, 5, 6], timeSlotPreference: "afternoon", category: "personal" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<"routine" | "analytics" | "exercise" | "settings">("routine");
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Core configuration states
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [goals, setGoals] = useState<Goal[]>(DEFAULT_GOALS);
  const [recurringTasks, setRecurringTasks] = useState<RecurringTask[]>(DEFAULT_RECURRING);

  // Schedule outputs and metadata
  const [prayerTimes, setPrayerTimes] = useState<any[]>(getBackupPrayerTimes());
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [logs, setLogs] = useState<DayLog[]>([]);

  // Real-time active calendar states
  const [calendarEvents, setCalendarEvents] = useState<CalendarConflict[]>([]);
  const [calendarConflicts, setCalendarConflicts] = useState<{ [id: string]: CalendarConflict[] }>({});
  
  // Auth state
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Time & prayers completed trackers
  const [currentTime, setCurrentTime] = useState("");
  const [prayersCompletedToday, setPrayersCompletedToday] = useState<string[]>([]);

  // 1. Initial State Load from LocalStorage
  useEffect(() => {
    const cachedProfile = localStorage.getItem("optimizer_profile");
    const cachedGoals = localStorage.getItem("optimizer_goals");
    const cachedTasks = localStorage.getItem("optimizer_tasks");
    const cachedLogs = localStorage.getItem("optimizer_logs");
    const cachedPrayers = localStorage.getItem("optimizer_prayers_completed");

    if (cachedProfile) setProfile(JSON.parse(cachedProfile));
    if (cachedGoals) setGoals(JSON.parse(cachedGoals));
    if (cachedTasks) setRecurringTasks(JSON.parse(cachedTasks));
    if (cachedLogs) setLogs(JSON.parse(cachedLogs));
    if (cachedPrayers) setPrayersCompletedToday(JSON.parse(cachedPrayers));

    // Simple ticker clock
    const clockTimer = setInterval(() => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    }, 1000);

    return () => clearInterval(clockTimer);
  }, []);

  // 2. Refresh schedules whenever goals, patterns, or prayer times update
  useEffect(() => {
    // Generate active calendar day
    const now = new Date();
    const dayOfWeek = now.getDay();
    const isWorkDay = profile.workDays.includes(dayOfWeek);

    const generated = generateDailySchedule(
      profile,
      goals,
      recurringTasks,
      prayerTimes,
      dayOfWeek,
      isWorkDay
    );

    // If schedule previously held checked items today, keep them checked
    const cachedTodaySchedules = localStorage.getItem(`optimizer_schedule_${now.toDateString()}`);
    if (cachedTodaySchedules) {
      const parsedCached = JSON.parse(cachedTodaySchedules) as ScheduleItem[];
      const merged = generated.map((item) => {
        const found = parsedCached.find((cache) => cache.title === item.title && cache.startTime === item.startTime);
        return found ? { ...item, isCompleted: found.isCompleted } : item;
      });
      setSchedule(merged);
    } else {
      setSchedule(generated);
    }
  }, [profile, goals, recurringTasks, prayerTimes]);

  // 3. Setup Firebase Auth & Calendar Scopes Sync Trigger
  useEffect(() => {
    initAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        setNeedsAuth(false);
        triggerCalendarSync(token);
      },
      () => {
        setNeedsAuth(true);
        setGoogleUser(null);
        setAccessToken(null);
      }
    );
  }, []);

  // 4. Fetch Prayer times dynamically whenever profile city changes
  useEffect(() => {
    let active = true;
    async function updatePrayerTimes() {
      const times = await fetchPrayerTimes(profile.city, profile.country, profile.calcMethod);
      if (active) {
        setPrayerTimes(times);
      }
    }
    updatePrayerTimes();
    return () => {
      active = false;
    };
  }, [profile.city, profile.country, profile.calcMethod]);

  // Handle schedule progress saving to storage and compiling monthly logs
  useEffect(() => {
    if (schedule.length === 0) return;
    const now = new Date();
    localStorage.setItem(`optimizer_schedule_${now.toDateString()}`, JSON.stringify(schedule));

    // Save/update today's DayLog entry
    const todayStr = now.toISOString().split("T")[0];
    const totalTasks = schedule.filter((item) => item.category !== "sleep").length;
    const completedTasks = schedule.filter((item) => item.category !== "sleep" && item.isCompleted).length;
    const score = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Workout completed calculation
    const currentWorkoutMin = schedule
      .filter((item) => item.category === "exercise" && item.isCompleted)
      .reduce((sum, item) => sum + item.durationMinutes, 0);

    const updatedLogs = [...logs];
    const index = updatedLogs.findIndex((log) => log.date === todayStr);

    const newLog: DayLog = {
      date: todayStr,
      totalTasks,
      completedTasks,
      score,
      exerciseMinutes: currentWorkoutMin,
      prayersCompleted: prayersCompletedToday,
    };

    if (index >= 0) {
      updatedLogs[index] = newLog;
    } else {
      updatedLogs.push(newLog);
    }

    setLogs(updatedLogs);
    localStorage.setItem("optimizer_logs", JSON.stringify(updatedLogs));
  }, [schedule, prayersCompletedToday]);

  const triggerCalendarSync = async (tokenString: string) => {
    setIsSyncing(true);
    try {
      const events = await fetchTodayCalendarEvents(tokenString);
      setCalendarEvents(events);
      // Run conflict checker
      const conflicts = getScheduleConflicts(schedule, events);
      setCalendarConflicts(conflicts);
    } catch (e) {
      console.warn("Could not sync with Google Calendar. Sandbox environment or Token refreshed.", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogin = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setAccessToken(res.accessToken);
        setNeedsAuth(false);
        triggerCalendarSync(res.accessToken);
      }
    } catch (e: any) {
      alert("Sign in failed: " + e.message);
    }
  };

  const handleLogout = async () => {
    await logout();
    setGoogleUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setCalendarEvents([]);
    setCalendarConflicts({});
  };

  // Conflict Resolution algorithm: Shift focus blocks away from overlapping meetings
  const handleResolveConflicts = () => {
    const resolvedSchedule = [...schedule];
    let adjustedCount = 0;

    resolvedSchedule.forEach((item) => {
      const conflicts = calendarConflicts[item.id];
      if (conflicts && conflicts.length > 0 && item.category !== "sleep" && item.category !== "prayer") {
        // Shift item forward by conflict overlapping duration, or find a free slot.
        // Let's increment its time simply by pushing start and end:
        const [sh, sm] = item.startTime.split(":").map(Number);
        const [eh, em] = item.endTime.split(":").map(Number);

        // Shift by 1 hour (60 minutes) forward safely to try and dodge the meeting
        const newStartH = (sh + 1) % 24;
        const newEndH = (eh + 1) % 24;

        item.startTime = `${newStartH.toString().padStart(2, "0")}:${sm.toString().padStart(2, "0")}`;
        item.endTime = `${newEndH.toString().padStart(2, "0")}:${em.toString().padStart(2, "0")}`;
        
        adjustedCount++;
      }
    });

    if (adjustedCount > 0) {
      setSchedule(resolvedSchedule);
      // Recalculate conflicts
      const newConflicts = getScheduleConflicts(resolvedSchedule, calendarEvents);
      setCalendarConflicts(newConflicts);
      alert(`Auto-Resolved Conflicts! Highlighted focus activities shifted ahead to avoid overlapping Google meetings.`);
    } else {
      alert("No resolvable non-essential conflicts found.");
    }
  };

  // Checklist completion toggles
  const handleToggleTaskCompletion = (id: string) => {
    const updated = schedule.map((item) => {
      if (item.id === id) {
        // If it's a prayer block, update prayers completed too
        if (item.prayerName && !item.isCompleted) {
          const names = [...prayersCompletedToday];
          if (!names.includes(item.prayerName)) {
            names.push(item.prayerName);
            setPrayersCompletedToday(names);
            localStorage.setItem("optimizer_prayers_completed", JSON.stringify(names));
          }
        }
        return { ...item, isCompleted: !item.isCompleted };
      }
      return item;
    });
    setSchedule(updated);
  };

  const handleExportToCalendar = async () => {
    if (!accessToken) return;
    // Export non-sleep blocks as events with confirmation
    const itemsToExport = schedule.filter((item) => item.category !== "sleep");
    await exportToGoogleCalendar(accessToken, itemsToExport);
  };

  // State save dispatchers
  const handleSaveProfile = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem("optimizer_profile", JSON.stringify(newProfile));
  };

  const handleSaveGoals = (newGoals: Goal[]) => {
    setGoals(newGoals);
    localStorage.setItem("optimizer_goals", JSON.stringify(newGoals));
  };

  const handleSaveRecurringTasks = (newTasks: RecurringTask[]) => {
    setRecurringTasks(newTasks);
    localStorage.setItem("optimizer_tasks", JSON.stringify(newTasks));
  };

  // Prayer prompt handler
  const handlePrayerPromptChecked = (prayerName: string) => {
    const updatedTimes = prayerTimes.map((p) => {
      if (p.name === prayerName) {
        return { ...p, hasPrompted: true };
      }
      return p;
    });
    setPrayerTimes(updatedTimes);
  };

  const handlePrayerCompleted = (prayerName: string) => {
    const names = [...prayersCompletedToday];
    if (!names.includes(prayerName)) {
      names.push(prayerName);
      setPrayersCompletedToday(names);
      localStorage.setItem("optimizer_prayers_completed", JSON.stringify(names));
    }
    
    // Mark in schedule checklist automatically!
    const updatedSchedule = schedule.map((item) => {
      if (item.prayerName === prayerName) {
        return { ...item, isCompleted: true };
      }
      return item;
    });
    setSchedule(updatedSchedule);
  };

  const dayOfWeekName = new Date().toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
  const peakFocusHours = profile.peakFocus === "morning" ? "08:00 — 11:30" : profile.peakFocus === "afternoon" ? "13:30 — 17:00" : "18:00 — 21:30";

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${isDarkMode ? "bg-[#0a0a0a] text-slate-200" : "bg-[#f4f4f5] text-slate-800"}`} id="app-root">
      
      {/* GLOBAL BACKGROUND PRAY TIME ALERT CHECKER */}
      <PrayerAlerts
        prayerTimes={prayerTimes}
        onPrayerPromptChecked={handlePrayerPromptChecked}
        onPrayerCompleted={handlePrayerCompleted}
        prayersCompletedToday={prayersCompletedToday}
      />

      {/* HEADER SECTION */}
      <header className={`border-b sticky top-0 z-40 ${isDarkMode ? "border-white/5 bg-[#111] text-white" : "border-black/5 bg-white text-slate-900"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${isDarkMode ? "bg-indigo-600/10 border-indigo-500/20 text-indigo-400" : "bg-indigo-50 border-indigo-100 text-indigo-600"}`}>
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight flex items-center gap-1.5 font-display">
                RoutineOS
                <span className="text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                  AI Scheduled
                </span>
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" /> {profile.city}, {profile.country} &bull; {dayOfWeekName}
              </p>
            </div>
          </div>

          {/* REAL-TIME CLOCK, PEAK HIGHLIGHTS, USER STATUS */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="text-left hidden sm:block">
              <p className="text-[9px] uppercase tracking-widest text-slate-500 font-mono font-bold">Peak Focus Window</p>
              <p className="text-xs font-mono text-emerald-400 font-bold">{peakFocusHours}</p>
            </div>
            <div className="hidden sm:block h-8 w-px bg-white/10"></div>
            
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs font-semibold">{googleUser ? googleUser.email.split("@")[0] : "Offline Local"}</p>
                <p className="text-[10px] text-slate-500 font-mono">Status: Synced</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 border border-white/10 flex items-center justify-center font-bold text-white text-xs">
                {googleUser ? googleUser.email[0].toUpperCase() : "O"}
              </div>
            </div>

            <div className="h-8 w-px bg-white/10"></div>

            <div className={`border rounded-xl px-3 py-1.5 flex items-center space-x-2 ${isDarkMode ? "bg-black/40 border-white/5" : "bg-white border-black/5 shadow-sm"}`}>
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-mono text-xs text-indigo-400 font-bold">{currentTime || "08:00"}</span>
            </div>

            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`p-2 rounded-xl border transition cursor-pointer ${isDarkMode ? "bg-white/5 border-white/5 text-slate-400 hover:text-white" : "bg-white border-black/5 text-slate-600 hover:text-slate-900 shadow-sm"}`}
              title="Toggle Theme Mode"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* CORE APPLICATION CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* TABULAR NAVIGATION BAR */}
        <div className={`flex items-center space-x-1 p-1 rounded-2xl max-w-lg w-full border ${isDarkMode ? "bg-[#111] border-white/5" : "bg-white border-black/5 shadow-sm"}`}>
          <button
            onClick={() => setActiveTab("routine")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "routine"
                ? "bg-indigo-600 text-white shadow-md font-semibold"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Schedule</span>
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "analytics"
                ? "bg-indigo-600 text-white shadow-md font-semibold"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Analytics</span>
          </button>
          <button
            onClick={() => setActiveTab("exercise")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "exercise"
                ? "bg-indigo-600 text-white shadow-md font-semibold"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Stretch Break</span>
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "settings"
                ? "bg-indigo-600 text-white shadow-md font-semibold"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Parameters</span>
          </button>
        </div>

        {/* ACTIVE MODULE VIEW SWITCHER */}
        <div className="animate-fade-in">
          {activeTab === "routine" && (
            <RoutineEditor
              schedule={schedule}
              calendarConflicts={calendarConflicts}
              googleUser={googleUser}
              isSyncing={isSyncing}
              needsAuth={needsAuth}
              onLogin={handleLogin}
              onLogout={handleLogout}
              onRefreshCalendar={() => accessToken && triggerCalendarSync(accessToken)}
              onToggleTaskCompletion={handleToggleTaskCompletion}
              onExportToGoogleCalendar={handleExportToCalendar}
              onResolveConflicts={handleResolveConflicts}
              isDarkMode={isDarkMode}
              prayerTimes={prayerTimes}
            />
          )}

          {activeTab === "analytics" && (
            <VisualCharts logs={logs} isDarkMode={isDarkMode} />
          )}

          {activeTab === "exercise" && (
            <ExerciseMotivator
              onExerciseCompleted={(minutes) => {
                // Find and complete workouts task, log completion
                const updated = schedule.map((item) => {
                  if (item.category === "exercise") {
                    return { ...item, isCompleted: true };
                  }
                  return item;
                });
                setSchedule(updated);
              }}
              targetWorkouts={profile.exercisesPerWeek}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === "settings" && (
            <ProfileSettings
              profile={profile}
              goals={goals}
              recurringTasks={recurringTasks}
              onSaveProfile={handleSaveProfile}
              onSaveGoals={handleSaveGoals}
              onSaveRecurringTasks={handleSaveRecurringTasks}
              isDarkMode={isDarkMode}
            />
          )}
        </div>
      </main>

      {/* FOOTER */}
      <footer className={`py-8 text-center text-xs space-y-2 mt-12 border-t mt-12 ${isDarkMode ? "border-white/5 bg-black/40 text-slate-500" : "border-black/5 bg-white text-slate-400"}`}>
        <p className="flex items-center justify-center gap-1">
          Made with <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" /> for healthy productivity.
        </p>
        <p>&copy; 2026 Daily Routine Optimizer. All daily data cached securely offline.</p>
      </footer>
    </div>
  );
}

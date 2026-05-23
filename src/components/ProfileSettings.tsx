import React, { useState } from "react";
import { UserProfile, Goal, RecurringTask, TaskCategory } from "../types";
import { Plus, Trash2, Save, Calendar, Clock, MapPin, Sparkles, Dumbbell } from "lucide-react";

interface ProfileSettingsProps {
  profile: UserProfile;
  goals: Goal[];
  recurringTasks: RecurringTask[];
  onSaveProfile: (profile: UserProfile) => void;
  onSaveGoals: (goals: Goal[]) => void;
  onSaveRecurringTasks: (tasks: RecurringTask[]) => void;
  isDarkMode?: boolean;
}

export default function ProfileSettings({
  profile,
  goals,
  recurringTasks,
  onSaveProfile,
  onSaveGoals,
  onSaveRecurringTasks,
  isDarkMode = true,
}: ProfileSettingsProps) {
  // Profile local states
  const [sleepStart, setSleepStart] = useState(profile.sleepStart);
  const [sleepEnd, setSleepEnd] = useState(profile.sleepEnd);
  const [officeStart, setOfficeStart] = useState(profile.officeStart);
  const [officeEnd, setOfficeEnd] = useState(profile.officeEnd);
  const [workDays, setWorkDays] = useState<number[]>(profile.workDays);
  const [peakFocus, setPeakFocus] = useState(profile.peakFocus);
  const [city, setCity] = useState(profile.city);
  const [country, setCountry] = useState(profile.country);
  const [calcMethod, setCalcMethod] = useState(profile.calcMethod);
  const [exercisesPerWeek, setExercisesPerWeek] = useState(profile.exercisesPerWeek);

  // Goals local state
  const [editingGoals, setEditingGoals] = useState<Goal[]>(goals);
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [newGoalDuration, setNewGoalDuration] = useState(45);
  const [newGoalCategory, setNewGoalCategory] = useState<TaskCategory>("study");

  // Recurring tasks local state
  const [editingTasks, setEditingTasks] = useState<RecurringTask[]>(recurringTasks);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDuration, setNewTaskDuration] = useState(30);
  const [newTaskDays, setNewTaskDays] = useState<number[]>([1, 2, 3, 4, 5]); // Mon-Fri
  const [newTaskPref, setNewTaskPref] = useState<"morning" | "afternoon" | "evening" | "any">("any");
  const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>("routine");

  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const toggleWorkDay = (day: number) => {
    if (workDays.includes(day)) {
      setWorkDays(workDays.filter((d) => d !== day));
    } else {
      setWorkDays([...workDays, day].sort());
    }
  };

  const handleSaveProfile = () => {
    onSaveProfile({
      ...profile,
      sleepStart,
      sleepEnd,
      officeStart,
      officeEnd,
      workDays,
      peakFocus,
      city,
      country,
      calcMethod,
      exercisesPerWeek,
    });
    triggerSuccess("Profile parameters successfully updated.");
  };

  const triggerSuccess = (msg: string) => {
    setSaveSuccess(msg);
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  // Goals actions
  const handleAddGoal = () => {
    if (!newGoalTitle.trim()) return;
    const added: Goal = {
      id: `goal-${Date.now()}`,
      title: newGoalTitle.trim(),
      category: newGoalCategory,
      durationMinutes: Number(newGoalDuration) || 45,
      completedDaysCount: 0,
    };
    const updated = [...editingGoals, added];
    setEditingGoals(updated);
    onSaveGoals(updated);
    setNewGoalTitle("");
    triggerSuccess("Productivity goal successfully added.");
  };

  const handleDeleteGoal = (id: string) => {
    const updated = editingGoals.filter((g) => g.id !== id);
    setEditingGoals(updated);
    onSaveGoals(updated);
    triggerSuccess("Productivity goal removed.");
  };

  // Recurring tasks actions
  const handleToggleNewTaskDay = (day: number) => {
    if (newTaskDays.includes(day)) {
      setNewTaskDays(newTaskDays.filter((d) => d !== day));
    } else {
      setNewTaskDays([...newTaskDays, day].sort());
    }
  };

  const handleAddRecurringTask = () => {
    if (!newTaskTitle.trim()) return;
    if (newTaskDays.length === 0) {
      alert("Please select at least one day of the week for this task.");
      return;
    }
    const added: RecurringTask = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      durationMinutes: Number(newTaskDuration) || 30,
      daysOfWeek: newTaskDays,
      timeSlotPreference: newTaskPref,
      category: newTaskCategory,
    };
    const updated = [...editingTasks, added];
    setEditingTasks(updated);
    onSaveRecurringTasks(updated);
    setNewTaskTitle("");
    triggerSuccess("Recurring routine task successfully registered.");
  };

  const handleDeleteRecurringTask = (id: string) => {
    const updated = editingTasks.filter((t) => t.id !== id);
    setEditingTasks(updated);
    onSaveRecurringTasks(updated);
    triggerSuccess("Recurring task removed.");
  };

  const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const cardClass = isDarkMode
    ? "bg-[#111] border border-white/5 text-slate-100 rounded-3xl p-6 shadow-md transition-all"
    : "bg-white border border-black/5 text-slate-800 rounded-3xl p-6 shadow-sm transition-all";

  const blockClass = isDarkMode
    ? "bg-black/30 border-white/5"
    : "bg-slate-50 border-black/5";

  const inputClass = `w-full border rounded-xl py-2 px-3 text-sm focus:outline-none focus:border-indigo-500 transition-colors font-medium ${
    isDarkMode 
      ? "bg-black/50 border-white/5 text-slate-200" 
      : "bg-slate-100/50 border-slate-200 text-slate-800"
  }`;

  return (
    <div className="space-y-8" id="profile-container">
      {/* SUCCESS ALERTER */}
      {saveSuccess && (
        <div className="fixed top-4 right-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2 animate-fade-in z-50">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-medium">{saveSuccess}</span>
        </div>
      )}

      {/* CORE PROFILE & PARAMETERS */}
      <section className={cardClass}>
        <div className="flex items-center space-x-3 mb-6 border-b border-slate-800/10 pb-4">
          <Clock className="w-5.5 h-5.5 text-indigo-400" />
          <h2 className="text-md font-bold font-display">Daily Schedule Core Parameters</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Work Hours Block */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Office & Working Hours</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Office Starts</label>
                <input
                  type="time"
                  className={inputClass}
                  value={officeStart}
                  onChange={(e) => setOfficeStart(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Office Ends</label>
                <input
                  type="time"
                  className={inputClass}
                  value={officeEnd}
                  onChange={(e) => setOfficeEnd(e.target.value)}
                />
              </div>
            </div>

            {/* Work weekdays selection */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-2">Work Days (Office Active)</label>
              <div className="flex gap-1 flex-wrap">
                {DAYS_OF_WEEK.map((dayName, idx) => {
                  const isActive = workDays.includes(idx);
                  return (
                    <button
                      key={dayName}
                      onClick={() => toggleWorkDay(idx)}
                      className={`flex-1 py-1 px-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                        isActive
                          ? "bg-indigo-600 text-white shadow-sm"
                          : isDarkMode
                          ? "bg-black border border-white/5 text-slate-400 hover:bg-white/5"
                          : "bg-slate-150 text-slate-600 border border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      {dayName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sleep Hours & focus */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Sleep Schedule & Energy Focus</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Sleep Hour</label>
                <input
                  type="time"
                  className={inputClass}
                  value={sleepStart}
                  onChange={(e) => setSleepStart(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Wake-up Hour</label>
                <input
                  type="time"
                  className={inputClass}
                  value={sleepEnd}
                  onChange={(e) => setSleepEnd(e.target.value)}
                />
              </div>
            </div>

            {/* Peak Focus Hours Selection */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Peak Mental Focus Energy Hours</label>
              <select
                className={inputClass}
                value={peakFocus}
                onChange={(e) => setPeakFocus(e.target.value as any)}
              >
                <option value="morning">Morning Peak (8:00 AM - 11:30 AM)</option>
                <option value="afternoon">Afternoon Peak (1:30 PM - 5:00 PM)</option>
                <option value="evening">Evening Peak (6:00 PM - 9:30 PM)</option>
              </select>
            </div>
          </div>

          {/* Muslim Prayer Location Settings */}
          <div className="space-y-4 pt-6 border-t border-slate-800/10 md:col-span-2">
            <div className="flex items-center space-x-2">
              <MapPin className="w-5 h-5 text-emerald-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Prayer Times Location Settings</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">City</label>
                <input
                  type="text"
                  placeholder="e.g. Mecca"
                  className={inputClass}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Country</label>
                <input
                  type="text"
                  placeholder="e.g. Saudi Arabia"
                  className={inputClass}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Calculation Method</label>
                <select
                  className={inputClass}
                  value={calcMethod}
                  onChange={(e) => setCalcMethod(Number(e.target.value))}
                >
                  <option value={2}>ISNA (North America)</option>
                  <option value={3}>Muslim World League</option>
                  <option value={4}>Umm Al-Qura (Makkah)</option>
                  <option value={5}>Egyptian General Authority</option>
                  <option value={1}>University of Islamic Sciences (Karachi)</option>
                </select>
              </div>

              {/* Physical Exercise Target */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1 flex items-center gap-1">
                  <Dumbbell className="w-3.5 h-3.5 text-orange-400" /> Target Workouts / Week
                </label>
                <select
                  className={inputClass}
                  value={exercisesPerWeek}
                  onChange={(e) => setExercisesPerWeek(Number(e.target.value))}
                >
                  <option value={0}>No workout scheduled</option>
                  <option value={1}>1 workout per week (Weekend)</option>
                  <option value={2}>2 workouts per week (Even days)</option>
                  <option value={3}>3 workouts per week (Mon/Wed/Fri)</option>
                  <option value={4}>4 workouts per week (Alternating)</option>
                  <option value={5}>5 workouts per week (Highly active)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-800/10 pt-4">
          <button
            onClick={handleSaveProfile}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-5 rounded-xl transition cursor-pointer shadow-md"
          >
            <Save className="w-4 h-4" />
            <span>Save Base Settings</span>
          </button>
        </div>
      </section>

      {/* PRODUCTIVITY GOALS MANAGER */}
      <section className={cardClass}>
        <div className="flex items-center space-x-3 mb-6 border-b border-slate-800/10 pb-4">
          <Sparkles className="w-5.5 h-5.5 text-indigo-400" />
          <h2 className="text-md font-bold font-display">Custom High-Impact Goals</h2>
        </div>

        {/* List currently defined Goals */}
        <div className="space-y-3 mb-6 max-h-60 overflow-y-auto pr-1">
          {editingGoals.length === 0 ? (
            <p className={`text-slate-400 text-xs text-center py-6 border rounded-2xl ${blockClass}`}>
              No daily high-impact goals listed. Add your study, personal, and career-advancing objectives below.
            </p>
          ) : (
            editingGoals.map((goal) => (
              <div
                key={goal.id}
                className={`flex items-center justify-between border rounded-2xl p-3.5 hover:border-indigo-500/20 transition ${blockClass}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      goal.category === "study"
                        ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.3)]"
                        : goal.category === "health"
                        ? "bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.3)]"
                        : goal.category === "exercise"
                        ? "bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.3)]"
                        : "bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.3)]"
                    }`}
                  />
                  <div>
                    <h4 className="text-sm font-bold">{goal.title}</h4>
                    <p className="text-xs text-slate-500 capitalize font-medium">{goal.category} &bull; {goal.durationMinutes} mins daily</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteGoal(goal.id)}
                  className="text-slate-500 hover:text-rose-500 transition p-1.5"
                  title="Remove Goal"
                >
                  <Trash2 className="w-4 h-4 pointer-events-none" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Form to add a new Goal */}
        <div className={`border rounded-2xl p-4 space-y-4 ${blockClass}`}>
          <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Add High-Impact Goal</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Goal / Objective Title</label>
              <input
                type="text"
                placeholder="e.g. LeetCode Prep or Spanish Vocab Study"
                className={inputClass}
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Daily Target (Minutes)</label>
              <input
                type="number"
                min={15}
                max={240}
                className={inputClass}
                value={newGoalDuration}
                onChange={(e) => setNewGoalDuration(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Task Category</label>
              <select
                className={inputClass}
                value={newGoalCategory}
                onChange={(e) => setNewGoalCategory(e.target.value as any)}
              >
                <option value="study">Career & Study</option>
                <option value="personal">Personal Projects</option>
                <option value="health">Wellbeing & Rest</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleAddGoal}
              className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Goal Object</span>
            </button>
          </div>
        </div>
      </section>

      {/* WEEKLY RECURRING ROUTINES */}
      <section className={cardClass}>
        <div className="flex items-center space-x-3 mb-6 border-b border-slate-800/10 pb-4">
          <Calendar className="w-5.5 h-5.5 text-indigo-400" />
          <h2 className="text-md font-bold font-display">Custom Weekly Recurring Work</h2>
        </div>

        {/* Existing recurring list */}
        <div className="space-y-3 mb-6 max-h-60 overflow-y-auto pr-1">
          {editingTasks.length === 0 ? (
            <p className={`text-slate-400 text-xs text-center py-6 border rounded-2xl ${blockClass}`}>
              No recurring tasks scheduled. Add weekly repeated routines (e.g. check emails, tea break, review) below.
            </p>
          ) : (
            editingTasks.map((t) => (
              <div
                key={t.id}
                className={`flex items-center justify-between border rounded-2xl p-3.5 hover:border-indigo-500/20 transition ${blockClass}`}
              >
                <div>
                  <h4 className="text-sm font-bold">{t.title}</h4>
                  <div className="flex flex-wrap gap-1 mt-1 text-xs text-slate-500 font-medium whitespace-nowrap">
                    <span className="capitalize text-indigo-400">{t.timeSlotPreference} Slot</span> &bull; 
                    <span>{t.durationMinutes} mins</span> &bull; 
                    <div className="flex gap-1.5">
                      {DAYS_OF_WEEK.map((n, i) => (
                        <span key={n} className={`px-0.5 font-bold font-mono text-[10px] ${t.daysOfWeek.includes(i) ? "text-emerald-450" : "text-slate-550"}`}>
                          {n[0]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteRecurringTask(t.id)}
                  className="text-slate-500 hover:text-rose-500 transition p-1.5"
                >
                  <Trash2 className="w-4 h-4 pointer-events-none" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Form to add weekly recurrent item */}
        <div className={`border rounded-2xl p-4 space-y-4 ${blockClass}`}>
          <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Schedule Weekly Task</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Task Title</label>
              <input
                type="text"
                placeholder="e.g. Code Review or Team Sync"
                className={inputClass}
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Duration (Minutes)</label>
              <input
                type="number"
                min={10}
                max={180}
                className={inputClass}
                value={newTaskDuration}
                onChange={(e) => setNewTaskDuration(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Preferred Time of Day</label>
              <select
                className={inputClass}
                value={newTaskPref}
                onChange={(e) => setNewTaskPref(e.target.value as any)}
              >
                <option value="any">Flexible (Any free window)</option>
                <option value="morning">Morning Only</option>
                <option value="afternoon">Afternoon Only</option>
                <option value="evening">Evening Only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-2">Repeated On Days</label>
            <div className="flex gap-1 flex-wrap">
              {DAYS_OF_WEEK.map((dayName, idx) => {
                const isSelected = newTaskDays.includes(idx);
                return (
                  <button
                    key={dayName}
                    onClick={() => handleToggleNewTaskDay(idx)}
                    className={`flex-1 py-1.5 px-1 text-xs font-bold rounded-xl transition cursor-pointer ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow"
                        : isDarkMode
                        ? "bg-[#111] border border-white/5 text-slate-400 hover:bg-slate-800"
                        : "bg-slate-100 border border-slate-200 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {dayName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleAddRecurringTask}
              className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Recurring Task</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

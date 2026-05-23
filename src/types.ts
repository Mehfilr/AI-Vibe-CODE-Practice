export interface UserProfile {
  sleepStart: string; // "HH:MM" format
  sleepEnd: string;
  officeStart: string;
  officeEnd: string;
  workDays: number[]; // days of week: 0 = Sunday, 1 = Monday, etc.
  peakFocus: "morning" | "afternoon" | "evening";
  city: string;
  country: string;
  calcMethod: number; // For prayer times (e.g., 2 = ISNA, 3 = MWL)
  exercisesPerWeek: number;
  lastStretchNotification: number; // Timestamp
}

export type TaskCategory = "work" | "study" | "health" | "exercise" | "prayer" | "sleep" | "routine" | "personal";

export interface Goal {
  id: string;
  title: string;
  category: TaskCategory;
  durationMinutes: number;
  completedDaysCount: number;
}

export interface RecurringTask {
  id: string;
  title: string;
  durationMinutes: number;
  daysOfWeek: number[]; // [0,1,2,3,4,5,6] (Sunday=0)
  timeSlotPreference: "morning" | "afternoon" | "evening" | "any";
  category: TaskCategory;
}

export interface PrayerTime {
  name: string;
  timeString: string; // "HH:MM"
  timeValue: number; // Minutes since midnight
  hasPrompted: boolean;
}

export interface ScheduleItem {
  id: string;
  title: string;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  durationMinutes: number;
  category: TaskCategory;
  isCompleted: boolean;
  conflictWithCalendar?: boolean;
  isLocked?: boolean;
  prayerName?: "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha"; 
  referenceId?: string; // Goal ID or Recurrent Task ID
}

export interface DayLog {
  date: string; // "YYYY-MM-DD"
  totalTasks: number;
  completedTasks: number;
  score: number; // percent
  exerciseMinutes: number;
  prayersCompleted: string[]; // ["Fajr", "Dhuhr"]
}

export interface CalendarConflict {
  id: string;
  summary: string;
  start: string; // ISO string
  end: string;
}

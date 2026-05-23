import { PrayerTime } from "../types";

// Dynamic cleaner to extract HH:MM even if the format contains a time zone like "04:30 (+03)" or "18:45 (EST)"
export function sanitizeTime(timeStr: string): string {
  const match = timeStr.match(/^(\d{2}):(\d{2})/);
  if (match) {
    return `${match[1]}:${match[2]}`;
  }
  return timeStr;
}

// Convert "HH:MM" to minutes since midnight
export function timeStringToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return 0;
  return h * 60 + m;
}

// Convert minutes since midnight to "HH:MM"
export function minutesToTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

export async function fetchPrayerTimes(
  city: string,
  country: string,
  method = 2
): Promise<PrayerTime[]> {
  try {
    const formattedCity = encodeURIComponent(city.trim().toLowerCase());
    const formattedCountry = encodeURIComponent(country.trim().toLowerCase());
    
    // Aladhan API for getting today's prayer times
    const response = await fetch(
      `https://api.aladhan.com/v1/timingsByCity?city=${formattedCity}&country=${formattedCountry}&method=${method}`
    );
    
    if (!response.ok) {
      throw new Error(`API response error: ${response.statusText}`);
    }
    
    const json = await response.json();
    if (json.code !== 200 || !json.data || !json.data.timings) {
      throw new Error("Invalid response structure from Aladhan API");
    }
    
    const timings = json.data.timings;
    const result: PrayerTime[] = [
      { name: "Fajr", timeString: sanitizeTime(timings.Fajr), timeValue: 0, hasPrompted: false },
      { name: "Dhuhr", timeString: sanitizeTime(timings.Dhuhr), timeValue: 0, hasPrompted: false },
      { name: "Asr", timeString: sanitizeTime(timings.Asr), timeValue: 0, hasPrompted: false },
      { name: "Maghrib", timeString: sanitizeTime(timings.Maghrib), timeValue: 0, hasPrompted: false },
      { name: "Isha", timeString: sanitizeTime(timings.Isha), timeValue: 0, hasPrompted: false },
    ];
    
    // Calculate minutes value
    result.forEach((p) => {
      p.timeValue = timeStringToMinutes(p.timeString);
    });
    
    return result;
  } catch (err) {
    console.warn("Could not fetch prayer times, using backup calculation offline: ", err);
    return getBackupPrayerTimes();
  }
}

// Resilient default times if no network is available or invalid city
export function getBackupPrayerTimes(): PrayerTime[] {
  const backup = [
    { name: "Fajr", timeString: "04:45", timeValue: 0, hasPrompted: false },
    { name: "Dhuhr", timeString: "12:30", timeValue: 0, hasPrompted: false },
    { name: "Asr", timeString: "15:45", timeValue: 0, hasPrompted: false },
    { name: "Maghrib", timeString: "18:35", timeValue: 0, hasPrompted: false },
    { name: "Isha", timeString: "19:50", timeValue: 0, hasPrompted: false },
  ];
  
  backup.forEach((p) => {
    p.timeValue = timeStringToMinutes(p.timeString);
  });
  
  return backup;
}

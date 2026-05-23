import { CalendarConflict, ScheduleItem } from "../types";
import { timeStringToMinutes } from "./prayerTimes";

// Fetch today's busy slots from Primary Google Calendar
export async function fetchTodayCalendarEvents(accessToken: string): Promise<CalendarConflict[]> {
  const now = new Date();
  
  // Set filter from midnight today to midnight tomorrow (UTC)
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const timeMin = startOfDay.toISOString();
  const timeMax = endOfDay.toISOString();

  let url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(
    timeMin
  )}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`;

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Google Calendar API Error: ${response.statusText}`);
    }

    const data = await response.json();
    if (!data.items) return [];

    return data.items
      .filter((item: any) => item.start && (item.start.dateTime || item.start.date))
      .map((item: any) => {
        // Handle all-day events vs timed events
        const startStr = item.start.dateTime || `${item.start.date}T00:00:00`;
        const endStr = item.end.dateTime || `${item.end.date}T23:59:59`;
        
        return {
          id: item.id,
          summary: item.summary || "Untitled Event",
          start: startStr,
          end: endStr,
        };
      });
  } catch (error) {
    console.error("Failed to fetch Google Calendar events:", error);
    throw error;
  }
}

// Check schedule items against Google Calendar events for any conflicts
export function getScheduleConflicts(
  schedule: ScheduleItem[],
  calendarEvents: CalendarConflict[]
): { [scheduleItemId: string]: CalendarConflict[] } {
  const conflicts: { [scheduleItemId: string]: CalendarConflict[] } = {};

  schedule.forEach((item) => {
    // We don't mark sleep as conflicted (it's fine if people put things, but sleep represents rest)
    if (item.category === "sleep") return;

    const itemStartMin = timeStringToMinutes(item.startTime);
    const itemEndMin = timeStringToMinutes(item.endTime);

    const overlappingEvents = calendarEvents.filter((calEvent) => {
      const calStart = new Date(calEvent.start);
      const calEnd = new Date(calEvent.end);

      // Convert calendar start & end to minutes since midnight today (local time)
      const calStartMin = calStart.getHours() * 60 + calStart.getMinutes();
      const calEndMin = calEnd.getHours() * 60 + calEnd.getMinutes();

      // Simple overlap logic:
      return itemStartMin < calEndMin && itemEndMin > calStartMin;
    });

    if (overlappingEvents.length > 0) {
      conflicts[item.id] = overlappingEvents;
    }
  });

  return conflicts;
}

// Export a list of custom schedule items directly to the user's primary calendar
export async function exportToGoogleCalendar(
  accessToken: string,
  items: ScheduleItem[],
  onProgress?: (index: number, total: number) => void
): Promise<void> {
  const today = new Date();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    
    // Set proper start & end date-times
    const [startH, startM] = item.startTime.split(":").map(Number);
    const [endH, endM] = item.endTime.split(":").map(Number);

    const startDateTime = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
      startH,
      startM
    ).toISOString();

    const endDateTime = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
      endH,
      endM
    ).toISOString();

    const body = {
      summary: `[Routine] ${item.title}`,
      description: `Generated via Daily Routine Optimizer. Category: ${item.category}`,
      start: {
        dateTime: startDateTime,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      end: {
        dateTime: endDateTime,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    };

    const response = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to create calendar event for '${item.title}': ${response.statusText}`);
    }

    if (onProgress) {
      onProgress(i + 1, items.length);
    }
  }
}

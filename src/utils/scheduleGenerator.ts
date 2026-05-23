import { UserProfile, Goal, RecurringTask, PrayerTime, ScheduleItem, TaskCategory } from "../types";
import { timeStringToMinutes, minutesToTimeString } from "./prayerTimes";

interface TimeBlock {
  title: string;
  startMin: number;
  endMin: number;
  category: TaskCategory;
  prayerName?: "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
  referenceId?: string;
}

export function generateDailySchedule(
  profile: UserProfile,
  goals: Goal[],
  recurringTasks: RecurringTask[],
  prayerTimes: PrayerTime[],
  dayOfWeek: number, // 0-6 (Sunday=0)
  isWorkDay: boolean
): ScheduleItem[] {
  const blocks: TimeBlock[] = [];

  // 1. SLEEP BLOCK
  const sleepStartMin = timeStringToMinutes(profile.sleepStart);
  const sleepEndMin = timeStringToMinutes(profile.sleepEnd);

  if (sleepStartMin > sleepEndMin) {
    // Overlap midnight (e.g., 22:00 to 06:00)
    // Wrap to 1440 and start from 0
    blocks.push({
      title: "Sleep & Rest",
      startMin: sleepStartMin,
      endMin: 1440,
      category: "sleep",
    });
    blocks.push({
      title: "Sleep & Rest",
      startMin: 0,
      endMin: sleepEndMin,
      category: "sleep",
    });
  } else {
    blocks.push({
      title: "Sleep & Rest",
      startMin: sleepStartMin,
      endMin: sleepEndMin,
      category: "sleep",
    });
  }

  // 2. OFFICE BLOCK (if work day)
  if (isWorkDay) {
    const officeStartMin = timeStringToMinutes(profile.officeStart);
    const officeEndMin = timeStringToMinutes(profile.officeEnd);
    
    // Add office block, clipping if conflicts, but usually sleep and office don't overlap
    addBlockEnsureNoOverlap(blocks, {
      title: "Office Hours",
      startMin: officeStartMin,
      endMin: officeEndMin,
      category: "work",
    });
  }

  // 3. PRAYER BREAKS (Dynamic and fixed, 20 minutes duration each)
  prayerTimes.forEach((p) => {
    const start = p.timeValue;
    const end = start + 20; // 20 mins prayer break
    
    // Aladhan Fajr is early, if Fajr is at 4:30 AM, it might overlap with sleep. It's fine to keep Fajr prayer block because Muslims wake up specifically for Fajr.
    addBlockEnsureNoOverlap(blocks, {
      title: `${p.name} Prayer Break`,
      startMin: start,
      endMin: end,
      category: "prayer",
      prayerName: p.name as any,
    }, true); // override other blocks (or cut them) since prayer has highest non-negotiable priority
  });

  // 4. PHYSICAL EXERCISE (if user targets exercises and schedule allows)
  // Check if we should place an exercise today. We can place exercise if dayOfWeek is even (e.g. Mon, Wed, Fri for 3x/week)
  const shouldExerciseToday = profile.exercisesPerWeek >= 4 || 
                              (profile.exercisesPerWeek >= 2 && dayOfWeek % 2 === 1) ||
                              (profile.exercisesPerWeek === 1 && dayOfWeek === 6); // Saturday

  if (shouldExerciseToday) {
    // Place exercise in the early evening (e.g., 17:30 to 18:10) after office, or in the morning if preferred
    let preferredStart = 1050; // 17:30 (5:30 PM)
    if (profile.peakFocus === "evening") {
      // morning workout is better
      preferredStart = 420; // 07:00 AM
    }
    
    // Find nearest free slot of 30 mins around preferred start
    const exerciseDuration = 30;
    const slot = findNearestFreeSlot(blocks, preferredStart, exerciseDuration);
    if (slot) {
      blocks.push({
        title: "Physical Exercise Session",
        startMin: slot.startMin,
        endMin: slot.endMin,
        category: "exercise",
      });
    }
  }

  // 5. HIGH-IMPACT GOALS DURING PEAK FOCUS HOURS
  // Define peak hours windows
  let peakStart = 480; // 08:00 AM
  let peakEnd = 690;   // 11:30 AM
  
  if (profile.peakFocus === "afternoon") {
    peakStart = 810;  // 01:30 PM
    peakEnd = 1020;  // 05:00 PM
  } else if (profile.peakFocus === "evening") {
    peakStart = 1080; // 06:00 PM
    peakEnd = 1290;  // 09:30 PM
  }

  // Add goals to peak slot
  goals.forEach((g) => {
    const duration = g.durationMinutes;
    // Attempt to slot in peak focus hours
    let slot = findFreeSlotInWindow(blocks, peakStart, peakEnd, duration);
    
    // If no slot inside peak focus hours, find any available free slot during wakefulness
    if (!slot) {
      // Find a slot anytime between sleepEnd + 30 mins and sleepStart - 30 mins
      const wakeStart = sleepEndMin + 30;
      const wakeEnd = sleepStartMin - 30;
      if (wakeStart < wakeEnd) {
        slot = findFreeSlotInWindow(blocks, wakeStart, wakeEnd, duration);
      } else {
        // split wakefulness across midnight
        slot = findFreeSlotInWindow(blocks, wakeStart, 1400, duration) || 
               findFreeSlotInWindow(blocks, 0, wakeEnd, duration);
      }
    }
    
    if (slot) {
      blocks.push({
        title: g.title,
        startMin: slot.startMin,
        endMin: slot.endMin,
        category: g.category,
        referenceId: g.id,
      });
    }
  });

  // 6. ROUTINE RECURRING TASKS FOR TODAY
  recurringTasks
    .filter((task) => task.daysOfWeek.includes(dayOfWeek))
    .forEach((task) => {
      // Preferred time blocks
      let prefStart = 420; // default 7:00 AM
      if (task.timeSlotPreference === "morning") {
        prefStart = 480; // 8:00 AM
      } else if (task.timeSlotPreference === "afternoon") {
        prefStart = 840; // 2:00 PM
      } else if (task.timeSlotPreference === "evening") {
        prefStart = 1140; // 7:00 PM
      } else {
        prefStart = 600; // 10:00 AM
      }
      
      const slot = findNearestFreeSlot(blocks, prefStart, task.durationMinutes);
      if (slot) {
        blocks.push({
          title: task.title,
          startMin: slot.startMin,
          endMin: slot.endMin,
          category: task.category,
          referenceId: task.id,
        });
      }
    });

  // Convert blocks to ScheduleItems and sort chronologically
  const items: ScheduleItem[] = blocks
    .filter((b) => b.startMin < b.endMin) // validate
    .map((b, idx) => ({
      id: `${b.category}-${dayOfWeek}-${idx}-${b.startMin}`,
      title: b.title,
      startTime: minutesToTimeString(b.startMin),
      endTime: minutesToTimeString(b.endMin),
      durationMinutes: b.endMin - b.startMin,
      category: b.category,
      isCompleted: false,
      prayerName: b.prayerName,
      referenceId: b.referenceId,
    }))
    .sort((a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime));

  // Merge adjacent identical sleep blocks if they span over midnight or anything else
  const mergedItems: ScheduleItem[] = [];
  for (const item of items) {
    if (mergedItems.length > 0) {
      const last = mergedItems[mergedItems.length - 1];
      if (last.category === "sleep" && item.category === "sleep" && last.endTime === item.startTime) {
        last.endTime = item.endTime;
        last.durationMinutes += item.durationMinutes;
        continue;
      }
    }
    mergedItems.push(item);
  }

  return mergedItems;
}

// Ensure no overlaps - helper to truncate or adjust incoming blocks safely
function addBlockEnsureNoOverlap(
  blocks: TimeBlock[],
  newBlock: TimeBlock,
  forceOverride = false
) {
  if (forceOverride) {
    // High priority like prayer. We iterate and cut existing blocks that overlap
    const newBlocks: TimeBlock[] = [];
    
    blocks.forEach((b) => {
      if (b.endMin <= newBlock.startMin || b.startMin >= newBlock.endMin) {
        // No overlap
        newBlocks.push(b);
      } else {
        // Overlaps! We must split or clip the existing block 'b'
        if (b.startMin < newBlock.startMin) {
          // Keep the left part
          newBlocks.push({ ...b, endMin: newBlock.startMin });
        }
        if (b.endMin > newBlock.endMin) {
          // Keep the right part
          newBlocks.push({ ...b, startMin: newBlock.endMin });
        }
      }
    });
    
    newBlocks.push(newBlock);
    blocks.length = 0;
    blocks.push(...newBlocks);
  } else {
    // Normal priority. Check if overlaps. If overlaps, we don't insert or we insert adjusted.
    // To make it easy: let's only insert if absolutely no overlap.
    const hasOverlap = blocks.some((b) => {
      return !(newBlock.endMin <= b.startMin || newBlock.startMin >= b.endMin);
    });
    if (!hasOverlap) {
      blocks.push(newBlock);
    }
  }
}

// Find free slot inside a specific window
function findFreeSlotInWindow(
  blocks: TimeBlock[],
  windowStart: number,
  windowEnd: number,
  duration: number
): { startMin: number; endMin: number } | null {
  // Sort currently active block schedules inside our window of interest
  const relevantSorted = blocks
    .filter((b) => !(b.endMin <= windowStart || b.startMin >= windowEnd))
    .map((b) => ({
      start: Math.max(b.startMin, windowStart),
      end: Math.min(b.endMin, windowEnd),
    }))
    .sort((a, b) => a.start - b.start);

  let cursor = windowStart;
  for (const block of relevantSorted) {
    if (block.start - cursor >= duration) {
      return { startMin: cursor, endMin: cursor + duration };
    }
    cursor = Math.max(cursor, block.end);
  }

  if (windowEnd - cursor >= duration) {
    return { startMin: cursor, endMin: cursor + duration };
  }

  return null;
}

// Nearest free slot search
function findNearestFreeSlot(
  blocks: TimeBlock[],
  preferredStart: number,
  duration: number
): { startMin: number; endMin: number } | null {
  // We search outwards from preferredStart in 15 minute steps. Up to a safe limit.
  // Maximum search range: 6 hours (360 minutes) forward or backward
  let offset = 0;
  while (offset < 360) {
    // Try forward
    const fStart = preferredStart + offset;
    if (fStart + duration <= 1440) {
      const fOverlaps = blocks.some((b) => !(fStart + duration <= b.startMin || fStart >= b.endMin));
      if (!fOverlaps) {
        return { startMin: fStart, endMin: fStart + duration };
      }
    }
    
    // Try backward
    const bStart = preferredStart - offset;
    if (bStart >= 0) {
      const bOverlaps = blocks.some((b) => !(bStart + duration <= b.startMin || bStart >= b.endMin));
      if (!bOverlaps) {
        return { startMin: bStart, endMin: bStart + duration };
      }
    }
    
    offset += 15; // 15 mins increment
  }

  return null;
}

// Weekday helpers and default timetable.
// Sessions now live in the database; DEFAULT_SESSIONS is only used to seed an empty database.

export const SHIFTS = ["Morning", "Day"];

export const DEFAULT_SESSIONS = [
  { name: "Morning Class", time: "9:30 AM – 11:30 AM", shift: "Morning" },
  { name: "Day Class - Before", time: "8:00 AM – 9:30 AM", shift: "Day" },
  { name: "Day Class - After", time: "12:30 PM – 2:00 PM", shift: "Day" },
];

// 0 = Sunday ... 6 = Saturday
export const WEEKDAYS = [
  { value: 0, short: "Sun", long: "Sunday" },
  { value: 1, short: "Mon", long: "Monday" },
  { value: 2, short: "Tue", long: "Tuesday" },
  { value: 3, short: "Wed", long: "Wednesday" },
  { value: 4, short: "Thu", long: "Thursday" },
  { value: 5, short: "Fri", long: "Friday" },
  { value: 6, short: "Sat", long: "Saturday" },
];

// Weekday number of a "YYYY-MM-DD" string (not affected by server timezone)
export function weekdayOf(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

export function cleanDays(days) {
  if (!Array.isArray(days)) return [];
  return [...new Set(days.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))].sort();
}

export function formatDays(days) {
  if (!days || days.length === 0) return "Any day";
  return days.map((d) => WEEKDAYS[d].short).join(" & ");
}

// Empty scheduleDays means the course has no day restriction
export function isClassDay(scheduleDays, dateStr) {
  if (!scheduleDays || scheduleDays.length === 0) return true;
  return scheduleDays.includes(weekdayOf(dateStr));
}
// Single source of truth for attendance calculations.
// Late counts as attended.

export function percentage(present, late, total) {
  if (!total) return 0;
  return Math.round(((present + late) / total) * 1000) / 10; // 1 decimal
}
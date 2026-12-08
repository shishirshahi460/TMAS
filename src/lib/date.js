// Today's date as "YYYY-MM-DD" in Nepal time, regardless of where the server runs.
export function todayString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
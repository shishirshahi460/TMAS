import { AlertTriangle } from "lucide-react";

const LIMIT = 75;
const MIN_CLASSES = 3;

export default function LowAttendanceBanner({ byCourse = [] }) {
  const low = byCourse.filter((c) => c.total >= MIN_CLASSES && c.percent < LIMIT);
  if (low.length === 0) return null;

  return (
    <div className="mb-4 p-4 rounded-xl border border-black bg-white flex items-start gap-3">
      <AlertTriangle size={20} className="shrink-0 mt-0.5" />
      <div className="text-sm">
        <p className="font-semibold">Your attendance is below {LIMIT}%</p>
        <ul className="mt-1 text-neutral-600">
          {low.map((c) => (
            <li key={c.courseId}>{c.name}: {c.percent}% ({c.present + c.late}/{c.total} classes)</li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-neutral-500">Please attend your classes regularly.</p>
      </div>
    </div>
  );
}
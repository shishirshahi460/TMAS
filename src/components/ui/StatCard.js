import { Card } from "./Card";

export default function StatCard({ label, value, icon: Icon, hint }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-500">{label}</p>
        {Icon && (
          <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-700">
            <Icon size={18} />
          </div>
        )}
      </div>
      <p className="text-3xl font-semibold mt-3 text-neutral-900">{value}</p>
      {hint && <p className="text-xs text-neutral-400 mt-1">{hint}</p>}
    </Card>
  );
}
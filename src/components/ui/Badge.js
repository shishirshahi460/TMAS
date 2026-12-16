import { cn } from "@/lib/utils";

const styles = {
  Present: "bg-success/10 text-success border border-success/25",
  Late: "bg-warning/15 text-amber-800 border border-warning/40",
  Absent: "bg-danger/10 text-red-700 border border-danger/30",
  default: "bg-neutral-100 text-neutral-600 border border-neutral-200",
};

export default function Badge({ children, variant = "default" }) {
  return (
    <span
      className={cn(
        "inline-block px-2.5 py-0.5 rounded-full text-xs font-medium",
        styles[variant] || styles.default
      )}
    >
      {children}
    </span>
  );
}
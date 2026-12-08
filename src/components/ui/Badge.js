import { cn } from "@/lib/utils";

const styles = {
  Present: "bg-neutral-900 text-white",
  Absent: "bg-white text-neutral-900 border border-neutral-900",
  Late: "bg-neutral-200 text-neutral-800",
  default: "bg-neutral-100 text-neutral-700",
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
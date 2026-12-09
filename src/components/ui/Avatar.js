import { cn } from "@/lib/utils";

export default function Avatar({ name, photo, size = 36, className }) {
  const initial = name?.trim()?.charAt(0)?.toUpperCase() || "?";
  const style = { width: size, height: size, fontSize: size * 0.4 };

  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt={name || "Profile"}
        style={style}
        className={cn("rounded-full object-cover bg-neutral-200", className)}
      />
    );
  }

  return (
    <div
      style={style}
      className={cn(
        "rounded-full bg-neutral-900 text-white flex items-center justify-center font-semibold",
        className
      )}
    >
      {initial}
    </div>
  );
}
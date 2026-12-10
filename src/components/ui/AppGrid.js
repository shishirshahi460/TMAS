import Link from "next/link";
import { Card } from "@/components/ui/Card";

// items: [{ label, icon, href }] or [{ label, icon, onClick }]
export default function AppGrid({ items, className = "" }) {
  return (
    <Card className={`p-4 sm:p-5 ${className}`}>
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-x-2 gap-y-5">
        {items.map((item) => {
          const Icon = item.icon;
          const inner = (
            <>
              <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-900 group-active:bg-black group-active:text-white group-hover:bg-black group-hover:text-white transition-colors">
                <Icon size={26} />
              </span>
              <span className="text-xs sm:text-sm font-medium text-neutral-700 leading-tight">
                {item.label}
              </span>
            </>
          );
          const cls = "flex flex-col items-center gap-2 text-center group";

          return item.onClick ? (
            <button key={item.label} type="button" onClick={item.onClick} className={cls}>
              {inner}
            </button>
          ) : (
            <Link key={item.href + item.label} href={item.href} className={cls}>
              {inner}
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
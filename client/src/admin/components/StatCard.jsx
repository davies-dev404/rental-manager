import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "teal",
  variant = "default",
  badge = "",
  onClick = null,
  className = ""
}) {
  const accentStyles = {
    emerald: "bg-[#059669]/12 text-[#059669] ring-1 ring-[#059669]/25",
    teal: "bg-[#059669]/12 text-[#059669] ring-1 ring-[#059669]/25",
    navy: "bg-[#0B2228]/10 text-[#0B2228] dark:bg-emerald-950/50 dark:text-emerald-300 ring-1 ring-[#0B2228]/12 dark:ring-emerald-500/25",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 ring-1 ring-amber-300/60",
    rose: "bg-rose-50 text-[#DC2626] dark:bg-rose-950/40 dark:text-rose-300 ring-1 ring-rose-300/60",
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-700"
  };

  const topBarStyles = {
    emerald: "from-[#059669] to-[#10B981]",
    teal: "from-[#059669] to-[#10B981]",
    navy: "from-[#0B2228] to-[#16424D]",
    amber: "from-amber-400 to-amber-500",
    rose: "from-[#DC2626] to-rose-500",
    slate: "from-slate-400 to-slate-500"
  };

  const isInteractive = typeof onClick === "function";

  return (
    <Card
      onClick={onClick || undefined}
      role={isInteractive ? "button" : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onKeyDown={
        isInteractive
          ? (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClick();
            }
          }
          : undefined
      }
      className={cn(
        "relative overflow-hidden bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800/85 shadow-[0_1px_2px_rgba(11,34,40,0.04)] rounded-xl transition-all duration-200",
        isInteractive && "cursor-pointer hover:shadow-[0_8px_24px_rgba(11,34,40,0.07)] hover:-translate-y-0.5 hover:border-[#059669]/45 group",
        variant === "hero" && "bg-linear-to-br from-white to-slate-50/70 dark:from-slate-900 dark:to-slate-900/70",
        className
      )}
    >
      {variant === "hero" && (
        <div className={cn("h-1 w-full bg-linear-to-r", topBarStyles[accent] || topBarStyles.emerald)} />
      )}
      <CardContent className={cn("flex items-start justify-between gap-2.5", variant === "hero" ? "p-5" : "p-4")}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              title={title}
              className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-snug line-clamp-2"
            >
              {title}
            </p>
            {badge && (
              <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#059669]/12 text-[#059669] shrink-0">
                {badge}
              </span>
            )}
          </div>
          <p
            className={cn(
              "font-extrabold text-[#0B2228] dark:text-white mt-1.5 tabular-nums tracking-tight",
              variant === "hero" ? "text-2xl" : "text-lg sm:text-xl"
            )}
          >
            {value}
          </p>
          {subtitle && (
            <p
              title={subtitle}
              className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-snug tabular-nums"
            >
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {Icon && (
            <div
              className={cn(
                "rounded-lg flex items-center justify-center transition-transform duration-200",
                variant === "hero" ? "w-10 h-10" : "w-8.5 h-8.5",
                isInteractive && "group-hover:scale-105",
                accentStyles[accent] || accentStyles.emerald
              )}
            >
              <Icon className={variant === "hero" ? "w-5 h-5" : "w-4 h-4"} />
            </div>
          )}
          {isInteractive && (
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#059669] transition-colors" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

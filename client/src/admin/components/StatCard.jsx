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
    teal: "bg-[#00a99d]/12 text-[#00a99d] ring-1 ring-[#00a99d]/20",
    navy: "bg-[#0d2240]/10 text-[#0d2240] dark:bg-blue-950/60 dark:text-blue-300 ring-1 ring-[#0d2240]/10 dark:ring-blue-500/20",
    amber: "bg-amber-100/90 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 ring-1 ring-amber-300/40",
    rose: "bg-rose-100/90 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 ring-1 ring-rose-300/40",
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-700"
  };

  const topBarStyles = {
    teal: "from-[#00a99d] to-[#00d4c8]",
    navy: "from-[#0d2240] to-[#1e4976]",
    amber: "from-amber-400 to-amber-500",
    rose: "from-rose-500 to-rose-600",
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
        "relative overflow-hidden bg-white/95 dark:bg-slate-900/95 border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(13,34,64,0.04)] rounded-2xl transition-all duration-200",
        isInteractive && "cursor-pointer hover:shadow-[0_10px_28px_rgba(13,34,64,0.08)] hover:-translate-y-0.5 hover:border-[#00a99d]/40 group",
        variant === "hero" && "bg-gradient-to-br from-white to-slate-50/70 dark:from-slate-900 dark:to-slate-900/70",
        className
      )}
    >
      {variant === "hero" && (
        <div className={cn("h-1 w-full bg-gradient-to-r", topBarStyles[accent] || topBarStyles.teal)} />
      )}
      <CardContent className={cn("flex items-start justify-between gap-3", variant === "hero" ? "p-5" : "p-4")}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              title={title}
              className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-snug line-clamp-2"
            >
              {title}
            </p>
            {badge && (
              <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#00a99d]/12 text-[#00a99d] shrink-0">
                {badge}
              </span>
            )}
          </div>
          <p
            className={cn(
              "font-extrabold text-[#0d2240] dark:text-white mt-1.5 tabular-nums tracking-tight",
              variant === "hero" ? "text-2xl" : "text-xl"
            )}
          >
            {value}
          </p>
          {subtitle && (
            <p
              title={subtitle}
              className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-snug"
            >
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {Icon && (
            <div
              className={cn(
                "rounded-xl flex items-center justify-center transition-transform duration-200",
                variant === "hero" ? "w-10 h-10" : "w-9 h-9",
                isInteractive && "group-hover:scale-105",
                accentStyles[accent] || accentStyles.teal
              )}
            >
              <Icon className={variant === "hero" ? "w-5 h-5" : "w-4 h-4"} />
            </div>
          )}
          {isInteractive && (
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#00a99d] transition-colors" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

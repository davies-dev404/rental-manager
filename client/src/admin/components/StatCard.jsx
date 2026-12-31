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
    emerald: "bg-[#E7F7F4] text-[#168F83] ring-1 ring-[#168F83]/20",
    teal: "bg-[#E7F7F4] text-[#168F83] ring-1 ring-[#168F83]/20",
    navy: "bg-[#F5F7F9] text-[#344054] ring-1 ring-[#EAECF0]",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    rose: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    slate: "bg-[#F5F7F9] text-[#667085] ring-1 ring-[#EAECF0]"
  };

  const topBarStyles = {
    emerald: "from-[#168F83] to-[#2BB3A3]",
    teal: "from-[#168F83] to-[#2BB3A3]",
    navy: "from-[#344054] to-[#667085]",
    amber: "from-amber-400 to-amber-500",
    rose: "from-rose-500 to-rose-400",
    slate: "from-[#98A2B3] to-[#667085]"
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
        "relative overflow-hidden bg-white border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)] rounded-2xl transition-all duration-200",
        isInteractive &&
          "cursor-pointer hover:shadow-[0_6px_18px_rgba(16,24,40,0.06)] hover:-translate-y-0.5 hover:border-[#168F83]/45 group",
        className
      )}
    >
      {variant === "hero" && (
        <div className={cn("h-1 w-full bg-linear-to-r", topBarStyles[accent] || topBarStyles.teal)} />
      )}
      <CardContent className={cn("flex items-start justify-between gap-2.5", variant === "hero" ? "p-5" : "p-4")}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              title={title}
              className="text-[10.5px] font-semibold uppercase tracking-wider text-[#667085] leading-snug line-clamp-2"
            >
              {title}
            </p>
            {badge && (
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-[#E7F7F4] text-[#168F83] shrink-0">
                {badge}
              </span>
            )}
          </div>
          <p
            className={cn(
              "font-bold text-[#101828] mt-1.5 tabular-nums tracking-tight",
              variant === "hero" ? "text-2xl" : "text-lg sm:text-xl"
            )}
          >
            {value}
          </p>
          {subtitle && (
            <p
              title={subtitle}
              className="text-[11px] text-[#667085] mt-1 line-clamp-2 leading-snug tabular-nums"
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
                variant === "hero" ? "w-10 h-10" : "w-8.5 h-8.5",
                isInteractive && "group-hover:scale-105",
                accentStyles[accent] || accentStyles.teal
              )}
            >
              <Icon className={variant === "hero" ? "w-5 h-5" : "w-4 h-4"} />
            </div>
          )}
          {isInteractive && (
            <ArrowUpRight className="w-3.5 h-3.5 text-[#98A2B3] group-hover:text-[#168F83] transition-colors" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

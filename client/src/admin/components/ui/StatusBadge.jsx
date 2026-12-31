import React from "react";
import { cn } from "@/lib/utils";

const STATUS_VARIANTS = {
  teal: "bg-[#E7F7F4] text-[#168F83] border-[#168F83]/20",
  neutral: "bg-[#F5F7F9] text-[#344054] border-[#EAECF0]",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  muted: "bg-slate-50 text-[#667085] border-[#EAECF0]"
};

export default function StatusBadge({
  children,
  variant = "teal",
  dot = false,
  className = ""
}) {
  const dotColor =
    variant === "warning"
      ? "bg-amber-500"
      : variant === "danger"
      ? "bg-rose-500"
      : variant === "neutral" || variant === "muted"
      ? "bg-[#98A2B3]"
      : "bg-[#168F83]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        STATUS_VARIANTS[variant] || STATUS_VARIANTS.neutral,
        className
      )}
    >
      {dot && <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColor)} />}
      {children}
    </span>
  );
}

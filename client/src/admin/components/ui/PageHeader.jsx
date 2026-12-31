import React from "react";
import { cn } from "@/lib/utils";

export default function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className = ""
}) {
  return (
    <div
      className={cn(
        "flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-[#EAECF0] rounded-2xl px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]",
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#168F83]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#101828] truncate">
          {title}
        </h1>
        {description && (
          <p className="text-xs text-[#667085] max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

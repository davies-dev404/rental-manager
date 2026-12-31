import React from "react";
import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LoadingState({ message = "Loading records...", className = "" }) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-12 text-[#667085] gap-2", className)}>
      <Loader2 className="w-5 h-5 animate-spin text-[#168F83]" />
      <p className="text-xs font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = "No records found",
  description = "There are no items matching the current view.",
  action = null,
  className = ""
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center py-12 px-4 gap-2", className)}>
      <div className="w-10 h-10 rounded-xl bg-[#E7F7F4] text-[#168F83] flex items-center justify-center mb-1">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-sm font-semibold text-[#344054]">{title}</p>
      {description && <p className="text-xs text-[#667085] max-w-xs">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  description = "Something went wrong while fetching records. Please try again.",
  onRetry = null,
  className = ""
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center py-12 px-4 gap-2", className)}>
      <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-1">
        <AlertCircle className="w-5 h-5" />
      </div>
      <p className="text-sm font-semibold text-[#344054]">{title}</p>
      <p className="text-xs text-[#667085] max-w-sm">{description}</p>
      {onRetry && (
        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          className="mt-2 h-8 text-xs border-[#EAECF0] text-[#344054] hover:bg-[#F5F7F9] cursor-pointer"
        >
          Try again
        </Button>
      )}
    </div>
  );
}

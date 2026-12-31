import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2, Inbox } from "lucide-react";

export default function DataTable({
  columns = [],
  data = [],
  isLoading = false,
  emptyMessage = "No records found.",
  pagination = null,
  onPageChange = null,
  keyField = "_id"
}) {
  return (
    <Card className="bg-white border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)] rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[#F9FAFB] border-b border-[#EAECF0] text-[#667085] font-semibold uppercase tracking-wider text-[10.5px]">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={col.key || idx}
                  className={`py-3 px-4 whitespace-nowrap ${col.align === "right" ? "text-right" : "text-left"}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAECF0]">
            {isLoading ? (
              <tr>
                <td colSpan={Math.max(1, columns.length)} className="py-14 text-center text-[#667085]">
                  <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-[#168F83]" />
                  Loading records...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={Math.max(1, columns.length)} className="py-14 text-center text-[#667085]">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-[#E7F7F4] text-[#168F83] flex items-center justify-center">
                      <Inbox className="w-4 h-4" />
                    </div>
                    <span>{emptyMessage}</span>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, rIdx) => (
                <tr
                  key={row[keyField] || rIdx}
                  className="hover:bg-[#E7F7F4]/40 transition-colors"
                >
                  {columns.map((col, cIdx) => (
                    <td
                      key={col.key || cIdx}
                      className={`py-3.5 px-4 align-middle text-[#344054] ${col.align === "right" ? "text-right" : "text-left"} ${col.className || ""}`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && onPageChange && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-t border-[#EAECF0] bg-[#F9FAFB] text-xs text-[#667085]">
          <span>
            Showing page <strong className="text-[#344054]">{pagination.page}</strong> of{" "}
            <strong className="text-[#344054]">{pagination.totalPages}</strong> ({pagination.total} total)
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="h-7.5 px-2.5 text-xs rounded-xl border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="h-7.5 px-2.5 text-xs rounded-xl border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

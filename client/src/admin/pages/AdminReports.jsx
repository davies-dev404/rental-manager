import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import DataTable from "../components/DataTable";
import PageHeader from "../components/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Download, FileText } from "lucide-react";

const REPORT_TYPES = [
  { id: "landlords", label: "Landlord Portfolio & Revenue" },
  { id: "revenue", label: "Platform & Landlord Revenue" },
  { id: "daily", label: "Daily Collections" },
  { id: "reconciliation", label: "Reconciliation Audit" },
  { id: "refunds", label: "Refunds & Reversals" },
  { id: "failures", label: "Failed Payments" },
  { id: "properties", label: "Property & Tenant Sync Reports" },
  { id: "tenants", label: "Tenant Growth & Collections" },
  { id: "users", label: "User Registration Reports" },
  { id: "transactions", label: "Transaction Reports" },
  { id: "subscriptions", label: "Subscription Reports" },
  { id: "occupancy", label: "Occupancy Reports" },
  { id: "activity", label: "Account Activity Reports" }
];

export default function AdminReports() {
  const [reportType, setReportType] = useState("landlords");
  const [period, setPeriod] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: report, isLoading } = useQuery({
    queryKey: ["admin-report", reportType, period, startDate, endDate],
    queryFn: () => adminService.getReport(reportType, { period, startDate, endDate })
  });

  const columns = (report?.columns || []).map((colLabel, idx) => ({
    key: `col_${idx}`,
    label: colLabel,
    render: (row) => <span className="text-slate-700 dark:text-slate-300">{row[idx] ?? "—"}</span>
  }));

  const tableRows = (report?.rows || []).map((r, idx) => ({ ...r, _rowId: idx }));
  const summaryEntries = Object.entries(report?.summary || {});

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Revenue & Billing"
        title="Reports & Analytics Centre"
        description="Generate platform-wide weekly, monthly, or annual reports across operational datasets with CSV, Excel & PDF exports."
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => adminService.exportReport(reportType, "csv", { period, startDate, endDate })}
              className="text-xs rounded-xl border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => adminService.exportReport(reportType, "xlsx", { period, startDate, endDate })}
              className="text-xs rounded-xl border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export Excel
            </Button>
            <Button
              size="sm"
              onClick={() => adminService.exportReport(reportType, "pdf", { period, startDate, endDate })}
              className="bg-[#168F83] hover:bg-[#12786E] text-white text-xs rounded-xl cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5" /> Export PDF
            </Button>
          </>
        }
      />

      {/* Horizontal Report Type Selector */}
      <div className="bg-white border border-[#EAECF0] rounded-2xl p-1.5 overflow-x-auto shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <nav className="flex items-center gap-1 min-w-max">
          {REPORT_TYPES.map((rt) => (
            <button
              key={rt.id}
              type="button"
              onClick={() => setReportType(rt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                reportType === rt.id
                  ? "bg-[#E7F7F4] text-[#168F83]"
                  : "text-[#667085] hover:bg-[#F5F7F9] hover:text-[#168F83]"
              }`}
            >
              {rt.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Date & Summary Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <select value={period} onChange={(e) => setPeriod(e.target.value)} className="h-8.5 rounded-md border px-2.5 text-xs bg-white dark:bg-slate-800">
          <option value="all">All Time (Full System Sync)</option>
          <option value="weekly">Weekly Summary (Last 7 Days)</option>
          <option value="monthly">Monthly Summary (Last 30 Days)</option>
          <option value="annual">Annual Summary (Year-to-Date)</option>
        </select>
        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-8.5 text-xs" />
        <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-8.5 text-xs" />
      </div>

      {/* Summary KPIs */}
      {summaryEntries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {summaryEntries.map(([k, v]) => (
            <Card key={k} className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xs">
              <CardContent className="p-3.5">
                <p className="text-[10.5px] font-semibold uppercase text-slate-500">
                  {k.replace(/([A-Z])/g, " $1").trim()}
                </p>
                <p className="text-lg font-extrabold text-[#0d2240] dark:text-[#00d4c8] mt-1 tabular-nums">
                  {typeof v === "number" ? v.toLocaleString() : String(v)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <DataTable
        columns={columns}
        data={tableRows}
        keyField="_rowId"
        isLoading={isLoading}
        emptyMessage="No records found for this report period."
      />
    </div>
  );
}

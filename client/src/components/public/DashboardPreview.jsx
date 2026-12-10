import { useState } from "react";
import {
  Building2,
  DoorOpen,
  Users,
  Wallet,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Receipt
} from "lucide-react";

const SAMPLE_PORTFOLIOS = {
  all: {
    label: "All Properties",
    totalProperties: 6,
    totalUnits: 48,
    occupiedUnits: 44,
    expectedRent: 1440000,
    rentCollected: 1295000,
    outstandingRent: 145000,
    totalExpenses: 248000,
    monthlyOverview: [
      { month: "Jul", income: 1180000, expenses: 215000 },
      { month: "Aug", income: 1245000, expenses: 230000 },
      { month: "Sep", income: 1210000, expenses: 198000 },
      { month: "Oct", income: 1320000, expenses: 262000 },
      { month: "Nov", income: 1280000, expenses: 224000 },
      { month: "Dec", income: 1295000, expenses: 248000 }
    ],
    recentPayments: [
      { id: "TXN-8491", tenant: "Grace Wanjiku", unit: "Kilimani A-04", method: "M-Pesa Paybill", amount: 35000, date: "Today, 09:14", status: "Paid" },
      { id: "TXN-8490", tenant: "David Ochieng", unit: "Westlands B-11", method: "Bank Transfer", amount: 48000, date: "Today, 08:02", status: "Paid" },
      { id: "TXN-8489", tenant: "Amina Hassan", unit: "Nyali C-02", method: "M-Pesa STK", amount: 28000, date: "Yesterday", status: "Paid" },
      { id: "TXN-8488", tenant: "Brian Kiprop", unit: "Kilimani A-09", method: "Pending", amount: 32000, date: "Due Dec 05", status: "Pending" }
    ]
  },
  kilimani: {
    label: "Kilimani Heights",
    totalProperties: 1,
    totalUnits: 20,
    occupiedUnits: 19,
    expectedRent: 680000,
    rentCollected: 648000,
    outstandingRent: 32000,
    totalExpenses: 102000,
    monthlyOverview: [
      { month: "Jul", income: 610000, expenses: 94000 },
      { month: "Aug", income: 645000, expenses: 108000 },
      { month: "Sep", income: 640000, expenses: 88000 },
      { month: "Oct", income: 680000, expenses: 112000 },
      { month: "Nov", income: 650000, expenses: 96000 },
      { month: "Dec", income: 648000, expenses: 102000 }
    ],
    recentPayments: [
      { id: "TXN-8491", tenant: "Grace Wanjiku", unit: "Unit A-04", method: "M-Pesa Paybill", amount: 35000, date: "Today, 09:14", status: "Paid" },
      { id: "TXN-8485", tenant: "Mercy Muthoni", unit: "Unit A-12", method: "M-Pesa STK", amount: 34000, date: "Yesterday", status: "Paid" },
      { id: "TXN-8488", tenant: "Brian Kiprop", unit: "Unit A-09", method: "Pending", amount: 32000, date: "Due Dec 05", status: "Pending" }
    ]
  },
  westlands: {
    label: "Westlands Court",
    totalProperties: 1,
    totalUnits: 16,
    occupiedUnits: 14,
    expectedRent: 480000,
    rentCollected: 412000,
    outstandingRent: 68000,
    totalExpenses: 89000,
    monthlyOverview: [
      { month: "Jul", income: 390000, expenses: 76000 },
      { month: "Aug", income: 405000, expenses: 82000 },
      { month: "Sep", income: 395000, expenses: 74000 },
      { month: "Oct", income: 430000, expenses: 95000 },
      { month: "Nov", income: 420000, expenses: 81000 },
      { month: "Dec", income: 412000, expenses: 89000 }
    ],
    recentPayments: [
      { id: "TXN-8490", tenant: "David Ochieng", unit: "Unit B-11", method: "Bank Transfer", amount: 48000, date: "Today, 08:02", status: "Paid" },
      { id: "TXN-8481", tenant: "Faith Chebet", unit: "Unit B-03", method: "M-Pesa Paybill", amount: 30000, date: "2 days ago", status: "Paid" },
      { id: "TXN-8477", tenant: "Samuel Kamau", unit: "Unit B-07", method: "Pending", amount: 34000, date: "Due Dec 05", status: "Pending" }
    ]
  }
};

function formatKes(value) {
  return `KES ${Number(value || 0).toLocaleString()}`;
}

export function HeroDashboardPreview() {
  const sample = SAMPLE_PORTFOLIOS.all;
  const occupancyPct = Math.round((sample.occupiedUnits / sample.totalUnits) * 100);
  const collectionPct = Math.round((sample.rentCollected / sample.expectedRent) * 100);

  return (
    <div className="relative rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(13,34,64,0.16)] overflow-hidden">
      {/* Window Chrome */}
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/90 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        </div>
        <div className="rounded-md border border-slate-200 bg-white px-3 py-0.5 text-[11px] font-medium text-slate-500">
          MakaziFlow Workspace
        </div>
        <span className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-semibold text-[#008f85]">
          Sample Preview
        </span>
      </div>

      {/* Dashboard Body */}
      <div className="p-4 sm:p-5 space-y-4 bg-linear-to-b from-slate-50/40 to-white">
        {/* Top KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Properties</span>
              <Building2 className="w-3.5 h-3.5 text-[#0d2240]" />
            </div>
            <p className="mt-1.5 text-lg font-bold text-[#0d2240]">{sample.totalProperties}</p>
            <p className="text-[10px] text-slate-500">{sample.totalUnits} total units</p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Occupancy</span>
              <Users className="w-3.5 h-3.5 text-[#00a99d]" />
            </div>
            <p className="mt-1.5 text-lg font-bold text-[#0d2240]">{occupancyPct}%</p>
            <p className="text-[10px] text-emerald-600 font-medium">
              {sample.occupiedUnits}/{sample.totalUnits} occupied
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Monthly income</span>
              <Wallet className="w-3.5 h-3.5 text-[#00a99d]" />
            </div>
            <p className="mt-1.5 text-base font-bold text-[#0d2240] truncate">
              KES 1.29M
            </p>
            <p className="text-[10px] text-emerald-600 font-medium">
              {collectionPct}% of expected
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Outstanding</span>
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <p className="mt-1.5 text-base font-bold text-[#0d2240] truncate">
              KES 145K
            </p>
            <p className="text-[10px] text-amber-600 font-medium">4 open balances</p>
          </div>
        </div>

        {/* Collection Progress Bar Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-[#0d2240]">Monthly Rent Collection</span>
            <span className="font-bold text-[#008f85]">{collectionPct}% collected</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-linear-to-r from-[#0d2240] to-[#00a99d]"
              style={{ width: `${collectionPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>Collected: {formatKes(sample.rentCollected)}</span>
            <span>Expected: {formatKes(sample.expectedRent)}</span>
          </div>
        </div>

        {/* Recent Transactions Preview */}
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/60">
            <span className="text-xs font-semibold text-[#0d2240]">Recent Transactions</span>
            <span className="text-[11px] text-slate-500">Illustrative data</span>
          </div>
          <div className="divide-y divide-slate-100">
            {sample.recentPayments.slice(0, 3).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{tx.tenant}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {tx.unit} · {tx.method}
                  </p>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <p className="font-semibold text-[#0d2240]">{formatKes(tx.amount)}</p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3 h-3 text-[#00a99d]" />
                    {tx.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-3 text-xs">
          <span className="font-semibold text-slate-700">Open maintenance requests</span>
          <span className="font-bold text-amber-700">5 · Illustrative</span>
        </div>
      </div>
    </div>
  );
}

export function ProductShowcaseSection() {
  const [selectedPortfolio, setSelectedPortfolio] = useState("all");
  const data = SAMPLE_PORTFOLIOS[selectedPortfolio] || SAMPLE_PORTFOLIOS.all;
  const occupancyRate = Math.round((data.occupiedUnits / data.totalUnits) * 100);
  const collectionRate = Math.round((data.rentCollected / data.expectedRent) * 100);
  const netOperatingIncome = data.rentCollected - data.totalExpenses;
  const maxChartVal = Math.max(...data.monthlyOverview.map((m) => m.income), 1);

  return (
    <section
      id="showcase"
      className="py-20 sm:py-24 bg-[#f8fafc] border-b border-slate-200/80 scroll-mt-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center mb-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#008f85]">
            Product Preview · Sample Data
          </span>
          <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
            Complete Visibility Across Your Entire Portfolio
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
            Monitor properties, unit occupancy, rent collection progress, recent payments, and income versus expenses from one structured workspace.
          </p>
        </div>

        {/* Interactive Showcase Frame */}
        <div className="rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_-20px_rgba(13,34,64,0.12)] overflow-hidden">
          {/* Showcase Header Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 bg-slate-50/90 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0d2240] text-white">
                <Building2 className="w-4 h-4 text-[#00a99d]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0d2240]">
                  Portfolio Overview — Interactive Preview
                </p>
                <p className="text-xs text-slate-500">
                  Illustrative sample numbers shown for demonstration purposes
                </p>
              </div>
            </div>

            {/* Portfolio Filter Pills */}
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter sample portfolio">
              {Object.entries(SAMPLE_PORTFOLIOS).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedPortfolio(key)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    selectedPortfolio === key
                      ? "bg-[#0d2240] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:text-[#0d2240] hover:border-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="p-5 sm:p-7 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/40 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>Total Properties</span>
                  <Building2 className="w-4 h-4 text-[#0d2240]" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#0d2240]">{data.totalProperties}</p>
                <p className="mt-1 text-[11px] text-slate-500">Active buildings</p>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/40 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>Total Units</span>
                  <DoorOpen className="w-4 h-4 text-[#0d2240]" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#0d2240]">{data.totalUnits}</p>
                <p className="mt-1 text-[11px] text-slate-500">Managed spaces</p>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/40 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>Occupied Units</span>
                  <Users className="w-4 h-4 text-[#00a99d]" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#0d2240]">{data.occupiedUnits}</p>
                <p className="mt-1 text-[11px] font-semibold text-[#008f85]">
                  {occupancyRate}% occupancy rate
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/40 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>Expected Rent</span>
                  <Receipt className="w-4 h-4 text-[#0d2240]" />
                </div>
                <p className="mt-2 text-lg sm:text-xl font-bold text-[#0d2240]">
                  {formatKes(data.expectedRent)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Monthly billing target</p>
              </div>

              <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-4">
                <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
                  <span>Rent Collected</span>
                  <TrendingUp className="w-4 h-4 text-[#00a99d]" />
                </div>
                <p className="mt-2 text-lg sm:text-xl font-bold text-[#0d2240]">
                  {formatKes(data.rentCollected)}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#008f85]">
                  {collectionRate}% collected
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4">
                <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
                  <span>Outstanding Rent</span>
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                </div>
                <p className="mt-2 text-lg sm:text-xl font-bold text-[#0d2240]">
                  {formatKes(data.outstandingRent)}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-amber-700">
                  Pending balances
                </p>
              </div>
            </div>

            {/* Bottom Two-Column Split: Income vs Expense Overview + Recent Payments */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Income & Expense Overview */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-[#0d2240]">
                      Income &amp; Expense Overview
                    </h3>
                    <p className="text-xs text-slate-500">
                      6-month rent collected vs. recorded property expenses
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#0d2240]" />
                      Income
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#00a99d]" />
                      Expenses
                    </span>
                  </div>
                </div>

                {/* Bar Chart Visualization */}
                <div className="py-6">
                  <div className="grid grid-cols-6 gap-3 sm:gap-5 items-end h-44 pt-4">
                    {data.monthlyOverview.map((item) => {
                      const incomeH = Math.max(18, Math.round((item.income / maxChartVal) * 100));
                      const expH = Math.max(8, Math.round((item.expenses / maxChartVal) * 100));
                      return (
                        <div key={item.month} className="flex flex-col items-center gap-2 h-full justify-end">
                          <div className="flex items-end gap-1.5 w-full justify-center h-32">
                            <div
                              className="w-3.5 sm:w-5 rounded-t-md bg-[#0d2240] transition-all duration-300"
                              style={{ height: `${incomeH}%` }}
                              title={`${item.month} Income: ${formatKes(item.income)}`}
                            />
                            <div
                              className="w-3.5 sm:w-5 rounded-t-md bg-[#00a99d] transition-all duration-300"
                              style={{ height: `${expH}%` }}
                              title={`${item.month} Expenses: ${formatKes(item.expenses)}`}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-500">{item.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Summary Footer Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                      Monthly Income
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-[#0d2240]">
                      {formatKes(data.rentCollected)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <ArrowDownRight className="w-3.5 h-3.5 text-amber-600" />
                      Monthly Expenses
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-[#0d2240]">
                      {formatKes(data.totalExpenses)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-teal-50/70 border border-teal-100 px-3.5 py-2.5">
                    <span className="text-[11px] font-medium text-[#008f85]">
                      Net Property Cashflow
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-[#0d2240]">
                      {formatKes(netOperatingIncome)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Recent Payments Table */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-[#0d2240]">Recent Payments</h3>
                    <p className="text-xs text-slate-500">Latest tenant payment activity</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    Sample Ledger
                  </span>
                </div>

                <div className="divide-y divide-slate-100 flex-1">
                  {data.recentPayments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {payment.tenant}
                          </p>
                          <span className="text-[11px] font-mono text-slate-400">
                            {payment.id}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {payment.unit} · {payment.method} · {payment.date}
                        </p>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <p className="text-sm font-bold text-[#0d2240]">
                          {formatKes(payment.amount)}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            payment.status === "Paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {payment.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

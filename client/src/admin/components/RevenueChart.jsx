import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

const PIE_COLORS = ["#0d2240", "#00a99d", "#00d4c8", "#3b82f6", "#f59e0b", "#64748b"];

const TOOLTIP_STYLE = {
  borderRadius: "12px",
  border: "1px solid rgba(226, 232, 240, 0.9)",
  backgroundColor: "rgba(255, 255, 255, 0.97)",
  boxShadow: "0 10px 25px rgba(13, 34, 64, 0.08)",
  fontSize: "12px"
};

export default function RevenueChart({
  title = "Revenue Analytics",
  subtitle = "",
  type = "bar",
  data = [],
  height = 260,
  series = [],
  headerAction = null
}) {
  return (
    <Card className="bg-white/95 dark:bg-slate-900/95 border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(13,34,64,0.04)] rounded-2xl">
      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="text-sm font-bold text-[#0d2240] dark:text-white tracking-tight">{title}</CardTitle>
          {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {headerAction}
      </CardHeader>
      <CardContent style={{ height }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            No analytics data available yet.
          </div>
        ) : type === "pie" ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="plan"
                cx="50%"
                cy="48%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={4}
                stroke="none"
              >
                {data.map((_, idx) => (
                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px" }} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        ) : type === "line" ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="msimamiziGrowthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00a99d" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#00a99d" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px" }} iconType="circle" />
              {(series.length > 0 ? series : [{ key: "registrations", name: "New Users", color: "#00a99d" }]).map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color || "#00a99d"}
                  fill="url(#msimamiziGrowthFill)"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, strokeWidth: 2, fill: "#fff" }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={6}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(0, 169, 157, 0.05)" }} />
              <Legend wrapperStyle={{ fontSize: "11px" }} iconType="circle" />
              {(series.length > 0
                ? series
                : [
                    { key: "subscriptionRevenue", name: "Subscription Revenue (KES)", color: "#0d2240" },
                    { key: "rentPaymentsVolume", name: "Tenant Rent Volume (KES)", color: "#00a99d" }
                  ]
              ).map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  fill={s.color || "#0d2240"}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

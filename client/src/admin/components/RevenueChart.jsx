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

const PIE_COLORS = ["#168F83", "#0F6B62", "#2BB3A3", "#6ED3C6", "#98A2B3", "#344054"];

const TOOLTIP_STYLE = {
  borderRadius: "12px",
  border: "1px solid #EAECF0",
  backgroundColor: "rgba(255, 255, 255, 0.98)",
  boxShadow: "0 10px 25px rgba(16, 24, 40, 0.08)",
  fontSize: "12px",
  color: "#344054"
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
    <Card className="bg-white border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)] rounded-2xl">
      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="text-sm font-bold text-[#101828] tracking-tight">{title}</CardTitle>
          {subtitle && <p className="text-[11px] text-[#667085] mt-0.5">{subtitle}</p>}
        </div>
        {headerAction}
      </CardHeader>
      <CardContent style={{ height }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[#98A2B3]">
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
                  <stop offset="5%" stopColor="#168F83" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="#168F83" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#EAECF0" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#667085" }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#667085" }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px" }} iconType="circle" />
              {(series.length > 0 ? series : [{ key: "registrations", name: "New Users", color: "#168F83" }]).map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color || "#168F83"}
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
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#EAECF0" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#667085" }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#667085" }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(22, 143, 131, 0.05)" }} />
              <Legend wrapperStyle={{ fontSize: "11px" }} iconType="circle" />
              {(series.length > 0
                ? series
                : [
                    { key: "subscriptionRevenue", name: "Subscription Revenue (KES)", color: "#168F83" },
                    { key: "rentPaymentsVolume", name: "Tenant Rent Volume (KES)", color: "#80CBC4" }
                  ]
              ).map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  fill={s.color || "#168F83"}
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

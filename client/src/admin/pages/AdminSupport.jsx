import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useSupportStream } from "@/hooks/useSupportStream";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, LifeBuoy, Clock, CheckCircle2, AlertCircle, Eye, Globe, PhoneCall, MessageCircle } from "lucide-react";

export default function AdminSupport() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [contactChannel, setContactChannel] = useState("all");
  const [page, setPage] = useState(1);

  const { isConnected } = useSupportStream({ mode: "admin" });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-support", search, status, category, platform, contactChannel, page],
    queryFn: () => adminService.getSupportTickets({ search, status, category, platform, contactChannel, page, limit: 15 }),
    refetchInterval: 30000
  });

  const summary = data?.summary || {};
  const platforms = data?.platforms || [];

  const columns = [
    {
      key: "ticketNumber",
      label: "Ticket",
      render: (t) => (
        <div>
          <p className="font-mono font-bold text-[#0d2240] dark:text-[#00d4c8]">{t.ticketNumber}</p>
          <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">{t.subject}</p>
        </div>
      )
    },
    {
      key: "requester",
      label: "Requester",
      render: (t) => (
        <div>
          <p className="font-medium">
            {t.userId ? (
              <button
                type="button"
                onClick={() => setLocation(adminHref(`/users/${t.userId}`))}
                className="text-[#0d2240] dark:text-[#00d4c8] hover:underline font-semibold cursor-pointer"
              >
                {t.name}
              </button>
            ) : (
              t.name
            )}
            {t.source === "landing_page" && (
              <Badge variant="outline" className="ml-1.5 text-[9.5px] bg-[#00a99d]/12 text-[#00a99d] border-[#00a99d]/30">
                Landing Page
              </Badge>
            )}
          </p>
          <p className="text-[11px] text-slate-500">
            {t.email || "No email"}{t.phone ? ` · ${t.phone}` : ""}
          </p>
        </div>
      )
    },
    {
      key: "category",
      label: "Platform / Channel / Category",
      render: (t) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {t.platformLabel || t.platform || "MakaziFlow"}
          </Badge>
          {t.contactChannel === "whatsapp" && (
            <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 inline-flex items-center gap-1">
              <MessageCircle className="w-2.5 h-2.5" /> WhatsApp
            </Badge>
          )}
          {t.contactChannel === "phone_call" && (
            <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200 inline-flex items-center gap-1">
              <PhoneCall className="w-2.5 h-2.5" /> Phone Call
            </Badge>
          )}
          {t.contactChannel === "web_form" && (
            <Badge variant="outline" className="text-[10px] bg-teal-50 text-teal-700 border-teal-200">
              Web Form
            </Badge>
          )}
          {t.source === "afrinextech_platform" && (
            <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200">
              afrinextech.co.ke
            </Badge>
          )}
          <Badge variant="outline" className="text-[10px] capitalize">{t.category.replace(/_/g, " ")}</Badge>
          <Badge
            variant="outline"
            className={`text-[10px] uppercase ${
              t.priority === "urgent" || t.priority === "high" ? "bg-rose-100 text-rose-700" : ""
            }`}
          >
            {t.priority}
          </Badge>
        </div>
      )
    },
    {
      key: "status",
      label: "Status",
      render: (t) => (
        <Badge
          variant="outline"
          className={`text-[10px] capitalize ${
            t.status === "resolved" || t.status === "closed"
              ? "bg-[#00a99d]/15 text-[#00a99d]"
              : t.status === "open"
              ? "bg-amber-100 text-amber-800"
              : "bg-blue-100 text-blue-800"
          }`}
        >
          {t.status.replace(/_/g, " ")}
        </Badge>
      )
    },
    {
      key: "assignedTo",
      label: "Assigned To",
      render: (t) => <span className="text-slate-600 dark:text-slate-300">{t.assignedTo?.name || "Unassigned"}</span>
    },
    {
      key: "actions",
      label: "Action",
      align: "right",
      render: (t) => (
        <Button
          size="icon"
          variant="outline"
          onClick={() => setLocation(adminHref(`/support/${t._id}`))}
          title="Open Conversation"
          aria-label={`Open ${t.ticketNumber}`}
          className="h-8 w-8 p-0 cursor-pointer rounded-lg text-[#0d2240] dark:text-[#00d4c8] hover:bg-[#00a99d]/10 hover:text-[#00a99d]"
        >
          <Eye className="w-4 h-4" />
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Support Management (AfriNexTech Hub)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time two-way support desk across MakaziFlow and all AfriNexTech platforms. Messages update live without refreshes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Button
            size="sm"
            onClick={() => setLocation(adminHref("/support/log"))}
            className="h-8 text-xs bg-[#0d2240] hover:bg-[#163665] text-white rounded-xl cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5 mr-1.5" /> Log WhatsApp / Call
          </Button>
          <Badge
            variant="outline"
            className={`text-[11px] flex items-center gap-1.5 ${
              isConnected
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-500 border-slate-200"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
            {isConnected ? "Live Real-Time Connected" : "Connecting Live..."}
          </Badge>
        </div>
      </div>

      {/* AfriNexTech Multi-Platform Filter Bar */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 mr-1">
            <Globe className="w-3.5 h-3.5 text-[#00a99d]" /> Platforms:
          </span>
          <button
            type="button"
            onClick={() => { setPlatform("all"); setPage(1); }}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
              platform === "all" ? "bg-[#0d2240] text-white border-[#0d2240]" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            }`}
          >
            All Platforms
          </button>
          {platforms.map((pf) => (
            <button
              key={pf.id}
              type="button"
              onClick={() => { setPlatform(pf.id); setPage(1); }}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                platform === pf.id ? "bg-[#00a99d] text-white border-[#00a99d]" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              {pf.label} ({pf.open}/{pf.total})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Open Tickets"
          value={summary.open || 0}
          subtitle={`WhatsApp: ${summary.whatsappCount || 0} · Calls: ${summary.phoneCallCount || 0}`}
          icon={AlertCircle}
          accent="amber"
        />
        <StatCard title="In Progress / Pending" value={(summary.in_progress || 0) + (summary.pending || 0)} icon={Clock} accent="navy" />
        <StatCard title="Resolved / Closed" value={(summary.resolved || 0) + (summary.closed || 0)} icon={CheckCircle2} accent="teal" />
        <StatCard title="Avg Resolution Time" value={`${summary.avgResolutionHours || 0} hrs`} icon={LifeBuoy} accent="teal" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search ticket #, subject, name, phone, email..." className="pl-8 h-8.5 text-xs" />
        </div>
        <select value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(1); }} className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800">
          <option value="all">All Platforms</option>
          <option value="makaziflow">MakaziFlow</option>
          <option value="afrinextech">AfriNexTech</option>
          {platforms.filter((p) => p.id !== "makaziflow" && p.id !== "afrinextech").map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
        <select value={contactChannel} onChange={(e) => { setContactChannel(e.target.value); setPage(1); }} className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800">
          <option value="all">All Channels</option>
          <option value="web_form">Website Form</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="phone_call">Phone Call</option>
          <option value="email">Email</option>
          <option value="in_app">In-App</option>
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800">
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800">
          <option value="all">All Categories</option>
          <option value="landing_inquiry">Landing Page Inquiries</option>
          <option value="demo_request">Demo Requests</option>
          <option value="general">General</option>
          <option value="billing">Billing</option>
          <option value="payments">Payments</option>
          <option value="technical">Technical</option>
          <option value="account">Account</option>
          <option value="complaint">Complaint</option>
          <option value="bug">Bug</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        pagination={data?.pagination}
        onPageChange={setPage}
        emptyMessage="No support tickets submitted yet."
      />
    </div>
  );
}

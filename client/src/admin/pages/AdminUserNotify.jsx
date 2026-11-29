import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Bell, Loader2, Send } from "lucide-react";

const NOTIFICATION_TEMPLATES = {
  general: { title: "", message: "" },
  verification_reminder: {
    title: "Complete Your MakaziFlow Account Verification",
    message: "Hello,\n\nPlease verify your MakaziFlow account email and complete your business profile so you can unlock full property management features."
  },
  subscription_expiry: {
    title: "MakaziFlow Subscription Renewal Reminder",
    message: "Hello,\n\nYour current MakaziFlow subscription period is approaching expiry. Please review your billing tab to renew and avoid any interruption in service."
  },
  payment_reminder: {
    title: "Account Billing & Rent Reconciliation Notice",
    message: "Hello,\n\nThis is a reminder to review your recent rent collections and pending invoices in your MakaziFlow workspace."
  },
  announcement: {
    title: "Important MakaziFlow Platform Announcement",
    message: "Hello,\n\nWe are writing to share an important update regarding your MakaziFlow account."
  }
};

export default function AdminUserNotify({ id }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: userDetail, isLoading } = useQuery({
    queryKey: ["admin-user-detail", id],
    queryFn: () => adminService.getUserDetail(id),
    enabled: Boolean(id)
  });

  const [form, setForm] = useState({
    channel: "both",
    category: "general",
    title: "",
    message: ""
  });

  const notifyMutation = useMutation({
    mutationFn: (payload) => adminService.sendUserNotification(id, payload),
    onSuccess: (res) => {
      toast({
        title: "Notification Sent",
        description:
          res?.emailStatus === "failed"
            ? `In-app notification saved, email failed: ${res.emailError}`
            : "Notification dispatched and recorded in audit log."
      });
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", id] });
      setLocation(adminHref(`/users/${id}`));
    },
    onError: (err) => toast({ variant: "destructive", title: "Notification Failed", description: err.message })
  });

  const handleTemplateChange = (cat) => {
    const tpl = NOTIFICATION_TEMPLATES[cat] || NOTIFICATION_TEMPLATES.general;
    setForm((prev) => ({
      ...prev,
      category: cat,
      title: tpl.title || prev.title,
      message: tpl.message || prev.message
    }));
  };

  if (isLoading) {
    return (
      <div className="py-16 flex items-center justify-center text-xs text-slate-500 gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#00a99d]" /> Loading...
      </div>
    );
  }

  const u = userDetail?.user;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLocation(adminHref(`/users/${id}`))}
          className="h-8.5 text-xs rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Profile
        </Button>
      </div>

      <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-base font-bold text-[#0d2240] dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#00a99d]" /> Send Notification
          </CardTitle>
          {u && <p className="text-xs text-slate-500">{u.name} · {u.email}</p>}
        </CardHeader>
        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.title.trim() || !form.message.trim()) return;
              notifyMutation.mutate(form);
            }}
            className="space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Template / Category</Label>
                <select
                  value={form.category}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="general">General Message</option>
                  <option value="verification_reminder">Account Verification Reminder</option>
                  <option value="subscription_expiry">Subscription Expiry Reminder</option>
                  <option value="payment_reminder">Payment Reminder</option>
                  <option value="announcement">General Announcement</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Delivery Channel</Label>
                <select
                  value={form.channel}
                  onChange={(e) => setForm({ ...form, channel: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="both">Email + In-App</option>
                  <option value="email">Email Only</option>
                  <option value="in_app">In-App Notification Only</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Subject / Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Enter notification subject..."
                required
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Message *</Label>
              <Textarea
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Write your message..."
                required
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLocation(adminHref(`/users/${id}`))}
                className="h-9 text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={notifyMutation.isPending}
                className="bg-[#00a99d] hover:bg-[#008f85] text-white h-9 text-xs rounded-xl cursor-pointer"
              >
                {notifyMutation.isPending ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
                Send Notification
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

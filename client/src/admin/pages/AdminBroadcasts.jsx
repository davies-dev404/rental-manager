import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Megaphone, Send, Loader2 } from "lucide-react";

export default function AdminBroadcasts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    audience: "all_landlords",
    channel: "email",
    subject: "",
    message: ""
  });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-broadcasts"],
    queryFn: () => adminService.getBroadcastHistory()
  });

  const sendMutation = useMutation({
    mutationFn: (payload) => adminService.sendBroadcast(payload),
    onSuccess: (res) => {
      toast({ title: "Broadcast Sent", description: res.message });
      setForm({ audience: "all_landlords", channel: "email", subject: "", message: "" });
      queryClient.invalidateQueries({ queryKey: ["admin-broadcasts"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Broadcast Failed", description: err.message })
  });

  const broadcasts = data?.broadcasts || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#059669]" />
          Broadcasts &amp; Announcements
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Send targeted maintenance notices, billing updates, or feature announcements to landlords via Email or SMS.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMutation.mutate(form);
          }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Compose Broadcast</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Audience</Label>
              <select
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
                className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
              >
                <option value="all_landlords">All Active Landlords</option>
                <option value="active_paid">Active Paid Landlords</option>
                <option value="past_due_trials">Trials &amp; Past-Due Accounts</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Channel</Label>
              <select
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value })}
                className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
              >
                <option value="email">Email Only</option>
                <option value="sms">SMS Only</option>
                <option value="both">Email + SMS</option>
              </select>
            </div>
          </div>

          {form.channel !== "sms" && (
            <div className="space-y-1">
              <Label className="text-xs">Email Subject</Label>
              <Input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Scheduled M-Pesa Maintenance Window"
              />
            </div>
          )}

          <div className="space-y-1">
            <Label className="text-xs">Message</Label>
            <Textarea
              rows={5}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Write your announcement..."
            />
          </div>

          <Button type="submit" disabled={sendMutation.isPending} className="bg-[#0d2240] hover:bg-[#132d4a] text-white text-xs cursor-pointer">
            {sendMutation.isPending ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
            Send Broadcast
          </Button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Broadcasts</h2>
          {isLoading ? (
            <div className="p-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
          ) : broadcasts.length === 0 ? (
            <p className="text-xs text-slate-500">No broadcasts sent yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {broadcasts.map((b) => (
                <div key={b._id} className="py-2.5 space-y-1">
                  <p className="font-medium text-slate-800 dark:text-slate-200">{b.details}</p>
                  <p className="text-[11px] text-slate-400">
                    By {b.adminName || b.adminEmail} · {new Date(b.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

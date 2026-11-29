import React, { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, PhoneCall, MessageCircle, Mail, Globe, Save } from "lucide-react";

export default function AdminSupportLog() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    contactChannel: "whatsapp",
    contactDirection: "inbound",
    platform: "afrinextech",
    name: "",
    phone: "",
    email: "",
    company: "",
    subject: "",
    message: "",
    status: "in_progress",
    priority: "medium",
    sendThankYouEmail: true
  });

  const logMutation = useMutation({
    mutationFn: () => adminService.logSupportContact(form),
    onSuccess: (res) => {
      const ticket = res?.ticket;
      const emailSent = res?.emailDelivery?.status === "sent";
      toast({
        title: "Contact Logged in Msimamizi",
        description: emailSent
          ? `Saved ${ticket?.ticketNumber} and sent thank-you confirmation email to ${ticket?.email}.`
          : `Saved ${ticket?.ticketNumber} under Contacts & Support.`
      });
      queryClient.invalidateQueries({ queryKey: ["admin-support"] });
      setLocation(ticket?._id ? adminHref(`/support/${ticket._id}`) : adminHref("/support"));
    },
    onError: (err) => {
      toast({
        variant: "destructive",
        title: "Failed to log contact",
        description: err.message
      });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    logMutation.mutate();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLocation(adminHref("/support"))}
          className="cursor-pointer rounded-xl"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Contacts &amp; Support
        </Button>
      </div>

      <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-xl font-bold text-[#0d2240] dark:text-white flex items-center gap-2">
            {form.contactChannel === "phone_call" ? (
              <PhoneCall className="w-5 h-5 text-blue-600" />
            ) : form.contactChannel === "whatsapp" ? (
              <MessageCircle className="w-5 h-5 text-emerald-600" />
            ) : form.contactChannel === "email" ? (
              <Mail className="w-5 h-5 text-[#00a99d]" />
            ) : (
              <Globe className="w-5 h-5 text-[#0d2240]" />
            )}
            Log WhatsApp, Phone Call or Direct Contact
          </CardTitle>
          <CardDescription>
            Record calls, WhatsApp chats, and direct outreach in Msimamizi and optionally send a branded AfriNexTech thank-you confirmation email.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="contactChannel">Contact Channel</Label>
                <select
                  id="contactChannel"
                  value={form.contactChannel}
                  onChange={(e) => setForm((f) => ({ ...f, contactChannel: e.target.value }))}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 px-3 text-sm bg-white dark:bg-slate-800"
                >
                  <option value="whatsapp">WhatsApp Chat</option>
                  <option value="phone_call">Phone Call</option>
                  <option value="email">Direct Email</option>
                  <option value="web_form">AfriNexTech Website Form</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contactDirection">Direction</Label>
                <select
                  id="contactDirection"
                  value={form.contactDirection}
                  onChange={(e) => setForm((f) => ({ ...f, contactDirection: e.target.value }))}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 px-3 text-sm bg-white dark:bg-slate-800"
                >
                  <option value="inbound">Inbound (Customer reached out)</option>
                  <option value="outbound">Outbound (AfriNexTech reached out)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="platform">Platform</Label>
                <select
                  id="platform"
                  value={form.platform}
                  onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 px-3 text-sm bg-white dark:bg-slate-800"
                >
                  <option value="afrinextech">AfriNexTech Website</option>
                  <option value="makaziflow">MakaziFlow</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Contact Name *</Label>
                <Input
                  id="name"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Samuel Njoroge"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone / WhatsApp Number</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+2547..."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="email">Registered Email (Optional for calls)</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="client@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="company">Company / Agency</Label>
                <Input
                  id="company"
                  value={form.company}
                  onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                  placeholder="Optional organization name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="subject">Subject / Topic</Label>
                <Input
                  id="subject"
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="Auto-filled if left blank"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 px-3 text-sm bg-white dark:bg-slate-800"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="pending">Pending Follow-up</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="message">Call / WhatsApp Conversation Notes *</Label>
              <Textarea
                id="message"
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="Summarize what the client asked, agreed next steps, quote requested, etc."
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.sendThankYouEmail}
                onChange={(e) => setForm((f) => ({ ...f, sendThankYouEmail: e.target.checked }))}
                className="mt-0.5"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong>Send "Thank you for contacting AfriNexTech" email</strong> to the contact's registered email address above (when an email address is provided).
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocation(adminHref("/support"))}
                className="cursor-pointer rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={logMutation.isPending}
                className="bg-[#0d2240] hover:bg-[#163665] text-white cursor-pointer rounded-xl"
              >
                {logMutation.isPending ? (
                  "Saving Log..."
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-1.5" /> Save Contact Log
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

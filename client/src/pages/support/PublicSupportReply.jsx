import React, { useState } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { API_URL } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Send, CheckCircle2, MessageSquare, Loader2 } from "lucide-react";

export default function PublicSupportReply() {
  const [, params] = useRoute("/support/reply/:ticketNumber/:replyToken");
  const ticketNumber = params?.ticketNumber || "";
  const replyToken = params?.replyToken || "";
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState("");
  const [sentNotice, setSentNotice] = useState(false);

  const threadUrl = `${API_URL}/public/support/thread/${encodeURIComponent(ticketNumber)}/${encodeURIComponent(replyToken)}`;

  const { data: thread, isLoading, isError, error } = useQuery({
    queryKey: ["public-support-thread", ticketNumber, replyToken],
    queryFn: async () => {
      const res = await fetch(threadUrl);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || "Unable to load conversation thread");
      return json;
    },
    enabled: Boolean(ticketNumber && replyToken),
    refetchInterval: 15000
  });

  const replyMutation = useMutation({
    mutationFn: async (message) => {
      const res = await fetch(threadUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || "Failed to send reply");
      return json;
    },
    onSuccess: () => {
      setReplyText("");
      setSentNotice(true);
      queryClient.invalidateQueries({ queryKey: ["public-support-thread", ticketNumber, replyToken] });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = replyText.trim();
    if (!clean) return;
    setSentNotice(false);
    replyMutation.mutate(clean);
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#00a99d]">
              AfriNexTech Support Thread
            </p>
            <h1 className="text-xl font-bold text-[#0d2240]">
              {thread?.subject || "Conversation History"}
            </h1>
          </div>
          {thread?.ticketNumber && (
            <Badge variant="outline" className="font-mono text-xs bg-white">
              {thread.ticketNumber}
            </Badge>
          )}
        </div>

        {isLoading ? (
          <Card className="p-10 text-center text-xs text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-[#00a99d]" />
            Loading your conversation...
          </Card>
        ) : isError ? (
          <Card className="p-8 text-center space-y-2 border-rose-200 bg-white">
            <p className="text-sm font-semibold text-rose-600">{error?.message || "Invalid conversation link."}</p>
            <p className="text-xs text-slate-500">Contact support@makaziflow.co.ke, info@makaziflow.co.ke, or +254790264792 if you need assistance.</p>
          </Card>
        ) : (
          <Card className="bg-white border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-bold text-[#0d2240] flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-[#00a99d]" /> {thread.name}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {thread.platformLabel || "AfriNexTech"} · Status: <strong className="capitalize">{String(thread.status || "open").replace(/_/g, " ")}</strong>
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-3">
              <div className="space-y-3 max-h-96 overflow-y-auto bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <div className="flex justify-end">
                  <div className="max-w-lg rounded-2xl px-3.5 py-2.5 text-xs bg-[#0d2240] text-white space-y-1">
                    <div className="flex items-center justify-between gap-4 text-[10.5px] text-white/75">
                      <strong className="text-[#00d4c8]">{thread.name} (Original Inquiry)</strong>
                      <span>{new Date(thread.createdAt).toLocaleString("en-KE")}</span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{thread.message}</p>
                  </div>
                </div>

                {(thread.responses || []).map((r, i) => {
                  const isRequester = r.authorRole === "user";
                  return (
                    <div key={r._id || i} className={`flex ${isRequester ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-lg rounded-2xl px-3.5 py-2.5 text-xs space-y-1 ${
                          isRequester
                            ? "bg-[#0d2240] text-white"
                            : "bg-white border border-slate-200 text-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[10.5px]">
                          <strong className={isRequester ? "text-[#00d4c8]" : "text-[#00a99d]"}>
                            {r.authorName || (isRequester ? thread.name : "AfriNexTech Team")}
                          </strong>
                          <span className={isRequester ? "text-white/70" : "text-slate-400"}>
                            {new Date(r.createdAt).toLocaleString("en-KE")}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">{r.message}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {sentNotice && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Your reply has been delivered directly to AfriNexTech Msimamizi Support.</span>
                </div>
              )}

              {replyMutation.isError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {replyMutation.error?.message}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-2 pt-1">
                <Textarea
                  rows={3}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your reply back to AfriNexTech..."
                  className="text-xs resize-none"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={replyMutation.isPending || !replyText.trim()}
                    className="bg-[#00a99d] hover:bg-[#008f85] text-white text-xs cursor-pointer rounded-xl"
                  >
                    {replyMutation.isPending ? (
                      "Sending..."
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 mr-1.5" /> Send Reply
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Smartphone, ArrowLeft, CheckCircle2, Loader2, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { API_URL, smartFetch, getAuthHeaders, parseApiResponse } from "@/lib/api";

const SMS_PACKAGES = [
  { id: "500", label: "500 SMS", units: 500, amount: 1000, priceLabel: "KES 1,000" },
  { id: "1000", label: "1,000 SMS", units: 1000, amount: 1800, priceLabel: "KES 1,800" },
  { id: "5000", label: "5,000 SMS", units: 5000, amount: 7500, priceLabel: "KES 7,500" }
];

export default function SmsTopupPage() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState("1000");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedPkg = SMS_PACKAGES.find((p) => p.id === selectedId) || SMS_PACKAGES[1];

  const { data: walletData } = useQuery({
    queryKey: ["sms-wallet"],
    queryFn: async () => {
      const res = await smartFetch(`${API_URL}/v2/payments/sms-wallet`, {
        headers: getAuthHeaders(),
        credentials: "include"
      });
      return parseApiResponse(res, "Failed to load SMS wallet");
    }
  });

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const pendingTxnId = sessionStorage.getItem("pending_sms_topup_txn");
    if (params.get("status") === "callback" && pendingTxnId) {
      sessionStorage.removeItem("pending_sms_topup_txn");
      smartFetch(`${API_URL}/v2/payments/verify/${pendingTxnId}`, {
        headers: getAuthHeaders(),
        credentials: "include"
      })
        .then((res) => parseApiResponse(res, "Verification failed"))
        .then((res) => {
          if (res?.status === "paid" || res?.settled) {
            toast({ title: "SMS Credits Added", description: "Pesapal payment verified and SMS wallet credited." });
            queryClient.invalidateQueries({ queryKey: ["sms-wallet"] });
          }
        })
        .catch(() => {});
    }
  }, [searchString, toast, queryClient]);

  const handleTopup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const rawRes = await smartFetch(`${API_URL}/v2/payments/sms-topup`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: JSON.stringify({
          packageId: selectedPkg.id,
          phone: phone.trim()
        })
      });
      const res = await parseApiResponse(rawRes, "Unable to initiate Pesapal checkout");
      if (res?.transactionId) {
        sessionStorage.setItem("pending_sms_topup_txn", String(res.transactionId));
      }
      if (res?.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      toast({
        variant: "destructive",
        title: "Pesapal checkout unavailable",
        description: "No checkout URL returned. Please verify Pesapal gateway settings."
      });
    } catch (err) {
      toast({ variant: "destructive", title: "Top-up failed", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const ledger = walletData?.ledger || [];

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4">
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLocation("/dashboard")}
          className="text-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Dashboard
        </Button>
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Current SMS Balance:{" "}
          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
            {walletData?.smsBalance ?? 0} credits
          </span>
        </div>
      </div>

      <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-blue-600" />
            Top Up SMS Balance
          </CardTitle>
          <CardDescription>
            Purchase branded SMS credits via Pesapal (M-Pesa, Card, or Airtel Money) for rent reminders and receipts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleTopup} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Select SMS Bundle</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="SMS Bundle">
                {SMS_PACKAGES.map((pkg) => {
                  const isSelected = selectedId === pkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedId(pkg.id)}
                      className={`p-4 rounded-xl cursor-pointer transition-all text-center ${
                        isSelected
                          ? "border-2 border-blue-600 bg-blue-50 dark:bg-blue-950/40 ring-2 ring-blue-600/20 shadow-xs"
                          : "border border-slate-200 dark:border-slate-700 hover:border-blue-500 bg-slate-50/50 dark:bg-slate-900/40"
                      }`}
                    >
                      <p className={`text-base font-bold ${isSelected ? "text-blue-600 dark:text-blue-400" : "text-slate-800 dark:text-slate-100"}`}>
                        {pkg.label}
                      </p>
                      <p className={`text-xs mt-1 ${isSelected ? "text-blue-800 dark:text-blue-300 font-semibold" : "text-muted-foreground"}`}>
                        {pkg.priceLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sms-pesapal-phone" className="text-xs font-semibold">Billing Phone Number</Label>
              <Input
                id="sms-pesapal-phone"
                required
                placeholder="0712345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setLocation("/dashboard")} disabled={loading}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CreditCard className="w-4 h-4 mr-2" />}
                {loading ? "Redirecting to Pesapal..." : `Pay ${selectedPkg.priceLabel} via Pesapal`}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {ledger.length > 0 && (
        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Recent SMS Credit Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {ledger.map((item) => (
              <div key={item._id} className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-700 dark:text-slate-300">{item.note || item.type}</span>
                <span className={`font-bold ${item.units > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {item.units > 0 ? `+${item.units}` : item.units} SMS
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

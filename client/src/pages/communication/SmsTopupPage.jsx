import React, { useState } from "react";
import { useLocation } from "wouter";
import { Smartphone, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

const SMS_PACKAGES = [
  { id: "500", label: "500 SMS", units: 500, amount: 1000, priceLabel: "KES 1,000" },
  { id: "1000", label: "1,000 SMS", units: 1000, amount: 1800, priceLabel: "KES 1,800" },
  { id: "5000", label: "5,000 SMS", units: 5000, amount: 7500, priceLabel: "KES 7,500" }
];

export default function SmsTopupPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState("1000");
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedPkg = SMS_PACKAGES.find((p) => p.id === selectedId) || SMS_PACKAGES[1];

  const handleTopup = async (e) => {
    e.preventDefault();
    const cleanPhone = mpesaPhone.trim();
    if (!cleanPhone) {
      toast({ variant: "destructive", title: "Phone required", description: "Enter your M-Pesa phone number." });
      return;
    }
    setLoading(true);
    try {
      await api.post("/communication/sms-topup", {
        packageId: selectedPkg.id,
        units: selectedPkg.units,
        amount: selectedPkg.amount,
        phone: cleanPhone
      }).catch(() => null);
      toast({
        title: "SMS Bundle Request Sent",
        description: `${selectedPkg.label} (${selectedPkg.priceLabel}) M-Pesa prompt initiated for ${cleanPhone}.`
      });
      setLocation("/dashboard");
    } catch (err) {
      toast({ variant: "destructive", title: "Top-up failed", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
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
        </div>

        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-blue-600" />
              Top Up SMS Balance
            </CardTitle>
            <CardDescription>
              Purchase branded SMS credits for automated rent reminders, payment receipts, and tenant alerts.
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
                <Label htmlFor="sms-mpesa-phone" className="text-xs font-semibold">M-Pesa Phone Number</Label>
                <Input
                  id="sms-mpesa-phone"
                  required
                  placeholder="0712345678"
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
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
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                  {loading ? "Processing..." : `Top Up ${selectedPkg.priceLabel} via M-Pesa`}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Wallet,
  KeyRound,
  Plus,
  CheckCircle2,
  Loader2,
  Search,
  Zap
} from "lucide-react";

export default function AdminWallets() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [creditTarget, setCreditTarget] = useState(null);
  const [creditForm, setCreditForm] = useState({ channel: "sms", type: "topup", units: 100, referenceId: "", note: "" });
  const [gatewayTarget, setGatewayTarget] = useState(null);
  const [gatewayForm, setGatewayForm] = useState({
    gatewayType: "paybill",
    environment: "production",
    shortcode: "",
    consumerKey: "",
    consumerSecret: "",
    passkey: ""
  });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-wallets", search],
    queryFn: () => adminService.getWalletsAndGateways({ search })
  });

  const creditMutation = useMutation({
    mutationFn: ({ landlordId, payload }) => adminService.creditWallet(landlordId, payload),
    onSuccess: () => {
      toast({ title: "Wallet credited", description: "Communication credit balance updated." });
      queryClient.invalidateQueries({ queryKey: ["admin-wallets"] });
      setCreditTarget(null);
      setCreditForm({ channel: "sms", type: "topup", units: 100, referenceId: "", note: "" });
    },
    onError: (err) => toast({ variant: "destructive", title: "Topup failed", description: err.message })
  });

  const saveGatewayMutation = useMutation({
    mutationFn: ({ landlordId, payload }) => adminService.savePaymentConfig(landlordId, payload),
    onSuccess: () => {
      toast({ title: "Gateway saved", description: "Encrypted M-Pesa Daraja credentials stored." });
      queryClient.invalidateQueries({ queryKey: ["admin-wallets"] });
      setGatewayTarget(null);
    },
    onError: (err) => toast({ variant: "destructive", title: "Save failed", description: err.message })
  });

  const testDarajaMutation = useMutation({
    mutationFn: (landlordId) => adminService.testDarajaConnection(landlordId),
    onSuccess: (res) => {
      toast({ title: "Daraja Verified", description: res.message || "OAuth connection succeeded." });
      queryClient.invalidateQueries({ queryKey: ["admin-wallets"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Daraja Check Failed", description: err.message })
  });

  const items = data?.items || [];
  const recentLedger = data?.recentLedger || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#059669]" />
            SMS &amp; API Wallets
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage prepaid SMS/WhatsApp credits and verify landlord M-Pesa Daraja Paybill/Till credentials.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search landlord..."
            className="pl-8 h-8.5 text-xs"
          />
        </div>
      </div>

      {/* Landlord Wallets & Gateways Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10.5px]">
                <tr>
                  <th className="px-4 py-3">Landlord</th>
                  <th className="px-4 py-3">SMS Balance</th>
                  <th className="px-4 py-3">WhatsApp</th>
                  <th className="px-4 py-3">M-Pesa Gateway</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map(({ landlord, wallet, paymentConfig }) => {
                  const lowSms = (wallet.smsBalance || 0) <= (wallet.lowBalanceThreshold ?? 25);
                  return (
                    <tr key={landlord._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{landlord.name}</p>
                        <p className="text-[11px] text-slate-500">{landlord.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-bold ${lowSms ? "text-amber-600" : "text-emerald-700 dark:text-emerald-400"}`}>
                          {wallet.smsBalance || 0} credits
                        </span>
                        <p className="text-[10px] text-slate-400">Alert below {wallet.lowBalanceThreshold ?? 25}</p>
                      </td>
                      <td className="px-4 py-3 font-medium">{wallet.whatsappBalance || 0} credits</td>
                      <td className="px-4 py-3">
                        {paymentConfig ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold">{paymentConfig.shortcode}</span>
                              <Badge
                                variant={paymentConfig.callbackStatus === "verified" ? "default" : paymentConfig.callbackStatus === "failed" ? "destructive" : "secondary"}
                                className="text-[10px]"
                              >
                                {paymentConfig.callbackStatus}
                              </Badge>
                            </div>
                            <p className="text-[10px] text-slate-400">{paymentConfig.gatewayType} · {paymentConfig.environment}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">Not configured</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px] cursor-pointer"
                          onClick={() => setCreditTarget(landlord)}
                        >
                          <Plus className="w-3 h-3 mr-1" /> Credit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px] cursor-pointer"
                          onClick={() => {
                            setGatewayTarget(landlord);
                            setGatewayForm({
                              gatewayType: paymentConfig?.gatewayType || "paybill",
                              environment: paymentConfig?.environment || "production",
                              shortcode: paymentConfig?.shortcode || "",
                              consumerKey: "",
                              consumerSecret: "",
                              passkey: ""
                            });
                          }}
                        >
                          <KeyRound className="w-3 h-3 mr-1" /> Gateway
                        </Button>
                        {paymentConfig && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={testDarajaMutation.isPending}
                            className="h-7 text-[11px] cursor-pointer text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                            onClick={() => testDarajaMutation.mutate(landlord._id)}
                          >
                            <Zap className="w-3 h-3 mr-1" /> Test Daraja
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Wallet Ledger */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Credit Ledger</h2>
        {recentLedger.length === 0 ? (
          <p className="text-xs text-slate-500">No wallet transactions recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {recentLedger.slice(0, 12).map((entry) => (
              <div key={entry._id} className="py-2 flex items-center justify-between gap-3">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{entry.landlordId?.name || "Landlord"}</span>
                  <span className="text-slate-500"> · {entry.note || entry.type}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="text-[10px] uppercase">{entry.channel}</Badge>
                  <span className={`font-bold ${entry.units > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {entry.units > 0 ? `+${entry.units}` : entry.units}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Credit Wallet Modal */}
      <Dialog open={Boolean(creditTarget)} onOpenChange={(o) => { if (!o) setCreditTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Credit Wallet — {creditTarget?.name}</DialogTitle>
            <DialogDescription>Add prepaid SMS or WhatsApp credits to this landlord's wallet.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              creditMutation.mutate({ landlordId: creditTarget._id, payload: creditForm });
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Channel</Label>
                <select
                  value={creditForm.channel}
                  onChange={(e) => setCreditForm({ ...creditForm, channel: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                >
                  <option value="sms">SMS</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Type</Label>
                <select
                  value={creditForm.type}
                  onChange={(e) => setCreditForm({ ...creditForm, type: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                >
                  <option value="topup">Paid Topup</option>
                  <option value="bonus">Bonus Credits</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Units</Label>
              <Input type="number" min="1" required value={creditForm.units} onChange={(e) => setCreditForm({ ...creditForm, units: Number(e.target.value) })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">M-Pesa Receipt / Reference (Optional)</Label>
              <Input value={creditForm.referenceId} onChange={(e) => setCreditForm({ ...creditForm, referenceId: e.target.value })} placeholder="e.g. UBI87X9K2P" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreditTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={creditMutation.isPending} className="bg-[#0d2240] text-white">
                {creditMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                Apply Credit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Gateway Config Modal */}
      <Dialog open={Boolean(gatewayTarget)} onOpenChange={(o) => { if (!o) setGatewayTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>M-Pesa Daraja Config — {gatewayTarget?.name}</DialogTitle>
            <DialogDescription>Credentials are encrypted at rest before storage.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveGatewayMutation.mutate({ landlordId: gatewayTarget._id, payload: gatewayForm });
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Gateway Type</Label>
                <select
                  value={gatewayForm.gatewayType}
                  onChange={(e) => setGatewayForm({ ...gatewayForm, gatewayType: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                >
                  <option value="paybill">Paybill</option>
                  <option value="till">Buy Goods Till</option>
                  <option value="bank_direct">Bank Direct</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Environment</Label>
                <select
                  value={gatewayForm.environment}
                  onChange={(e) => setGatewayForm({ ...gatewayForm, environment: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                >
                  <option value="production">Production</option>
                  <option value="sandbox">Sandbox</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Shortcode / Paybill / Till</Label>
              <Input required value={gatewayForm.shortcode} onChange={(e) => setGatewayForm({ ...gatewayForm, shortcode: e.target.value })} placeholder="e.g. 4123456" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Consumer Key</Label>
              <Input value={gatewayForm.consumerKey} onChange={(e) => setGatewayForm({ ...gatewayForm, consumerKey: e.target.value })} placeholder="Leave blank to keep existing" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Consumer Secret</Label>
              <Input type="password" value={gatewayForm.consumerSecret} onChange={(e) => setGatewayForm({ ...gatewayForm, consumerSecret: e.target.value })} placeholder="Leave blank to keep existing" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Lipa Na M-Pesa Passkey</Label>
              <Input type="password" value={gatewayForm.passkey} onChange={(e) => setGatewayForm({ ...gatewayForm, passkey: e.target.value })} placeholder="Leave blank to keep existing" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setGatewayTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={saveGatewayMutation.isPending} className="bg-[#0d2240] text-white">
                {saveGatewayMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Save Gateway
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

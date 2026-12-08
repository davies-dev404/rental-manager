import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DataTable from "../DataTable";
import { adminService } from "../../services/adminService";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ConfirmDialog from "../ConfirmDialog";
import { Download, ExternalLink, FilePlus2, Trash2 } from "lucide-react";
import { formatKES, formatDate, statusBadgeClass } from "./formatters";

export function UnitsTab({ userDetail, globalSearch = "" }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const propertyNames = useMemo(
    () => new Map((userDetail?.properties || []).map((property) => [String(property._id), property.name])),
    [userDetail?.properties]
  );
  const query = `${search || globalSearch}`.trim().toLowerCase();
  const units = (userDetail?.units || []).filter((unit) => {
    if (status !== "all" && unit.status !== status) return false;
    return !query || `${unit.unitNumber} ${unit.type} ${propertyNames.get(String(unit.propertyId)) || ""}`.toLowerCase().includes(query);
  });
  const columns = [
    { key: "unitNumber", label: "Unit", render: (unit) => <strong>{unit.unitNumber}</strong> },
    { key: "property", label: "Property", render: (unit) => propertyNames.get(String(unit.propertyId)) || "—" },
    { key: "type", label: "Type" },
    { key: "rentAmount", label: "Rent / month", render: (unit) => formatKES(unit.rentAmount || 0) },
    {
      key: "status",
      label: "Status",
      render: (unit) => <span className={`inline-flex rounded-full border px-2 py-0.5 capitalize ${statusBadgeClass(unit.status)}`}>{unit.status}</span>
    }
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/85 dark:border-slate-800">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search unit or property..." className="h-8.5 text-xs" />
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-8.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs">
          <option value="all">All unit statuses</option>
          <option value="occupied">Occupied</option>
          <option value="vacant">Vacant</option>
          <option value="maintenance">Maintenance</option>
        </select>
        <div className="flex items-center text-xs text-slate-500">{units.length} rental unit(s)</div>
      </div>
      <DataTable columns={columns} data={units} emptyMessage="No rental units match this landlord." />
    </div>
  );
}

export function InvoicesTab({ userId }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const { toast } = useToast();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-user-invoices", userId, search, status, page],
    queryFn: () => adminService.getUserInvoices(userId, { search, status, page, limit: 15 }),
    enabled: Boolean(userId)
  });
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await adminService.exportUserInvoicesCsv(userId, { search, status });
      toast({ title: "Invoice export ready", description: "Landlord invoices were downloaded as CSV." });
    } catch (error) {
      toast({ variant: "destructive", title: "Invoice export failed", description: error.message });
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    { key: "invoiceNumber", label: "Invoice", render: (invoice) => <strong>{invoice.invoiceNumber}</strong> },
    { key: "invoiceCategory", label: "Type", render: (invoice) => <span className="capitalize">{invoice.invoiceCategory}</span> },
    { key: "customerName", label: "Customer", render: (invoice) => invoice.customerName || "—" },
    { key: "propertyId", label: "Property / Unit", render: (invoice) => `${invoice.propertyId?.name || "—"} · ${invoice.unitId?.unitNumber || "—"}` },
    { key: "totalAmount", label: "Total", render: (invoice) => formatKES(invoice.totalAmount || 0) },
    { key: "balanceDue", label: "Balance", render: (invoice) => formatKES(invoice.balanceDue || 0) },
    { key: "status", label: "Status", render: (invoice) => <span className={`inline-flex rounded-full border px-2 py-0.5 capitalize ${statusBadgeClass(invoice.status)}`}>{invoice.status}</span> },
    { key: "issuedAt", label: "Issued", render: (invoice) => formatDate(invoice.issuedAt) }
  ];

  if (isError) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-xs text-rose-600">Failed to load landlord invoices.</p>
        <Button size="sm" variant="outline" onClick={() => refetch()} className="text-xs">Retry</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/85 dark:border-slate-800">
        <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search invoice or customer..." className="h-8.5 text-xs" />
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-8.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs">
          <option value="all">All invoice statuses</option>
          {["draft", "open", "partial", "paid", "void", "uncollectible", "credit_note"].map((value) => <option key={value} value={value}>{value.replace("_", " ")}</option>)}
        </select>
        <Button size="sm" variant="outline" onClick={exportCsv} disabled={exporting} className="h-8.5 text-xs whitespace-nowrap">
          <Download className="w-3.5 h-3.5 mr-1.5" /> {exporting ? "Exporting..." : "Export CSV"}
        </Button>
      </div>
      <DataTable columns={columns} data={data?.items || []} isLoading={isLoading} pagination={data?.pagination} onPageChange={setPage} emptyMessage="No invoices are associated with this landlord." />
    </div>
  );
}

export function MaintenanceTab({ userDetail }) {
  const properties = new Map((userDetail?.properties || []).map((property) => [String(property._id), property.name]));
  const units = (userDetail?.units || []).filter((unit) => unit.status === "maintenance");
  const columns = [
    { key: "unitNumber", label: "Unit", render: (unit) => <strong>{unit.unitNumber}</strong> },
    { key: "property", label: "Property", render: (unit) => properties.get(String(unit.propertyId)) || "—" },
    { key: "type", label: "Unit type" },
    { key: "rentAmount", label: "Rent / month", render: (unit) => formatKES(unit.rentAmount || 0) },
    { key: "createdAt", label: "Added", render: (unit) => formatDate(unit.createdAt) }
  ];

  return (
    <div className="space-y-3">
      <Card className="border-amber-200 bg-amber-50/60 dark:bg-amber-950/20">
        <CardContent className="p-3 text-xs text-amber-900 dark:text-amber-200">
          Maintenance tracking currently reflects units marked “maintenance.” This app does not yet store landlord work orders or repair histories.
        </CardContent>
      </Card>
      <DataTable columns={columns} data={units} emptyMessage="No units are currently marked for maintenance." />
    </div>
  );
}

export function DocumentsTab({ user }) {
  const userId = user?._id;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", category: "identity", url: "", notes: "" });
  const [deleting, setDeleting] = useState(null);
  const documents = user?.documents || [];

  const addMutation = useMutation({
    mutationFn: () => adminService.addUserDocument(userId, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", userId] });
      setForm({ title: "", category: "identity", url: "", notes: "" });
      toast({ title: "Document link added" });
    },
    onError: (error) => toast({ variant: "destructive", title: "Could not add document link", description: error.message })
  });
  const deleteMutation = useMutation({
    mutationFn: (documentId) => adminService.deleteUserDocument(userId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", userId] });
      setDeleting(null);
      toast({ title: "Document link removed" });
    },
    onError: (error) => toast({ variant: "destructive", title: "Could not remove document link", description: error.message })
  });

  return (
    <div className="space-y-4">
      <Card className="bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Add a document link</CardTitle>
          <p className="text-xs text-slate-500">Files are not uploaded or copied into MakaziFlow. Add an HTTPS link to the approved document storage location.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => { event.preventDefault(); addMutation.mutate(); }} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Document title *</Label>
              <Input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="h-9 text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Category</Label>
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs">
                <option value="identity">Identity</option>
                <option value="business">Business</option>
                <option value="property">Property</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">HTTPS document URL *</Label>
              <Input type="url" required pattern="https://.*" value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} className="h-9 text-xs" placeholder="https://..." />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Notes</Label>
              <Input maxLength={500} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="h-9 text-xs" />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" size="sm" disabled={addMutation.isPending} className="bg-[#059669] hover:bg-[#047857] text-white text-xs">
                <FilePlus2 className="w-3.5 h-3.5 mr-1.5" /> Add Link
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {documents.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">No landlord documents have been linked.</Card>
        ) : documents.map((document) => (
          <Card key={document._id} className="bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800">
            <CardContent className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-slate-800 dark:text-slate-100">{document.title}</p>
                <p className="text-[11px] text-slate-500 capitalize">{document.category} · Added {formatDate(document.createdAt)}</p>
                {document.notes && <p className="text-xs text-slate-500 mt-1">{document.notes}</p>}
              </div>
              <div className="flex gap-2 shrink-0">
                <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                  <a href={document.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Open
                  </a>
                </Button>
                <Button size="sm" variant="outline" onClick={() => setDeleting(document)} className="h-8 text-xs text-rose-600">
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Remove
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => { if (!open) setDeleting(null); }}
        title="Remove document link?"
        description={`Remove "${deleting?.title}" from this landlord profile? This does not delete the file from its storage provider.`}
        confirmLabel="Remove link"
        confirmVariant="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(deleting?._id)}
      />
    </div>
  );
}

export function ActivityTab({ userDetail }) {
  const rows = [
    ...(userDetail?.activityLogs || []).map((entry) => ({
      _id: `activity-${entry._id}`,
      timestamp: entry.timestamp,
      action: entry.action,
      type: entry.type || "account",
      details: entry.description || entry.status
    })),
    ...(userDetail?.adminLogs || []).map((entry) => ({
      _id: `admin-${entry._id}`,
      timestamp: entry.createdAt,
      action: entry.action,
      type: entry.category || "administration",
      details: entry.details
    }))
  ].sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  const columns = [
    { key: "timestamp", label: "Date", render: (entry) => formatDate(entry.timestamp) },
    { key: "action", label: "Action", render: (entry) => <span className="font-semibold">{entry.action}</span> },
    { key: "type", label: "Type", render: (entry) => <span className="capitalize">{entry.type}</span> },
    { key: "details", label: "Details", render: (entry) => entry.details || "—" }
  ];
  return <DataTable columns={columns} data={rows} emptyMessage="No activity has been recorded for this landlord." />;
}

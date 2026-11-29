import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import StatCard from "../components/StatCard";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import {
  Briefcase,
  Plus,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  Star,
  Globe,
  Eye,
  EyeOff,
  CheckCircle2,
  Rocket,
  Clock,
  X,
  Copy
} from "lucide-react";

const EMPTY_PROJECT = {
  title: "",
  slug: "",
  tagline: "",
  summary: "",
  description: "",
  clientName: "AfriNexTech",
  category: "SaaS Platform",
  status: "live",
  isPublished: true,
  featured: false,
  sortOrder: 0,
  liveUrl: "",
  repoUrl: "",
  coverImage: "",
  techStack: "",
  metricsHighlight: ""
};

const PROJECT_CATEGORIES = [
  "SaaS Platform",
  "Fintech & Payments",
  "Enterprise Web",
  "Mobile App",
  "AI & Automation",
  "Custom Software"
];

export default function AdminProjects() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-projects", search, statusFilter, categoryFilter],
    queryFn: () => adminService.getProjects({ search, status: statusFilter, category: categoryFilter, limit: 50 })
  });

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) => (id ? adminService.updateProject(id, payload) : adminService.createProject(payload)),
    onSuccess: (res) => {
      toast({
        title: editingId ? "Project Updated" : "Project Added",
        description: `"${res.project?.title}" saved cleanly.`
      });
      queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_PROJECT);
    },
    onError: (err) => toast({ variant: "destructive", title: "Save Failed", description: err.message })
  });

  const quickPatchMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.updateProject(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      toast({ title: "Project Updated" });
    },
    onError: (err) => toast({ variant: "destructive", title: "Update Failed", description: err.message })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminService.deleteProject(id),
    onSuccess: () => {
      toast({ title: "Project Deleted", description: "Removed permanently from AfriNexTech Projects." });
      queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast({ variant: "destructive", title: "Delete Failed", description: err.message })
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PROJECT);
    setFormOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      title: p.title || "",
      slug: p.slug || "",
      tagline: p.tagline || "",
      summary: p.summary || "",
      description: p.description || "",
      clientName: p.clientName || "AfriNexTech",
      category: p.category || "SaaS Platform",
      status: p.status || "live",
      isPublished: Boolean(p.isPublished),
      featured: Boolean(p.featured),
      sortOrder: Number(p.sortOrder || 0),
      liveUrl: p.liveUrl || "",
      repoUrl: p.repoUrl || "",
      coverImage: p.coverImage || "",
      techStack: Array.isArray(p.techStack) ? p.techStack.join(", ") : "",
      metricsHighlight: p.metricsHighlight || ""
    });
    setFormOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast({ variant: "destructive", title: "Required Fields", description: "Project title and description are required." });
      return;
    }
    saveMutation.mutate({ id: editingId, payload: form });
  };

  const copyApiEndpoint = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("GET /api/public/projects");
      toast({ title: "Copied Endpoint", description: "GET /api/public/projects copied to clipboard." });
    }
  };

  const summary = data?.summary || {};
  const projects = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0d2240] dark:text-white">AfriNexTech Projects &amp; Portfolio Manager</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, edit, publish, reorder, and delete portfolio projects displayed on afrinextech.co.ke.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={copyApiEndpoint} className="text-xs rounded-xl cursor-pointer">
            <Copy className="w-3.5 h-3.5 mr-1.5" /> Public API
          </Button>
          <Button
            size="sm"
            onClick={openCreate}
            className="bg-[#00a99d] hover:bg-[#008f85] text-white text-xs rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Project
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Total Projects" value={summary.total || 0} icon={Briefcase} accent="navy" />
        <StatCard title="Live in Production" value={summary.live || 0} icon={Rocket} accent="teal" />
        <StatCard title="In Development" value={summary.inDevelopment || 0} icon={Clock} accent="amber" />
        <StatCard title="Visible on Website" value={summary.publishedOnSite || 0} icon={CheckCircle2} accent="teal" />
      </div>

      {/* Inline Create / Edit Project Form */}
      {formOpen && (
        <Card className="bg-white dark:bg-slate-900 border-[#00a99d]/40 shadow-md rounded-2xl">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-[#0d2240] dark:text-white">
                {editingId ? "Edit Portfolio Project" : "Add New Portfolio Project"}
              </CardTitle>
              <CardDescription className="text-xs">
                Published projects sync immediately to GET /api/public/projects.
              </CardDescription>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setFormOpen(false)} className="h-8 w-8 p-0 rounded-xl cursor-pointer">
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label className="text-[11px] font-semibold">Project Title *</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. MakaziFlow SaaS"
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px] font-semibold">Tagline</Label>
                  <Input
                    value={form.tagline}
                    onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
                    placeholder="Smart Rental & M-Pesa Management Platform"
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px] font-semibold">Client / Owner</Label>
                  <Input
                    value={form.clientName}
                    onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <Label className="text-[11px] font-semibold">Category</Label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1 w-full h-9 rounded-md border px-2.5 text-xs bg-white dark:bg-slate-800"
                  >
                    {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-[11px] font-semibold">Build Status</Label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="mt-1 w-full h-9 rounded-md border px-2.5 text-xs bg-white dark:bg-slate-800"
                  >
                    <option value="live">Live in Production</option>
                    <option value="in_development">In Development</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div>
                  <Label className="text-[11px] font-semibold">Impact / Metrics Highlight</Label>
                  <Input
                    value={form.metricsHighlight}
                    onChange={(e) => setForm((f) => ({ ...f, metricsHighlight: e.target.value }))}
                    placeholder="e.g. 99.9% Uptime · M-Pesa + eTIMS"
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px] font-semibold">Display Sort Order</Label>
                  <Input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value || 0) }))}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label className="text-[11px] font-semibold">Live URL</Label>
                  <Input
                    value={form.liveUrl}
                    onChange={(e) => setForm((f) => ({ ...f, liveUrl: e.target.value }))}
                    placeholder="https://makaziflow.afrinextech.co.ke"
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px] font-semibold">Cover Image URL</Label>
                  <Input
                    value={form.coverImage}
                    onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                    placeholder="https://..."
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px] font-semibold">Tech Stack (comma separated)</Label>
                  <Input
                    value={form.techStack}
                    onChange={(e) => setForm((f) => ({ ...f, techStack: e.target.value }))}
                    placeholder="React, Node.js, MongoDB, Redis"
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              </div>

              <div>
                <Label className="text-[11px] font-semibold">Project Description *</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe the problem solved, architecture highlights, and business outcomes..."
                  rows={5}
                  className="mt-1 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
                    className="accent-[#00a99d]"
                  />
                  Visible on afrinextech.co.ke
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                    className="accent-[#00a99d]"
                  />
                  Featured Project
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="h-9 text-xs rounded-xl cursor-pointer">
                  Cancel
                </Button>
                <Button type="submit" disabled={saveMutation.isPending} className="bg-[#00a99d] hover:bg-[#008f85] text-white h-9 text-xs rounded-xl cursor-pointer">
                  {editingId ? "Update Project" : "Save Project"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects, clients, tech stack..."
            className="pl-8 h-8.5 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800"
        >
          <option value="all">All Build Statuses</option>
          <option value="live">Live</option>
          <option value="in_development">In Development</option>
          <option value="upcoming">Upcoming</option>
          <option value="archived">Archived</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800"
        >
          <option value="all">All Categories</option>
          {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <Card className="bg-slate-50/70 dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 rounded-2xl">
        <CardContent className="p-3 flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <Globe className="w-3.5 h-3.5 text-[#00a99d] shrink-0" />
          <span>
            <strong>afrinextech.co.ke Sync:</strong> Fetch live portfolio projects via <code className="font-mono text-[#0d2240] dark:text-[#00d4c8]">GET /api/public/projects</code>.
          </span>
        </CardContent>
      </Card>

      {/* Projects Bento Grid */}
      {isLoading ? (
        <p className="text-xs text-slate-500 text-center py-10">Loading portfolio projects...</p>
      ) : projects.length === 0 ? (
        <Card className="p-10 text-center text-xs text-slate-400 rounded-2xl">
          No portfolio projects added yet. Click &ldquo;Add Project&rdquo; to showcase your work.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <Card key={p._id} className="bg-white/95 dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col justify-between overflow-hidden">
              {p.coverImage && (
                <div className="h-36 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover" />
                </div>
              )}
              <CardContent className="p-4 space-y-3 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {p.featured && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />}
                      <h3 className="font-bold text-sm text-[#0d2240] dark:text-white truncate">{p.title}</h3>
                    </div>
                    {p.tagline && <p className="text-[11px] text-[#00a99d] font-medium truncate">{p.tagline}</p>}
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[9.5px] uppercase shrink-0 ${
                      p.status === "live"
                        ? "bg-[#00a99d]/15 text-[#00a99d] border-[#00a99d]/30"
                        : p.status === "in_development"
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {String(p.status || "live").replace(/_/g, " ")}
                  </Badge>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">{p.summary || p.description}</p>

                {p.metricsHighlight && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#0d2240]/5 dark:bg-slate-800 text-[11px] font-semibold text-[#0d2240] dark:text-[#00d4c8]">
                    {p.metricsHighlight}
                  </div>
                )}

                {(p.techStack || []).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {p.techStack.slice(0, 6).map((tech) => (
                      <Badge key={tech} variant="outline" className="text-[10px] font-normal">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>

              <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={quickPatchMutation.isPending}
                    onClick={() => quickPatchMutation.mutate({ id: p._id, payload: { isPublished: !p.isPublished } })}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                      p.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"
                    }`}
                    title={p.isPublished ? "Visible on website" : "Hidden from website"}
                  >
                    {p.isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    {p.isPublished ? "Visible" : "Hidden"}
                  </button>
                  {p.liveUrl && (
                    <a
                      href={p.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#0d2240] hover:bg-slate-200/60"
                      title="Open Live URL"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button size="sm" variant="outline" onClick={() => openEdit(p)} className="h-7 px-2 text-[10.5px] cursor-pointer">
                    <Pencil className="w-3 h-3 mr-1" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(p)}
                    className="h-7 px-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Portfolio Project"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Project"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
      />
    </div>
  );
}

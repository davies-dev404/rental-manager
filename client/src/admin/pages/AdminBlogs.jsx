import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import StatCard from "../components/StatCard";
import DataTable from "../components/DataTable";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Send,
  FileEdit,
  Globe,
  Star,
  X,
  CheckCircle2,
  Copy
} from "lucide-react";

const EMPTY_FORM = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  coverImage: "",
  category: "PropTech",
  tags: "",
  platform: "afrinextech",
  authorName: "AfriNexTech Editorial",
  status: "published",
  featured: false,
  seoTitle: "",
  seoDescription: ""
};

const CATEGORIES = ["PropTech", "Engineering", "Real Estate", "Company News", "Product Updates", "Guides", "Fintech"];

export default function AdminBlogs() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-blogs", search, statusFilter, platformFilter, page],
    queryFn: () => adminService.getBlogs({ search, status: statusFilter, platform: platformFilter, page, limit: 15 })
  });

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) => (id ? adminService.updateBlog(id, payload) : adminService.createBlog(payload)),
    onSuccess: (res) => {
      toast({
        title: editingId ? "Article Updated" : "Article Saved",
        description: `"${res.post?.title}" is now ${res.post?.status}.`
      });
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
      setEditorOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    },
    onError: (err) => toast({ variant: "destructive", title: "Save Failed", description: err.message })
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.updateBlog(id, { status }),
    onSuccess: (res) => {
      toast({ title: "Status Updated", description: `Post marked as ${res.post?.status}.` });
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Update Failed", description: err.message })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminService.deleteBlog(id),
    onSuccess: () => {
      toast({ title: "Blog Post Deleted", description: "Removed permanently from AfriNexTech CMS." });
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast({ variant: "destructive", title: "Delete Failed", description: err.message })
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPreviewMode(false);
    setEditorOpen(true);
  };

  const openEdit = (post) => {
    setEditingId(post._id);
    setForm({
      title: post.title || "",
      slug: post.slug || "",
      excerpt: post.excerpt || "",
      content: post.content || "",
      coverImage: post.coverImage || "",
      category: post.category || "PropTech",
      tags: Array.isArray(post.tags) ? post.tags.join(", ") : "",
      platform: post.platform || "afrinextech",
      authorName: post.authorName || "AfriNexTech Editorial",
      status: post.status || "draft",
      featured: Boolean(post.featured),
      seoTitle: post.seoTitle || "",
      seoDescription: post.seoDescription || ""
    });
    setPreviewMode(false);
    setEditorOpen(true);
  };

  const handleSubmit = (submitStatus) => {
    if (!form.title.trim() || !form.content.trim()) {
      toast({ variant: "destructive", title: "Missing Required Fields", description: "Title and article content are required." });
      return;
    }
    saveMutation.mutate({
      id: editingId,
      payload: {
        ...form,
        status: submitStatus || form.status
      }
    });
  };

  const copyApiEndpoint = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("GET /api/public/blogs");
      toast({ title: "Copied Endpoint", description: "GET /api/public/blogs copied to clipboard." });
    }
  };

  const summary = data?.summary || {};

  const columns = [
    {
      key: "title",
      label: "Article",
      render: (p) => (
        <div className="max-w-md">
          <div className="flex items-center gap-1.5">
            {p.featured && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />}
            <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{p.title}</p>
          </div>
          <p className="text-[11px] font-mono text-slate-400 truncate">/{p.slug}</p>
          {p.excerpt && <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{p.excerpt}</p>}
        </div>
      )
    },
    {
      key: "category",
      label: "Category & Audience",
      render: (p) => (
        <div className="space-y-1">
          <Badge variant="outline" className="text-[10px]">{p.category}</Badge>
          <p className="text-[10.5px] text-slate-500 capitalize">{p.platform === "all" ? "All Sites" : p.platform}</p>
        </div>
      )
    },
    {
      key: "status",
      label: "Status",
      render: (p) => (
        <Badge
          variant="outline"
          className={`text-[10px] uppercase ${
            p.status === "published"
              ? "bg-[#00a99d]/15 text-[#00a99d] border-[#00a99d]/30"
              : p.status === "draft"
              ? "bg-amber-100 text-amber-800 border-amber-200"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {p.status}
        </Badge>
      )
    },
    {
      key: "views",
      label: "Read & Views",
      render: (p) => (
        <div className="text-[11px] text-slate-600 dark:text-slate-300">
          <p className="font-semibold">{p.viewsCount || 0} views</p>
          <p className="text-slate-400">{p.readTimeMinutes || 1} min read</p>
        </div>
      )
    },
    {
      key: "updatedAt",
      label: "Published / Updated",
      render: (p) => (
        <span className="text-slate-500 text-[11px]">
          {p.publishedAt
            ? new Date(p.publishedAt).toLocaleDateString("en-KE")
            : p.updatedAt
            ? new Date(p.updatedAt).toLocaleDateString("en-KE")
            : "—"}
        </span>
      )
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (p) => (
        <div className="flex items-center justify-end gap-1">
          {p.status !== "published" ? (
            <Button
              size="sm"
              variant="outline"
              disabled={togglePublishMutation.isPending}
              onClick={() => togglePublishMutation.mutate({ id: p._id, status: "published" })}
              className="h-7 px-2 text-[10.5px] text-[#00a99d] cursor-pointer"
            >
              Publish
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              disabled={togglePublishMutation.isPending}
              onClick={() => togglePublishMutation.mutate({ id: p._id, status: "draft" })}
              className="h-7 px-2 text-[10.5px] cursor-pointer"
            >
              Unpublish
            </Button>
          )}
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
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0d2240] dark:text-white">AfriNexTech Blogs &amp; Editorial Studio</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Write, preview, publish, and manage articles served directly to afrinextech.co.ke &amp; MakaziFlow.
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
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Write New Blog
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Published Posts" value={summary.published || 0} icon={CheckCircle2} accent="teal" />
        <StatCard title="Drafts" value={summary.draft || 0} icon={FileEdit} accent="amber" />
        <StatCard title="Total Posts" value={summary.total || 0} icon={BookOpen} accent="navy" />
        <StatCard title="Total Article Views" value={summary.totalViews || 0} icon={Eye} accent="teal" />
      </div>

      {/* Inline Write / Edit Studio */}
      {editorOpen && (
        <Card className="bg-white dark:bg-slate-900 border-[#00a99d]/40 shadow-md rounded-2xl overflow-hidden">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-[#0d2240] dark:text-white">
                {editingId ? "Edit Blog Article" : "Write New Blog Post"}
              </CardTitle>
              <CardDescription className="text-xs">
                Supports Markdown headings, bold/italic, lists, and cover image URLs.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPreviewMode((v) => !v)}
                className="h-8 text-xs rounded-xl cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 mr-1.5" /> {previewMode ? "Edit Mode" : "Live Preview"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => { setEditorOpen(false); setEditingId(null); }}
                className="h-8 w-8 p-0 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4 text-xs">
            {previewMode ? (
              <div className="max-w-3xl mx-auto space-y-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                {form.coverImage && (
                  <img src={form.coverImage} alt={form.title} className="w-full max-h-64 object-cover rounded-xl" />
                )}
                <div className="flex items-center gap-2">
                  <Badge className="bg-[#00a99d] text-white text-[10px]">{form.category}</Badge>
                  <span className="text-slate-400">By {form.authorName || "AfriNexTech Editorial"}</span>
                </div>
                <h2 className="text-xl font-extrabold text-[#0d2240] dark:text-white">{form.title || "Untitled Article"}</h2>
                {form.excerpt && <p className="text-sm text-slate-600 dark:text-slate-300 italic">{form.excerpt}</p>}
                <div className="whitespace-pre-wrap leading-relaxed text-sm text-slate-800 dark:text-slate-200 border-t border-slate-200 dark:border-slate-700 pt-4">
                  {form.content || "Start writing your article content..."}
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <Label className="text-[11px] font-semibold">Article Title *</Label>
                    <Input
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="e.g. Automating Rent Collection & KRA eTIMS in Kenya"
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-semibold">Custom URL Slug (optional)</Label>
                    <Input
                      value={form.slug}
                      onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                      placeholder="auto-generated-from-title"
                      className="mt-1 h-9 text-xs font-mono"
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
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label className="text-[11px] font-semibold">Publish Target</Label>
                    <select
                      value={form.platform}
                      onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))}
                      className="mt-1 w-full h-9 rounded-md border px-2.5 text-xs bg-white dark:bg-slate-800"
                    >
                      <option value="afrinextech">AfriNexTech Website</option>
                      <option value="makaziflow">MakaziFlow Blog</option>
                      <option value="all">Both Websites</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-[11px] font-semibold">Author Name</Label>
                    <Input
                      value={form.authorName}
                      onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-semibold">Tags (comma separated)</Label>
                    <Input
                      value={form.tags}
                      onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                      placeholder="mpesa, etims, kenya, saas"
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <Label className="text-[11px] font-semibold">Cover Image URL (optional)</Label>
                    <Input
                      value={form.coverImage}
                      onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                      placeholder="https://..."
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-semibold">Short Excerpt / Summary</Label>
                    <Input
                      value={form.excerpt}
                      onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
                      placeholder="Brief 1-2 sentence hook for blog cards..."
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-[11px] font-semibold">Article Content *</Label>
                  <Textarea
                    value={form.content}
                    onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                    placeholder="Write your full article content here..."
                    rows={10}
                    className="mt-1 text-xs leading-relaxed"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                    className="accent-[#00a99d]"
                  />
                  Pin as Featured Blog Article on afrinextech.co.ke
                </label>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saveMutation.isPending}
                    onClick={() => handleSubmit("draft")}
                    className="h-9 text-xs rounded-xl cursor-pointer"
                  >
                    Save as Draft
                  </Button>
                  <Button
                    type="button"
                    disabled={saveMutation.isPending}
                    onClick={() => handleSubmit("published")}
                    className="bg-[#00a99d] hover:bg-[#008f85] text-white h-9 text-xs rounded-xl cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 mr-1.5" />
                    {editingId ? "Save & Publish" : "Publish Post Live"}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Filters & Public API Info */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search blog title, slug, tag..."
            className="pl-8 h-8.5 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select
          value={platformFilter}
          onChange={(e) => { setPlatformFilter(e.target.value); setPage(1); }}
          className="h-8.5 rounded-md border px-2 text-xs bg-white dark:bg-slate-800"
        >
          <option value="all">All Target Sites</option>
          <option value="afrinextech">AfriNexTech</option>
          <option value="makaziflow">MakaziFlow</option>
        </select>
      </div>

      <Card className="bg-slate-50/70 dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 rounded-2xl">
        <CardContent className="p-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-[#00a99d]" />
            <span>
              <strong>afrinextech.co.ke Sync:</strong> Fetch published articles via <code className="font-mono text-[#0d2240] dark:text-[#00d4c8]">GET /api/public/blogs</code> and single posts via <code className="font-mono">GET /api/public/blogs/:slug</code>.
            </span>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        pagination={data?.pagination}
        onPageChange={setPage}
        emptyMessage="No blog posts yet. Click 'Write New Blog' to publish your first article."
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Blog Article"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete Permanently"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
      />
    </div>
  );
}

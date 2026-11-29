const crypto = require('crypto');
const BlogPost = require('../../models/BlogPost');
const PortfolioProject = require('../../models/PortfolioProject');
const { escapeRegExp } = require('../../middleware/securityMiddleware');
const { logAdminAction } = require('../../utils/auditLogger');

function slugify(value = '') {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `item-${Date.now()}`;
}

async function ensureUniqueSlug(Model, rawTitleOrSlug, excludeId = null) {
  const base = slugify(rawTitleOrSlug);
  let candidate = base;
  const conflict = await Model.findOne({
    slug: candidate,
    ...(excludeId ? { _id: { $ne: excludeId } } : {})
  }).select('_id').lean();
  if (conflict) {
    candidate = `${base}-${crypto.randomBytes(2).toString('hex')}`;
  }
  return candidate;
}

function estimateReadMinutes(text = '') {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function normalizeStringList(val) {
  if (Array.isArray(val)) {
    return val.map((v) => String(v || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val.split(',').map((v) => v.trim()).filter(Boolean);
  }
  return [];
}

// ─── BLOGS ADMIN CRUD ──────────────────────────────────────────────────────────

exports.listBlogs = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const skip = (page - 1) * limit;
    const { search = '', status = 'all', category = 'all', platform = 'all' } = req.query;

    const filter = {};
    if (status && status !== 'all') filter.status = String(status);
    if (category && category !== 'all') filter.category = String(category);
    if (platform && platform !== 'all') filter.platform = String(platform);
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegExp(String(search).trim()), 'i');
      filter.$or = [{ title: rx }, { excerpt: rx }, { category: rx }, { slug: rx }, { tags: rx }];
    }

    const [total, items, statusAgg, viewsAgg] = await Promise.all([
      BlogPost.countDocuments(filter),
      BlogPost.find(filter).sort({ featured: -1, updatedAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      BlogPost.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      BlogPost.aggregate([{ $group: { _id: null, totalViews: { $sum: '$viewsCount' } } }])
    ]);

    const statusCounts = {};
    statusAgg.forEach((s) => { statusCounts[s._id] = s.count; });

    res.json({
      items,
      summary: {
        total: (statusCounts.published || 0) + (statusCounts.draft || 0) + (statusCounts.archived || 0),
        published: statusCounts.published || 0,
        draft: statusCounts.draft || 0,
        archived: statusCounts.archived || 0,
        totalViews: viewsAgg[0]?.totalViews || 0
      },
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load blog posts' });
  }
};

exports.createBlog = async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    if (!title || !content) {
      return res.status(400).json({ message: 'Blog title and content are required.' });
    }

    const status = ['draft', 'published', 'archived'].includes(String(body.status)) ? String(body.status) : 'draft';
    const slug = await ensureUniqueSlug(BlogPost, body.slug || title);
    const cleanExcerpt = String(body.excerpt || '').trim() || content.replace(/[#*_`>\-\n]+/g, ' ').trim().slice(0, 220);

    const post = await BlogPost.create({
      title,
      slug,
      excerpt: cleanExcerpt,
      content,
      coverImage: String(body.coverImage || '').trim(),
      category: String(body.category || 'Technology').trim(),
      tags: normalizeStringList(body.tags),
      platform: ['afrinextech', 'makaziflow', 'all'].includes(String(body.platform)) ? String(body.platform) : 'afrinextech',
      authorName: String(body.authorName || req.user?.name || 'AfriNexTech Editorial').trim(),
      authorId: req.user?._id,
      status,
      featured: Boolean(body.featured),
      readTimeMinutes: estimateReadMinutes(content),
      seoTitle: String(body.seoTitle || '').trim(),
      seoDescription: String(body.seoDescription || '').trim(),
      publishedAt: status === 'published' ? (body.publishedAt ? new Date(body.publishedAt) : new Date()) : null
    });

    await logAdminAction({
      req,
      action: status === 'published' ? 'BLOG_PUBLISHED' : 'BLOG_CREATED',
      category: 'content',
      targetType: 'BlogPost',
      targetId: String(post._id),
      details: `${status === 'published' ? 'Published' : 'Created draft'} blog post "${post.title}" (/${post.slug})`,
      newState: { status: post.status, slug: post.slug, platform: post.platform }
    });

    res.status(201).json({ success: true, post });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to create blog post' });
  }
};

exports.updateBlog = async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Blog post not found' });

    const prevStatus = post.status;
    const body = req.body || {};

    if (body.title !== undefined && String(body.title).trim()) {
      post.title = String(body.title).trim();
    }
    if (body.slug !== undefined && String(body.slug).trim()) {
      post.slug = await ensureUniqueSlug(BlogPost, body.slug, post._id);
    }
    if (body.content !== undefined) {
      post.content = String(body.content || '').trim();
      post.readTimeMinutes = estimateReadMinutes(post.content);
    }
    if (body.excerpt !== undefined) post.excerpt = String(body.excerpt || '').trim();
    if (body.coverImage !== undefined) post.coverImage = String(body.coverImage || '').trim();
    if (body.category !== undefined && String(body.category).trim()) post.category = String(body.category).trim();
    if (body.tags !== undefined) post.tags = normalizeStringList(body.tags);
    if (body.platform && ['afrinextech', 'makaziflow', 'all'].includes(String(body.platform))) {
      post.platform = String(body.platform);
    }
    if (body.authorName !== undefined && String(body.authorName).trim()) post.authorName = String(body.authorName).trim();
    if (body.featured !== undefined) post.featured = Boolean(body.featured);
    if (body.seoTitle !== undefined) post.seoTitle = String(body.seoTitle || '').trim();
    if (body.seoDescription !== undefined) post.seoDescription = String(body.seoDescription || '').trim();
    if (body.status && ['draft', 'published', 'archived'].includes(String(body.status))) {
      post.status = String(body.status);
      if (post.status === 'published' && !post.publishedAt) {
        post.publishedAt = new Date();
      }
    }

    post.updatedAt = new Date();
    await post.save();

    await logAdminAction({
      req,
      action: 'BLOG_UPDATED',
      category: 'content',
      targetType: 'BlogPost',
      targetId: String(post._id),
      details: `Updated blog post "${post.title}" (status=${post.status})`,
      previousState: { status: prevStatus },
      newState: { status: post.status, slug: post.slug }
    });

    res.json({ success: true, post });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update blog post' });
  }
};

exports.deleteBlog = async (req, res) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: 'Blog post not found' });

    await logAdminAction({
      req,
      action: 'BLOG_DELETED',
      category: 'content',
      targetType: 'BlogPost',
      targetId: String(req.params.id),
      details: `Deleted blog post "${post.title}" (/${post.slug})`,
      previousState: { title: post.title, slug: post.slug }
    });

    res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete blog post' });
  }
};

// ─── PORTFOLIO PROJECTS ADMIN CRUD ─────────────────────────────────────────────

exports.listProjects = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 24)));
    const skip = (page - 1) * limit;
    const { search = '', status = 'all', category = 'all' } = req.query;

    const filter = {};
    if (status && status !== 'all') filter.status = String(status);
    if (category && category !== 'all') filter.category = String(category);
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegExp(String(search).trim()), 'i');
      filter.$or = [{ title: rx }, { tagline: rx }, { clientName: rx }, { category: rx }, { techStack: rx }];
    }

    const [total, items, statusAgg, publishedCount] = await Promise.all([
      PortfolioProject.countDocuments(filter),
      PortfolioProject.find(filter).sort({ featured: -1, sortOrder: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      PortfolioProject.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      PortfolioProject.countDocuments({ isPublished: true })
    ]);

    const statusCounts = {};
    statusAgg.forEach((s) => { statusCounts[s._id] = s.count; });

    res.json({
      items,
      summary: {
        total: (statusCounts.live || 0) + (statusCounts.in_development || 0) + (statusCounts.upcoming || 0) + (statusCounts.archived || 0),
        live: statusCounts.live || 0,
        inDevelopment: statusCounts.in_development || 0,
        upcoming: statusCounts.upcoming || 0,
        publishedOnSite: publishedCount
      },
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load projects' });
  }
};

exports.createProject = async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const description = String(body.description || body.summary || '').trim();
    if (!title || !description) {
      return res.status(400).json({ message: 'Project title and description are required.' });
    }

    const slug = await ensureUniqueSlug(PortfolioProject, body.slug || title);
    const project = await PortfolioProject.create({
      title,
      slug,
      tagline: String(body.tagline || '').trim(),
      summary: String(body.summary || description.slice(0, 200)).trim(),
      description,
      clientName: String(body.clientName || 'AfriNexTech').trim(),
      category: String(body.category || 'SaaS Platform').trim(),
      status: ['live', 'in_development', 'upcoming', 'archived'].includes(String(body.status)) ? String(body.status) : 'live',
      isPublished: body.isPublished !== undefined ? Boolean(body.isPublished) : true,
      featured: Boolean(body.featured),
      sortOrder: Number(body.sortOrder || 0),
      liveUrl: String(body.liveUrl || '').trim(),
      repoUrl: String(body.repoUrl || '').trim(),
      coverImage: String(body.coverImage || '').trim(),
      techStack: normalizeStringList(body.techStack),
      metricsHighlight: String(body.metricsHighlight || '').trim(),
      completedAt: body.completedAt ? new Date(body.completedAt) : undefined,
      createdBy: req.user?._id
    });

    await logAdminAction({
      req,
      action: 'PROJECT_CREATED',
      category: 'content',
      targetType: 'PortfolioProject',
      targetId: String(project._id),
      details: `Created project "${project.title}" (status=${project.status}, visible=${project.isPublished})`,
      newState: { slug: project.slug, status: project.status, isPublished: project.isPublished }
    });

    res.status(201).json({ success: true, project });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to create project' });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const project = await PortfolioProject.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const body = req.body || {};
    if (body.title !== undefined && String(body.title).trim()) project.title = String(body.title).trim();
    if (body.slug !== undefined && String(body.slug).trim()) {
      project.slug = await ensureUniqueSlug(PortfolioProject, body.slug, project._id);
    }
    if (body.tagline !== undefined) project.tagline = String(body.tagline || '').trim();
    if (body.summary !== undefined) project.summary = String(body.summary || '').trim();
    if (body.description !== undefined) project.description = String(body.description || '').trim();
    if (body.clientName !== undefined) project.clientName = String(body.clientName || '').trim();
    if (body.category !== undefined && String(body.category).trim()) project.category = String(body.category).trim();
    if (body.status && ['live', 'in_development', 'upcoming', 'archived'].includes(String(body.status))) {
      project.status = String(body.status);
    }
    if (body.isPublished !== undefined) project.isPublished = Boolean(body.isPublished);
    if (body.featured !== undefined) project.featured = Boolean(body.featured);
    if (body.sortOrder !== undefined) project.sortOrder = Number(body.sortOrder || 0);
    if (body.liveUrl !== undefined) project.liveUrl = String(body.liveUrl || '').trim();
    if (body.repoUrl !== undefined) project.repoUrl = String(body.repoUrl || '').trim();
    if (body.coverImage !== undefined) project.coverImage = String(body.coverImage || '').trim();
    if (body.techStack !== undefined) project.techStack = normalizeStringList(body.techStack);
    if (body.metricsHighlight !== undefined) project.metricsHighlight = String(body.metricsHighlight || '').trim();

    project.updatedAt = new Date();
    await project.save();

    await logAdminAction({
      req,
      action: 'PROJECT_UPDATED',
      category: 'content',
      targetType: 'PortfolioProject',
      targetId: String(project._id),
      details: `Updated project "${project.title}" (status=${project.status}, visible=${project.isPublished})`,
      newState: { status: project.status, isPublished: project.isPublished, featured: project.featured }
    });

    res.json({ success: true, project });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update project' });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const project = await PortfolioProject.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    await logAdminAction({
      req,
      action: 'PROJECT_DELETED',
      category: 'content',
      targetType: 'PortfolioProject',
      targetId: String(req.params.id),
      details: `Deleted project "${project.title}" (/${project.slug})`,
      previousState: { title: project.title, slug: project.slug }
    });

    res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete project' });
  }
};

// ─── PUBLIC ENDPOINTS FOR AFRINEXTECH.CO.KE ────────────────────────────────────

exports.listPublicBlogs = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(30, Math.max(1, Number(req.query.limit || 12)));
    const skip = (page - 1) * limit;
    const { category = '', tag = '', platform = '', search = '' } = req.query;

    const filter = { status: 'published' };
    if (category && category !== 'all') filter.category = String(category);
    if (tag) filter.tags = String(tag);
    if (platform && platform !== 'all') filter.platform = { $in: [String(platform), 'all'] };
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegExp(String(search).trim()), 'i');
      filter.$or = [{ title: rx }, { excerpt: rx }, { tags: rx }];
    }

    const [total, posts] = await Promise.all([
      BlogPost.countDocuments(filter),
      BlogPost.find(filter)
        .select('-authorId -__v')
        .sort({ featured: -1, publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

    res.json({
      posts,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch published blogs' });
  }
};

exports.getPublicBlogBySlug = async (req, res) => {
  try {
    const post = await BlogPost.findOneAndUpdate(
      { slug: String(req.params.slug || '').toLowerCase(), status: 'published' },
      { $inc: { viewsCount: 1 } },
      { returnDocument: 'after' }
    )
      .select('-authorId -__v')
      .lean();
    if (!post) return res.status(404).json({ message: 'Blog article not found' });
    res.json({ post });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch blog article' });
  }
};

exports.listPublicProjects = async (req, res) => {
  try {
    const { category = '', status = '' } = req.query;
    const filter = { isPublished: true };
    if (category && category !== 'all') filter.category = String(category);
    if (status && status !== 'all') filter.status = String(status);

    const projects = await PortfolioProject.find(filter)
      .select('-createdBy -__v')
      .sort({ featured: -1, sortOrder: 1, createdAt: -1 })
      .lean();

    res.json({ projects, total: projects.length });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch projects' });
  }
};

exports.getPublicProjectBySlug = async (req, res) => {
  try {
    const project = await PortfolioProject.findOne({
      slug: String(req.params.slug || '').toLowerCase(),
      isPublished: true
    })
      .select('-createdBy -__v')
      .lean();
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json({ project });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch project' });
  }
};

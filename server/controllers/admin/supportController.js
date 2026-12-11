const crypto = require('crypto');
const SupportTicket = require('../../models/SupportTicket');
const User = require('../../models/User');
const sendEmail = require('../../utils/sendEmail');
const { escapeRegExp, isValidObjectId } = require('../../middleware/securityMiddleware');
const { logAdminAction } = require('../../utils/auditLogger');
const {
  registerAdminStream,
  registerUserStream,
  publishSupportEvent,
  sanitizeTicketForUser
} = require('../../services/supportRealtimeService');

const VALID_STATUSES = new Set(['open', 'in_progress', 'pending', 'resolved', 'closed']);
const VALID_CATEGORIES = new Set(['general', 'billing', 'payments', 'technical', 'account', 'complaint', 'bug', 'feature_request', 'demo_request', 'landing_inquiry']);
const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);

exports.listTickets = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const skip = (page - 1) * limit;
    const { search = '', status = 'all', category = 'all', priority = 'all', platform = 'all', contactChannel = 'all' } = req.query;

    const filter = {};
    if (status && status !== 'all' && VALID_STATUSES.has(String(status))) filter.status = String(status);
    if (category && category !== 'all' && VALID_CATEGORIES.has(String(category))) filter.category = String(category);
    if (priority && priority !== 'all' && VALID_PRIORITIES.has(String(priority))) filter.priority = String(priority);
    if (platform && platform !== 'all') filter.platform = String(platform).trim().toLowerCase();
    if (contactChannel && contactChannel !== 'all') filter.contactChannel = String(contactChannel).trim().toLowerCase();
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegExp(String(search).trim()), 'i');
      filter.$or = [{ ticketNumber: rx }, { subject: rx }, { name: rx }, { email: rx }, { phone: rx }, { platformLabel: rx }];
    }

    const [total, items, statusAgg, channelAgg, platformAgg, resolvedTickets, admins] = await Promise.all([
      SupportTicket.countDocuments(filter),
      SupportTicket.find(filter)
        .populate('userId', 'name email role')
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportTicket.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      SupportTicket.aggregate([{ $group: { _id: { $ifNull: ['$contactChannel', 'web_form'] }, count: { $sum: 1 } } }]),
      SupportTicket.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$platform', 'makaziflow'] },
            label: { $first: { $ifNull: ['$platformLabel', 'MakaziFlow'] } },
            total: { $sum: 1 },
            open: {
              $sum: { $cond: [{ $in: ['$status', ['open', 'in_progress', 'pending']] }, 1, 0] }
            }
          }
        },
        { $sort: { total: -1 } }
      ]),
      SupportTicket.find({ resolvedAt: { $exists: true, $ne: null } }).select('createdAt resolvedAt').limit(200).lean(),
      User.find({ $or: [{ role: { $in: ['superadmin', 'SUPER_ADMIN'] } }, { isSuperAdmin: true }] }).select('name email').lean()
    ]);

    const statusCounts = {};
    statusAgg.forEach((s) => { statusCounts[s._id] = s.count; });
    const channelCounts = {};
    channelAgg.forEach((c) => { channelCounts[c._id || 'web_form'] = c.count; });

    let avgResolutionHours = 0;
    if (resolvedTickets.length > 0) {
      const totalHrs = resolvedTickets.reduce((acc, t) => {
        const hrs = Math.max(0, (new Date(t.resolvedAt) - new Date(t.createdAt)) / (1000 * 60 * 60));
        return acc + hrs;
      }, 0);
      avgResolutionHours = Math.round((totalHrs / resolvedTickets.length) * 10) / 10;
    }

    const platformMap = new Map(
      platformAgg.map((p) => [
        p._id || 'makaziflow',
        {
          id: p._id || 'makaziflow',
          label: p.label || (p._id === 'afrinextech' ? 'AfriNexTech Website' : p._id),
          total: p.total || 0,
          open: p.open || 0
        }
      ])
    );
    if (!platformMap.has('makaziflow')) {
      platformMap.set('makaziflow', { id: 'makaziflow', label: 'MakaziFlow', total: 0, open: 0 });
    }
    if (!platformMap.has('afrinextech')) {
      platformMap.set('afrinextech', { id: 'afrinextech', label: 'AfriNexTech Website', total: 0, open: 0 });
    }
    const platforms = Array.from(platformMap.values());

    res.json({
      items,
      admins,
      platforms,
      summary: {
        open: statusCounts.open || 0,
        in_progress: statusCounts.in_progress || 0,
        pending: statusCounts.pending || 0,
        resolved: statusCounts.resolved || 0,
        closed: statusCounts.closed || 0,
        whatsappCount: channelCounts.whatsapp || 0,
        phoneCallCount: channelCounts.phone_call || 0,
        avgResolutionHours
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load support tickets' });
  }
};

exports.getTicketDetail = async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id)
      .populate('userId', 'name email phone role')
      .populate('assignedTo', 'name email')
      .lean();
    if (!ticket) return res.status(404).json({ message: 'Support ticket not found' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load support ticket' });
  }
};

exports.updateTicket = async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Support ticket not found' });

    const {
      status,
      category,
      priority,
      assignedTo,
      responseMessage,
      responseChannel = 'email',
      sendThankYouEmail = true,
      isInternalNote = false
    } = req.body || {};
    const prevState = { status: ticket.status, priority: ticket.priority, assignedTo: ticket.assignedTo };

    if (status && VALID_STATUSES.has(String(status))) {
      ticket.status = String(status);
      if (ticket.status === 'resolved' && !ticket.resolvedAt) ticket.resolvedAt = new Date();
      if (ticket.status === 'closed' && !ticket.closedAt) ticket.closedAt = new Date();
    }
    if (category && VALID_CATEGORIES.has(String(category))) ticket.category = String(category);
    if (priority && VALID_PRIORITIES.has(String(priority))) ticket.priority = String(priority);
    if (assignedTo !== undefined) {
      ticket.assignedTo = assignedTo && isValidObjectId(String(assignedTo)) ? assignedTo : undefined;
    }

    if (responseMessage && String(responseMessage).trim()) {
      const cleanMsg = String(responseMessage).trim();
      const allowedRespChannels = new Set(['web_chat', 'email', 'whatsapp', 'phone_call', 'internal_note']);
      const resolvedChannel = Boolean(isInternalNote)
        ? 'internal_note'
        : (allowedRespChannels.has(String(responseChannel)) ? String(responseChannel) : 'email');

      ticket.responses.push({
        authorId: req.user._id,
        authorName: req.user.name || 'Super Admin',
        authorRole: 'superadmin',
        channel: resolvedChannel,
        message: cleanMsg,
        isInternalNote: Boolean(isInternalNote),
        createdAt: new Date()
      });
      if (!ticket.firstRespondedAt && !isInternalNote) {
        ticket.firstRespondedAt = new Date();
      }
      if (!ticket.replyToken) {
        ticket.replyToken = crypto.randomBytes(16).toString('hex');
      }
      if (!status && ticket.status === 'open') {
        ticket.status = 'in_progress';
      }

      let emailDelivery = { status: 'skipped' };
      const shouldEmailUser = !isInternalNote && sendThankYouEmail !== false && ticket.email && process.env.NODE_ENV !== 'test';
      if (shouldEmailUser) {
        try {
          const isAfri = ticket.platform === 'afrinextech' || ticket.source === 'afrinextech_platform';
          const brandName = isAfri ? 'AfriNexTech' : 'MakaziFlow by AfriNexTech';
          const supportContactEmail = isAfri ? 'info@afrinextech.co.ke' : 'support@makaziflow.co.ke';
          const defaultSiteUrl = isAfri ? 'https://msimamizi.makaziflow.co.ke' : 'https://makaziflow.co.ke';
          const appBaseUrl = (
            process.env.SUPPORT_PORTAL_URL ||
            process.env.PUBLIC_APP_URL ||
            process.env.FRONTEND_URL ||
            defaultSiteUrl
          ).replace(/\/+$/, '');
          const replyPortalUrl = `${appBaseUrl}/support/reply/${encodeURIComponent(ticket.ticketNumber)}/${encodeURIComponent(ticket.replyToken)}`;
          const inboundDomain = (process.env.BREVO_INBOUND_DOMAIN || process.env.INBOUND_EMAIL_DOMAIN || '').trim();
          const replyToEmail = inboundDomain
            ? `reply+${ticket.ticketNumber}@${inboundDomain}`
            : (process.env.REPLY_TO_EMAIL || supportContactEmail);

          // Render reply URL as plain text (not <a href>) so Brevo's click-tracker never rewrites it to a broken tracking subdomain.
          // Major email clients (Gmail, Apple Mail, Outlook) automatically make plain https:// URLs clickable directly.
          await sendEmail({
            email: ticket.email,
            toName: ticket.name,
            fromName: brandName,
            fromEmail: supportContactEmail,
            replyToEmail,
            subject: `Thank you for contacting ${brandName} — Re: ${ticket.subject} [${ticket.ticketNumber}]`,
            textContent: [
              `Hello ${ticket.name},`,
              '',
              `Thank you for contacting ${brandName}.`,
              '',
              cleanMsg,
              '',
              'Reply to this conversation:',
              replyPortalUrl,
              '',
              `Reference: ${ticket.ticketNumber} · Status: ${ticket.status}`,
              `${brandName} Support · ${supportContactEmail} · +254790264792`
            ].join('\n'),
            message: `
              <div style="font-family:Inter,Arial,sans-serif;color:#152238;line-height:1.6;">
                <p>Hello <strong>${ticket.name}</strong>,</p>
                <p>Thank you for contacting <strong>${brandName}</strong>.</p>
                <p>${cleanMsg.replace(/\n/g, '<br/>')}</p>
                <div style="margin:18px 0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
                  <p style="margin:0 0 6px 0;font-size:12px;font-weight:600;color:#0b2228;">Reply to This Conversation:</p>
                  <p style="margin:0;font-size:12px;word-break:break-all;color:#059669;font-family:monospace;">${replyPortalUrl}</p>
                </div>
                <p style="font-size:12px;color:#64748b;">
                  You can open the link above or reply directly to this email if you need any further assistance.
                </p>
                <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;" />
                <p style="font-size:12px;color:#64748b;">
                  Reference: <strong>${ticket.ticketNumber}</strong> · Channel: <strong>${resolvedChannel.replace(/_/g, ' ')}</strong> · Status: <strong>${ticket.status}</strong><br/>
                  ${brandName} Support · ${supportContactEmail} · +254790264792
                </p>
              </div>
            `
          });
          emailDelivery = { status: 'sent', to: ticket.email };
        } catch (emailErr) {
          emailDelivery = { status: 'failed', error: emailErr?.message || 'Email delivery failed' };
        }
      }
      req._supportEmailDelivery = emailDelivery;
    }

    ticket.updatedAt = new Date();
    await ticket.save();

    await logAdminAction({
      req,
      action: 'SUPPORT_TICKET_UPDATED',
      category: 'support',
      targetType: 'SupportTicket',
      targetId: String(ticket._id),
      details: `Updated ticket ${ticket.ticketNumber} (${ticket.status})${responseMessage ? ' + admin response recorded' : ''}`,
      previousState: prevState,
      newState: { status: ticket.status, priority: ticket.priority, assignedTo: ticket.assignedTo }
    });

    const populated = await SupportTicket.findById(ticket._id)
      .populate('userId', 'name email phone role')
      .populate('assignedTo', 'name email')
      .lean();

    publishSupportEvent({
      type: responseMessage ? 'admin_reply' : 'ticket_updated',
      ticket: populated,
      isInternalNote: Boolean(isInternalNote && !status && !priority && assignedTo === undefined)
    });

    res.json({ success: true, ticket: populated, emailDelivery: req._supportEmailDelivery || { status: 'skipped' } });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update support ticket' });
  }
};

exports.submitTicketFromUser = async (req, res) => {
  try {
    const { name, email, phone, subject, category = 'general', priority = 'medium', message, platform = 'makaziflow', platformLabel = 'MakaziFlow' } = req.body || {};
    const finalName = String(name || req.user?.name || '').trim();
    const finalEmail = String(email || req.user?.email || '').trim().toLowerCase();
    const finalSubject = String(subject || '').trim();
    const finalMessage = String(message || '').trim();

    if (!finalName || !finalEmail || !finalSubject || !finalMessage) {
      return res.status(400).json({ message: 'Name, email, subject, and message are required.' });
    }

    const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const ticket = await SupportTicket.create({
      ticketNumber,
      userId: req.user?._id || undefined,
      name: finalName,
      email: finalEmail,
      phone: phone ? String(phone).trim() : (req.user?.phone || ''),
      subject: finalSubject,
      category: VALID_CATEGORIES.has(String(category)) ? String(category) : 'general',
      priority: VALID_PRIORITIES.has(String(priority)) ? String(priority) : 'medium',
      platform: String(platform || 'makaziflow').trim().toLowerCase(),
      platformLabel: String(platformLabel || 'MakaziFlow').trim(),
      status: 'open',
      message: finalMessage
    });

    const populated = await SupportTicket.findById(ticket._id)
      .populate('userId', 'name email role')
      .lean();
    publishSupportEvent({ type: 'ticket_created', ticket: populated || ticket });

    res.status(201).json({ success: true, ticket });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to submit support ticket' });
  }
};

exports.replyFromUser = async (req, res) => {
  try {
    const cleanMsg = String(req.body?.message || '').trim();
    if (!cleanMsg) {
      return res.status(400).json({ message: 'Message text is required.' });
    }

    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Support ticket not found.' });
    }

    const userEmail = String(req.user?.email || '').trim().toLowerCase();
    const isOwner =
      (ticket.userId && String(ticket.userId) === String(req.user._id)) ||
      (userEmail && ticket.email === userEmail);

    if (!isOwner) {
      return res.status(403).json({ message: 'Not authorized to reply to this ticket.' });
    }

    ticket.responses.push({
      authorId: req.user._id,
      authorName: req.user.name || ticket.name || 'User',
      authorRole: req.user.role || 'user',
      message: cleanMsg,
      isInternalNote: false,
      createdAt: new Date()
    });

    if (ticket.status === 'resolved' || ticket.status === 'pending' || ticket.status === 'closed') {
      ticket.status = 'open';
    }
    ticket.updatedAt = new Date();
    await ticket.save();

    const populated = await SupportTicket.findById(ticket._id)
      .populate('userId', 'name email phone role')
      .populate('assignedTo', 'name email')
      .lean();

    publishSupportEvent({ type: 'user_reply', ticket: populated });

    res.json({ success: true, ticket: sanitizeTicketForUser(populated) });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to send reply.' });
  }
};

exports.streamAdminSupport = (req, res) => {
  registerAdminStream(req, res);
};

exports.streamUserSupport = (req, res) => {
  registerUserStream(req, res, [req.user?._id, req.user?.email]);
};

exports.listMyTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find({
      $or: [
        { userId: req.user._id },
        ...(req.user.email ? [{ email: String(req.user.email).toLowerCase() }] : [])
      ]
    })
      .select('ticketNumber subject category priority status contactChannel contactDirection message responses platform platformLabel createdAt updatedAt resolvedAt')
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(50)
      .lean();

    res.json(tickets.map(sanitizeTicketForUser));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load your support tickets' });
  }
};

exports.logContactInteraction = async (req, res) => {
  try {
    const {
      name,
      email = '',
      phone = '',
      company = '',
      contactChannel = 'whatsapp',
      contactDirection = 'inbound',
      platform = 'afrinextech',
      subject = '',
      message,
      status = 'in_progress',
      priority = 'medium',
      sendThankYouEmail = true
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const cleanMsg = String(message || '').trim();

    if (!cleanName || !cleanMsg) {
      return res.status(400).json({ message: 'Contact name and conversation notes are required' });
    }
    if (!cleanPhone && !cleanEmail) {
      return res.status(400).json({ message: 'Provide either a phone number or email address for the contact' });
    }

    const allowedChannels = new Set(['whatsapp', 'phone_call', 'email', 'web_form']);
    const normalizedChannel = allowedChannels.has(String(contactChannel).trim().toLowerCase())
      ? String(contactChannel).trim().toLowerCase()
      : 'whatsapp';

    const normalizedDirection = String(contactDirection).trim().toLowerCase() === 'outbound' ? 'outbound' : 'inbound';
    const normalizedPlatform = String(platform || 'afrinextech').trim().toLowerCase() || 'afrinextech';
    const platformLabel = normalizedPlatform === 'afrinextech'
      ? 'AfriNexTech Website'
      : normalizedPlatform === 'makaziflow'
        ? 'MakaziFlow'
        : normalizedPlatform.replace(/[_-]+/g, ' ');

    const normalizedStatus = VALID_STATUSES.has(String(status)) ? String(status) : 'in_progress';
    const normalizedPriority = VALID_PRIORITIES.has(String(priority)) ? String(priority) : 'medium';

    const channelLabel = normalizedChannel === 'phone_call'
      ? 'Phone Call'
      : normalizedChannel === 'whatsapp'
        ? 'WhatsApp'
        : normalizedChannel === 'email'
          ? 'Email'
          : 'Website Inquiry';

    const ticketNumber = `CNT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const replyToken = crypto.randomBytes(16).toString('hex');
    const cleanSubject = String(subject || '').trim() || `${channelLabel} (${normalizedDirection}) — ${cleanName}`;

    const matchedUser = await User.findOne({
      $or: [
        ...(cleanEmail ? [{ email: cleanEmail }] : []),
        ...(cleanPhone ? [{ phone: cleanPhone }] : [])
      ]
    }).select('_id').lean().catch(() => null);

    const ticket = await SupportTicket.create({
      ticketNumber,
      replyToken,
      userId: matchedUser?._id || undefined,
      platform: normalizedPlatform,
      platformLabel,
      source: normalizedPlatform === 'afrinextech' ? 'afrinextech_platform' : 'support_portal',
      contactChannel: normalizedChannel,
      contactDirection: normalizedDirection,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      company: String(company || '').trim(),
      subject: cleanSubject,
      category: normalizedPlatform === 'afrinextech' ? 'landing_inquiry' : 'general',
      priority: normalizedPriority,
      status: normalizedStatus,
      assignedTo: req.user?._id,
      message: cleanMsg,
      firstRespondedAt: normalizedDirection === 'outbound' ? new Date() : undefined,
      resolvedAt: ['resolved', 'closed'].includes(normalizedStatus) ? new Date() : undefined,
      responses: [{
        authorId: req.user?._id,
        authorName: req.user?.name || 'Admin Staff',
        authorRole: 'admin',
        channel: normalizedChannel === 'web_form' ? 'email' : normalizedChannel,
        message: `[Logged ${channelLabel} (${normalizedDirection})] ${cleanMsg}`,
        isInternalNote: false,
        createdAt: new Date()
      }]
    });

    let emailDelivery = { status: 'skipped' };
    if (
      sendThankYouEmail !== false
      && cleanEmail
      && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
      && process.env.NODE_ENV !== 'test'
    ) {
      try {
        const isAfriLog = normalizedPlatform === 'afrinextech';
        const brandName = isAfriLog ? 'AfriNexTech' : 'MakaziFlow by AfriNexTech';
        const supportContactEmail = isAfriLog ? 'info@afrinextech.co.ke' : 'support@makaziflow.co.ke';
        await sendEmail({
          email: cleanEmail,
          toName: cleanName,
          fromName: brandName,
          subject: `Thank you for contacting ${brandName} [${ticket.ticketNumber}]`,
          message: `
            <div style="font-family:Inter,Arial,sans-serif;color:#152238;line-height:1.6;">
              <p>Hello <strong>${cleanName}</strong>,</p>
              <p>Thank you for contacting <strong>${brandName}</strong> via ${channelLabel}.</p>
              <p>We have logged your conversation under reference <strong>${ticket.ticketNumber}</strong>:</p>
              <blockquote style="margin:12px 0;padding:10px 14px;border-left:3px solid #00a99d;background:#f8fafc;">${cleanMsg.replace(/\n/g, '<br/>')}</blockquote>
              <p>Our team is attending to your request and will keep you updated.</p>
              <p style="font-size:12px;color:#64748b;">
                ${brandName} Support · ${supportContactEmail} · +254790264792
              </p>
            </div>
          `
        });
        emailDelivery = { status: 'sent', to: cleanEmail };
      } catch (emailErr) {
        emailDelivery = { status: 'failed', error: emailErr?.message || 'Email delivery failed' };
      }
    }

    await logAdminAction({
      req,
      action: 'SUPPORT_CONTACT_LOGGED',
      category: 'support',
      targetType: 'SupportTicket',
      targetId: String(ticket._id),
      details: `Logged ${channelLabel} (${normalizedDirection}) contact from ${cleanName} (${cleanPhone || cleanEmail}) [${ticket.ticketNumber}]`,
      newState: {
        ticketNumber: ticket.ticketNumber,
        contactChannel: ticket.contactChannel,
        contactDirection: ticket.contactDirection,
        platform: ticket.platform,
        status: ticket.status
      }
    });

    const populated = await SupportTicket.findById(ticket._id)
      .populate('userId', 'name email phone role')
      .populate('assignedTo', 'name email')
      .lean();

    publishSupportEvent({
      type: 'ticket_created',
      ticket: populated
    });

    res.status(201).json({
      ticket: populated,
      emailDelivery
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to log contact interaction' });
  }
};

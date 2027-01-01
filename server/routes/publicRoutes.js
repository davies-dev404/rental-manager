const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const Settings = require('../models/Settings');
const SupportTicket = require('../models/SupportTicket');
const PlatformSetting = require('../models/PlatformSetting');
const sendEmail = require('../utils/sendEmail');
const { getLiveMaintenanceStatus } = require('../services/maintenanceService');
const { publishSupportEvent } = require('../services/supportRealtimeService');
const cmsController = require('../controllers/admin/cmsController');

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many contact submissions. Please wait a few minutes and try again.' }
});

/**
 * @desc    Public Maintenance Mode & Scheduled Window Status for Landing Page & App Top Banner
 * @route   GET /api/public/maintenance-status
 * @access  Public
 */
router.get('/maintenance-status', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 2) {
      await Promise.race([
        mongoose.connection.asPromise().catch(() => {}),
        new Promise((r) => setTimeout(r, 2000))
      ]);
    }
    const status = await getLiveMaintenanceStatus();
    return res.json(status);
  } catch (error) {
    console.warn('Public maintenance-status warning:', error.message);
    return res.json({
      active: false,
      manualEnabled: false,
      scheduled: false,
      isUpcoming: false,
      bannerVisible: false,
      message: ''
    });
  }
});

let reviewsCache = {
  key: null,
  expiresAt: 0,
  data: null
};

/**
 * @desc    Fetch public Google Business Profile ratings & reviews via Google Places API
 * @route   GET /api/public/google-reviews
 * @access  Public
 */
router.get('/google-reviews', async (req, res) => {
  try {
    let settingsDoc = null;
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      settingsDoc = await Settings.findOne().maxTimeMS(1500).lean();
    }

    const googleCfg = settingsDoc?.integrations?.googleReviews || {};
    const enabled = googleCfg.enabled !== false;

    const placeId = (process.env.GOOGLE_PLACE_ID || googleCfg.placeId || '').trim();
    const apiKey = (process.env.GOOGLE_PLACES_API_KEY || '').trim();
    const customWriteUrl = (process.env.GOOGLE_REVIEW_URL || googleCfg.writeReviewUrl || '').trim();

    const writeReviewUrl =
      customWriteUrl ||
      (placeId ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}` : '');

    const mapsFallbackUrl = placeId
      ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`
      : '';

    if (!enabled) {
      return res.json({
        enabled: false,
        configured: false,
        rating: null,
        userRatingCount: 0,
        reviews: [],
        writeReviewUrl,
        googleMapsUri: mapsFallbackUrl
      });
    }

    const cacheKey = `${placeId}:${Boolean(apiKey)}`;
    if (reviewsCache.data && reviewsCache.key === cacheKey && reviewsCache.expiresAt > Date.now()) {
      return res.json(reviewsCache.data);
    }

    if (placeId && apiKey) {
      try {
        const response = await axios.get(
          `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
          {
            headers: {
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': 'id,displayName,rating,userRatingCount,reviews,googleMapsUri'
            },
            timeout: 8000
          }
        );

        const place = response.data || {};
        const normalizedReviews = Array.isArray(place.reviews)
          ? place.reviews
              .map((r) => ({
                authorName: r.authorAttribution?.displayName || 'Verified Google Reviewer',
                authorUrl: r.authorAttribution?.uri || '',
                profilePhotoUrl: r.authorAttribution?.photoUri || '',
                rating: Number(r.rating || 5),
                relativeTimeDescription: r.relativePublishTimeDescription || 'Recently',
                text: r.text?.text || r.originalText?.text || '',
                publishTime: r.publishTime || null
              }))
              .filter((r) => r.text || r.rating)
          : [];

        const payload = {
          enabled: true,
          configured: true,
          source: 'google_places',
          placeName: place.displayName?.text || 'MakaziFlow',
          rating: typeof place.rating === 'number' ? Number(place.rating.toFixed(1)) : null,
          userRatingCount: Number(place.userRatingCount || 0),
          reviews: normalizedReviews,
          googleMapsUri: place.googleMapsUri || mapsFallbackUrl,
          writeReviewUrl
        };

        reviewsCache = {
          key: cacheKey,
          expiresAt: Date.now() + 15 * 60 * 1000,
          data: payload
        };

        return res.json(payload);
      } catch (apiErr) {
        console.warn('Google Places fetch warning:', apiErr.response?.data?.error?.message || apiErr.message);
      }
    }

    const fallbackPayload = {
      enabled: true,
      configured: Boolean(placeId || writeReviewUrl),
      source: placeId ? 'place_link_only' : 'unconfigured',
      placeName: 'MakaziFlow',
      rating: null,
      userRatingCount: 0,
      reviews: [],
      googleMapsUri: mapsFallbackUrl || writeReviewUrl,
      writeReviewUrl
    };

    reviewsCache = {
      key: cacheKey,
      expiresAt: Date.now() + 2 * 60 * 1000,
      data: fallbackPayload
    };

    return res.json(fallbackPayload);
  } catch (error) {
    console.error('Public Google Reviews error:', error.message);
    return res.status(500).json({ message: 'Unable to load Google reviews at this time.' });
  }
});

/**
 * @desc    Submit Landing Page Contact / Demo Inquiry or AfriNexTech Ecosystem Support Ticket
 * @route   POST /api/public/contact  &  POST /api/public/afrinextech/support
 * @access  Public (optionally verified via x-afrinextech-key if configured for server-to-server sync)
 */
async function handleUnifiedPublicSupport(req, res) {
  try {
    const syncSecret = (process.env.AFRINEXTECH_SYNC_SECRET || '').trim();
    const incomingKey = String(req.headers['x-afrinextech-key'] || '').trim();
    const isPlatformEndpoint = req.path.includes('afrinextech');
    if (isPlatformEndpoint && syncSecret && incomingKey && incomingKey !== syncSecret) {
      return res.status(401).json({ message: 'Invalid AfriNexTech sync key.' });
    }

    const body = req.body || {};
    const {
      name,
      fullName,
      full_name,
      email,
      emailAddress,
      phone = '',
      phoneNumber = '',
      whatsapp = '',
      company = '',
      role = '',
      units = '',
      subject = '',
      topic = '',
      message = '',
      inquiry = '',
      description = '',
      comments = '',
      category = 'landing_inquiry',
      priority = 'high',
      platform = '',
      platformLabel = '',
      contactChannel = '',
      channel = '',
      externalReference = '',
      source = ''
    } = body;

    const cleanName = String(name || fullName || full_name || '').trim();
    const cleanEmail = String(email || emailAddress || '').trim().toLowerCase();
    const cleanPhone = String(phone || phoneNumber || whatsapp || '').trim();
    const cleanCompany = String(company || '').trim();
    const cleanMessage = String(message || inquiry || description || comments || '').trim();
    const allowedChannels = new Set(['web_form', 'email', 'whatsapp', 'phone_call', 'in_app']);
    const rawChannel = String(contactChannel || channel || '').trim().toLowerCase();
    const resolvedChannel = allowedChannels.has(rawChannel) ? rawChannel : 'web_form';
    const defaultPlatform = isPlatformEndpoint ? 'afrinextech' : 'makaziflow';
    const cleanPlatform = String(platform || defaultPlatform).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') || defaultPlatform;
    const resolvedPlatformLabel =
      String(platformLabel || '').trim() ||
      (cleanPlatform === 'makaziflow'
        ? 'MakaziFlow'
        : cleanPlatform === 'afrinextech'
        ? 'AfriNexTech Website'
        : cleanPlatform.charAt(0).toUpperCase() + cleanPlatform.slice(1));

    const isDirectCallOrWhatsapp = resolvedChannel === 'whatsapp' || resolvedChannel === 'phone_call';
    const skipPhoneRequirement = isPlatformEndpoint || cleanPlatform === 'afrinextech' || source === 'afrinextech_platform';
    if (!cleanName || (!cleanEmail && !(isDirectCallOrWhatsapp && cleanPhone)) || (!skipPhoneRequirement && !cleanPhone)) {
      return res.status(400).json({ message: 'Name, email (or phone for WhatsApp/call), and required inquiry fields must be provided.' });
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const roleLabel =
      role
        ? String(role).trim()
        : cleanCompany
        ? cleanCompany
        : (isPlatformEndpoint ? `${resolvedPlatformLabel} Contact` : 'Prospective Customer');
    const unitsLabel = units ? String(units).trim() : '';
    const derivedSubject = String(subject || topic || '').trim() ||
      `${resolvedPlatformLabel} Inquiry (${roleLabel}${unitsLabel ? ` · ${unitsLabel} units` : ''})`;
    const derivedBody = cleanMessage ||
      `Requested support/callback from ${resolvedPlatformLabel}.\nRole: ${roleLabel}\nPortfolio Size: ${unitsLabel || 'Unspecified'}\nPhone: ${cleanPhone || 'N/A'}`;

    const allowedCats = new Set(['general', 'billing', 'payments', 'technical', 'account', 'complaint', 'bug', 'feature_request', 'demo_request', 'landing_inquiry']);
    const resolvedCategory = allowedCats.has(String(category)) ? String(category) : (isPlatformEndpoint ? 'general' : 'landing_inquiry');
    const resolvedSource = isPlatformEndpoint
      ? 'afrinextech_platform'
      : (source === 'afrinextech_platform' ? 'afrinextech_platform' : 'landing_page');
    const resolvedPriority = ['low', 'medium', 'high', 'urgent'].includes(String(priority)) ? String(priority) : 'high';

    const replyToken = crypto.randomBytes(16).toString('hex');
    const ticket = await SupportTicket.create({
      ticketNumber,
      replyToken,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      subject: derivedSubject,
      category: resolvedCategory,
      source: resolvedSource,
      contactChannel: resolvedChannel,
      contactDirection: 'inbound',
      platform: cleanPlatform,
      platformLabel: resolvedPlatformLabel,
      externalReference: String(externalReference || '').trim(),
      organizationRole: roleLabel,
      unitsEstimate: unitsLabel,
      priority: resolvedPriority,
      status: 'open',
      message: derivedBody
    });

    publishSupportEvent({ type: 'ticket_created', ticket: ticket.toObject() });

    // Send Thank-You Auto-Acknowledgement Email to the requester + alert Admin (non-blocking)
    if (process.env.NODE_ENV !== 'test') {
      if (cleanEmail) {
        const isAfriPublic = cleanPlatform === 'afrinextech';
        const defaultBaseUrl = isAfriPublic ? 'https://msimamizi.makaziflow.co.ke' : 'https://makaziflow.co.ke';
        const appBaseUrl = (
          process.env.SUPPORT_PORTAL_URL ||
          process.env.PUBLIC_APP_URL ||
          process.env.FRONTEND_URL ||
          defaultBaseUrl
        ).replace(/\/+$/, '');
        const replyPortalUrl = `${appBaseUrl}/support/reply/${encodeURIComponent(ticketNumber)}/${encodeURIComponent(replyToken)}`;
        const inboundDomain = (process.env.BREVO_INBOUND_DOMAIN || process.env.INBOUND_EMAIL_DOMAIN || '').trim();
        const brandLabel = isAfriPublic ? 'AfriNexTech' : 'MakaziFlow by AfriNexTech';
        const supportFootEmail = isAfriPublic ? 'info@afrinextech.co.ke' : 'support@makaziflow.co.ke';
        const replyToEmail = inboundDomain
          ? `reply+${ticketNumber}@${inboundDomain}`
          : (process.env.REPLY_TO_EMAIL || supportFootEmail);

        sendEmail({
          email: cleanEmail,
          toName: cleanName,
          fromName: brandLabel,
          fromEmail: supportFootEmail,
          replyToEmail,
          subject: `Thank you for contacting ${isAfriPublic ? 'AfriNexTech' : 'MakaziFlow'} [${ticketNumber}]`,
          textContent: [
            `Hello ${cleanName},`,
            '',
            `Thank you for contacting ${brandLabel}.`,
            `We have received your inquiry regarding ${derivedSubject} (Reference: ${ticketNumber}). Our team is reviewing your request and will get back to you shortly.`,
            '',
            'View thread or add a follow-up:',
            replyPortalUrl,
            '',
            `${brandLabel} Support · ${supportFootEmail} · +254790264792`
          ].join('\n'),
          message: `
            <div style="font-family:Inter,Arial,sans-serif;color:#152238;line-height:1.6;">
              <p>Hello <strong>${cleanName}</strong>,</p>
              <p>Thank you for contacting <strong>${brandLabel}</strong>.</p>
              <p>We have received your inquiry regarding <strong>${derivedSubject}</strong> (Reference: <strong>${ticketNumber}</strong>) via <strong>${resolvedChannel.replace(/_/g, ' ')}</strong>. Our team is reviewing your request and will get back to you via this registered email address shortly.</p>
              <div style="margin:16px 0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
                <p style="margin:0 0 6px 0;font-size:12px;font-weight:600;color:#0b2228;">View Thread / Add Follow-up:</p>
                <p style="margin:0;font-size:12px;word-break:break-all;color:#059669;font-family:monospace;">${replyPortalUrl}</p>
              </div>
              <p style="font-size:12px;color:#64748b;margin-top:16px;">${brandLabel} Support · ${supportFootEmail} · +254790264792</p>
            </div>
          `
        }).catch(() => {});
      }

      PlatformSetting.findOne({ key: 'global' }).lean().then((ps) => {
        const alertEmail = ps?.notifications?.adminAlertEmail || process.env.BUSINESS_EMAIL;
        if (alertEmail && ps?.notifications?.emailOnSupportTicket !== false) {
          sendEmail({
            email: alertEmail,
            toName: 'AfriNexTech / Msimamizi Admin',
            subject: `[${resolvedPlatformLabel} · ${ticketNumber}] New ${resolvedChannel.replace(/_/g, ' ')} from ${cleanName}`,
            message: `<p><strong>Platform:</strong> ${resolvedPlatformLabel}<br/><strong>Channel:</strong> ${resolvedChannel.replace(/_/g, ' ')}<br/><strong>Name:</strong> ${cleanName}<br/><strong>Email:</strong> ${cleanEmail}<br/><strong>Phone:</strong> ${cleanPhone || 'N/A'}<br/><strong>Role:</strong> ${roleLabel}</p><p>${derivedBody.replace(/\n/g, '<br/>')}</p>`
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      ticketNumber,
      ticket
    });
  } catch (error) {
    console.error('Public contact/platform support submission error:', error.message);
    return res.status(500).json({ message: 'Failed to submit support inquiry. Please try again.' });
  }
}

router.post('/contact', contactLimiter, handleUnifiedPublicSupport);
router.post('/afrinextech/contact', contactLimiter, handleUnifiedPublicSupport);
router.post('/afrinextech/support', contactLimiter, handleUnifiedPublicSupport);

function stripEmailQuotedReply(rawText = '') {
  const input = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!input) return '';
  const splitPatterns = [
    /\n\s*On .+wrote:\s*[\s\S]*$/i,
    /\n\s*-{2,}\s*Original Message\s*-{2,}[\s\S]*$/i,
    /\n\s*_{6,}[\s\S]*$/,
    /\n\s*From:\s.+\n\s*(?:Sent|Date):\s.+[\s\S]*$/i
  ];
  let cleaned = input;
  for (const pat of splitPatterns) {
    cleaned = cleaned.replace(pat, '');
  }
  const nonQuoted = cleaned
    .split('\n')
    .filter((line) => !line.trim().startsWith('>'))
    .join('\n')
    .trim();
  return nonQuoted || cleaned.trim() || input;
}

function extractPlainBodyFromInboundEmail(item = {}) {
  const preferred =
    item.ExtractedMarkdownMessage ||
    item.StrippedTextReply ||
    item.strippedText ||
    item.TextBody ||
    item.RawTextBody ||
    item.text ||
    item.body ||
    '';
  if (String(preferred).trim()) {
    return stripEmailQuotedReply(preferred);
  }
  const html = String(item.HtmlBody || item.RawHtmlBody || item.html || '');
  if (!html) return '';
  const noTags = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<blockquote[\s\S]*?<\/blockquote>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+\n/g, '\n')
    .trim();
  return stripEmailQuotedReply(noTags);
}

/**
 * @desc    Inbound Email Parse Webhook (Brevo Inbound Parse / Standard Email Forwarder)
 *          Captures customer email replies back onto the Msimamizi SupportTicket conversation live.
 * @route   POST /api/public/webhooks/email-inbound
 * @access  Public (verified by optional BREVO_INBOUND_SECRET / AFRINEXTECH_SYNC_SECRET)
 */
router.post('/webhooks/email-inbound', async (req, res) => {
  try {
    const expectedSecret = (process.env.BREVO_INBOUND_SECRET || process.env.AFRINEXTECH_SYNC_SECRET || '').trim();
    if (expectedSecret) {
      const incoming = String(
        req.query.secret ||
        req.headers['x-inbound-secret'] ||
        req.headers['x-brevo-secret'] ||
        req.headers['x-afrinextech-key'] ||
        ''
      ).trim();
      if (incoming && incoming !== expectedSecret) {
        return res.status(401).json({ message: 'Invalid inbound webhook secret' });
      }
      if (!incoming && process.env.BREVO_INBOUND_SECRET) {
        return res.status(401).json({ message: 'Missing inbound webhook secret' });
      }
    }

    const rawBody = req.body || {};
    const items = Array.isArray(rawBody.items) ? rawBody.items : [rawBody];
    const processedTickets = [];

    for (const item of items) {
      const fromObj = item.From && typeof item.From === 'object' ? item.From : null;
      const fromStr = String(
        item.SenderAddress ||
        fromObj?.Address ||
        (typeof item.from === 'object' ? item.from?.email : item.from) ||
        item.sender ||
        ''
      ).trim().toLowerCase();
      const senderEmailMatch = fromStr.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
      const senderEmail = senderEmailMatch ? senderEmailMatch[0].toLowerCase() : '';
      const senderName = String(
        fromObj?.Name ||
        item.FromName ||
        item.senderName ||
        (senderEmail ? senderEmail.split('@')[0] : 'Customer')
      ).trim();

      const recipientsText = [
        ...(Array.isArray(item.Recipients) ? item.Recipients : []),
        ...(Array.isArray(item.To) ? item.To.map((r) => (typeof r === 'string' ? r : r?.Address || '')) : []),
        String(item.Recipient || item.to || '')
      ].join(' ');

      const subjectStr = String(item.Subject || item.subject || '');

      let ticketRef = null;
      const plusMatch = recipientsText.match(/reply\+((?:TKT|CNT)-[A-Z0-9-]+)@/i);
      if (plusMatch) {
        ticketRef = plusMatch[1].toUpperCase();
      } else {
        const subjMatch = subjectStr.match(/\b((?:TKT|CNT)-[A-Z0-9-]+)\b/i);
        if (subjMatch) ticketRef = subjMatch[1].toUpperCase();
      }

      const replyText = extractPlainBodyFromInboundEmail(item);
      if (!replyText) continue;

      let ticket = null;
      if (ticketRef) {
        ticket = await SupportTicket.findOne({ ticketNumber: ticketRef });
      }
      if (!ticket && senderEmail) {
        ticket = await SupportTicket.findOne({ email: senderEmail }).sort({ updatedAt: -1, createdAt: -1 });
      }
      if (!ticket) continue;

      ticket.responses.push({
        authorName: senderName || ticket.name,
        authorRole: 'user',
        channel: 'email',
        message: replyText,
        isInternalNote: false,
        createdAt: new Date()
      });

      if (['resolved', 'closed'].includes(ticket.status)) {
        ticket.status = 'open';
      }
      ticket.updatedAt = new Date();
      await ticket.save();

      const populated = await SupportTicket.findById(ticket._id)
        .populate('userId', 'name email phone role')
        .populate('assignedTo', 'name email')
        .lean();

      publishSupportEvent({
        type: 'user_reply',
        ticket: populated,
        isInternalNote: false
      });

      processedTickets.push(ticket.ticketNumber);
    }

    return res.status(200).json({ ok: true, matched: processedTickets });
  } catch (err) {
    console.error('Inbound email webhook error:', err.message);
    return res.status(500).json({ message: 'Failed to process inbound email reply' });
  }
});

/**
 * @desc    Public Tokenized Thread View & Reply (works immediately from thank-you / answer emails)
 * @route   GET|POST /api/public/support/thread/:ticketNumber/:replyToken
 * @access  Public (verified via per-ticket cryptographic replyToken)
 */
router.get('/support/thread/:ticketNumber/:replyToken', async (req, res) => {
  try {
    const ticketNumber = String(req.params.ticketNumber || '').trim().toUpperCase();
    const replyToken = String(req.params.replyToken || '').trim();
    if (!ticketNumber || !replyToken) {
      return res.status(400).json({ message: 'Ticket reference and reply token are required.' });
    }

    const ticket = await SupportTicket.findOne({ ticketNumber, replyToken }).lean();
    if (!ticket) {
      return res.status(404).json({ message: 'Conversation thread not found or link expired.' });
    }

    return res.json({
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      name: ticket.name,
      platform: ticket.platform,
      platformLabel: ticket.platformLabel,
      contactChannel: ticket.contactChannel,
      status: ticket.status,
      message: ticket.message,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      responses: (ticket.responses || []).filter((r) => !r.isInternalNote)
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load conversation thread.' });
  }
});

router.post('/support/thread/:ticketNumber/:replyToken', contactLimiter, async (req, res) => {
  try {
    const ticketNumber = String(req.params.ticketNumber || '').trim().toUpperCase();
    const replyToken = String(req.params.replyToken || '').trim();
    const cleanMsg = String(req.body?.message || '').trim();

    if (!ticketNumber || !replyToken) {
      return res.status(400).json({ message: 'Ticket reference and reply token are required.' });
    }
    if (!cleanMsg) {
      return res.status(400).json({ message: 'Reply message cannot be empty.' });
    }

    const ticket = await SupportTicket.findOne({ ticketNumber, replyToken });
    if (!ticket) {
      return res.status(404).json({ message: 'Conversation thread not found or link invalid.' });
    }

    ticket.responses.push({
      authorName: ticket.name || 'Requester',
      authorRole: 'user',
      channel: 'email',
      message: cleanMsg,
      isInternalNote: false,
      createdAt: new Date()
    });
    if (['resolved', 'closed'].includes(ticket.status)) {
      ticket.status = 'open';
    }
    ticket.updatedAt = new Date();
    await ticket.save();

    const populated = await SupportTicket.findById(ticket._id)
      .populate('userId', 'name email phone role')
      .populate('assignedTo', 'name email')
      .lean();

    publishSupportEvent({
      type: 'user_reply',
      ticket: populated,
      isInternalNote: false
    });

    if (process.env.NODE_ENV !== 'test') {
      PlatformSetting.findOne({ key: 'global' }).lean().then((ps) => {
        const alertEmail = ps?.notifications?.adminAlertEmail || process.env.BUSINESS_EMAIL;
        if (alertEmail) {
          sendEmail({
            email: alertEmail,
            toName: 'AfriNexTech / Msimamizi Admin',
            subject: `[${ticket.platformLabel || 'AfriNexTech'} · ${ticket.ticketNumber}] Customer Reply from ${ticket.name}`,
            message: `<p><strong>${ticket.name}</strong> replied to <strong>${ticket.subject}</strong> (${ticket.ticketNumber}):</p><blockquote>${cleanMsg.replace(/\n/g, '<br/>')}</blockquote>`
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      ticketNumber: ticket.ticketNumber,
      status: ticket.status,
      responses: (populated.responses || []).filter((r) => !r.isInternalNote)
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to submit reply.' });
  }
});

// Public Published Blogs & Portfolio Projects for https://afrinextech.co.ke
router.get('/blogs', cmsController.listPublicBlogs);
router.get('/blogs/:slug', cmsController.getPublicBlogBySlug);
router.get('/projects', cmsController.listPublicProjects);
router.get('/projects/:slug', cmsController.getPublicProjectBySlug);

// MobileSasa Delivery Report & Inbound SMS Webhook
router.post('/webhooks/mobilesasa', async (req, res) => {
  try {
    const { verifyMobileSasaWebhook } = require('../utils/mobileSasaService');
    const CommunicationLog = require('../models/CommunicationLog');
    const secret = (process.env.MOBILESASA_WEBHOOK_SECRET || '').trim();
    const rawBody = req.rawBody || JSON.stringify(req.body || {});

    if (secret) {
      const verified = verifyMobileSasaWebhook({
        secret,
        signatureHeader: req.headers['x-mobilesasa-signature'],
        secretHeader: req.headers['x-mobilesasa-secret'],
        rawBody
      });
      if (!verified) {
        return res.status(401).json({ message: 'Invalid MobileSasa webhook signature.' });
      }
    }

    const payload = req.body || {};
    const messageId = String(payload.messageId || payload.message_id || '').trim();
    const rawStatus = String(payload.status || payload.deliveryStatus || '').toLowerCase();

    if (messageId) {
      const mappedStatus = /fail|undelivered|reject|expired|error/.test(rawStatus)
        ? 'failed'
        : /deliver|sent|success|accept/.test(rawStatus)
        ? 'delivered'
        : null;

      if (mappedStatus) {
        await CommunicationLog.updateOne(
          { providerMessageId: messageId },
          {
            $set: {
              status: mappedStatus,
              ...(mappedStatus === 'failed' && payload.reason ? { errorMessage: String(payload.reason).slice(0, 300) } : {})
            }
          }
        ).catch(() => {});
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('MobileSasa webhook error:', err.message);
    return res.status(500).json({ message: 'Webhook processing failed.' });
  }
});

module.exports = router;

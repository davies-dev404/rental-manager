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

    const ticket = await SupportTicket.create({
      ticketNumber,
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
        sendEmail({
          email: cleanEmail,
          toName: cleanName,
          fromName: cleanPlatform === 'afrinextech' ? 'AfriNexTech' : 'MakaziFlow by AfriNexTech',
          subject: `Thank you for contacting AfriNexTech [${ticketNumber}]`,
          message: `
            <div style="font-family:Inter,Arial,sans-serif;color:#152238;line-height:1.6;">
              <p>Hello <strong>${cleanName}</strong>,</p>
              <p>Thank you for contacting <strong>AfriNexTech</strong>.</p>
              <p>We have received your inquiry regarding <strong>${derivedSubject}</strong> (Reference: <strong>${ticketNumber}</strong>) via <strong>${resolvedChannel.replace(/_/g, ' ')}</strong>. Our team is reviewing your request and will get back to you via this registered email address shortly.</p>
              <p style="font-size:12px;color:#64748b;margin-top:16px;">AfriNexTech Support · info@afrinextech.co.ke · +254790264792</p>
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

// Public Published Blogs & Portfolio Projects for https://afrinextech.co.ke
router.get('/blogs', cmsController.listPublicBlogs);
router.get('/blogs/:slug', cmsController.getPublicBlogBySlug);
router.get('/projects', cmsController.listPublicProjects);
router.get('/projects/:slug', cmsController.getPublicProjectBySlug);

module.exports = router;

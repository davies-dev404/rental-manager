const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const BUSINESS_CONFIG = require('../config/businessConfig');
const { decodeLogoDataUrl } = require('./getUserBusinessProfile');
const {
  resolveMpesaPaymentDetails,
  normalizeCategoryTag,
  formatExplicitPurposeLabel,
  resolveInvoicePurposeLabel
} = require('./shaPdfHelpers');

const DEFAULT_LOGO_PATH = path.resolve(__dirname, '../../client/public/logo.png');

function formatOrdinalDate(dateInput) {
  const dt = new Date(dateInput || Date.now());
  if (isNaN(dt.getTime())) return 'N/A';
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'long' });
  const month = dt.toLocaleDateString('en-US', { month: 'long' });
  const day = dt.getDate();
  const year = dt.getFullYear();
  const mod100 = day % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? 'th'
      : day % 10 === 1
      ? 'st'
      : day % 10 === 2
      ? 'nd'
      : day % 10 === 3
      ? 'rd'
      : 'th';
  return `${weekday}, ${month} ${day}${suffix}, ${year}`;
}

/**
 * Generates a modern corporate Invoice PDF following the MakaziFlow / Asushost-inspired clean template:
 * - Top full-width signature emerald/teal accent strip
 * - Top-left brand logo + wordmark, top-right bold "INVOICE", Invoice #, status box & org details
 * - Two-column soft-tinted metadata cards: BILL TO (Invoiced To) & INVOICE DETAILS / PAYMENT DETAILS
 * - Clean table with Category, Description, VAT %, Tax, Total + Sub Total & dark teal TOTAL bar
 * - TRANSACTIONS section listing related payment rows (or shaded "No Related Transactions Found")
 * - Subtle rotated diagonal status watermark & centered "Thank you for your business." footer
 */
const generateInvoicePDF = (invoice, settings = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 36, autoFirstPage: true });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const forestTeal = '#0b3b3b';
      const brightEmerald = '#00b87c';
      const darkText = '#0f172a';
      const mutedText = '#64748b';
      const softCardBg = '#f4f7f8';
      const rowStripeBg = '#f8fafc';
      const borderColor = '#cbd5e1';
      const lightLine = '#e2e8f0';

      const isSub = invoice.invoiceCategory === 'subscription';
      const companyName = isSub ? 'MakaziFlow (AfriNexTech)' : (settings?.companyName || settings?.orgName || '').trim();
      const landlordName = isSub ? '' : (settings?.landlordName || '').trim();
      const propName = isSub ? '' : (invoice.propertyName || '').trim();
      const businessName = isSub
        ? 'MakaziFlow by AfriNexTech'
        : (companyName || propName || landlordName || 'MakaziFlow Property Management');
      const businessEmail = isSub
        ? (BUSINESS_CONFIG.email || 'info@makaziflow.co.ke')
        : (settings?.orgEmail || BUSINESS_CONFIG.supportEmail || 'support@makaziflow.co.ke').trim();
      const businessPhone = isSub
        ? (BUSINESS_CONFIG.phone || '+254 790 264 792')
        : (settings?.orgPhone || '').trim();
      const businessAddress = isSub
        ? (BUSINESS_CONFIG.address || 'Busia, Kenya')
        : (settings?.orgAddress || '').trim();
      const taxId = (settings?.taxId || '').trim();
      const currency = settings?.currency || invoice.currency || 'KES';

      const invRef = String(invoice.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`);
      const issuedDt = new Date(invoice.issuedAt || invoice.createdAt || Date.now());
      const dueDt = new Date(invoice.dueDate || issuedDt);
      const formattedTotal = Number(invoice.totalAmount || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      const fmtMoney = (v) =>
        `${currency} ${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

      const unitInfo = String(invoice.unitNumber || invoice.unitId?.unitNumber || '').trim();
      const invoicePurpose = resolveInvoicePurposeLabel(invoice);
      const explicitInvoicePurpose = isSub
        ? invoicePurpose
        : formatExplicitPurposeLabel(invoicePurpose, { asInvoice: true });

      const rawStatus = String(invoice.status || 'OPEN').toUpperCase();
      const isPaid = ['PAID', 'COMPLETED', 'CONFIRMED'].includes(rawStatus);
      const statusLabel = isPaid ? 'PAID' : (rawStatus === 'OPEN' ? 'PAYMENT DUE' : rawStatus);
      const statusColor = isPaid
        ? '#059669'
        : rawStatus === 'PARTIAL'
        ? '#d97706'
        : rawStatus === 'OVERDUE'
        ? '#dc2626'
        : forestTeal;

      // ─── 1. TOP ACCENT BAR ─────────────────────────────────────────────────
      const topGrad = doc.linearGradient(0, 0, 595, 0);
      topGrad.stop(0, '#00c48c').stop(0.6, '#00a99d').stop(1, forestTeal);
      doc.rect(0, 0, 595, 8).fill(topGrad);

      // ─── 2. HEADER ROW: BRAND / LANDLORD LEFT | "INVOICE" & ORG META RIGHT ──
      const headerTopY = 28;
      const customLogoBuffer = !isSub ? decodeLogoDataUrl(settings?.orgLogo) : null;
      let drewLogo = false;
      if (customLogoBuffer) {
        try {
          doc.image(customLogoBuffer, 36, headerTopY, { fit: [130, 44] });
          drewLogo = true;
        } catch {
          drewLogo = false;
        }
      } else if (isSub && fs.existsSync(DEFAULT_LOGO_PATH)) {
        try {
          doc.image(DEFAULT_LOGO_PATH, 36, headerTopY, { fit: [140, 46] });
          drewLogo = true;
        } catch {
          drewLogo = false;
        }
      }
      if (!drewLogo) {
        doc.font('Helvetica-Bold').fontSize(18).fillColor(forestTeal)
          .text(businessName.toUpperCase(), 36, headerTopY + 8, { width: 250 });
        if (!isSub && propName && propName.toLowerCase() !== businessName.toLowerCase()) {
          doc.font('Helvetica').fontSize(9).fillColor(mutedText)
            .text(`Property: ${propName}`, 36, doc.y + 4, { width: 250 });
        }
      } else if (!isSub && businessName) {
        doc.font('Helvetica-Bold').fontSize(9.5).fillColor(forestTeal)
          .text(businessName, 36, headerTopY + 52, { width: 250 });
        if (propName && propName.toLowerCase() !== businessName.toLowerCase()) {
          doc.font('Helvetica').fontSize(8).fillColor(mutedText)
            .text(`Property: ${propName}`, 36, headerTopY + 65, { width: 250 });
        }
      }

      // Right Side: Huge INVOICE + Invoice # + Status Pill + Company Info
      let rightY = 26;
      doc.font('Helvetica-Bold').fontSize(24).fillColor(forestTeal)
        .text('INVOICE', 320, rightY, { width: 239, align: 'right' });
      rightY += 27;

      doc.font('Helvetica').fontSize(9).fillColor(mutedText)
        .text(`Invoice #${invRef} · ${explicitInvoicePurpose}`, 280, rightY, { width: 279, align: 'right' });
      rightY += 16;

      // Status Pill Box
      const badgeW = Math.max(66, Math.min(115, statusLabel.length * 8 + 20));
      const badgeX = 559 - badgeW;
      doc.rect(badgeX, rightY, badgeW, 21).fillAndStroke('#ffffff', statusColor);
      doc.lineWidth(1);
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor(statusColor)
        .text(statusLabel, badgeX, rightY + 6, { width: badgeW, align: 'center' });
      rightY += 28;

      const rightInfoLines = [
        businessName,
        businessPhone ? `${businessPhone}` : '',
        businessEmail ? `${businessEmail}` : '',
        businessAddress ? `${businessAddress}` : '',
        isSub ? 'makaziflow.co.ke' : ''
      ].filter(Boolean);

      rightInfoLines.forEach((line) => {
        doc.font('Helvetica').fontSize(8).fillColor(mutedText)
          .text(line, 290, rightY, { width: 269, align: 'right' });
        rightY += 11;
      });

      let yPos = Math.max(rightY + 8, headerTopY + 84);
      doc.strokeColor(borderColor).lineWidth(0.75)
        .moveTo(36, yPos).lineTo(559, yPos).stroke();
      yPos += 14;

      // ─── 3. TWO-COLUMN SOFT CARDS: BILL TO | INVOICE & PAYMENT DETAILS ────
      const mpesa = !isSub ? resolveMpesaPaymentDetails(settings) : null;
      const rightDetailRows = [
        { label: 'Invoice Date', value: formatOrdinalDate(issuedDt) },
        { label: 'Due Date', value: formatOrdinalDate(dueDt) },
        { label: 'Billing Period', value: invoice.billingPeriod || `${String(issuedDt.getMonth() + 1).padStart(2, '0')}/${issuedDt.getFullYear()}` }
      ];

      if (!isSub && mpesa) {
        if (mpesa.mpesaType === 'Till') {
          if (mpesa.shortcode) {
            rightDetailRows.push({ label: 'Till Number:', value: mpesa.shortcode });
          }
        } else {
          if (mpesa.shortcode) {
            rightDetailRows.push({ label: 'Paybill Number:', value: mpesa.shortcode });
          }
          if (mpesa.showAccountNumber && mpesa.accountNumber) {
            rightDetailRows.push({ label: 'Account Number:', value: mpesa.accountNumber });
          }
        }
        if (businessPhone) {
          rightDetailRows.push({ label: 'Contact Phone:', value: businessPhone });
        }
      } else {
        rightDetailRows.push({
          label: 'Payment Method',
          value: invoice.paymentMethod || 'M-Pesa / Online'
        });
      }
      if (taxId) {
        rightDetailRows.push({ label: 'KRA / Tax PIN', value: taxId });
      }

      const leftLines = [];
      if (!isSub && (propName || unitInfo)) {
        leftLines.push(propName && unitInfo ? `${propName} — Unit ${unitInfo}` : (propName || `Unit ${unitInfo}`));
      }
      if (invoice.customerAddress) leftLines.push(String(invoice.customerAddress));
      if (invoice.customerPhone) leftLines.push(String(invoice.customerPhone));
      if (invoice.customerEmail) leftLines.push(String(invoice.customerEmail));
      if (invoice.customerKraPin) leftLines.push(`KRA PIN: ${invoice.customerKraPin}`);
      if (landlordName && !isSub && landlordName.toLowerCase() !== businessName.toLowerCase()) {
        leftLines.push(`Landlord: ${landlordName}`);
      }

      const leftContentH = 44 + leftLines.length * 12;
      const rightContentH = 26 + rightDetailRows.length * 14;
      const cardH = Math.max(92, leftContentH, rightContentH);

      // Draw Left Card: BILL TO / INVOICED TO
      doc.rect(36, yPos, 246, cardH).fill(softCardBg);
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor(forestTeal)
        .text('BILL TO · INVOICED TO', 48, yPos + 11, { width: 222 });
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor(darkText)
        .text(String(invoice.customerName || 'Valued Customer').toUpperCase(), 48, yPos + 24, { width: 222 });
      let leftCursorY = yPos + 38;
      leftLines.forEach((ln) => {
        doc.font('Helvetica').fontSize(8).fillColor(mutedText)
          .text(ln, 48, leftCursorY, { width: 222 });
        leftCursorY += 12;
      });

      // Draw Right Card: INVOICE DETAILS / PAYMENT DETAILS
      doc.rect(294, yPos, 265, cardH).fill(softCardBg);
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor(forestTeal)
        .text('INVOICE DETAILS · PAYMENT DETAILS', 306, yPos + 11, { width: 241 });
      let rightCursorY = yPos + 24;
      rightDetailRows.forEach((row) => {
        doc.font('Helvetica').fontSize(8).fillColor(mutedText)
          .text(row.label, 306, rightCursorY, { width: 105 });
        doc.font('Helvetica-Bold').fontSize(8).fillColor(darkText)
          .text(String(row.value || 'N/A'), 410, rightCursorY, { width: 137, align: 'right' });
        rightCursorY += 14;
      });

      yPos += cardH + 18;

      // ─── 4. ITEMS TABLE (INVOICE SUMMARY) ───────────────────────────────────
      doc.font('Helvetica-Bold').fontSize(9).fillColor(forestTeal)
        .text('INVOICE SUMMARY', 36, yPos);
      yPos += 14;

      doc.rect(36, yPos, 523, 24).fill(forestTeal);
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#ffffff')
        .text('Description', 46, yPos + 8, { width: 225 })
        .text('Category', 274, yPos + 8, { width: 82 })
        .text('VAT %', 358, yPos + 8, { width: 42, align: 'right' })
        .text('Tax', 404, yPos + 8, { width: 55, align: 'right' })
        .text('Total', 462, yPos + 8, { width: 87, align: 'right' });
      yPos += 24;

      const items = Array.isArray(invoice.items) && invoice.items.length > 0
        ? invoice.items
        : [{ category: invoicePurpose || 'Rent', description: explicitInvoicePurpose || 'Rental Charge', taxRate: invoice.vatRate || 0, taxAmount: invoice.taxAmount || 0, totalAmount: invoice.totalAmount || 0 }];

      items.forEach((it) => {
        const lineTotal = fmtMoney(it.totalAmount ?? it.amount ?? 0);
        const lineTax = Number(it.taxAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const itemCategory = normalizeCategoryTag(it.category, it.description) || invoicePurpose || 'Rent';
        const descText = String(it.description || 'Item');
        const descHeight = doc.fontSize(8.5).heightOfString(descText, { width: 222 });
        const rowH = Math.max(26, descHeight + 14);

        doc.rect(36, yPos, 523, rowH).fill('#ffffff');
        doc.strokeColor(lightLine).lineWidth(0.6)
          .moveTo(36, yPos + rowH).lineTo(559, yPos + rowH).stroke();

        doc.font('Helvetica').fontSize(8.5).fillColor(darkText)
          .text(descText, 46, yPos + 8, { width: 222 });
        doc.font('Helvetica-Bold').fontSize(8).fillColor(brightEmerald)
          .text(itemCategory, 274, yPos + 8, { width: 82 });
        doc.font('Helvetica').fontSize(8).fillColor(mutedText)
          .text(`${Number(it.taxRate || 0)}%`, 358, yPos + 8, { width: 42, align: 'right' })
          .text(lineTax, 404, yPos + 8, { width: 55, align: 'right' });
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor(darkText)
          .text(lineTotal, 462, yPos + 8, { width: 87, align: 'right' });

        yPos += rowH;
      });

      // Totals Section matching screenshot right-hand TOTAL dark bar
      yPos += 14;
      const subtotalVal = invoice.subtotal !== undefined && invoice.subtotal !== null ? invoice.subtotal : invoice.totalAmount;
      doc.font('Helvetica').fontSize(8.5).fillColor(mutedText)
        .text('Sub Total', 310, yPos, { width: 130, align: 'right' })
        .text(fmtMoney(subtotalVal), 445, yPos, { width: 105, align: 'right' });
      yPos += 15;

      if (Number(invoice.taxAmount || 0) > 0 || Number(invoice.vatRate || 0) > 0) {
        doc.font('Helvetica').fontSize(8.5).fillColor(mutedText)
          .text(`VAT (${Number(invoice.vatRate || 0)}%)`, 310, yPos, { width: 130, align: 'right' })
          .text(fmtMoney(invoice.taxAmount || 0), 445, yPos, { width: 105, align: 'right' });
        yPos += 16;
      }

      doc.rect(310, yPos, 249, 24).fill(forestTeal);
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#ffffff')
        .text('TOTAL', 322, yPos + 7, { width: 110, align: 'right' })
        .text(fmtMoney(invoice.totalAmount || 0), 438, yPos + 7, { width: 111, align: 'right' });
      yPos += 38;

      // ─── 5. TRANSACTIONS TABLE + FAINT DIAGONAL WATERMARK ──────────────────
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor(forestTeal)
        .text('TRANSACTIONS', 36, yPos);
      yPos += 15;

      doc.rect(36, yPos, 523, 22).fill(forestTeal);
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#ffffff')
        .text('Date', 46, yPos + 7, { width: 110 })
        .text('Type', 162, yPos + 7, { width: 115 })
        .text('Reference', 282, yPos + 7, { width: 165 })
        .text('Amount', 450, yPos + 7, { width: 99, align: 'right' });
      yPos += 22;

      const txns = Array.isArray(invoice.transactions) ? invoice.transactions : [];
      if (txns.length > 0) {
        txns.slice(0, 6).forEach((t, idx) => {
          doc.rect(36, yPos, 523, 22).fill(idx % 2 === 0 ? '#ffffff' : rowStripeBg);
          doc.strokeColor(lightLine).lineWidth(0.5)
            .moveTo(36, yPos + 22).lineTo(559, yPos + 22).stroke();
          const dtStr = t.date ? new Date(t.date).toLocaleDateString('en-KE') : 'N/A';
          const methodStr = String(t.method || t.type || 'Payment').slice(0, 22);
          const refStr = String(t.reference || t.providerReference || '—').slice(0, 28);
          doc.font('Helvetica').fontSize(8).fillColor(darkText)
            .text(dtStr, 46, yPos + 7, { width: 110 })
            .text(methodStr, 162, yPos + 7, { width: 115 })
            .text(refStr, 282, yPos + 7, { width: 165 });
          doc.font('Helvetica-Bold').fontSize(8).fillColor(darkText)
            .text(fmtMoney(t.amount || 0), 450, yPos + 7, { width: 99, align: 'right' });
          yPos += 22;
        });
      } else {
        doc.rect(36, yPos, 523, 24).fill(softCardBg);
        doc.font('Helvetica-Oblique').fontSize(8).fillColor(mutedText)
          .text('No Related Transactions Found', 36, yPos + 8, { width: 523, align: 'center' });
        yPos += 24;
      }

      // Diagonal faint watermark behind lower body
      doc.save();
      doc.opacity(0.08);
      doc.translate(310, Math.min(yPos + 45, 620));
      doc.rotate(-16);
      doc.font('Helvetica-Bold').fontSize(42).fillColor(statusColor)
        .text(statusLabel, -100, -20, { width: 220, align: 'center' });
      doc.restore();
      doc.opacity(1);

      yPos += 16;

      // Landlord Payment Footnote & KRA eTIMS Compliance Box
      if (!isSub && settings?.invoiceFootnote) {
        doc.rect(36, yPos, 523, 26).fill(rowStripeBg);
        doc.rect(36, yPos, 3, 26).fill(brightEmerald);
        doc.font('Helvetica').fontSize(8).fillColor(darkText)
          .text(String(settings.invoiceFootnote).trim(), 46, yPos + 8, { width: 503 });
        yPos += 32;
      }

      if (invoice.etimsStatus === 'validated' && invoice.etimsReceiptNo) {
        doc.rect(36, yPos, 523, 42).fill('#f0fdf4');
        doc.rect(36, yPos, 3, 42).fill('#16a34a');
        doc.font('Helvetica-Bold').fontSize(8).fillColor('#166534')
          .text('KRA eTIMS VALIDATED FISCAL INVOICE', 46, yPos + 7);
        doc.font('Helvetica').fontSize(7.5).fillColor('#15803d')
          .text(`CU Receipt No: ${invoice.etimsReceiptNo}  |  Signature: ${invoice.etimsSignature || 'Confirmed'}`, 46, yPos + 19)
          .text(`Verification Data: ${invoice.etimsQrData || ''}`, 46, yPos + 30);
        yPos += 48;
      }

      // ─── 6. CENTERED CORPORATE FOOTER ──────────────────────────────────────
      const footerY = Math.max(yPos + 12, 742);
      const boundedFooterY = Math.min(footerY, 754);
      doc.strokeColor(lightLine).lineWidth(0.75)
        .moveTo(36, boundedFooterY).lineTo(559, boundedFooterY).stroke();

      doc.font('Helvetica-Bold').fontSize(8.5).fillColor(forestTeal)
        .text('Thank you for your business.', 36, boundedFooterY + 9, { width: 523, align: 'center' });

      const footerCompanyLine = [
        businessName,
        'makaziflow.co.ke',
        businessEmail || 'info@makaziflow.co.ke',
        businessPhone || '+254 790 264 792'
      ].filter(Boolean).join('  |  ');

      doc.font('Helvetica').fontSize(7.5).fillColor(mutedText)
        .text(footerCompanyLine, 36, boundedFooterY + 22, { width: 523, align: 'center' })
        .text(`PDF Generated on ${formatOrdinalDate(new Date())}`, 36, boundedFooterY + 34, { width: 523, align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generateInvoicePDF };

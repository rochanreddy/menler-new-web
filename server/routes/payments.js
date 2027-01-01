import { Router } from 'express';
import crypto from 'crypto';

import { Lead } from '../models/Lead.js';
import { Order } from '../models/Order.js';
import { notify, resolveNotification } from '../utils/notify.js';
import { PROGRAM_PRICES, checkoutAmount, priceFor } from '../config/pricing.js';
import {
  createCashfreeOrder,
  getCashfreeOrder,
  verifyWebhookSignature,
  cashfreeConfigured,
  describePayment,
  CASHFREE_MODE,
} from '../utils/cashfree.js';
import { forwardLeadToCrm } from './leads.js';
import { deliverPackForOrder, deliverLibraryForOrder } from '../utils/packDelivery.js';
import { sendEnrolmentEmail } from '../utils/enrolmentEmail.js';
import { isAllowedPdf } from '../utils/pdfAttachments.js';
import { validateEmail } from '../utils/emailValidation.js';

const router = Router();

const FRONTEND_BASE = () =>
  (process.env.FRONTEND_URL || 'https://menler.in').split(',')[0].trim().replace(/\/+$/, '');
// Public URL of THIS API (for the webhook notify_url). Optional — the webhook
// can also be set globally in the Cashfree dashboard.
const API_PUBLIC_BASE = () => (process.env.API_PUBLIC_URL || '').replace(/\/+$/, '');

// Best-effort 10-digit Indian phone for Cashfree's customer_phone.
function cleanPhone(p) {
  const digits = String(p || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(-10);
}

/* Public: prices + mode for the frontend button labels (no secrets). */
router.get('/pricing', (_req, res) => {
  res.json({ mode: CASHFREE_MODE, configured: cashfreeConfigured(), prices: PROGRAM_PRICES });
});

/* Create a Cashfree order for a paid program or paid campaign. */
router.post('/cashfree/order', async (req, res) => {
  try {
    if (!cashfreeConfigured()) return res.status(503).json({ error: 'Payments are not configured.' });
    const body = req.body || {};
    const program = String(body.program || '').toLowerCase();
    // The browser sends only whether the pack was ticked and which add-on
    // files were picked; every price comes from our own config, so a tampered
    // request cannot change what is charged.
    const price = checkoutAmount(program, body.pack === true, body.addons);
    if (!price) return res.status(400).json({ error: 'Unknown or free program.' });

    const leadId = String(body.leadId || '').trim();
    let lead = null;

    if (leadId) {
      if (!/^[a-f\d]{24}$/i.test(leadId)) return res.status(400).json({ error: 'Invalid lead id.' });
      lead = await Lead.findById(leadId);
      if (!lead) return res.status(404).json({ error: 'Lead not found.' });
    }

    const name = String(body.name || lead?.name || '').trim();
    const email = String(body.email || lead?.email || '').trim();
    const phone = cleanPhone(body.phone || lead?.phone);
    const background = String(body.background || lead?.background || '').trim();
    const city = String(body.city || lead?.extra?.city || '').trim();
    // Asked by the background question: a student's college, a graduate's year.
    // Stored beside city in extra rather than folded into `background`, which
    // stays the categorical group the admin filter groups on.
    const college = String(body.college || lead?.extra?.college || '').trim();
    const gradYear = String(body.graduation_year || lead?.extra?.graduation_year || '').trim();
    const track = String(body.track || lead?.track || '').trim();
    if (!name || !email || phone.length !== 10) {
      return res.status(400).json({ error: 'Name, a valid email and a 10-digit phone are required.' });
    }
    const v = await validateEmail(email);
    if (!v.ok) return res.status(400).json({ error: v.reason });

    // Campaign checkout reuses the registration lead; fellowship enrolment creates one.
    if (!lead) {
      lead = await Lead.create({
        name, email, phone, background, track,
        program,
        source: `enrol-${program}`,
        cta_label: `Enrol: ${price.label}`,
        section: price.label,
        extra: { ...(city ? { city } : {}), ...(college ? { college } : {}), ...(gradYear ? { graduation_year: gradYear } : {}) },
      });
      forwardLeadToCrm(lead);
    }

    /* Which Library resource this ₹49 buys.
     *
     * Recorded on the ORDER, at the moment the order is created. It used to
     * exist only in the buyer's tab, which was handed back to the server after
     * checkout to trigger the email — so a closed tab or a redirect that never
     * completed left a paid order that nothing could fulfil, because nothing
     * anywhere knew which of the six playbooks had been bought. Stored here,
     * the webhook can deliver it without the browser taking part. */
    const wantsPdf = String(body.pdf || '').trim();
    const libraryPdf = wantsPdf && isAllowedPdf(wantsPdf) ? wantsPdf : '';
    /* Not rejected when it is missing. Vercel ships the browser in seconds and
     * Render takes minutes, so for a few minutes after a deploy this server
     * will be asked for orders by a page that predates the field. Refusing
     * those would turn a delivery bug into a checkout outage; instead the
     * order is taken as before and the browser's own delivery call still
     * covers it, exactly as it does today. */
    if (program === 'library' && !libraryPdf) {
      console.warn(`[library] order for ${email} has no resource recorded — delivery will depend on the buyer's browser`);
    }

    const orderId = `MNLR_${program.replace(/-/g, '_')}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const notifyBase = API_PUBLIC_BASE();
    // Back to the page the buyer paid from. The FDE course page moved off its
    // programme slug; /engineering only redirects there, and a redirect can
    // drop the order_id this address carries.
    const PROGRAM_PAGES = { engineering: '/ai-engineering' };
    // A fellowship paid for from its campaign page returns to that page's
    // thank-you, which looks the order up itself: /checkout needs details that
    // only exist in the tab the buyer left.
    const CAMPAIGN_THANKS = { engineering: '/campaign/ai-engineering/thank-you' };
    const returnPath = leadId
      ? (CAMPAIGN_THANKS[program] || '/checkout')
      : (PROGRAM_PAGES[program] || `/${program}`);

    const cf = await createCashfreeOrder({
      orderId,
      amount: price.amount,
      customer: { id: String(lead._id), name, email, phone },
      returnUrl: `${FRONTEND_BASE()}${returnPath}?order_id={order_id}`,
      notifyUrl: notifyBase ? `${notifyBase}/payments/cashfree/webhook` : undefined,
      // "Pay with UPI instead" after a failed card payment opens a UPI-only checkout.
      paymentMethods: body.method === 'upi' ? 'upi' : undefined,
    });

    await Order.create({
      order_id: orderId,
      program,
      amount: price.amount,
      status: 'CREATED',
      cf_payment_session_id: cf.payment_session_id || '',
      leadId: lead._id,
      customer_name: name, customer_email: email, customer_phone: phone,
      ...(libraryPdf ? { extra: { pdf: libraryPdf, resource: String(body.resource || '').trim() } } : {}),
      // The ₹49 add-ons this order pays for, so the admin can see what was bought.
      // `pack` marks the playbook pack as bought on top of a seat; delivery for a
      // programme that isn't a pack campaign itself reads it (packDelivery.js).
      ...((price.addons.length || price.pack) && !libraryPdf
        ? { extra: { ...(price.addons.length ? { addons: price.addons } : {}), ...(price.pack ? { pack: true } : {}) } }
        : {}),
    });

    // Mirror it onto the lead too, so the admin's Resource column says which
    // one was bought rather than leaving the row unexplained.
    if (libraryPdf && !lead.resource_pdf) {
      lead.resource_pdf = libraryPdf;
      if (body.resource) lead.resource = String(body.resource).trim();
      await lead.save();
    }

    res.status(201).json({
      order_id: orderId,
      payment_session_id: cf.payment_session_id,
      mode: CASHFREE_MODE,
    });
  } catch (err) {
    console.error('cashfree order error', err.data || err.message);
    res.status(500).json({ error: 'Could not start the payment. Please try again.' });
  }
});

/* Mark a paid order + its lead. Called from webhook and status check.
 *
 * `payment` is the raw Cashfree payment object when there is one. How the money
 * arrived — UPI, card, EMI — exists only in that payload; the order we created
 * knows nothing about it, so if it isn't captured here the admin panel can only
 * ever say "Cashfree". */
async function markPaid(order, cfPaymentId, payment) {
  if (!order || order.status === 'PAID') return;
  // A failed attempt on this order that was then paid needs no follow-up.
  resolveNotification(`pay:${order.order_id}`);
  order.status = 'PAID';
  order.paid_at = new Date();
  const info = describePayment(payment);
  if (cfPaymentId || info) {
    order.extra = {
      ...(order.extra || {}),
      // Cashfree's transaction id — shown in the admin panel.
      ...(cfPaymentId ? { cf_payment_id: String(cfPaymentId) } : {}),
      ...(info ? { payment_method: info.label, payment: info } : {}),
    };
    order.markModified('extra');
  }
  await order.save();
  if (order.leadId) {
    const lead = await Lead.findById(order.leadId);
    if (lead) {
      lead.checkout_completed = true;
      lead.checkout_at = new Date();
      lead.verified = true;
      lead.extra = { ...(lead.extra || {}), paid_amount: order.amount, order_id: order.order_id };
      await lead.save();
      forwardLeadToCrm(lead);
    }
  }

  // Tell a fellowship buyer their payment arrived. Not awaited, like the
  // deliveries below.
  sendEnrolmentEmail(order)
    .then((r) => { if (r.sent) console.log(`[enrol-email] sent to ${r.to} for ${order.order_id}`); })
    .catch((e) => console.error(`[enrol-email] failed for ${order.order_id}:`, e.message));

  // Deliver whatever this payment bought from here rather than from the
  // buyer's browser — a campaign's playbook pack, or a single Library
  // resource. Deliberately not awaited into the caller's failure path: a mail
  // problem must never make the webhook look unhandled to Cashfree, or it will
  // retry the whole payment event.
  deliverPackForOrder(order)
    .then((r) => { if (r.sent) console.log(`[pack] sent ${r.sent} files to ${r.to} for ${order.order_id}`); })
    .catch((e) => console.error(`[pack] delivery failed for ${order.order_id}:`, e.message));

  deliverLibraryForOrder(order)
    .then((r) => { if (r.sent) console.log(`[library] sent ${r.pdf} to ${r.to} for ${order.order_id}`); })
    .catch((e) => console.error(`[library] delivery failed for ${order.order_id}:`, e.message));
}

/* Webhook — Cashfree posts payment events here. Verify on the RAW body. */
router.post('/cashfree/webhook', async (req, res) => {
  try {
    const signature = req.get('x-webhook-signature');
    const timestamp = req.get('x-webhook-timestamp');
    if (!verifyWebhookSignature(signature, req.rawBody, timestamp)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
    const data = (req.body && req.body.data) || {};
    const orderId = data.order?.order_id || data.order_id;
    const status = (data.payment?.payment_status || data.order?.order_status || '').toUpperCase();
    if (orderId) {
      const order = await Order.findOne({ order_id: orderId });
      if (order) {
        if (status === 'SUCCESS' || status === 'PAID') {
          await markPaid(order, data.payment?.cf_payment_id, data.payment);
        } else if ((status === 'FAILED' || status === 'USER_DROPPED') && order.status === 'CREATED') {
          order.status = 'FAILED';
          await order.save();
          const dropped = status === 'USER_DROPPED';
          const reason = data.payment?.payment_message || data.error_details?.error_description || '';
          const who = [order.customer_name || 'A student', order.customer_phone].filter(Boolean).join(' · ');
          notify({
            kind: dropped ? 'payment_dropped' : 'payment_failed',
            key: `pay:${order.order_id}`,
            title: dropped ? 'Checkout abandoned' : 'Payment failed',
            detail: `${who} · ${order.program || 'payment'} · ₹${Number(order.amount || 0).toLocaleString('en-IN')}${reason ? ` · ${reason}` : ''}`,
            meta: { order_id: order.order_id, email: order.customer_email, phone: order.customer_phone, program: order.program, amount: order.amount },
          });
        }
      }
    }
    res.json({ ok: true }); // 200 so Cashfree doesn't retry a handled event
  } catch (err) {
    console.error('cashfree webhook error', err.message);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

/* Confirm an order's status (frontend calls this after checkout closes). */
router.get('/cashfree/status/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ order_id: req.params.orderId });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    // Webhook may lag / be unreachable (localhost) — confirm directly with Cashfree.
    if (order.status !== 'PAID' && cashfreeConfigured()) {
      try {
        const cf = await getCashfreeOrder(order.order_id);
        if ((cf.order_status || '').toUpperCase() === 'PAID') await markPaid(order);
      } catch { /* fall back to local status */ }
    }
    res.json({ order_id: order.order_id, status: order.status, program: order.program, amount: order.amount });
  } catch (err) {
    console.error('cashfree status error', err.message);
    res.status(500).json({ error: 'Could not fetch status' });
  }
});

export default router;

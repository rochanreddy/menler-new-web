/**
 * "Your payment is received and your seat is booked": sent to the buyer when a
 * fellowship payment is confirmed. Called from markPaid (routes/payments.js),
 * so it covers the campaign checkout and the Enrol popup on the course page.
 *
 * It is a payment confirmation, not a tax invoice: invoices stay in the admin
 * for Menler's records (utils/invoice.js).
 */
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Order } from '../models/Order.js';
import { PROGRAM_PRICES } from '../config/pricing.js';
import { sendMail, isMailConfigured } from './email.js';
import { FDE_START } from '../../src/data/fdeCurriculum.js';
import { MENLER_WHATSAPP_URL } from '../../src/data/communityLinks.js';

const TPL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'emails', 'enrolment-confirmed.html');

// Programmes whose buyers get this email. Add one here to switch it on.
const PROGRAMMES = {
  engineering: {
    start: FDE_START.label,
    format: '12 weeks, live online',
    curriculum: 'https://menler.in/pdfs/Menler_AI_FDE_Fellowship_Curriculum.pdf',
  },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Build the message, or null for a programme that has none. Separate from sending so it can be checked. */
export async function renderEnrolmentEmail(order) {
  const key = String(order?.program || '').toLowerCase();
  const p = PROGRAMMES[key];
  if (!p) return null;

  const programme = PROGRAM_PRICES[key].label;
  const first = String(order.customer_name || '').trim().split(/\s+/)[0] || 'there';
  const amount = `₹${Number(order.amount || 0).toLocaleString('en-IN')}`;
  const pack = Boolean(order.extra?.pack);
  const paidOn = new Date(order.paid_at || Date.now())
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

  const rows = [
    ['Programme', programme],
    ...(pack ? [['Also included', 'Complete Claude Playbook Pack']] : []),
    ['Class starts', p.start],
    ['Format', p.format],
    ['Amount paid', amount],
    ['Paid on', paidOn],
    ...(order.extra?.payment_method ? [['Paid by', order.extra.payment_method]] : []),
    ['Order ID', order.order_id],
  ];
  const packLine = 'Your six Claude playbooks are coming in a separate email.';

  const tags = {
    first_name: esc(first),
    programme: esc(programme),
    amount: esc(amount),
    start: esc(p.start),
    curriculum: p.curriculum,
    community: MENLER_WHATSAPP_URL,
    rows: rows.map(([k, v]) => `<tr>
              <td valign="top" style="padding:11px 8px 11px 18px; font-size:14px; line-height:1.5; color:#5F5B80; border-bottom:1px solid #E6E3F9; white-space:nowrap;">${esc(k)}</td>
              <td valign="top" align="right" style="padding:11px 18px 11px 8px; font-size:14px; line-height:1.5; font-weight:700; color:#211B4C; border-bottom:1px solid #E6E3F9; word-break:break-word;">${esc(v)}</td>
            </tr>`).join('\n            '),
    pack_line: pack ? `
          <p style="margin:22px 0 0; font-size:16px; line-height:1.8; color:#1F2430;">
            ${packLine}
          </p>` : '',
  };
  // One pass, so a buyer's name can never be read as a tag itself.
  const html = (await fsp.readFile(TPL, 'utf8')).replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => tags[k] ?? m);

  const text = [
    `Dear ${first},`, '',
    `We've received your payment of ${amount}, and your seat in the ${programme} is booked. Welcome to Menler.`, '',
    ...rows.map(([k, v]) => `${k}: ${v}`), '',
    `Our admissions team will call you within 24 hours to welcome you and take you through onboarding. Class starts on ${p.start}.`, '',
    ...(pack ? [packLine, ''] : []),
    `See the curriculum: ${p.curriculum}`,
    `Join the WhatsApp community: ${MENLER_WHATSAPP_URL}`, '',
    'Please keep this email as your payment confirmation. For any question, write to support@menler.in with your order ID.', '',
    'See you in class.', '', 'Menler', 'Your turning point in the AI era',
  ].join('\n');

  return { subject: `Payment received: your ${programme} seat is booked`, html, text };
}

/**
 * Send it, once per order. The Cashfree webhook and the browser's status check
 * can both confirm the same payment within a moment of each other, so the order
 * is claimed in the database first and only the winner sends. A failed send
 * releases the claim; sendMail has already alerted the team by then.
 */
export async function sendEnrolmentEmail(order) {
  const to = String(order?.customer_email || '').trim();
  if (!to) return { sent: 0, reason: 'no email address on the order' };
  const msg = await renderEnrolmentEmail(order);
  if (!msg) return { sent: 0, reason: 'this programme has no enrolment email' };
  if (!isMailConfigured()) return { sent: 0, reason: 'mailer not configured' };

  const claim = await Order.updateOne({ _id: order._id, enrol_email_at: null }, { $set: { enrol_email_at: new Date() } });
  if (!claim.modifiedCount) return { sent: 0, reason: 'already sent' };
  try {
    await sendMail({ to, ...msg });
  } catch (err) {
    await Order.updateOne({ _id: order._id }, { $set: { enrol_email_at: null } }).catch(() => {});
    throw err;
  }
  return { sent: 1, to };
}

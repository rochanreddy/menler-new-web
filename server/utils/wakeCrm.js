/**
 * Knocks on our CRM's door when a lead or a payment is saved.
 *
 * The CRM reads both from the database by itself, but on Render's free plan it
 * goes to sleep when nobody has it open, and then reads nothing: in December
 * 2026 leads waited there for three days. Any request wakes it, and it reads
 * what is waiting as soon as it is up. Nothing about the lead is sent.
 */
const URL = (process.env.CRM_API_URL || 'https://menler-crm.onrender.com').trim().replace(/\/+$/, '');
const EVERY = 60_000;
let last = 0;

export function wakeCrm() {
  // RENDER is set by Render itself, so tests and local runs never call the live CRM.
  if (!process.env.RENDER || process.env.CRM_API_URL === 'off' || Date.now() - last < EVERY) return;
  last = Date.now();
  fetch(`${URL}/health`, { signal: AbortSignal.timeout(90_000) }).catch((err) => console.warn('[crm] could not be woken:', err.message));
}

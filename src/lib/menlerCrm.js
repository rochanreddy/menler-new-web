// Our own CRM, taking over from Amplifeed one job at a time. Nothing here does
// anything until these are set in Vercel:
//   VITE_CRM_URL    the CRM's API address: notes which pages a visitor opens
//   VITE_OTP_FROM   "crm": one-time codes come from the CRM instead of Amplifeed
export const CRM_URL = String(import.meta.env.VITE_CRM_URL || '').trim().replace(/\/+$/, '');
export const CODES_FROM_CRM = !!CRM_URL && import.meta.env.VITE_OTP_FROM === 'crm';

export function startVisits() {
  if (!CRM_URL || import.meta.env.DEV) return;
  const s = document.createElement('script');
  s.src = `${CRM_URL}/api/track/visit.js`;
  s.async = true;
  document.body.appendChild(s);
}

/** This browser's id in the CRM, sent with a form so the pages they read show on the lead. */
export const visitorId = () => (typeof window !== 'undefined' && window.MenlerVisitor) || undefined;

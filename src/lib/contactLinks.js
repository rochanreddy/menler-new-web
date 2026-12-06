/* One-click WhatsApp and call buttons for a phone number in the admin tables.
 *
 * Numbers arrive however people typed them ("98765 43210", "+91-98765…",
 * "098765…"), so they are reduced to digits and, when they look like a plain
 * Indian mobile, given the 91 prefix wa.me needs. Anything else is passed
 * through as typed digits rather than guessed at. */

export function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d.length >= 10 ? d : '';
}

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';

/** Opening line for someone who filled a form but has not paid. */
export function leadMessage(name, program) {
  const hi = firstName(name) ? `Hi ${firstName(name)}` : 'Hi';
  return program
    ? `${hi}, this is the menler team. You had shown interest in the ${program}. Do you have a few minutes to talk about it? Happy to answer any questions.`
    : `${hi}, this is the menler team. You had reached out to us on our website. How can we help you?`;
}

/** Opening line for someone who has already paid. */
export function buyerMessage(name, program) {
  const hi = firstName(name) ? `Hi ${firstName(name)}` : 'Hi';
  return `${hi}, this is the menler team. Thank you for joining ${program ? `the ${program}` : 'menler'}! Reaching out to help you get started.`;
}

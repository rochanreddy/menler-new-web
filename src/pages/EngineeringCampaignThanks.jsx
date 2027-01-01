import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import MenlerWordmark from '../components/common/MenlerWordmark';
import Seo from '../components/common/Seo';
import { getPaymentStatus } from '../services/paymentService';
import { FDE_START } from '../data/fdeCurriculum';
import { formatINR } from '../data/pricing';
import { MENLER_WHATSAPP_URL } from '../data/communityLinks';
import { SUPPORT_EMAIL } from '../data/socialLinks';
import '../styles/fde-campaign.css';

/* /campaign/ai-engineering/thank-you
 *
 * One page, reached three ways:
 *   from checkout after paying     → router state carries the confirmed payment
 *   back from a bank or UPI app    → ?order_id=…, looked up on our server
 *   "Talk to admissions first"     → an application, nothing paid
 * It only says "paid" when our server has confirmed the money. The ?paid=1 in
 * the address is for ad conversion rules and is never trusted here. */

const PROGRAM = 'AI FDE Fellowship';
const CURRICULUM = '/pdfs/Menler_AI_FDE_Fellowship_Curriculum.pdf';

// Report the sale to the ad platforms once per order, however often the page is reloaded.
function trackPurchase({ orderId, amount }) {
  const key = `paid_${orderId}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    if (typeof window.fbq === 'function') window.fbq('track', 'Purchase', { value: amount, currency: 'INR', content_name: PROGRAM });
    if (typeof window.gtag === 'function') window.gtag('event', 'purchase', { transaction_id: orderId, value: amount, currency: 'INR', items: [{ item_name: PROGRAM }] });
  } catch { /* a blocked pixel or storage must never break the page */ }
}

const TICK = (
  <svg className="fd-ty-tick" viewBox="0 0 52 52" aria-hidden="true">
    <circle cx="26" cy="26" r="24" />
    <path d="M15.5 26.5 L23 34 L37 19" />
  </svg>
);

export default function EngineeringCampaignThanks() {
  const { state, search } = useLocation();
  const applicant = state?.applicant || {};
  const first = (applicant.name || '').trim().split(/\s+/)[0];
  const returned = state?.paid ? '' : new URLSearchParams(search).get('order_id') || '';

  const [paid, setPaid] = useState(state?.paid || null);
  const [checking, setChecking] = useState(Boolean(returned));
  const [round, setRound] = useState(0); // "Check again"

  useEffect(() => {
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, []);

  // Back from a bank page: ask our server, which asks Cashfree. UPI can lag.
  useEffect(() => {
    if (!returned) return undefined;
    let live = true;
    (async () => {
      for (let i = 0; i < 8 && live; i += 1) {
        try {
          const s = await getPaymentStatus(returned);
          if (s?.status === 'PAID') {
            if (live) { setPaid({ orderId: s.order_id, amount: s.amount }); setChecking(false); }
            return;
          }
        } catch { /* a failed check is not a failed payment */ }
        await new Promise((r) => setTimeout(r, 3000));
      }
      if (live) setChecking(false);
    })();
    return () => { live = false; };
  }, [returned, round]);

  useEffect(() => { if (paid?.orderId) trackPurchase(paid); }, [paid]);

  const unpaidReturn = returned && !paid;

  if (unpaidReturn) {
    return (
      <div className="fd">
        <Seo title="Your payment | Menler" noindex />
        <nav className="fd-nav"><MenlerWordmark theme="dark" size={18} /></nav>
        <section className="fd-ty" style={{ minHeight: '100vh' }}>
          <div className="fd-ty-top" aria-live="polite">
            {checking && <div className="fd-ty-wait" aria-hidden="true" />}
            <h1>{checking ? 'Confirming your payment' : 'Your payment isn’t confirmed yet'}</h1>
            <p className="fd-ty-lead">
              {checking
                ? 'This usually takes a few seconds. Please keep this page open.'
                : 'If money left your account, it usually confirms within a few minutes, so check again before you pay a second time. If nothing was charged, you can go back and try again.'}
            </p>
            {!checking && (
              <div className="fd-ty-acts">
                <button type="button" className="fd-hero-cta" onClick={() => { setChecking(true); setRound((n) => n + 1); }}>Check again</button>
                <a className="fd-hero-cta ghost" href="/campaign/ai-engineering">Back to the fellowship</a>
              </div>
            )}
            <p className="fd-ty-help">Need help? Email <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Payment help · ${returned}`)}`}>{SUPPORT_EMAIL}</a> with order <b style={{ overflowWrap: 'anywhere' }}>{returned}</b>.</p>
          </div>
        </section>
      </div>
    );
  }

  const phone = applicant.phone ? <> on <b>{applicant.phone}</b></> : null;
  const rows = [
    applicant.name && ['Name', applicant.name],
    ['Starts', FDE_START.label],
    ['Format', '12 weeks, live online'],
    paid && ['Amount paid', formatINR(paid.amount)],
    paid?.pack && ['Playbooks', 'Claude Playbook Pack'],
    paid?.orderId && ['Order ID', paid.orderId, 'sm'],
  ].filter(Boolean);

  const steps = paid ? [
    ['Admissions calls you within 24 hours', 'They welcome you and take you through onboarding.'],
    paid.pack
      ? ['Check your inbox for the playbooks', 'All six are on their way to your email. Look in spam if you can’t see them.']
      : ['Read the curriculum', 'See what you’ll build each week before class begins.'],
    [`Class starts ${FDE_START.label}`, 'Live with your mentors, in a small pod of five.'],
  ] : [
    ['Admissions calls you within 24 hours', 'Ask about the programme, EMI and scholarships.'],
    ['Pick the plan that suits you', 'They help you choose how to pay and confirm your seat.'],
    [`Class starts ${FDE_START.label}`, 'Live with your mentors, in a small pod of five.'],
  ];

  return (
    <div className="fd">
      <Seo title={paid ? "You're enrolled | Menler" : 'Application received | Menler'} noindex />
      <nav className="fd-nav">
        <MenlerWordmark theme="dark" size={18} />
        <span className="fd-nav-status"><span className="fd-nav-dot" />{paid ? 'Enrolled' : 'Applied'}</span>
      </nav>
      <section className="fd-ty" style={{ minHeight: '100vh' }}>
        <div className="fd-ty-in">
          <div className="fd-ty-top">
            {TICK}
            <h1>{paid
              ? <>You’re in{first ? `, ${first}` : ''}. <em>Welcome aboard.</em></>
              : <>Thank you{first ? `, ${first}` : ''}. <em>We’ve got your application.</em></>}</h1>
            <p className="fd-ty-lead">
              {paid
                ? <>Your payment is confirmed and your seat in the <b>{PROGRAM}</b> is booked. We’re emailing your confirmation{applicant.email ? <> to <b>{applicant.email}</b></> : null}.</>
                : <>Our admissions team will call you{phone} within 24 hours about the <b>{PROGRAM}</b>.</>}
            </p>
          </div>

          <div className="fd-ty-grid">
            <div className="fd-ty-pass">
              <div className="fd-ty-pass-h">
                <small>{paid ? 'Your seat' : 'Your application'}</small>
                <span className="fd-ty-badge">{paid ? 'Paid' : 'Received'}</span>
              </div>
              <h2>{PROGRAM}</h2>
              <dl className="fd-ty-rows">
                {rows.map(([k, v, c]) => <div key={k} className={c}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
            </div>
            <div className="fd-ty-next">
              <h2>What happens next</h2>
              <ol>
                {steps.map(([t, d], i) => <li key={t}><span aria-hidden="true">{i + 1}</span><b>{t}</b><p>{d}</p></li>)}
              </ol>
            </div>
          </div>

          <div className="fd-ty-acts">
            <a className="fd-hero-cta" href={MENLER_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Join the WhatsApp community</a>
            <a className="fd-hero-cta ghost" href={CURRICULUM} target="_blank" rel="noopener noreferrer">See the curriculum</a>
          </div>
          <p className="fd-ty-help">Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>{paid ? ' and keep your order ID handy' : ''}.</p>
        </div>
      </section>
    </div>
  );
}

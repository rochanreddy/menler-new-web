import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import MenlerWordmark from '../components/common/MenlerWordmark';
import Reveal from '../components/common/Reveal';
import Seo from '../components/common/Seo';
import { ThankYou } from '../components/campaign/CampaignApply';
import { useToast } from '../components/common/Toast';
import { verifySmsOtp, verifyEmailOtp } from '../lib/amplifeedOtp';
import { COUNTRY_CODES } from '../data/countryCodes';
import { submitLead } from '../services/leadService';
import BackgroundField from '../components/forms/BackgroundField';
import CardDeal from '../components/ui/CardDeal';
import { SOCIAL_LINKS, SUPPORT_EMAIL, SUPPORT_MAIL_HREF } from '../data/socialLinks';
import '../styles/kickstarter-campaign2.css';

const STATS = [
  { n: '14', l1: 'Days', l2: 'Of curriculum' },
  { n: '4', l1: 'Live', l2: 'Sessions' },
  { n: '10+', l1: 'AI Tools', l2: 'Hands-on' },
  { n: '5', l1: 'Projects', l2: 'You Ship' },
  { n: '1', l1: 'Fluency', l2: 'Certificate' },
];

const AUDIENCE = [
  { t: 'School students', d: 'Class 10–12 who want to be AI-fluent before college.', tag: 'Ages 15–18', fg: '#D4A45A', bg: 'rgba(186,117,23,0.1)',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg> },
  { t: 'College students', d: 'Any discipline. Stand out at internships and placements.', tag: 'Any stream', fg: '#A78BFA', bg: 'rgba(167,139,250,0.1)',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></svg> },
  { t: 'Professionals new to AI', d: 'Catch up fast. Without coding. Without overwhelm.', tag: 'No code needed', fg: '#34D399', bg: 'rgba(52,211,153,0.1)',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /><path d="M12 12v.01" /></svg> },
  { t: "Founders' first AI hire", d: 'First AI person at a startup? Get the toolkit fast.', tag: 'Startup-ready', fg: '#F87171', bg: 'rgba(248,113,113,0.1)',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></svg> },
  { t: 'Parents & educators', d: 'Be the AI guide for your kids and your classroom.', tag: 'Family & school', fg: '#D4A45A', bg: 'rgba(212,164,90,0.08)',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg> },
];

const UNSURE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
);

// Card faces read --deal-* so the copy filled with the amber light switches to white type.
const AUDIENCE_CARDS = [
  ...AUDIENCE,
  { t: 'Not sure yet?', d: 'Apply anyway. Our team will call and tell you honestly if it fits.', tag: 'Free call', icon: UNSURE_ICON },
].map((a) => ({
  label: `${a.t}: ${a.d}`,
  content: (
    <div className="kc2-dc">
      <div className="kc2-dc-in">
        <span className="kc2-dc-icon">{a.icon}</span>
        <div>
          <span className="kc2-dc-t">{a.t}</span>
          <span className="kc2-dc-d">{a.d}</span>
          <span className="kc2-dc-tag">{a.tag}</span>
        </div>
      </div>
    </div>
  ),
}));

const MODULES = [
  { n: 'Module 1', t: 'AI Foundations + Claude OS', lessons: ['The AI Landscape', 'Claude OS : three interfaces', 'Prompting Fundamentals', 'AI Workflow Thinking'], build: 'Personal AI Operating System' },
  { n: 'Module 2', t: 'Claude Power Layers', lessons: ['Claude Skills & Connectors', 'Claude Projects', 'Research Intelligence', 'AI Creatives'], build: 'Study planner agent + Content engine' },
  { n: 'Module 3', t: 'Automation Systems', lessons: ['Claude Schedules & Routines', 'Claude for Data', 'External Automation : Zapier, n8n'], build: 'Automation Suite' },
  { n: 'Module 4', t: 'Vibe Coding & Demo Day', lessons: ['Vibe Coding', 'Capstone Build Sprint', 'Demo Day', 'AI-Native Career Positioning'], build: 'AI-Powered Capstone Project' },
];

const FAQS = [
  { q: 'What is the Menler Gen AI Kickstarter?', a: "The Gen AI Kickstarter is Menler's 14-day AI course for complete beginners. You get hands-on with 10+ AI tools, complete 5 builds and earn a fluency certificate — designed for students and professionals starting from zero." },
  { q: 'How long is it and what does it cost?', a: 'It runs for 14 days with 4 live sessions across 2 weekends. The fee is ₹4,999 — one-time, all taxes included. Group discounts are available for 5 or more learners from the same college or company.' },
  { q: 'Will I get recordings?', a: 'Yes. Every live session is recorded and uploaded to your Menler LMS dashboard at lms.menler.in. You can rewatch any lesson at your own pace, any time. Access stays with you.' },
  { q: 'What is the Claude Pro account for?', a: 'Claude Pro gives you the full Claude experience — Projects, Skills, Connectors, Routines, and extended context — so you can build all 5 portfolio projects without hitting free-tier limits. It is included in your fee for the duration of the programme.' },
  { q: 'Are there any prerequisites?', a: "None. If you can use a smartphone and join a Zoom call, you're ready. No coding, no prior AI experience needed." },
  { q: 'What language is the programme in?', a: 'Primary instruction in English. Hindi explanations available on request.' },
  { q: 'What can I do after the Kickstarter?', a: 'Most learners move on to a longer programme. Kickstarter alumni get a 30% scholarship to the AI Generalist Fellowship or the AI FDE Fellowship.' },
  { q: 'Is the certificate recognised?', a: 'Yes. Menler certificates are verifiable and backed by industry-recognised standards, including MSME, Skill India, and ISO accreditations. They signal practical AI capability and portfolio-backed learning.' },
  { q: 'Will I get a refund if it\'s not a fit?', a: 'Once access to the program has been activated, fees are non-refundable. A full refund will be issued only if course access is not provided.' },
];

/* ── Orange stroke-only line art icons for background decoration ── */
const DECO_ICONS = {
  laptop: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="10" y="12" width="44" height="30" rx="3" /><path d="M4 46h56" /><path d="M24 42h16v4H24z" />
    </svg>
  ),
  code: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20,18 8,32 20,46" /><polyline points="44,18 56,32 44,46" /><line x1="36" y1="12" x2="28" y2="52" />
    </svg>
  ),
  pen: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M44 8l12 12-32 32H12V40z" /><path d="M36 16l12 12" />
    </svg>
  ),
  bulb: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 44v4a8 8 0 0 0 16 0v-4" /><path d="M32 8a16 16 0 0 0-10 28.4c1.6 1.6 2 3.2 2 5.6h16c0-2.4.4-4 2-5.6A16 16 0 0 0 32 8z" />
      <path d="M26 52h12" />
    </svg>
  ),
  brain: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 56V32" /><path d="M32 32c-6-2-14 0-16 8s2 14 8 16" /><path d="M32 32c6-2 14 0 16 8s-2 14-8 16" />
      <path d="M32 32c-8 0-16-6-14-14s10-12 14-10" /><path d="M32 32c8 0 16-6 14-14s-10-12-14-10" />
    </svg>
  ),
  chat: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 12h48v32H24L12 52V44H8z" rx="4" /><path d="M20 24h24M20 32h16" />
    </svg>
  ),
  rocket: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 8c0 0-16 8-16 32l8 8 8-4 8 4 8-8c0-24-16-32-16-32z" />
      <circle cx="32" cy="28" r="4" /><path d="M16 40l-6 10 10-2" /><path d="M48 40l6 10-10-2" />
    </svg>
  ),
  gear: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="32" cy="32" r="10" /><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6" />
    </svg>
  ),
};

function DecoIcon({ icon, style, className = '' }) {
  return (
    <span className={`kc2-deco ${className}`} style={style} aria-hidden="true">
      {DECO_ICONS[icon]}
    </span>
  );
}

const ORBIT_TOOLS = [
  { name: 'Claude', logo: '/logos/claude.svg' },
  { name: 'ChatGPT', logo: '/logos/chatgpt.webp' },
  { name: 'Gemini', logo: '/logos/gemini.webp' },
  { name: 'Perplexity', logo: '/logos/perplexity.svg' },
  { name: 'NotebookLM', logo: '/logos/google-notebook-lm.webp' },
  { name: 'Notion', logo: '/logos/notion.webp' },
  { name: 'Canva AI', logo: '/logos/canva.webp' },
  { name: 'ElevenLabs', logo: '/logos/elevenlabs.png' },
  { name: 'Runway', logo: '/logos/runway.webp' },
  { name: 'Zapier', logo: '/logos/zapier.webp' },
  { name: 'Lovable', logo: '/logos/lovable-logo.webp' },
  { name: 'Midjourney', logo: '/logos/midjourney.webp' },
  { name: 'n8n', logo: '/logos/n8n.webp' },
];

const ORBIT_STATS = ['10+ AI tools', '5 real builds', '4 live sessions', '1 certificate'];

function OrbitSection() {
  const wrapRef = useRef(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const raw = travel > 0 ? -rect.top / travel : 1;
      setProgress(Math.max(0, Math.min(1, raw)));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    measure();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Fill completes at 85% of the pinned scroll, so the full set holds on screen before release.
  const p = Math.min(1, progress / 0.85);
  const n = ORBIT_TOOLS.length;
  const shownIcons = Math.ceil(p * n);
  const shownStats = Math.max(1, Math.ceil(p * ORBIT_STATS.length));

  return (
    <div className="kc2-orbit-wrap" ref={wrapRef}>
      <section className="kc2-orbit">
        <div className="kc2-orbit-grid">
          <div className="kc2-orbit-left">
            <span className="kc2-orbit-badge">
              <span className="kc2-orbit-badge-dot" />Toolkit<em>Used at real companies</em>
            </span>
            <h2 className="kc2-orbit-h">Learn the AI stack<br />teams actually use.</h2>
            <p className="kc2-orbit-sub">
              Claude, ChatGPT, Gemini, Zapier, Lovable and more. Not a slideshow
              tour: you open each tool, build something real with it, and keep
              the project in your portfolio.
            </p>
            <button type="button" className="kc2-orbit-cta" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              Apply now
            </button>
          </div>

          <div className="kc2-orbit-right">
            <div className="kc2-orbit-stage">
              {ORBIT_TOOLS.map((t, i) => {
                const a = (i / n) * 2 * Math.PI - Math.PI / 2;
                return (
                  <div
                    key={t.name}
                    className={`kc2-orbit-icon${i < shownIcons ? ' show' : ''}`}
                    style={{ left: `${50 + 44 * Math.cos(a)}%`, top: `${50 + 43 * Math.sin(a)}%` }}
                    title={t.name}
                  >
                    <img src={t.logo} alt={t.name} loading="lazy" />
                  </div>
                );
              })}
              <div className="kc2-orbit-center">
                <span className="kc2-orbit-label">In 14 days you get</span>
                {ORBIT_STATS.map((s, i) => (
                  <span key={s} className={`kc2-orbit-stat${i < shownStats ? ' show' : ''}`}>{s}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function HeroUnderline({ children }) {
  const ref = useRef(null);
  const [draw, setDraw] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => setDraw(e.isIntersecting),
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <em className={`kc2-underline${draw ? ' draw' : ''}`} ref={ref}>
      {children}
      <svg className="kc2-ul-svg" viewBox="0 0 280 20" preserveAspectRatio="none">
        <path className="kc2-ul-path" d="M2 14 C40 8, 80 18, 140 12 S220 6, 278 14" />
      </svg>
    </em>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`kc2-faq-item${open ? ' open' : ''}`}>
      <button type="button" className="kc2-faq-q" onClick={() => setOpen(!open)}>{q}</button>
      <div className="kc2-faq-a"><div className="kc2-faq-a-inner">{a}</div></div>
    </div>
  );
}

function HeroForm({ onDone }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', countryCode: '+91', phone: '', city: '', background: '', college: '', graduation_year: '' });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setDetail = (d) => setForm((f) => ({ ...f, ...d }));
  const indian = form.countryCode === '+91';
  const minLen = indian ? 10 : 8;
  const onPhone = (raw) => set('phone', raw.replace(/\D/g, '').slice(0, indian ? 10 : 15));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    if (form.phone.length < minLen) { setErr(`Enter a valid ${indian ? '10-digit ' : ''}phone number.`); return; }
    setLoading(true);
    try {
      const digits = `${form.countryCode}${form.phone}`.replace(/\D/g, '');
      const otp = indian
        ? await verifySmsOtp(digits, { email: form.email.trim() })
        : await verifyEmailOtp(form.email.trim());
      const created = await submitLead({
        name: form.name.trim(), email: form.email.trim(),
        phone: `${form.countryCode} ${form.phone}`, city: form.city.trim(),
        background: form.background, college: form.college, graduation_year: form.graduation_year,
        program: 'Gen AI Kickstarter', ...otp,
        source: 'campaign-kickstarter', cta_label: 'Apply Now',
        section: 'Gen AI Kickstarter', apply: true,
      });
      onDone({ name: form.name.trim(), phone: `${form.countryCode} ${form.phone}`, leadId: created?.id || null });
      toast.success("You're verified — our admissions team will call you shortly.");
    } catch (e2) {
      setErr(e2?.message || "Couldn't verify. Please try again.");
    } finally { setLoading(false); }
  };

  return (
    <div className="kc2-form-card">
      <p className="kc2-form-t">Apply for the Kickstarter</p>
      <p className="kc2-form-d">Takes under a minute. We'll call within 24 hrs.</p>
      <form className="kc2-form" onSubmit={handleSubmit}>
        <input required type="text" placeholder="Full name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} disabled={loading} />
        <input required type="email" placeholder="Email address" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} disabled={loading} />
        <div className="kc2-form-phone">
          <select value={form.countryCode} onChange={(e) => { set('countryCode', e.target.value); set('phone', ''); }} disabled={loading}>
            {COUNTRY_CODES.map(({ code, label }) => <option key={label} value={code}>{label}</option>)}
          </select>
          <input required type="tel" inputMode="numeric" placeholder={indian ? '10-digit mobile' : 'Phone number'} autoComplete="tel" value={form.phone} onChange={(e) => onPhone(e.target.value)} disabled={loading} />
        </div>
        <input required type="text" placeholder="City" autoComplete="address-level2" value={form.city} onChange={(e) => set('city', e.target.value)} disabled={loading} />
        <BackgroundField label="Select your background…" mutedColor="#7A7570" disabled={loading} onChange={(v) => set('background', v)} onDetail={setDetail} />
        <p className="kc2-form-note">
          {indian ? "We'll text a one-time code to verify." : "We'll email a one-time code — SMS only works for Indian numbers."}
        </p>
        {err && <p className="kc2-form-err">{err}</p>}
        <button type="submit" className="kc2-hero-cta" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
          {loading ? 'Verifying…' : 'Apply Now →'}
        </button>
      </form>
      <p className="kc2-form-note" style={{ marginTop: 10 }}>₹4,999 · all taxes included. No spam, ever.</p>
    </div>
  );
}

function Syllabus() {
  const listRef = useRef(null);
  const itemRefs = useRef([]);
  const [prog, setProg] = useState(0);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = listRef.current;
      if (!el) return;
      const line = window.innerHeight * 0.55;
      const r = el.getBoundingClientRect();
      setProg(Math.min(1, Math.max(0, (line - r.top) / r.height)));
      let a = -1;
      itemRefs.current.forEach((it, i) => { if (it && it.getBoundingClientRect().top < line) a = i; });
      setActive(a);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const jump = (i) => itemRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const shown = Math.max(active, 0);

  return (
    <section className="kc2-curriculum">
      <DecoIcon icon="rocket" style={{ top: '6%', right: '3%', width: 72, opacity: 0.1 }} />
      <DecoIcon icon="code"   style={{ bottom: '6%', left: '2%', width: 56, opacity: 0.08 }} />
      <div className="kc2-curriculum-inner">
        <aside className="kc2-syl-side">
          <p className="kc2-eyebrow">The Syllabus</p>
          <h2 className="kc2-h2">Four modules. <em>Five builds.</em></h2>
          <p className="kc2-curriculum-sub">From your first prompt to a shipped capstone. Each module ends with something real.</p>

          <nav className="kc2-syl-nav" aria-label="Modules">
            {MODULES.map((m, i) => (
              <button type="button" key={m.n} className={active === i ? 'on' : i < active ? 'past' : ''} onClick={() => jump(i)}>
                <span className="kc2-syl-nav-n">0{i + 1}</span>
                <span className="kc2-syl-nav-t">{m.t}</span>
              </button>
            ))}
          </nav>
          <div className="kc2-syl-meter">
            <div><i style={{ width: `${prog * 100}%` }} /></div>
            <span>Module {shown + 1} of {MODULES.length}</span>
          </div>
        </aside>

        <ol className="kc2-tl" ref={listRef}>
          <span className="kc2-tl-track" aria-hidden="true"><i style={{ transform: `scaleY(${prog})` }} /></span>
          {MODULES.map((m, i) => (
            <li key={m.n} ref={(el) => { itemRefs.current[i] = el; }} className={`kc2-tl-item${i <= active ? ' reached' : ''}${i === active ? ' on' : ''}`}>
              <span className="kc2-tl-node" aria-hidden="true" />
              <article className="kc2-tl-card">
                <p className="kc2-tl-top">
                  <span className="kc2-tl-tag">Module 0{i + 1}</span>
                  <span className="kc2-tl-count">{m.lessons.length} lessons</span>
                </p>
                <h3>{m.t}</h3>
                <ul className="kc2-tl-lessons">
                  {m.lessons.map((l) => <li key={l}>{l}</li>)}
                </ul>
                <p className="kc2-tl-build">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 8l-9-5-9 5v8l9 5 9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>
                  <span>You build</span>
                  <strong>{m.build}</strong>
                </p>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const HERO_LEARNERS = [
  { name: 'Rochan', role: 'Kickstarter learner' },
  { name: 'Mithresh', role: 'Kickstarter learner' },
  { name: 'Akhil', role: 'Kickstarter learner' },
  { name: 'Yogini', role: 'Kickstarter learner' },
  { name: 'Meghanadha', role: 'Kickstarter learner' },
];
const MORE_TIP = { name: '1,000+ more', role: 'Students, professionals & founders' };
const PERSON = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="9" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>;

function HeroProof() {
  const [tip, setTip] = useState(null);
  const show = (p, i) => (e) => {
    const el = e.currentTarget;
    setTip({ ...p, i, x: el.offsetLeft + el.offsetWidth / 2 });
  };
  const hide = () => setTip(null);
  return (
    <div className="kc2-proof">
      <div className="kc2-proof-faces" onMouseLeave={hide}>
        <div className={`kc2-proof-tip${tip ? ' show' : ''}`} style={tip ? { left: tip.x } : undefined} role="status">
          {tip && <><i /><b>{tip.name}</b><span>{tip.role}</span></>}
        </div>
        {HERO_LEARNERS.map((p, i) => (
          <button
            type="button"
            key={p.name}
            className={`kc2-proof-face${tip?.i === i ? ' on' : ''}`}
            style={{ zIndex: tip?.i === i ? 20 : 10 - i }}
            onMouseEnter={show(p, i)}
            onFocus={show(p, i)}
            onBlur={hide}
            aria-label={`${p.name}, ${p.role}`}
          >
            {PERSON}
          </button>
        ))}
        <button
          type="button"
          className={`kc2-proof-more${tip?.i === 'more' ? ' on' : ''}`}
          onMouseEnter={show(MORE_TIP, 'more')}
          onFocus={show(MORE_TIP, 'more')}
          onBlur={hide}
          onClick={() => document.querySelector('.kc2-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          aria-label="1,000+ more learners. Apply to join them"
        >
          + more
        </button>
      </div>
      <p className="kc2-proof-txt">
        <strong>1,000+ learners</strong>
        <span>already AI-fluent</span>
      </p>
    </div>
  );
}

const MINI = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  play: <><rect x="2" y="4" width="20" height="16" rx="3" /><path d="M10 9l5 3-5 3z" /></>,
  check: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 12l3 3 5-6" /></>,
  award: <><circle cx="12" cy="9" r="6" /><path d="M8.5 14L7 22l5-3 5 3-1.5-8" /></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  plug: <><path d="M9 2v6M15 2v6" /><path d="M6 8h12v4a6 6 0 0 1-12 0z" /><path d="M12 18v4" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  cal: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  tick: <path d="M5 12l4 4 10-10" />,
};

function Mi({ i, s = 16 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{MINI[i]}</svg>
  );
}

function MockWindow({ title, className = '', children }) {
  return (
    <div className={`kc2-win ${className}`}>
      <div className="kc2-win-bar"><i /><i /><i /><span>{title}</span></div>
      <div className="kc2-win-body">{children}</div>
    </div>
  );
}

function WinTabs({ tabs, tab, setTab, side }) {
  return (
    <nav className={side ? 'kc2-win-nav' : 'kc2-win-tabs'}>
      {tabs.map((t) => (
        <button type="button" key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-pressed={tab === t.id}>
          <Mi i={t.icon} />
          <span className="lb">{t.label}</span>
          {t.ct != null && <span className="ct">{t.ct}</span>}
        </button>
      ))}
    </nav>
  );
}

const LMS_BUILDS = ['Personal AI Operating System', 'Study planner agent', 'Content engine', 'Automation Suite', 'AI-powered capstone'];

function BentoLms() {
  const [tab, setTab] = useState('dash');
  const [done, setDone] = useState([true, true, false, false, false]);
  const [playing, setPlaying] = useState(0);
  const count = done.filter(Boolean).length;
  const left = LMS_BUILDS.length - count;
  const toggle = (i) => setDone((d) => d.map((v, j) => (j === i ? !v : v)));
  const tabs = [
    { id: 'dash', label: 'Dashboard', icon: 'grid' },
    { id: 'rec', label: 'Recordings', icon: 'play', ct: MODULES.length },
    { id: 'asg', label: 'Assignments', icon: 'check', ct: `${count}/5` },
    { id: 'cert', label: 'Certificate', icon: 'award' },
  ];

  return (
    <>
      <div className="kc2-bc-head">
        <p className="kc2-bc-eyebrow">Menler LMS · lms.menler.in</p>
        <h3>Every session recorded. Every build tracked, in one place.</h3>
        <p>Missed a live class? Rewatch it on your dashboard, any time, from any device. Click around: this is how your LMS works.</p>
      </div>
      <MockWindow title="Workspace" className="side">
        <WinTabs tabs={tabs} tab={tab} setTab={setTab} side />
        <div className="kc2-win-main">
          <div className="kc2-pane" key={tab}>
            {tab === 'dash' && (
              <>
                <p className="kc2-pane-h">Programme overview</p>
                <p className="kc2-pane-s">Your 14-day Kickstarter at a glance.</p>
                <div className="kc2-tile">
                  <span className="kc2-tile-k">Builds completed</span>
                  <strong className="kc2-tile-v">{count}<small>/5</small></strong>
                  <div className="kc2-meter"><i style={{ width: `${count * 20}%` }} /></div>
                  <span className="kc2-tile-f">{left === 0 ? 'All builds done: certificate unlocked' : `Next up: ${LMS_BUILDS[done.indexOf(false)]}`}</span>
                </div>
                <div className="kc2-tile-row">
                  <button type="button" className="kc2-tile link" onClick={() => setTab('rec')}>
                    <span className="kc2-tile-k">Recordings</span>
                    <strong>{MODULES.length} sessions</strong>
                    <span className="kc2-tile-f">Rewatch any time →</span>
                  </button>
                  <button type="button" className="kc2-tile link" onClick={() => setTab('asg')}>
                    <span className="kc2-tile-k">Assignments</span>
                    <strong>{left} left</strong>
                    <span className="kc2-tile-f">Open checklist →</span>
                  </button>
                </div>
              </>
            )}

            {tab === 'rec' && (
              <>
                <div className="kc2-player">
                  <span className="kc2-player-btn"><Mi i="play" s={18} /></span>
                  <div className="kc2-player-t">
                    <span>Now playing</span>
                    <strong>Session {playing + 1} · {MODULES[playing].t}</strong>
                  </div>
                  <div className="kc2-player-bar"><i key={playing} /></div>
                </div>
                <ul className="kc2-rows">
                  {MODULES.map((m, i) => (
                    <li key={m.n}>
                      <button type="button" className={playing === i ? 'on' : ''} onClick={() => setPlaying(i)}>
                        <span className="kc2-row-ic"><Mi i="play" s={14} /></span>
                        <span className="kc2-row-t">Session {i + 1} · {m.t}<small>{m.lessons.length} lessons · live recording</small></span>
                        {playing === i && <span className="kc2-eq"><i /><i /><i /></span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === 'asg' && (
              <>
                <p className="kc2-pane-h">Assignments</p>
                <p className="kc2-pane-s">{count} of 5 builds submitted. Tap one to mark it done.</p>
                <ul className="kc2-rows">
                  {LMS_BUILDS.map((b, i) => (
                    <li key={b}>
                      <button type="button" className={done[i] ? 'done' : ''} onClick={() => toggle(i)} aria-pressed={done[i]}>
                        <span className="kc2-chk">{done[i] && <Mi i="tick" s={12} />}</span>
                        <span className="kc2-row-t">{b}<small>Build {i + 1}</small></span>
                        <span className="kc2-pill">{done[i] ? 'Submitted' : 'To do'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === 'cert' && (left === 0 ? (
              <div className="kc2-cert">
                <span className="kc2-cert-seal"><Mi i="award" s={26} /></span>
                <p className="kc2-cert-k">Menler · Gen AI Kickstarter</p>
                <strong>AI Fluency Certificate</strong>
                <p className="kc2-cert-f">Awarded for completing all 5 builds</p>
              </div>
            ) : (
              <div className="kc2-locked">
                <span className="kc2-locked-ic"><Mi i="lock" s={22} /></span>
                <strong>Certificate locked</strong>
                <p>Finish {left} more build{left > 1 ? 's' : ''} to unlock your certificate.</p>
                <button type="button" onClick={() => setTab('asg')}>Go to assignments</button>
              </div>
            ))}
          </div>
        </div>
      </MockWindow>
    </>
  );
}

const CONNECTORS = ['Gmail', 'Google Drive', 'Google Calendar', 'Notion'];
const PRO_FEATURES = ['Projects', 'Skills', 'Connectors', 'Routines'];

function BentoClaude() {
  const [tab, setTab] = useState('proj');
  const [sel, setSel] = useState(0);
  const [on, setOn] = useState([true, true, false, false]);
  const tabs = [
    { id: 'proj', label: 'Projects', icon: 'folder' },
    { id: 'conn', label: 'Connectors', icon: 'plug' },
    { id: 'plan', label: 'Plan', icon: 'star' },
  ];

  return (
    <>
      <div className="kc2-bc-head">
        <p className="kc2-bc-eyebrow">Claude Pro account · Included</p>
        <h3>Build on the real stack, not the free tier.</h3>
        <p>A full Claude Pro account for the programme, for all 5 builds.</p>
      </div>
      <MockWindow title="Claude" className="top">
        <WinTabs tabs={tabs} tab={tab} setTab={setTab} />
        <div className="kc2-win-main">
          <div className="kc2-pane" key={tab}>
            {tab === 'proj' && (
              <ul className="kc2-rows tight">
                {LMS_BUILDS.map((b, i) => (
                  <li key={b}>
                    <button type="button" className={sel === i ? 'on' : ''} onClick={() => setSel(i)}>
                      <span className="kc2-row-ic"><Mi i="folder" s={14} /></span>
                      <span className="kc2-row-t">{b}{sel === i && <small>Instructions · files · chats</small>}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {tab === 'conn' && (
              <>
                <p className="kc2-pane-s first">{on.filter(Boolean).length} of {CONNECTORS.length} connected. Tap to switch.</p>
                <ul className="kc2-rows tight">
                  {CONNECTORS.map((c, i) => (
                    <li key={c}>
                      <button type="button" role="switch" aria-checked={on[i]} onClick={() => setOn((o) => o.map((v, j) => (j === i ? !v : v)))}>
                        <span className="kc2-row-t">{c}</span>
                        <span className={`kc2-sw${on[i] ? ' on' : ''}`}><i /></span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === 'plan' && (
              <>
                <div className="kc2-tile">
                  <span className="kc2-tile-k">Your plan</span>
                  <strong className="kc2-tile-v sm">Claude Pro</strong>
                  <span className="kc2-tile-f">Included in your ₹4,999 fee</span>
                </div>
                <ul className="kc2-feats">
                  {PRO_FEATURES.map((f) => <li key={f}><Mi i="tick" s={13} />{f}</li>)}
                </ul>
              </>
            )}
          </div>
        </div>
      </MockWindow>
    </>
  );
}

function BentoGuidance() {
  const [tab, setTab] = useState('sched');
  const [open, setOpen] = useState(0);
  const [qs, setQs] = useState(['How do I connect Claude to my Google Drive?']);
  const [q, setQ] = useState('');
  const tabs = [
    { id: 'sched', label: 'Schedule', icon: 'cal' },
    { id: 'ask', label: 'Ask', icon: 'chat', ct: qs.length },
  ];
  const ask = (e) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    setQs((list) => [...list, v]);
    setQ('');
  };

  return (
    <>
      <div className="kc2-bc-head">
        <p className="kc2-bc-eyebrow">Live guidance · 2 weekends</p>
        <h3>4 live sessions with people who build with AI every day.</h3>
        <p>Ask anything in real time, then show your work on Demo Day.</p>
      </div>
      <MockWindow title="Live" className="top">
        <WinTabs tabs={tabs} tab={tab} setTab={setTab} />
        <div className="kc2-win-main">
          <div className="kc2-pane" key={tab}>
            {tab === 'sched' && (
              <ul className="kc2-rows tight">
                {MODULES.map((m, i) => (
                  <li key={m.n}>
                    <button type="button" className={open === i ? 'on' : ''} onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                      <span className="kc2-row-day">{i % 2 ? 'Sun' : 'Sat'}<small>Wk {i < 2 ? 1 : 2}</small></span>
                      <span className="kc2-row-t">{m.t}</span>
                    </button>
                    {open === i && (
                      <div className="kc2-row-more">
                        {m.lessons.map((l) => <span key={l}>{l}</span>)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {tab === 'ask' && (
              <>
                <ul className="kc2-qs">
                  {qs.map((x, i) => (
                    <li key={i}><p>{x}</p><span>Queued for the next live session</span></li>
                  ))}
                </ul>
                <form className="kc2-ask" onSubmit={ask}>
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a question…" aria-label="Your question" maxLength={120} />
                  <button type="submit">Ask</button>
                </form>
              </>
            )}
          </div>
        </div>
      </MockWindow>
    </>
  );
}

export default function KickstarterCampaign2() {
  const heroRef = useRef(null);
  const [showBar, setShowBar] = useState(false);
  const [applicant, setApplicant] = useState(null);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => setShowBar(!e.isIntersecting),
      { rootMargin: '-70px 0px 0px 0px' },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  if (applicant) {
    return <ThankYou applicant={applicant} programTitle="Gen AI Kickstarter" followUp="walk you through the two weekends" theme="gcamp--kick" />;
  }

  return (
    <div className="kc2">
      <Seo
        title="Gen AI Kickstarter — Recordings, Claude Pro & Certificate | Menler"
        description="14 days. 5 builds. AI-fluent. Live sessions with LMS recordings, a Claude Pro account for projects, and a certificate — ₹4,999."
        noindex
      />

      <nav className="kc2-nav">
        <MenlerWordmark theme="dark" size={18} />
        <span className="kc2-nav-status"><span className="kc2-nav-dot" />Admissions Open</span>
      </nav>

      {/* ── Hero — text left, form right ── */}
      <section className="kc2-hero" ref={heroRef}>
        {/* Background deco icons */}
        <DecoIcon icon="code"   style={{ top: '10%', left: '2%',  width: 80, opacity: 0.12 }} />
        <DecoIcon icon="bulb"   style={{ bottom: '10%', left: '4%', width: 64, opacity: 0.1 }} />
        <DecoIcon icon="gear"   style={{ top: '30%', right: '1%', width: 56, opacity: 0.08 }} />
        <DecoIcon icon="rocket" style={{ bottom: '35%', right: '3%', width: 52, opacity: 0.07 }} />

        <div className="kc2-hero-grid">
          <div className="kc2-hero-left">
            <Reveal>
              <span className="kc2-hero-pill">14-Day AI Sprint</span>
              <h1>Become AI&#8209;fluent<br />in <HeroUnderline>just 14 days</HeroUnderline></h1>
              <p className="kc2-hero-sub">
                Go from zero to building real AI systems. Hands&#8209;on projects,
                recordings you keep forever, a Claude&nbsp;Pro account to build
                with&nbsp;— taught by AI operators from Testbook, Flipkart,
                McKinsey&nbsp;&&nbsp;more.
              </p>
              <HeroProof />
              <div className="kc2-hero-facts">
                {['Live Online', 'Beginner Friendly', 'Recordings Included', 'Claude Pro'].map((f) => (
                  <span className="kc2-hero-fact" key={f}>{f}</span>
                ))}
              </div>
            </Reveal>
          </div>
          <div className="kc2-hero-right">
            <HeroForm onDone={setApplicant} />
          </div>
        </div>
      </section>

      {/* ── Orbit: scroll-driven tool circle ── */}
      <OrbitSection />

      {/* ── Stats ── */}
      <div className="kc2-stats-wrap">
        <Reveal className="kc2-stats" aria-label="Programme numbers">
          {STATS.map((s) => (
            <div className="kc2-stat" key={s.l1}>
              <span className="kc2-stat-n">{s.n.replace('+', '')}{s.n.endsWith('+') && <em>+</em>}</span>
              <span className="kc2-stat-l"><b>{s.l1}</b>{s.l2}</span>
            </div>
          ))}
        </Reveal>
      </div>

      {/* ── Bento: highlights ── */}
      <div className="kc2-bento-wrap" style={{ position: 'relative' }}>
        <DecoIcon icon="gear"   style={{ bottom: '4%', left: '1%', width: 70, opacity: 0.1 }} />
        <DecoIcon icon="pen"    style={{ top: '30%', left: '0%', width: 56, opacity: 0.08 }} />
        <DecoIcon icon="brain"  style={{ bottom: '20%', right: '1%', width: 60, opacity: 0.07 }} />
        <DecoIcon icon="chat"   style={{ top: '55%', right: '0%', width: 48, opacity: 0.06 }} />

        <Reveal className="kc2-bento-head">
          <p className="kc2-eyebrow">What You Get</p>
          <h2 className="kc2-h2">Not just live sessions.<br /><em>Everything to actually build.</em></h2>
        </Reveal>
        <div className="kc2-bento">
          <Reveal className="kc2-bento-card lms">
            <BentoLms />
          </Reveal>
          <Reveal className="kc2-bento-card claude" delay={80}>
            <BentoClaude />
          </Reveal>
          <Reveal className="kc2-bento-card guidance" delay={160}>
            <BentoGuidance />
          </Reveal>
        </div>
      </div>

      {/* ── Curriculum ── */}
      <Syllabus />

      {/* ── Audience ── */}
      <CardDeal
        cards={AUDIENCE_CARDS}
        columns={3}
        aspect={0.74}
        radius={22}
        length={3.4}
        tint="#BA7517"
        tintInk="#ffffff"
        shade="#1a0f04"
        glow={false}
        phoneColumns={2}
        phoneAspect={1.32}
        className="kc2-deal"
      >
        <div className="kc2-deal-night" />
        <div className="kc2-deal-bloom"><div /></div>
        <div className="kc2-deal-foot" />
        <div className="kc2-deal-title">
          <p className="kc2-eyebrow">Who This Is For</p>
          <h2>
            <span>Any background.</span>
            <span className="kc2-deal-title-mute">Zero code. Zero jargon.</span>
          </h2>
        </div>
      </CardDeal>

      {/* ── FAQ ── */}
      <section className="kc2-faq" style={{ position: 'relative' }}>
        <DecoIcon icon="code"   style={{ top: '8%', right: '3%', width: 68, opacity: 0.12 }} />
        <DecoIcon icon="gear"   style={{ bottom: '8%', left: '2%', width: 56, opacity: 0.1 }} />
        <DecoIcon icon="brain"  style={{ top: '40%', left: '1%', width: 52, opacity: 0.08 }} />
        <DecoIcon icon="laptop" style={{ bottom: '30%', right: '1%', width: 48, opacity: 0.07 }} />
        <div className="kc2-faq-inner">
          <Reveal className="kc2-faq-head">
            <p className="kc2-eyebrow">Before You Apply</p>
            <h2 className="kc2-h2">Questions, <em>answered.</em></h2>
          </Reveal>
          {FAQS.map((f) => <FaqItem key={f.q} {...f} />)}
        </div>
      </section>

      {/* ── Bottom CTA ── */}
      <section className="kc2-bottom">
        <DecoIcon icon="rocket" style={{ top: '12%', left: '4%', width: 72, opacity: 0.12 }} />
        <DecoIcon icon="chat"   style={{ bottom: '12%', right: '4%', width: 60, opacity: 0.1 }} />
        <DecoIcon icon="pen"    style={{ top: '40%', right: '6%', width: 52, opacity: 0.08 }} />
        <DecoIcon icon="bulb"   style={{ bottom: '35%', left: '6%', width: 48, opacity: 0.07 }} />
        <Reveal>
          <h2>Ready to become <em>AI&#8209;fluent?</em></h2>
          <p>14 days. 5 builds. Recordings. Claude Pro. Certificate.</p>
          <button type="button" className="kc2-hero-cta" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            Apply Now ↑
          </button>
          <p className="kc2-hero-price"><strong>₹4,999</strong> · all taxes included</p>
        </Reveal>
      </section>

      {/* ── Footer ── */}
      <footer className="kc2-foot">
        <MenlerWordmark theme="dark" size={18} tagline />
        <div className="kc2-foot-links">
          {SOCIAL_LINKS.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d={s.path} /></svg>
            </a>
          ))}
          <a href={SUPPORT_MAIL_HREF}>{SUPPORT_EMAIL}</a>
        </div>
        <div className="kc2-foot-links">
          <Link to="/policy/privacy">Privacy</Link>
          <Link to="/policy/terms">Terms</Link>
          <Link to="/policy/refund">Refunds</Link>
        </div>
        <p className="kc2-foot-copy">© {new Date().getFullYear()} Menler Learning Systems pvt ltd</p>
      </footer>

      {/* ── Sticky bar ── */}
      <div className={`kc2-bar${showBar ? ' is-on' : ''}`}>
        <div className="kc2-bar-txt">
          <p className="kc2-bar-t">Gen AI Kickstarter</p>
          <p className="kc2-bar-d">14 days · Recordings · Claude Pro</p>
        </div>
        <button type="button" className="kc2-hero-cta" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Apply Now</button>
      </div>
    </div>
  );
}

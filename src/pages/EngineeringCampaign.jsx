import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MenlerWordmark from '../components/common/MenlerWordmark';
import Reveal from '../components/common/Reveal';
import Seo from '../components/common/Seo';
import { useToast } from '../components/common/Toast';
import { verifySmsOtp, verifyEmailOtp } from '../lib/amplifeedOtp';
import { GOOGLE_REVIEWS, GOOGLE_URL, LINKEDIN_POSTS } from '../data/reviews';
import { COUNTRY_CODES } from '../data/countryCodes';
import { submitLead } from '../services/leadService';
import BackgroundField from '../components/forms/BackgroundField';
import { SOCIAL_LINKS, SUPPORT_EMAIL, SUPPORT_MAIL_HREF } from '../data/socialLinks';
import { FDE_PHASES, FDE_START, FDE_GUIDE } from '../data/fdeCurriculum';
import { ENGINEERING_FAQS } from '../data/faqData';
import { HIRING_COMPANIES } from '../data/hiringCompanies';
import { MENTORS } from '../components/common/MentorsRail';
import { SRIDEVI_MENTOR } from '../data/featuredMentors';
import { PROGRAM_PRICES, formatINR } from '../data/pricing';
import '../styles/fde-campaign.css';

/* /campaign/ai-engineering — the AI FDE Fellowship campaign page.
 * The /campaign/kickstarter design, in the /ai-engineering page's forest
 * green. Its stylesheet (fde-campaign.css, prefix fd-) is its own copy, so the
 * two campaign pages never restyle each other. Every fact comes from the
 * course data the /ai-engineering page uses. */

const PRICE = formatINR(PROGRAM_PRICES.engineering.amount);
const PROGRAM = 'AI FDE Fellowship';

const STATS = [
  { n: '12', l1: 'Weeks', l2: 'Intensive' },
  { n: '48', l1: 'Live', l2: 'Hours' },
  { n: '6', l1: 'Production', l2: 'Projects' },
  { n: '6', l1: 'Real', l2: 'Case studies' },
  { n: '100', l1: 'Engineering', l2: 'Competencies' },
];

const TOOL_LOGOS = {
  Claude: '/logos/claude.svg', 'Claude Code': '/logos/claude.svg', 'Claude API': '/logos/claude.svg', 'Claude Agent SDK': '/logos/claude.svg',
  OpenAI: '/logos/openai.webp', Gemini: '/logos/gemini.webp', Cursor: '/logos/cursor.webp', Python: '/logos/python.svg',
  SQL: '/logos/sql.svg', MCP: '/logos/mcp.svg', n8n: '/logos/n8n.webp',
  'JSON Schema': '/logos/tools/json-schema.svg', Postgres: '/logos/tools/postgres.svg', Qdrant: '/logos/tools/qdrant.svg',
  Neo4j: '/logos/tools/neo4j.svg', GitHub: '/logos/tools/github.svg', 'GitHub Actions': '/logos/tools/github-actions.svg',
  Docker: '/logos/tools/docker.svg', OpenTelemetry: '/logos/tools/opentelemetry.svg', Langfuse: '/logos/tools/langfuse.svg',
  Phoenix: '/logos/tools/phoenix.svg', promptfoo: '/logos/tools/promptfoo.png', Braintrust: '/logos/tools/braintrust.png', RAGAS: '/logos/tools/ragas.png',
  // No logo of their own: pgvector is a Postgres extension, the other two carry their maker's mark.
  pgvector: '/logos/tools/postgres.svg', Presidio: '/logos/tools/microsoft.svg', 'NeMo Guardrails': '/logos/tools/nvidia.svg',
};

// Phases for the syllabus; each "lesson" is a week title without its number.
const PHASES = FDE_PHASES.map((p) => ({
  t: p.title,
  weeks: p.weeks,
  lessons: p.modules.map((m) => m.w.replace(/^Week \d+\s*[—-]\s*/, '')),
  weekNos: p.modules.map((m) => (m.w.match(/^Week (\d+)/) || [])[1]),
  topics: p.modules.map((m) => m.lessons.filter((l) => !/^Lab:/.test(l)).slice(0, 3)),
  builds: p.projects,
  // One icon per logo: Claude, Claude Code and Claude API share a mark.
  tools: p.tools.filter((t, i) => p.tools.findIndex((x) => TOOL_LOGOS[x] === TOOL_LOGOS[t]) === i),
}));
const BUILDS = FDE_PHASES.flatMap((p) => p.projects);

const FAQS = ENGINEERING_FAQS.filter((f) => !/What is a Forward Deployed Engineer/.test(f.q)).concat([
  { q: 'Will I get recordings?', a: 'Yes. Every live session is recorded and uploaded to your Menler LMS dashboard at lms.menler.in, and you keep access for a year.' },
]);

// PC: the big card has arrows and turns through the first three; the five around it stay put.
const QUOTES = GOOGLE_REVIEWS.map(({ name, about, text, key }) => {
  const at = text.indexOf(key);
  return { name, role: about || 'Google review', parts: [text.slice(0, at), key, text.slice(at + key.length)] };
});
const LEAD_QUOTES = QUOTES.slice(0, 3);
const SIDE_QUOTES = QUOTES.slice(3);
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

function Quote({ q, className, children, ...rest }) {
  return (
    <figure className={`fd-say-c ${className}`} {...rest}>
      <blockquote key={q.name}>{q.parts[0]}<strong>{q.parts[1]}</strong>{q.parts[2]}</blockquote>
      <figcaption>
        <span className="fd-say-av" aria-hidden="true">{initials(q.name)}</span>
        <span className="fd-say-who"><b>{q.name}</b><small>{q.role}</small></span>
        {children}
      </figcaption>
    </figure>
  );
}

function GoogleReviews() {
  const [on, setOn] = useState(0);
  const row = useRef(null);
  const n = GOOGLE_REVIEWS.length;
  const turn = (d) => row.current.scrollTo({ left: ((on + d + n) % n) * row.current.clientWidth, behavior: 'smooth' });
  return (
    <div className="fd-gr">
      <div className="fd-sec-head">
        <p className="fd-eyebrow">What People Say</p>
        <h2 className="fd-h2">Real learners. <em>Real Google reviews.</em></h2>
      </div>
      <div className="fd-gr-card">
        <div className="fd-gr-top">
          <b>5.0</b>
          <div>
            <span className="fd-gr-stars" role="img" aria-label="5 out of 5 stars">
              {[0, 1, 2, 3, 4].map((i) => <svg key={i} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2l3 6.3 6.9.9-5 4.8 1.2 6.9L12 17.7l-6.1 3.4 1.2-6.9-5-4.8 6.9-.9z" /></svg>)}
            </span>
            <small>Menler's rating on Google</small>
          </div>
          <svg className="fd-gr-g" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
        </div>
        <div className="fd-gr-row" ref={row} onScroll={(e) => setOn(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {GOOGLE_REVIEWS.map((q) => (
            <figure key={q.name}>
              <blockquote>{q.text}</blockquote>
              <figcaption>
                <span aria-hidden="true">{initials(q.name)}</span>
                <div><b>{q.name}</b><small>{q.about || 'Google review'}</small></div>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="fd-gr-nav">
          <button type="button" onClick={() => turn(-1)} aria-label="Previous review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg></button>
          <span>{on + 1} of {n}</span>
          <button type="button" onClick={() => turn(1)} aria-label="Next review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg></button>
          <a href={GOOGLE_URL} target="_blank" rel="noopener noreferrer">See all on Google</a>
        </div>
      </div>
    </div>
  );
}

/* What learners posted on LinkedIn: one row, swipe or use the arrows. */
function LinkedInPosts() {
  const row = useRef(null);
  const [at, setAt] = useState({ start: true, end: false });
  // Our own glide: the browser's smooth scroll stutters against scroll-snap and drops quick clicks.
  const glide = useRef({ raf: 0, to: null });
  const stop = () => {
    cancelAnimationFrame(glide.current.raf);
    glide.current.to = null;
    if (row.current) row.current.style.scrollSnapType = '';
  };
  useEffect(() => () => cancelAnimationFrame(glide.current.raf), []);
  const turn = (d) => {
    const el = row.current;
    const step = el.firstChild.offsetWidth + 14;
    const max = el.scrollWidth - el.clientWidth;
    const from = el.scrollLeft;
    const to = Math.max(0, Math.min(max, Math.round((glide.current.to ?? from) / step + d) * step));
    cancelAnimationFrame(glide.current.raf);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.scrollLeft = to; return; }
    glide.current.to = to;
    el.style.scrollSnapType = 'none';
    let t0;
    const frame = (t) => {
      t0 ??= t;
      const k = Math.min(1, (t - t0) / 650);
      el.scrollLeft = from + (to - from) * (1 - (1 - k) ** 4);
      if (k < 1) glide.current.raf = requestAnimationFrame(frame); else stop();
    };
    glide.current.raf = requestAnimationFrame(frame);
  };
  const moved = (e) => {
    const { scrollLeft, clientWidth, scrollWidth } = e.currentTarget;
    const start = scrollLeft < 8;
    const end = scrollLeft + clientWidth > scrollWidth - 8;
    if (start !== at.start || end !== at.end) setAt({ start, end });
  };
  return (
    <div className="fd-li">
      <div className="fd-li-top">
        <h3>What learners posted <em>on LinkedIn</em></h3>
        <div className="fd-li-nav">
          <button type="button" onClick={() => turn(-1)} disabled={at.start} aria-label="Previous posts"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg></button>
          <button type="button" onClick={() => turn(1)} disabled={at.end} aria-label="Next posts"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg></button>
        </div>
      </div>
      <div className="fd-li-row" ref={row} onScroll={moved} onWheel={stop} onPointerDown={stop}>
        {LINKEDIN_POSTS.map((p) => (
          <figure key={p.name}>
            <p className="fd-li-tag"><b>{p.about}</b>{p.made && <span>Built {p.made}</span>}</p>
            <blockquote>{p.text}</blockquote>
            <figcaption>
              <span className="fd-say-av" aria-hidden="true">{initials(p.name)}</span>
              <span className="fd-say-who"><b>{p.name}</b><small>{p.who}</small></span>
              <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on LinkedIn`}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z" /></svg>
              </a>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function TestimonialSection() {
  const [lead, setLead] = useState(0);
  const turn = (d) => setLead((n) => (n + d + LEAD_QUOTES.length) % LEAD_QUOTES.length);
  return (
    <section className="fd-sec fd-say">
      <Reveal className="fd-sec-head">
        <p className="fd-eyebrow">What People Say</p>
        <h2 className="fd-h2">Real learners. <em>Real Google reviews.</em></h2>
        <p className="fd-sec-sub">Rated 5.0 on Google. <a className="fd-say-all" href={GOOGLE_URL} target="_blank" rel="noopener noreferrer">See all reviews</a></p>
      </Reveal>
      <Reveal className="fd-say-grid">
        <Quote q={LEAD_QUOTES[lead]} className="q1" aria-live="polite">
          <span className="fd-say-nav">
            {[[-1, 'Previous testimonial', 'M15 18l-6-6 6-6'], [1, 'Next testimonial', 'M9 18l6-6-6-6']].map(([d, label, path]) => (
              <button type="button" key={label} onClick={() => turn(d)} aria-label={label}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
              </button>
            ))}
          </span>
        </Quote>
        {SIDE_QUOTES.map((q, i) => <Quote q={q} className={`q${i + 2}`} key={q.name} />)}
      </Reveal>
      <Reveal><GoogleReviews /></Reveal>
      <Reveal><LinkedInPosts /></Reveal>
    </section>
  );
}

/* ── Tools: the whole stack, one wall ── */
const ALL_TOOLS = [...new Set(['Claude', 'Claude Code', 'Claude API', 'Claude Agent SDK', 'MCP', 'OpenAI', 'Gemini', 'Cursor', 'Python', 'SQL', 'n8n',
  ...FDE_PHASES.flatMap((p) => p.tools)])];

// Phones get the same tools sorted by job, one group at a time. Anything ungrouped lands in the last one.
const TOOL_KIT = [
  { tab: 'Build', t: 'Models and agents', tools: ['Claude', 'Claude Code', 'Claude API', 'Claude Agent SDK', 'MCP', 'OpenAI', 'Gemini', 'Cursor'] },
  { tab: 'Data', t: 'Code and data', tools: ['Python', 'SQL', 'n8n', 'JSON Schema', 'Postgres', 'pgvector', 'Qdrant', 'Neo4j'] },
  { tab: 'Test', t: 'Evals and safety', tools: ['promptfoo', 'Braintrust', 'RAGAS', 'Presidio', 'NeMo Guardrails'] },
  { tab: 'Ship', t: 'Deploy and monitor', tools: [] },
];
TOOL_KIT[3].tools = ALL_TOOLS.filter((t) => !TOOL_KIT.some((g) => g.tools.includes(t)));

function ToolKit() {
  const [on, setOn] = useState(0);
  return (
    <div className="fd-kit">
      <div className="fd-kit-tabs" role="group" aria-label="Choose a tool group" style={{ '--on': on }}>
        {TOOL_KIT.map((k, i) => (
          <button type="button" key={k.tab} className={i === on ? 'on' : ''} aria-pressed={i === on} onClick={() => setOn(i)}>{k.tab}</button>
        ))}
      </div>
      {/* every group stays mounted, so its logos are already loaded when it slides in */}
      <div className="fd-kit-ps">
        {TOOL_KIT.map((g, i) => (
          <div className={`fd-kit-p${i === on ? ' on' : ''}`} key={g.tab} aria-hidden={i !== on} style={{ '--side': Math.sign(i - on) }}>
            <p>{g.t}<span>{g.tools.length} tools</span></p>
            <ul className={g.tools.length > 6 ? '' : 'few'}>
              {g.tools.map((t) => (
                <li key={t}><span><img src={TOOL_LOGOS[t]} alt="" loading="lazy" /></span>{t.replace(/([a-z])(?=[A-Z][a-z])/g, '$1\u200b')}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function ToolsSection() {
  return (
    <section className="fd-sec">
      <DecoIcon icon="code" style={{ top: '2%', right: '1%', width: 64, opacity: 0.1 }} />
      <Reveal className="fd-sec-head">
        <p className="fd-eyebrow">Tools You'll Use</p>
        <h2 className="fd-h2">{ALL_TOOLS.length} tools. <em>One production stack.</em></h2>
        <p className="fd-sec-sub">The tools real AI teams ship with, used hands-on across your six builds.</p>
      </Reveal>
      <Reveal className="fd-wall">
        {ALL_TOOLS.map((t) => (
          <div className="fd-wall-t" key={t}>
            {TOOL_LOGOS[t]
              ? <img src={TOOL_LOGOS[t]} alt="" loading="lazy" />
              : <span className="fd-wall-ini" aria-hidden="true">{t.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}</span>}
            <span>{t}</span>
          </div>
        ))}
      </Reveal>
      <Reveal><ToolKit /></Reveal>
    </section>
  );
}

/* ── Mentors: portrait panels that open on hover, focus or tap; a swipe row on small screens ── */
const MENTOR_NAMES = ['Abhinay Kumar', 'Sridevi Edupuganti', 'Nitin K Sethi', 'Shashank Kumar', 'Deepak K', 'Manish Yadav', 'Anuttam G', 'Pranay W', 'Rohit'];
const MENTOR_POOL = [...MENTORS, { ...SRIDEVI_MENTOR, img: '/mentors/sridevi.webp' }];
const FDE_MENTORS = MENTOR_NAMES.map((nm) => MENTOR_POOL.find((m) => m.name === nm)).filter(Boolean);

// Phones: one mentor large, everyone else a tap away in the row of faces below.
// It moves on by itself while on screen; a tap holds that mentor for longer.
function MentorSpotlight() {
  const [{ on, was, tapped }, setView] = useState({ on: 0, was: -1, tapped: false });
  const [seen, setSeen] = useState(false);
  const box = useRef(null);
  const row = useRef(null);
  const m = FDE_MENTORS[on];

  useEffect(() => {
    // Hidden on PC, so it never counts as seen there and the timer stays off.
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setTimeout(() => setView((v) => ({ on: (v.on + 1) % FDE_MENTORS.length, was: v.on, tapped: false })), tapped ? 7000 : 2800);
    return () => clearTimeout(id);
  }, [seen, on, tapped]);

  // Keep the current face in the middle of the row (scrolls the row only, never the page).
  useEffect(() => {
    const el = row.current.children[on];
    row.current.scrollTo({ left: el.offsetLeft - (row.current.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }, [on]);

  const pick = (i) => setView((v) => ({ on: i, was: i === v.on ? v.was : v.on, tapped: true }));
  return (
    <div className="fd-mm" ref={box}>
      <div className="fd-mm-card" aria-live={tapped ? 'polite' : 'off'}>
        {was >= 0 && <img className="was" src={FDE_MENTORS[was].img} alt="" />}
        <img key={m.name} src={m.img} alt={m.name} />
        <div key={on}>
          <b>{m.name}</b>
          <span>{m.role}</span>
          <em>{m.company.trim()}</em>
        </div>
      </div>
      <div className="fd-mm-row" ref={row} role="group" aria-label="Choose a mentor">
        {FDE_MENTORS.map((p, i) => (
          <button type="button" key={p.name} className={i === on ? 'on' : ''} aria-pressed={i === on} aria-label={p.name} onClick={() => pick(i)}>
            <img src={p.img} alt="" loading="lazy" />
            <span aria-hidden="true">{p.name.split(' ')[0]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function MentorSection() {
  const [open, setOpen] = useState(0);
  return (
    <section className="fd-sec fd-ment">
      <Reveal className="fd-sec-head">
        <p className="fd-eyebrow">Your Mentors</p>
        <h2 className="fd-h2">Learn from people <em>who ship AI for a living.</em></h2>
        <p className="fd-sec-sub">Engineers and operators from McKinsey, Flipkart, Equifax, Zendesk, Testbook and more review your work every week.</p>
      </Reveal>
      <Reveal className="fd-mp">
        {FDE_MENTORS.map((m, i) => (
          <button
            type="button" key={m.name}
            className={`fd-mp-i${i === open ? ' on' : ''}`}
            onMouseEnter={() => setOpen(i)} onFocus={() => setOpen(i)} onClick={() => setOpen(i)}
            aria-label={`${m.name}, ${m.role}, ${m.company.trim()}`}
          >
            <img src={m.img} alt="" loading="lazy" />
            <span className="fd-mp-v" aria-hidden="true">{m.name}</span>
            <span className="fd-mp-cap" aria-hidden="true">
              <em>{m.company.trim()}</em>
              <b>{m.name}</b>
              <span>{m.role}</span>
            </span>
          </button>
        ))}
      </Reveal>
      <Reveal><MentorSpotlight /></Reveal>
    </section>
  );
}

/* ── The role: AI Engineer vs FDE vs ML Engineer ── */
function RoleSection() {
  const { head, rows } = FDE_GUIDE.compare;
  return (
    <section className="fd-role">
      <DecoIcon icon="nodes" style={{ top: '10%', right: '3%', width: 70, opacity: 0.14, color: '#5DCAA5' }} />
      <DecoIcon icon="brain" style={{ bottom: '10%', left: '2%', width: 60, opacity: 0.1, color: '#5DCAA5' }} />
      <div className="fd-role-inner">
        <Reveal className="fd-sec-head">
          <p className="fd-eyebrow">The Role</p>
          <h2 className="fd-h2">Not just an AI engineer.<br /><em>The one clients trust to ship.</em></h2>
          <p className="fd-sec-sub">A Forward Deployed Engineer embeds with a client, understands the problem, builds the AI system and owns it in production.</p>
        </Reveal>
        <Reveal className="fd-cmp" role="table" aria-label="AI Engineer, Forward Deployed Engineer and ML Engineer compared">
          {head.map((h, j) => <div key={`h${j}`} role="columnheader" className={`h${j === 2 ? ' fde' : ''}`}>{h}</div>)}
          {rows.flatMap((r, i) => r.map((c, j) => (
            <div key={`${r[0]}${j}`} role={j === 0 ? 'rowheader' : 'cell'} className={`${j === 0 ? 'k' : ''}${j === 2 ? ' fde' : ''}`} data-role={head[j]} style={{ '--r': i }}>{c}</div>
          )))}
        </Reveal>
      </div>
    </section>
  );
}

/* ── Hiring network marquee ── */
function HireChip({ c }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="fd-hire-chip">
      {!broken && <img src={c.logo} alt="" loading="lazy" onError={() => setBroken(true)} />}
      <span>{c.name}</span>
    </span>
  );
}

function HiringSection() {
  const half = Math.ceil(HIRING_COMPANIES.length / 2);
  const rows = [HIRING_COMPANIES.slice(0, half), HIRING_COMPANIES.slice(half)];
  return (
    <section className="fd-hire">
      <Reveal className="fd-sec-head" style={{ padding: '0 20px' }}>
        <p className="fd-eyebrow">Placement Support</p>
        <h2 className="fd-h2">25+ hiring associations.<br /><em>One portfolio that proves it.</em></h2>
        <p className="fd-sec-sub">Mock FDE interviews, portfolio and LinkedIn reviews, and referrals through Menler's hiring network.</p>
      </Reveal>
      {rows.map((row, k) => (
        <div className={`fd-hire-row${k ? ' rev' : ''}`} key={k}>
          <div className="fd-hire-track">
            {[...row, ...row].map((c, i) => <HireChip key={`${c.name}${i}`} c={c} />)}
          </div>
        </div>
      ))}
    </section>
  );
}

/* ── Investment ── */
const INCLUDED = [
  '48 live hours with mentors',
  'Small pods of five',
  '6 production-grade projects',
  '12 weekly assignments, reviewed',
  'Recordings for a year',
  'AI FDE Certification',
  'Mock FDE interviews',
  "Referrals via Menler's network",
];

function PriceSection() {
  return (
    <section className="fd-sec price">
      <Reveal className="fd-sec-head">
        <p className="fd-eyebrow">Investment</p>
        <h2 className="fd-h2">One fee. <em>Everything included.</em></h2>
      </Reveal>
      <Reveal className="fd-price">
        <div className="fd-price-l">
          <span className="fd-price-k">AI FDE Fellowship · 12 weeks</span>
          <span className="fd-price-v">{PRICE}</span>
          <span className="fd-price-s">All taxes included · next batch starts {FDE_START.label}</span>
          <p className="fd-price-emi"><b>₹4,999</b>a month with EMI</p>
          <button type="button" className="fd-hero-cta" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} style={{ marginTop: 28 }}>Apply Now ↑</button>
          <p className="fd-price-note">Scholarship options are shared in your counselling call.</p>
        </div>
        <div className="fd-price-r">
          <h3>What your fee covers</h3>
          <ul className="fd-incl">
            {INCLUDED.map((x) => (
              <li key={x}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></svg>
                {x}
              </li>
            ))}
          </ul>
          <p className="fd-price-tag">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12l-8 8-9-9V3h8z" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>
            Kickstarter alumni get a 30% scholarship.
          </p>
        </div>
      </Reveal>
    </section>
  );
}

/* ── Stroke-only line art for the background ── */
const DECO_ICONS = {
  code: <><polyline points="20,18 8,32 20,46" /><polyline points="44,18 56,32 44,46" /><line x1="36" y1="12" x2="28" y2="52" /></>,
  terminal: <><rect x="6" y="10" width="52" height="44" rx="4" /><polyline points="16,26 24,32 16,38" /><path d="M30 40h14" /></>,
  db: <><ellipse cx="32" cy="14" rx="18" ry="6" /><path d="M14 14v36c0 3.3 8 6 18 6s18-2.7 18-6V14" /><path d="M14 32c0 3.3 8 6 18 6s18-2.7 18-6" /></>,
  gear: <><circle cx="32" cy="32" r="10" /><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6" /></>,
  rocket: <><path d="M32 8c0 0-16 8-16 32l8 8 8-4 8 4 8-8c0-24-16-32-16-32z" /><circle cx="32" cy="28" r="4" /><path d="M16 40l-6 10 10-2" /><path d="M48 40l6 10-10-2" /></>,
  nodes: <><circle cx="14" cy="32" r="6" /><circle cx="50" cy="14" r="6" /><circle cx="50" cy="50" r="6" /><path d="M20 30l24-13M20 34l24 13" /></>,
  shield: <><path d="M32 6l20 8v16c0 13-9 22-20 28C21 52 12 43 12 30V14z" /><path d="M24 32l6 6 11-12" /></>,
  brain: <><path d="M32 56V32" /><path d="M32 32c-6-2-14 0-16 8s2 14 8 16" /><path d="M32 32c6-2 14 0 16 8s-2 14-8 16" /><path d="M32 32c-8 0-16-6-14-14s10-12 14-10" /><path d="M32 32c8 0 16-6 14-14s-10-12-14-10" /></>,
};

function DecoIcon({ icon, style }) {
  return (
    <span className="fd-deco" style={style} aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{DECO_ICONS[icon]}</svg>
    </span>
  );
}

function HeroUnderline({ children }) {
  const ref = useRef(null);
  const [draw, setDraw] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setDraw(e.isIntersecting), { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <em className={`fd-underline${draw ? ' draw' : ''}`} ref={ref}>
      {children}
      <svg className="fd-ul-svg" viewBox="0 0 280 20" preserveAspectRatio="none">
        <path className="fd-ul-path" d="M2 14 C40 8, 80 18, 140 12 S220 6, 278 14" />
      </svg>
    </em>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`fd-faq-item${open ? ' open' : ''}`}>
      <button type="button" className="fd-faq-q" onClick={() => setOpen(!open)}>{q}</button>
      <div className="fd-faq-a"><div className="fd-faq-a-inner">{a}</div></div>
    </div>
  );
}

function HeroForm() {
  const navigate = useNavigate();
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
        program: PROGRAM, ...otp,
        source: 'campaign-ai-engineering', cta_label: 'Apply Now',
        section: PROGRAM, apply: true,
      });
      toast.success("You're verified. Your application is saved.");
      // Same checkout as the paid campaigns: the seat, the optional playbook
      // pack, then Cashfree. Paying is optional there; the lead is saved above.
      navigate('/checkout', {
        state: {
          leadId: created?.id,
          campaign: 'engineering', // the programme the server prices
          workshop: PROGRAM,
          seatLine: `12 weeks live · starts ${FDE_START.label}`,
          thanksPath: '/campaign/ai-engineering/thank-you',
          theme: 'fde',
          name: form.name.trim(), email: form.email.trim(),
          phone: `${form.countryCode} ${form.phone}`,
          city: form.city.trim(), background: form.background,
        },
      });
    } catch (e2) {
      setErr(e2?.message || "Couldn't verify. Please try again.");
    } finally { setLoading(false); }
  };

  return (
    <div className="fd-form-card">
      <p className="fd-form-t">Apply for the AI FDE Fellowship</p>
      <p className="fd-form-d">Takes under a minute. Pay online next, or talk to us first.</p>
      <form className="fd-form" onSubmit={handleSubmit}>
        <input required type="text" placeholder="Full name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} disabled={loading} />
        <input required type="email" placeholder="Email address" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} disabled={loading} />
        <div className="fd-form-phone">
          <select value={form.countryCode} onChange={(e) => { set('countryCode', e.target.value); set('phone', ''); }} disabled={loading}>
            {COUNTRY_CODES.map(({ code, label }) => <option key={label} value={code}>{label}</option>)}
          </select>
          <input required type="tel" inputMode="numeric" placeholder={indian ? '10-digit mobile' : 'Phone number'} autoComplete="tel" value={form.phone} onChange={(e) => onPhone(e.target.value)} disabled={loading} />
        </div>
        <input required type="text" placeholder="City" autoComplete="address-level2" value={form.city} onChange={(e) => set('city', e.target.value)} disabled={loading} />
        <BackgroundField label="Select your background…" mutedColor="#C4DDD5" disabled={loading} onChange={(v) => set('background', v)} onDetail={setDetail} />
        <p className="fd-form-note">
          {indian ? "We'll text a one-time code to verify." : "We'll email a one-time code — SMS only works for Indian numbers."}
        </p>
        {err && <p className="fd-form-err">{err}</p>}
        <button type="submit" className="fd-hero-cta" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
          {loading ? 'Verifying…' : 'Apply Now →'}
        </button>
      </form>
      <p className="fd-form-note" style={{ marginTop: 10 }}>{PRICE} · EMI from ₹4,999/month. No spam, ever.</p>
    </div>
  );
}

const HERO_LEARNERS = ['Rochan', 'Mithresh', 'Akhil', 'Yogini', 'Meghanadha'].map((name) => ({ name, role: 'Menler learner' }));
const MORE_TIP = { name: '1,000+ more', role: 'Students, engineers & founders' };
const PERSON = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="9" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>;

function HeroProof() {
  const [tip, setTip] = useState(null);
  const show = (p, i) => (e) => {
    const el = e.currentTarget;
    setTip({ ...p, i, x: el.offsetLeft + el.offsetWidth / 2 });
  };
  const hide = () => setTip(null);
  return (
    <div className="fd-proof">
      <div className="fd-proof-faces" onMouseLeave={hide}>
        <div className={`fd-proof-tip${tip ? ' show' : ''}`} style={tip ? { left: tip.x } : undefined} role="status">
          {tip && <><i /><b>{tip.name}</b><span>{tip.role}</span></>}
        </div>
        {HERO_LEARNERS.map((p, i) => (
          <button type="button" key={p.name} className={`fd-proof-face${tip?.i === i ? ' on' : ''}`}
            style={{ zIndex: tip?.i === i ? 20 : 10 - i }}
            onMouseEnter={show(p, i)} onFocus={show(p, i)} onBlur={hide} aria-label={`${p.name}, ${p.role}`}>
            {PERSON}
          </button>
        ))}
        <button type="button" className={`fd-proof-more${tip?.i === 'more' ? ' on' : ''}`}
          onMouseEnter={show(MORE_TIP, 'more')} onFocus={show(MORE_TIP, 'more')} onBlur={hide}
          onClick={() => document.querySelector('.fd-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          aria-label="1,000+ more learners. Apply to join them">
          + more
        </button>
      </div>
      <p className="fd-proof-txt">
        <strong>1,000+ learners</strong>
        <span>already building with AI</span>
      </p>
    </div>
  );
}

/* ── Mini app-window kit (same look as the Kickstarter bento) ── */
const MINI = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  play: <><rect x="2" y="4" width="20" height="16" rx="3" /><path d="M10 9l5 3-5 3z" /></>,
  check: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 12l3 3 5-6" /></>,
  award: <><circle cx="12" cy="9" r="6" /><path d="M8.5 14L7 22l5-3 5 3-1.5-8" /></>,
  flow: <><circle cx="5" cy="12" r="2.5" /><circle cx="19" cy="6" r="2.5" /><circle cx="19" cy="18" r="2.5" /><path d="M7.5 11l9-4M7.5 13l9 4" /></>,
  gauge: <><path d="M4 18a8 8 0 1 1 16 0" /><path d="M12 18l4-6" /></>,
  layers: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>,
  cal: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  brief: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  tick: <path d="M5 12l4 4 10-10" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
};

function Mi({ i, s = 16 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{MINI[i]}</svg>
  );
}

function MockWindow({ title, className = '', children }) {
  return (
    <div className={`fd-win ${className}`}>
      <div className="fd-win-bar"><i /><i /><i /><span>{title}</span></div>
      <div className="fd-win-body">{children}</div>
    </div>
  );
}

function WinTabs({ tabs, tab, setTab, side }) {
  return (
    <nav className={side ? 'fd-win-nav' : 'fd-win-tabs'}>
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

function BentoLms() {
  const [tab, setTab] = useState('dash');
  const [done, setDone] = useState([true, true, false, false, false, false]);
  const [playing, setPlaying] = useState(0);
  const count = done.filter(Boolean).length;
  const total = BUILDS.length;
  const left = total - count;
  const toggle = (i) => setDone((d) => d.map((v, j) => (j === i ? !v : v)));
  const tabs = [
    { id: 'dash', label: 'Dashboard', icon: 'grid' },
    { id: 'rec', label: 'Recordings', icon: 'play', ct: 12 },
    { id: 'asg', label: 'Projects', icon: 'check', ct: `${count}/${total}` },
    { id: 'cert', label: 'Certificate', icon: 'award' },
  ];
  const weeks = FDE_PHASES.flatMap((p) => p.modules.map((m) => m.w.replace(/^Week \d+\s*[—-]\s*/, '')));

  return (
    <>
      <div className="fd-bc-head">
        <p className="fd-bc-eyebrow">Menler LMS · lms.menler.in</p>
        <h3>Every live session recorded. Every project tracked.</h3>
        <p>Rewatch any week for a full year, submit your builds and get mentor reviews in one place. Click around: this is how your LMS works.</p>
      </div>
      <MockWindow title="Workspace" className="side">
        <WinTabs tabs={tabs} tab={tab} setTab={setTab} side />
        <div className="fd-win-main">
          <div className="fd-pane" key={tab}>
            {tab === 'dash' && (
              <>
                <p className="fd-pane-h">Fellowship overview</p>
                <p className="fd-pane-s">Your 12-week AI FDE Fellowship at a glance.</p>
                <div className="fd-tile">
                  <span className="fd-tile-k">Production projects shipped</span>
                  <strong className="fd-tile-v">{count}<small>/{total}</small></strong>
                  <div className="fd-meter"><i style={{ width: `${(count / total) * 100}%` }} /></div>
                  <span className="fd-tile-f">{left === 0 ? 'All projects shipped: certificate unlocked' : `Next up: ${BUILDS[done.indexOf(false)]}`}</span>
                </div>
                <div className="fd-tile-row">
                  <button type="button" className="fd-tile link" onClick={() => setTab('rec')}>
                    <span className="fd-tile-k">Recordings</span>
                    <strong>12 weeks</strong>
                    <span className="fd-tile-f">Rewatch any time →</span>
                  </button>
                  <button type="button" className="fd-tile link" onClick={() => setTab('asg')}>
                    <span className="fd-tile-k">Projects</span>
                    <strong>{left} left</strong>
                    <span className="fd-tile-f">Open checklist →</span>
                  </button>
                </div>
              </>
            )}

            {tab === 'rec' && (
              <>
                <div className="fd-player">
                  <span className="fd-player-btn"><Mi i="play" s={18} /></span>
                  <div className="fd-player-t">
                    <span>Now playing</span>
                    <strong>Week {playing + 1} · {weeks[playing]}</strong>
                  </div>
                  <div className="fd-player-bar"><i key={playing} /></div>
                </div>
                <ul className="fd-rows">
                  {weeks.map((w, i) => (
                    <li key={w}>
                      <button type="button" className={playing === i ? 'on' : ''} onClick={() => setPlaying(i)}>
                        <span className="fd-row-ic"><Mi i="play" s={14} /></span>
                        <span className="fd-row-t">Week {i + 1} · {w}<small>Live recording · {FDE_PHASES[Math.floor(i / 4)].label}</small></span>
                        {playing === i && <span className="fd-eq"><i /><i /><i /></span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === 'asg' && (
              <>
                <p className="fd-pane-h">Projects</p>
                <p className="fd-pane-s">{count} of {total} shipped. Tap one to mark it done.</p>
                <ul className="fd-rows">
                  {BUILDS.map((b, i) => (
                    <li key={b}>
                      <button type="button" className={done[i] ? 'done' : ''} onClick={() => toggle(i)} aria-pressed={done[i]}>
                        <span className="fd-chk">{done[i] && <Mi i="tick" s={12} />}</span>
                        <span className="fd-row-t">{b}<small>Case {i + 1} · ends in a Case Defence</small></span>
                        <span className="fd-pill">{done[i] ? 'Shipped' : 'To do'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === 'cert' && (left === 0 ? (
              <div className="fd-cert">
                <span className="fd-cert-seal"><Mi i="award" s={26} /></span>
                <p className="fd-cert-k">Menler · AI FDE Fellowship</p>
                <strong>AI FDE Certification</strong>
                <p className="fd-cert-f">Graded against 100 engineering competencies</p>
              </div>
            ) : (
              <div className="fd-locked">
                <span className="fd-locked-ic"><Mi i="lock" s={22} /></span>
                <strong>Certificate locked</strong>
                <p>Ship {left} more project{left > 1 ? 's' : ''} to unlock your AI FDE Certification.</p>
                <button type="button" onClick={() => setTab('asg')}>Go to projects</button>
              </div>
            ))}
          </div>
        </div>
      </MockWindow>
    </>
  );
}

const PIPE = [
  { t: 'Unit & API tests', d: 'GitHub Actions' },
  { t: 'Eval suite', d: 'promptfoo · golden set' },
  { t: 'Guardrails & PII scan', d: 'Presidio · OWASP LLM' },
  { t: 'Canary deploy', d: 'Docker · tracing on' },
];
const FAILURES = ['Hallucinated citation', 'Missed PII redaction', 'Wrong tool call', 'Ignored refund policy'];
const STACK = ['Claude Code', 'Claude API', 'Agent SDK', 'MCP', 'pgvector', 'n8n', 'Docker', 'Langfuse'];

function BentoShip() {
  const [tab, setTab] = useState('pipe');
  const [step, setStep] = useState(-1); // -1 idle, 0..n running, n done
  const [fixed, setFixed] = useState(0);
  const timer = useRef(0);
  const tabs = [
    { id: 'pipe', label: 'Deploy', icon: 'flow' },
    { id: 'eval', label: 'Evals', icon: 'gauge' },
    { id: 'stack', label: 'Stack', icon: 'layers' },
  ];

  useEffect(() => {
    if (step < 0 || step >= PIPE.length) return undefined;
    timer.current = window.setTimeout(() => setStep((s) => s + 1), 750);
    return () => window.clearTimeout(timer.current);
  }, [step]);

  const score = 72 + fixed * 6;
  const running = step >= 0 && step < PIPE.length;

  return (
    <>
      <div className="fd-bc-head">
        <p className="fd-bc-eyebrow">Production, not notebooks</p>
        <h3>Test it, eval it, deploy it, the way real AI teams ship.</h3>
        <p>Every project goes live with evals, guardrails and tracing.</p>
      </div>
      <MockWindow title="Ship" className="top">
        <WinTabs tabs={tabs} tab={tab} setTab={setTab} />
        <div className="fd-win-main">
          <div className="fd-pane" key={tab}>
            {tab === 'pipe' && (
              <>
                <ul className="fd-rows tight">
                  {PIPE.map((p, i) => {
                    const st = step > i ? 'done' : step === i ? 'run' : '';
                    return (
                      <li key={p.t}>
                        <div className={`fd-step ${st}`}>
                          <span className="fd-step-ic">{st === 'done' ? <Mi i="tick" s={12} /> : st === 'run' ? <i className="fd-spin" /> : i + 1}</span>
                          <span className="fd-row-t">{p.t}<small>{p.d}</small></span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" className="fd-run" disabled={running} onClick={() => setStep(0)}>
                  {running ? 'Deploying…' : step >= PIPE.length ? 'Live ✓ · Run again' : 'Run deploy'}
                </button>
              </>
            )}

            {tab === 'eval' && (
              <>
                <div className="fd-tile">
                  <span className="fd-tile-k">Eval pass rate</span>
                  <strong className="fd-tile-v sm">{score}%</strong>
                  <div className="fd-meter"><i style={{ width: `${score}%` }} /></div>
                </div>
                <ul className="fd-fails">
                  {FAILURES.map((f, i) => (
                    <li key={f} className={i < fixed ? 'fixed' : ''}>
                      <Mi i={i < fixed ? 'tick' : 'x'} s={12} />{f}
                    </li>
                  ))}
                </ul>
                <button type="button" className="fd-run" disabled={fixed >= FAILURES.length} onClick={() => setFixed((n) => n + 1)}>
                  {fixed >= FAILURES.length ? 'All top failures fixed' : 'Fix top failure'}
                </button>
              </>
            )}

            {tab === 'stack' && (
              <>
                <p className="fd-pane-s first">The stack you build and deploy with.</p>
                <ul className="fd-feats">
                  {STACK.map((f) => <li key={f}><Mi i="tick" s={13} />{f}</li>)}
                </ul>
              </>
            )}
          </div>
        </div>
      </MockWindow>
    </>
  );
}

const CAREER = ['Mock FDE interviews', 'Portfolio & LinkedIn review', 'Hiring-readiness guidance', "Referrals via Menler's network"];

function BentoMentors() {
  const [tab, setTab] = useState('sched');
  const [open, setOpen] = useState(0);
  const [got, setGot] = useState([true, false, false, false]);
  const tabs = [
    { id: 'sched', label: 'Schedule', icon: 'cal' },
    { id: 'career', label: 'Career', icon: 'brief', ct: `${got.filter(Boolean).length}/4` },
  ];

  return (
    <>
      <div className="fd-bc-head">
        <p className="fd-bc-eyebrow">Live mentors · weekends</p>
        <h3>48 live hours in small pods of five.</h3>
        <p>Mentors review your weekly work, then help you land the role.</p>
      </div>
      <MockWindow title="Live" className="top">
        <WinTabs tabs={tabs} tab={tab} setTab={setTab} />
        <div className="fd-win-main">
          <div className="fd-pane" key={tab}>
            {tab === 'sched' && (
              <ul className="fd-rows tight">
                {PHASES.map((p, i) => (
                  <li key={p.t}>
                    <button type="button" className={open === i ? 'on' : ''} onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                      <span className="fd-row-day">Ph {i + 1}<small>{p.weeks.replace('Weeks ', 'Wk ')}</small></span>
                      <span className="fd-row-t">{p.t}</span>
                    </button>
                    {open === i && (
                      <div className="fd-row-more">
                        {p.lessons.map((l) => <span key={l}>{l}</span>)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {tab === 'career' && (
              <>
                <p className="fd-pane-s first">Placement support, step by step. Tap to tick.</p>
                <ul className="fd-rows tight">
                  {CAREER.map((c, i) => (
                    <li key={c}>
                      <button type="button" className={got[i] ? 'done' : ''} onClick={() => setGot((g) => g.map((v, j) => (j === i ? !v : v)))} aria-pressed={got[i]}>
                        <span className="fd-chk">{got[i] && <Mi i="tick" s={12} />}</span>
                        <span className="fd-row-t">{c}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </MockWindow>
    </>
  );
}

/* One phase at a time. The card stays still and only its contents move: the old
 * phase slides out and the new one eases in from the side you're heading to.
 * All three panels share a grid cell, so switching never moves the page. */
function Syllabus() {
  const [{ on, was, dir }, setView] = useState({ on: 0, was: -1, dir: 1 });
  const [more, setMore] = useState(false); // phones only: week topics start folded
  const tabs = useRef(null);
  const go = (i, d) => { if (i !== on) setView({ on: i, was: on, dir: d ?? (i > on ? 1 : -1) }); };
  // On a phone the buttons sit below the weeks: bring the card's top back into view.
  const toTabs = () => {
    if (tabs.current && tabs.current.getBoundingClientRect().top < 60) tabs.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const next = () => { go((on + 1) % PHASES.length, 1); setMore(false); toTabs(); };
  const fold = () => { if (more) toTabs(); setMore(!more); };
  return (
    <section className="fd-curriculum">
      <DecoIcon icon="rocket" style={{ top: '5%', right: '3%', width: 72, opacity: 0.1 }} />
      <div className="fd-cur">
        <Reveal className="fd-sec-head">
          <p className="fd-eyebrow">The Syllabus</p>
          <h2 className="fd-h2">Three phases. <em>Six production builds.</em></h2>
          <p className="fd-sec-sub">From your first Claude API call to a deployed client capstone. Every case ends in a Case Defence.</p>
        </Reveal>

        <div className="fd-cur-tabs" ref={tabs} style={{ '--on': on }} role="group" aria-label="Choose a phase">
          {PHASES.map((p, i) => (
            <button type="button" key={p.t} className={i === on ? 'on' : ''} aria-pressed={i === on} onClick={() => go(i)}>
              <b>Phase {i + 1}</b><span>{p.weeks}</span>
            </button>
          ))}
        </div>

        <div className={`fd-cur-panels${was < 0 ? '' : ' moved'}${more ? ' more' : ''}`} style={{ '--d': dir }}>
          {PHASES.map((p, i) => (
            <article key={p.t} className={`fd-cur-p${i === on ? ' on' : ''}${i === was ? ' was' : ''}`} aria-hidden={i !== on}>
              <div className="fd-cur-l">
                <h3>{p.t}</h3>
                <div className="fd-cur-build">
                  <small>You build</small>
                  <ul>{p.builds.map((b) => <li key={b}><Mi i="layers" s={17} />{b}</li>)}</ul>
                </div>
                <div className="fd-cur-tools">
                  <small>You use</small>
                  <div>{p.tools.map((t) => <span key={t} title={t}><img src={TOOL_LOGOS[t]} alt={t} loading="lazy" /></span>)}</div>
                </div>
              </div>
              <ol className="fd-cur-w">
                {p.lessons.map((l, j) => (
                  <li key={l}>
                    <div>
                      <small>Week {p.weekNos[j]}</small>
                      <h4>{l}</h4>
                      <div className="fd-cur-topics"><ul>{p.topics[j].map((t) => <li key={t}>{t}</li>)}</ul></div>
                    </div>
                  </li>
                ))}
              </ol>
            </article>
          ))}
          <button type="button" className="fd-cur-more" aria-expanded={more} onClick={fold}>{more ? 'Show less' : 'Read more'}</button>
          <button type="button" className="fd-cur-next" onClick={next}>
            {on < PHASES.length - 1 ? `Next: Phase ${on + 2}` : 'Back to Phase 1'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default function EngineeringCampaign() {
  const heroRef = useRef(null);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting), { rootMargin: '-70px 0px 0px 0px' });
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  // Every "Apply" leads to the form. On a phone it sits below the headline, not at the top of the page.
  const toTop = () => {
    const form = heroRef.current?.querySelector('.fd-hero-right');
    if (form && window.innerWidth <= 800) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fd">
      <Seo
        title="AI FDE Fellowship — Build & Deploy AI Systems in 12 Weeks | Menler"
        description={`12 weeks. 6 production projects. Build RAG, AI agents and MCP servers with Claude on real Indian cases and deploy them. Live mentors, recordings, placement support — ${PRICE}.`}
        noindex
      />

      <nav className="fd-nav">
        <MenlerWordmark theme="dark" size={18} />
        <span className="fd-nav-status"><span className="fd-nav-dot" />Batch starts {FDE_START.label.replace(/, \d{4}$/, '')}</span>
      </nav>

      {/* ── Hero — text left, form right ── */}
      <section className="fd-hero" ref={heroRef}>
        <DecoIcon icon="terminal" style={{ top: '10%', left: '2%', width: 80, opacity: 0.12 }} />
        <DecoIcon icon="nodes" style={{ bottom: '10%', left: '4%', width: 64, opacity: 0.1 }} />
        <DecoIcon icon="gear" style={{ top: '30%', right: '1%', width: 56, opacity: 0.08 }} />
        <DecoIcon icon="db" style={{ bottom: '35%', right: '3%', width: 52, opacity: 0.07 }} />

        <div className="fd-hero-grid">
          <div className="fd-hero-left">
            <Reveal>
              <span className="fd-hero-pill">12-Week AI Engineering Fellowship</span>
              <h1>Become an AI&nbsp;FDE<br />in <HeroUnderline>just 12 weeks</HeroUnderline></h1>
              <p className="fd-hero-sub">
                Build and deploy six real AI projects with Claude, with live mentors and placement support.
              </p>
              <HeroProof />
              <div className="fd-hero-facts">
                {['Live Weekends', `Starts ${FDE_START.label.replace(/, \d{4}$/, '')}`, 'Recordings Included', 'Placement Support'].map((f) => (
                  <span className="fd-hero-fact" key={f}>{f}</span>
                ))}
              </div>
            </Reveal>
          </div>
          <div className="fd-hero-right">
            <HeroForm />
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <div className="fd-stats-wrap">
        <Reveal className="fd-stats" aria-label="Programme numbers">
          {STATS.map((s) => (
            <div className="fd-stat" key={s.l2}>
              <span className="fd-stat-n">{s.n}</span>
              <span className="fd-stat-l"><b>{s.l1}</b>{s.l2}</span>
            </div>
          ))}
        </Reveal>
      </div>

      {/* ── What You Get ── */}
      <div className="fd-bento-wrap" style={{ position: 'relative' }}>
        <DecoIcon icon="shield" style={{ bottom: '4%', left: '1%', width: 70, opacity: 0.1 }} />
        <DecoIcon icon="code" style={{ top: '30%', left: '0%', width: 56, opacity: 0.08 }} />
        <DecoIcon icon="brain" style={{ bottom: '20%', right: '1%', width: 60, opacity: 0.07 }} />
        <DecoIcon icon="nodes" style={{ top: '55%', right: '0%', width: 48, opacity: 0.06 }} />

        <Reveal className="fd-bento-head">
          <p className="fd-eyebrow">What You Get</p>
          <h2 className="fd-h2">Not just lectures.<br /><em>Everything to ship real AI.</em></h2>
        </Reveal>
        <div className="fd-bento">
          <Reveal className="fd-bento-card lms"><BentoLms /></Reveal>
          <Reveal className="fd-bento-card claude" delay={80}><BentoShip /></Reveal>
          <Reveal className="fd-bento-card guidance" delay={160}><BentoMentors /></Reveal>
        </div>
      </div>

      {/* ── Testimonials ── */}
      <TestimonialSection />

      {/* ── Syllabus ── */}
      <Syllabus />

      {/* ── Tools ── */}
      <ToolsSection />

      {/* ── Mentors ── */}
      <MentorSection />

      {/* ── The role ── */}
      <RoleSection />

      {/* ── Hiring network ── */}
      <HiringSection />

      {/* ── Investment ── */}
      <PriceSection />

      {/* ── FAQ ── */}
      <section className="fd-faq" style={{ position: 'relative' }}>
        <DecoIcon icon="code" style={{ top: '8%', right: '3%', width: 68, opacity: 0.12 }} />
        <DecoIcon icon="gear" style={{ bottom: '8%', left: '2%', width: 56, opacity: 0.1 }} />
        <div className="fd-faq-inner">
          <Reveal className="fd-faq-head">
            <p className="fd-eyebrow">Before You Apply</p>
            <h2 className="fd-h2">Questions, <em>answered.</em></h2>
          </Reveal>
          {FAQS.map((f) => <FaqItem key={f.q} {...f} />)}
        </div>
      </section>

      {/* ── Bottom CTA ── */}
      <section className="fd-bottom">
        <DecoIcon icon="rocket" style={{ top: '12%', left: '4%', width: 72, opacity: 0.12 }} />
        <DecoIcon icon="terminal" style={{ bottom: '12%', right: '4%', width: 60, opacity: 0.1 }} />
        <Reveal>
          <h2>Ready to ship <em>real AI systems?</em></h2>
          <p>12 weeks. 6 production projects. Live mentors. Placement support.</p>
          <button type="button" className="fd-hero-cta" onClick={toTop}>Apply Now ↑</button>
          <p className="fd-hero-price"><strong>{PRICE}</strong> · EMI from ₹4,999/month</p>
        </Reveal>
      </section>

      <footer className="fd-foot">
        <MenlerWordmark theme="dark" size={18} tagline />
        <div className="fd-foot-links">
          {SOCIAL_LINKS.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d={s.path} /></svg>
            </a>
          ))}
          <a href={SUPPORT_MAIL_HREF}>{SUPPORT_EMAIL}</a>
        </div>
        <div className="fd-foot-links">
          <Link to="/policy/privacy">Privacy</Link>
          <Link to="/policy/terms">Terms</Link>
          <Link to="/policy/refund">Refunds</Link>
        </div>
        <p className="fd-foot-copy">© {new Date().getFullYear()} Menler Learning Systems pvt ltd</p>
      </footer>

      <div className={`fd-bar${showBar ? ' is-on' : ''}`}>
        <div className="fd-bar-txt">
          <p className="fd-bar-t">AI FDE Fellowship</p>
          <p className="fd-bar-d">12 weeks · 6 projects · Placement support</p>
          <p className="fd-bar-d ph">EMI from ₹4,999/month</p>
        </div>
        <button type="button" className="fd-hero-cta" onClick={toTop}>Apply Now</button>
      </div>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { GENERALIST_QUALIFY } from '../data/qualifyQuestions';
import { adminApi } from '../lib/adminApi';
import Seo from '../components/common/Seo';
import AttendanceTab from '../components/admin/AttendanceTab';
import PdfPagesTab from '../components/admin/PdfPagesTab';
import RefundCaptcha from '../components/admin/RefundCaptcha';
import { CODES_FROM_CRM } from '../lib/menlerCrm';
import EditPaymentModal from '../components/admin/EditPaymentModal';
import NotificationBell from '../components/admin/NotificationBell';
import { SearchResults, UpcomingMasterclasses } from '../components/admin/DashboardExtras';
import ContactButtons from '../components/admin/ContactButtons';
import { leadMessage, buyerMessage } from '../lib/contactLinks';

/* Courses offered in the manual-payment form. The paid campaign packs and the
 * library aren't in the client price list (registration for those is free and
 * only the pack is charged), so they're spelled out here with the same slugs
 * the checkout uses — otherwise a hand-added library sale wouldn't group with
 * the ones that came through the website. */
/* Cohort programmes run month by month, so a batch is meaningful for them.
 * A ₹49 library download or a ₹99 pack has no cohort, and demanding one would
 * just get a wrong month picked to clear the form. */
/** "2026-08" -> "Aug 2026". Falls back to the raw value rather than crashing. */
const monthLabel = (m) => {
  if (!/^\d{4}-\d{2}$/.test(m || '')) return m || '—';
  const [y, mo] = m.split('-');
  return new Date(Number(y), Number(mo) - 1, 1)
    .toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

const COHORT_COURSES = new Set(['kickstarter', 'generalist', 'generalist-6w', 'engineering']);

/* How the money arrived, in a couple of words.
 *
 * `extra.payment` is filled by the webhook and backfilled from Cashfree; the
 * older `extra.payment_method` is whatever earlier code stored, which was
 * sometimes Cashfree's raw group ("credit_card"). Falling back to it and
 * tidying it means rows recorded before any of this existed still read
 * properly instead of showing a blank where every other row has a method. */
const methodLabel = (r) => {
  const info = r.extra?.payment;
  if (info?.label) return info.label;
  const raw = r.extra?.payment_method;
  if (!raw) return '';
  return String(raw).replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

/* The most specific thing known about where a buyer came from, skipping
 * anything the row already says.
 *
 * For a ₹99 workshop pack the programme IS the campaign slug, so leading with
 * the campaign would print the same string twice on nearly every row. What's
 * genuinely new there is the channel — whether that signup came from the
 * WhatsApp list or a paid Facebook ad — so a repeat is dropped and the next
 * most specific thing takes its place. */
/** How many payments a row holds: its instalments, or the row itself. */
const paymentCount = (r) => (Array.isArray(r?.extra?.instalments) && r.extra.instalments.length) || 1;

const originOf = (r) => {
  const a = r.attribution;
  if (!a) return '';
  const prog = String(r.program || '').trim().toLowerCase();
  const isRepeat = (v) => String(v || '').trim().toLowerCase() === prog;

  if (a.campaign && !isRepeat(a.campaign)) return a.campaign;
  if (a.utm_source) return `${a.utm_source}${a.utm_medium ? ` / ${a.utm_medium}` : ''}`;
  if (a.utm_campaign && !isRepeat(a.utm_campaign)) return a.utm_campaign;
  if (a.page && !isRepeat(a.page)) return a.page;
  return isRepeat(a.source) ? '' : (a.source || '');
};

const COURSE_OPTIONS = [
  { key: 'kickstarter', label: 'Gen AI Kickstarter', amount: 4999 },
  { key: 'generalist', label: 'Claude AI Generalist Fellowship', amount: 59999 },
  // Slug matches the one Generalist.jsx sends for the full fellowship, with a
  // suffix — the shorter cohort is a different product at a different price and
  // must not be totalled as if it were the same one.
  { key: 'generalist-6w', label: 'Claude AI Generalist — 6 weeks', amount: 35000 },
  // 'engineering' is exactly what Engineering.jsx posts, so sales taken by hand
  // group with the ones that came through the website.
  { key: 'engineering', label: 'AI FDE Fellowship', amount: 75000 },
  { key: 'build-ai-automation-with-claude', label: 'Build AI Automation with Claude — pack', amount: 99 },
  { key: 'program-and-ops-with-ai', label: 'AI powered Program & Operations — pack', amount: 99 },
  { key: 'library', label: 'Menler Library — single resource', amount: 49 },
];

/* ── helpers ─────────────────────────────────────────────────────────────── */

/** A program slug as people know it, for the WhatsApp opening line. */
const courseLabel = (key) => COURSE_OPTIONS.find((c) => c.key === String(key || '').trim().toLowerCase())?.label || '';

/* Course pages, for leads whose form sent no program: the page they were on
 * says which course they were looking at. */
const COURSE_BY_PAGE = {
  '/generalist': 'generalist', '/kickstarter': 'kickstarter',
  '/engineering': 'engineering', '/ai-forward-deployed-engineer-course': 'engineering',
  '/ai-engineering-course': 'engineering', '/ai-engineering': 'engineering',
};
const leadProgram = (l) => courseLabel(l.program) || courseLabel(COURSE_BY_PAGE[l.page]) || '';

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const dash = (v) => (v === undefined || v === null || v === '' ? '—' : v);

/* ── Login ───────────────────────────────────────────────────────────────── */

function AdminLogin({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await adminApi.login(username, password);
      onSuccess();
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login-wrap">
      <Seo noindex />
      <form className="admin-login-card" onSubmit={submit} noValidate>
        <p className="admin-login-brand">menler · admin</p>
        <h1 className="admin-login-title">Sign in</h1>
        <p className="admin-login-sub">Restricted area. Authorized staff only.</p>

        <label className="admin-field">
          <span>Username</span>
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
          />
        </label>
        <label className="admin-field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="admin-login-error">{error}</p>}

        <button type="submit" className="admin-btn admin-btn--primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}

/* ── Detail drawer ───────────────────────────────────────────────────────── */

function Row({ label, value }) {
  const isObj = value && typeof value === 'object';
  return (
    <div className="admin-detail-row">
      <span className="admin-detail-key">{label}</span>
      <span className="admin-detail-val">
        {isObj
          ? <pre className="admin-detail-pre">{JSON.stringify(value, null, 2)}</pre>
          : dash(value)}
      </span>
    </div>
  );
}

function Drawer({ title, fields, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    // Same as the modal: Lenis owns the wheel, so hiding body overflow on its
    // own leaves the page scrolling away underneath an open panel.
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      window.__lenis?.start();
    };
  }, [onClose]);

  return (
    <div className="admin-drawer-backdrop" onClick={onClose} data-lenis-prevent>
      <aside className="admin-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="admin-drawer-head">
          <h2>{title}</h2>
          <button className="admin-drawer-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        {/* A field is [label, value]; { heading } starts a group. Long detail
            panels read as one undifferentiated list otherwise — the payment
            facts and the attribution facts answer different questions and
            shouldn't have to be told apart by reading every label. */}
        <div className="admin-drawer-body">
          {fields.filter(Boolean).map((f, i) => (Array.isArray(f)
            ? <Row key={`${f[0]}-${i}`} label={f[0]} value={f[1]} />
            : <p key={`h-${i}`} className="admin-detail-head">{f.heading}</p>))}
        </div>
      </aside>
    </div>
  );
}

/* ── Overview ────────────────────────────────────────────────────────────── */

/* `note` says what the number actually counts. Without it these are five bare
 * figures that can only be told apart by someone who already knows how each is
 * derived — "total" and "unique" being the pair that most invites a wrong
 * reading, since the gap between them is repeat submissions, not lost people. */
function StatCard({ label, value, note, accent }) {
  return (
    <div className="admin-stat" style={accent ? { borderTopColor: accent } : undefined}>
      <div className="admin-stat-value">{value}</div>
      <div className="admin-stat-label">{label}</div>
      {note && <div className="admin-stat-note">{note}</div>}
    </div>
  );
}

// Leads over a chosen date range (IST). Both ends inclusive; same date twice
// means a single day, which is what this card used to do.
function DayStatCard() {
  const today = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [data, setData] = useState(null);

  useEffect(() => {
    let stale = false;
    setData(null);
    adminApi.getDayLeads(from, to)
      .then((r) => { if (!stale) setData(r); })
      .catch(() => { if (!stale) setData({ count: '—' }); });
    return () => { stale = true; };
  }, [from, to]);

  // Quick ranges cover what people actually ask for; the pickers stay for the
  // rest. Each sets both ends, so the two controls never disagree.
  const quick = (days) => {
    const end = new Date(Date.now() + 5.5 * 3600 * 1000);
    const start = new Date(end.getTime() - (days - 1) * 864e5);
    setFrom(start.toISOString().slice(0, 10));
    setTo(end.toISOString().slice(0, 10));
  };

  // "Leads on" with the date sitting in a picker underneath read as an unfinished
  // sentence, and "· 40 people" alongside 45 looked like a second, smaller total
  // rather than the same leads counted per person.
  const pretty = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const label = from === to ? `Leads on ${pretty(from)}` : `Leads · ${pretty(from)} to ${pretty(to)}`;
  const repeats = data && data.unique != null ? data.count - data.unique : 0;

  return (
    <>
    <div className="admin-stat" style={{ borderTopColor: 'var(--placed)' }}>
      <div className="admin-stat-value">{data === null ? '…' : data.count}</div>
      <div className="admin-stat-label">{label}</div>
      <div className="admin-stat-note">
        {/* A zero needs saying, not describing. "All different people" under a
            0 reads as a broken query rather than a quiet morning. */}
        {data?.count === 0
          ? (from === to ? 'Nothing yet on this day' : 'Nothing in this range')
          : data?.unique != null
            ? (repeats > 0
              ? `${data.unique} different people — ${repeats} signed up more than once`
              : 'All different people')
            : 'Website and campaigns together'}
      </div>

      <div className="admin-stat-range">
        <input className="admin-stat-date" type="date" value={from} max={to || today}
          onChange={(e) => e.target.value && setFrom(e.target.value)}
          aria-label="From date" />
        <span>to</span>
        <input className="admin-stat-date" type="date" value={to} min={from} max={today}
          onChange={(e) => e.target.value && setTo(e.target.value)}
          aria-label="To date" />
      </div>

      <div className="admin-stat-quick">
        <button type="button" onClick={() => quick(1)}>Today</button>
        <button type="button" onClick={() => quick(7)}>7d</button>
        <button type="button" onClick={() => quick(30)}>30d</button>
        <button type="button" onClick={() => quick(90)}>90d</button>
        <button type="button" onClick={() => quick(365)}>1y</button>
      </div>
    </div>

    {/* The same range, split by where the lead came from. Two cards rather
        than a line of small print: the split is the thing most often being
        checked, and it reads at a glance beside the total it adds up to. */}
    <div className="admin-stat" style={{ borderTopColor: 'var(--amber)' }}>
      <div className="admin-stat-value">{data === null ? '…' : data.fromCampaign ?? '—'}</div>
      <div className="admin-stat-label">From campaign pages</div>
      <div className="admin-stat-note">
        menler.in/campaign/… — workshop and masterclass signups
      </div>
    </div>

    <div className="admin-stat" style={{ borderTopColor: 'var(--lavender)' }}>
      <div className="admin-stat-value">{data === null ? '…' : data.fromWebsite ?? '—'}</div>
      <div className="admin-stat-label">From the website</div>
      <div className="admin-stat-note">
        Programme pages, brochures, aptitude test, library
      </div>
    </div>
    </>
  );
}

function BreakdownList({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  const hasUnique = rows.some((r) => r.unique != null);
  return (
    <div className="admin-panel-card">
      <p className="admin-card-title">
        {title}
        {hasUnique && <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 12 }}> · unique / total</span>}
      </p>
      {rows.length === 0 && <p className="admin-empty">No data yet.</p>}
      <ul className="admin-breakdown">
        {rows.map((r) => (
          <li key={r.label}>
            <span className="admin-breakdown-label">{r.label}</span>
            <span className="admin-breakdown-bar">
              <span style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="admin-breakdown-count">
              {r.unique != null
                ? <>{r.unique}<span style={{ opacity: 0.45, fontWeight: 400 }}> / {r.count}</span></>
                : r.count}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// How many campaigns the card shows before it asks to be expanded. Matches the
// number of pages the website card lists, so the two sit side by side at the
// same height instead of one running far past the other.
const CAMPAIGNS_SHOWN = 8;

// Campaign-page leads with a per-campaign filter — pick a campaign to see just
// its count, or "All campaigns" for the newest few.
function CampaignBreakdown({ rows }) {
  const [picked, setPicked] = useState('');
  const [all, setAll] = useState(false);

  /* Newest campaign first. The server already sorts this way, but sorting here
   * too means the order is right the moment the frontend deploys rather than
   * whenever the API catches up — and campaigns with no date (an older API)
   * keep the order they arrived in instead of jumping to the top. */
  const ordered = [...rows].sort((a, b) => (b.last || '').localeCompare(a.last || ''));
  const recent = all ? ordered : ordered.slice(0, CAMPAIGNS_SHOWN);
  const hidden = ordered.length - recent.length;

  // Filtering searches every campaign, not just the visible ones — otherwise
  // picking an older campaign from the dropdown would show nothing.
  const shown = picked ? ordered.filter((r) => r.label === picked) : recent;
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="admin-panel-card">
      <div className="admin-card-head">
        <p className="admin-card-title" style={{ margin: 0 }}>
          Campaign page leads
          <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 12 }}> · unique / total</span>
        </p>
        <select className="admin-card-filter" value={picked} onChange={(e) => setPicked(e.target.value)} aria-label="Filter by campaign">
          <option value="">Latest campaigns</option>
          {ordered.map((r) => <option key={r.label} value={r.label}>{r.label}</option>)}
        </select>
      </div>
      {shown.length === 0 && <p className="admin-empty">No campaign leads yet.</p>}
      <ul className="admin-breakdown">
        {shown.map((r) => (
          <li key={r.label}>
            <span className="admin-breakdown-label">{r.label}</span>
            <span className="admin-breakdown-bar">
              <span style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="admin-breakdown-count">
              {r.unique}<span style={{ opacity: 0.45, fontWeight: 400 }}> / {r.count}</span>
            </span>
          </li>
        ))}
      </ul>
      {/* Say what's been left out. A list that silently stops at eight reads as
          "these are all the campaigns", which is the one thing it isn't. */}
      {!picked && (hidden > 0 || all) && (
        <button type="button" className="admin-breakdown-more" onClick={() => setAll((v) => !v)}>
          {all ? 'Show only the latest' : `Show ${hidden} older campaign${hidden === 1 ? '' : 's'}`}
        </button>
      )}
    </div>
  );
}

function Overview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi.getStats().then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="admin-empty">{error}</p>;
  if (!stats) return <p className="admin-empty">Loading…</p>;

  const t = stats.totals;
  const maxDay = Math.max(1, ...stats.byDay.map((d) => d.count));

  return (
    <div className="admin-overview">
      {/* What the team asks first: how the next sessions are filling, and money in. */}
      <UpcomingMasterclasses />

      <div className="admin-stat-grid">
        <StatCard label="Total leads" value={t.leads} accent="var(--specialist)"
          note="Every form submission — website and campaign pages together" />
        <StatCard label="Unique leads" value={t.uniqueLeads} accent="var(--specialist)"
          note="Distinct people. Someone who signs up twice counts once here" />
        <DayStatCard />
        <StatCard label="Registrations completed" value={t.checkoutDone} accent="var(--ink)"
          note="Reached the end of checkout, whether they paid or not" />
        <StatCard label="Verified leads" value={t.verifiedLeads} accent="var(--lavender)"
          note="Confirmed their email or phone with a one-time code" />
      </div>

      <div className="admin-panel-card">
        <div className="admin-chart-head">
          <p className="admin-card-title">Leads · last 14 days</p>
          {/* Each bar is both sources stacked. Without saying so, a spike can't
              be read — a campaign day and a busy website day look identical. */}
          <span className="admin-legend">
            <span><i className="admin-swatch admin-swatch--campaign" />Campaign pages</span>
            <span><i className="admin-swatch admin-swatch--website" />Website</span>
          </span>
        </div>
        <div className="admin-chart">
          {stats.byDay.map((d) => {
            /* Derive the split rather than trusting both fields to be present.
             * The browser updates the moment it's deployed; the API can lag by
             * minutes. Reading d.campaign and d.website independently made an
             * older API render every segment at zero height — a chart of
             * invisible bars, which looks like lost data rather than a stale
             * server. Falling back to "all website" keeps the bar drawn. */
            const campaign = d.campaign ?? 0;
            const website = d.website ?? Math.max(0, d.count - campaign);
            const total = campaign + website || d.count;
            return (
              <div className="admin-chart-col" key={d.date}
                title={`${d.date} — ${d.count} leads: ${campaign} campaign, ${website} website`}>
                {/* Above the bar, not inside it: stacking needs overflow hidden
                    on the bar, which clipped a label positioned over its top. */}
                {d.count > 0 && <span className="admin-chart-num">{d.count}</span>}
                <div className="admin-chart-bar admin-chart-bar--stack" style={{ height: `${(d.count / maxDay) * 100}%` }}>
                  {d.count > 0 && (
                    <>
                      <span className="admin-chart-seg admin-swatch--website"
                        style={{ height: `${(website / total) * 100}%` }} />
                      <span className="admin-chart-seg admin-swatch--campaign"
                        style={{ height: `${(campaign / total) * 100}%` }} />
                    </>
                  )}
                </div>
                <span className="admin-chart-x">{d.date.slice(8)}/{d.date.slice(5, 7)}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="admin-two-col">
        <BreakdownList title="Website leads · by page" rows={stats.websiteByPage || stats.bySource} />
        <CampaignBreakdown rows={stats.byCampaign || []} />
      </div>

      <div className="admin-panel-card">
        <p className="admin-card-title">Most recent leads</p>
        {stats.recentLeads.length === 0 && <p className="admin-empty">No leads yet.</p>}
        <ul className="admin-recent">
          {stats.recentLeads.map((l) => (
            <li key={l._id}>
              <strong>{dash(l.name)}</strong>
              <span>{dash(l.email)}</span>
              <span className="admin-pill">{dash(l.program || l.source)}</span>
              <time>{fmtDate(l.createdAt)}</time>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ── Generic paginated table ─────────────────────────────────────────────── */

function Pager({ page, limit, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="admin-pager">
      <span>
        {total === 0 ? '0' : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
      </span>
      <div className="admin-pager-btns">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)}>← Prev</button>
        <span>Page {page} / {pages}</span>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next →</button>
      </div>
    </div>
  );
}

/* ── Leads tab ───────────────────────────────────────────────────────────── */

const LEAD_SORTS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'program', label: 'Program A–Z' },
];

// Friendly label for a lead-capture page path, e.g. "/resources" → "Library".
const PAGE_LABELS = {
  '/': 'Home', '/resources': 'Library', '/aptitude': 'Aptitude Test',
  '/generalist': 'Generalist', '/engineering': 'Engineering', '/ai-forward-deployed-engineer-course': 'Engineering', '/ai-engineering-course': 'Engineering', '/ai-engineering': 'Engineering', '/kickstarter': 'Kickstarter',
  '/checkout': 'Checkout', '/join': 'Join', '/events': 'Events', '/community': 'Community',
};
const pageLabel = (p) => {
  if (PAGE_LABELS[p]) return PAGE_LABELS[p];
  if (p.startsWith('/campaign/')) return `Campaign · ${p.slice('/campaign/'.length)}`;
  return p.replace(/^\//, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || p;
};

function LeadsTab() {
  const [search, setSearch] = useState('');
  const [pagePath, setPagePath] = useState('');
  const [section, setSection] = useState('');
  const [sections, setSections] = useState([]);
  const [campaignPath, setCampaignPath] = useState('');
  const [campUtms, setCampUtms] = useState([]);
  const [source, setSource] = useState('');
  const [utmSource, setUtmSource] = useState('');
  const [checkout, setCheckout] = useState('');
  const [background, setBackground] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, limit: 25 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [facets, setFacets] = useState({ pages: [], sources: [], utmSources: [], backgrounds: [] });

  // Pages and campaigns are two dropdowns over the same underlying `page`
  // filter — whichever is picked wins (choosing one clears the other).
  const effectivePage = pagePath || campaignPath;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await adminApi.getLeads({ search, page_path: effectivePage, section, source, utm_source: utmSource, checkout, background, from, to, sort, page, limit: 25 });
      setData(d);
    } finally {
      setLoading(false);
    }
  }, [search, effectivePage, section, source, utmSource, checkout, background, from, to, sort, page]);

  // Picking a page loads that page's sections for the drill-down dropdown.
  useEffect(() => {
    setSection('');
    setSections([]);
    if (!pagePath) return;
    adminApi.getLeadSections(pagePath)
      .then((r) => setSections(r.sections || []))
      .catch(() => {});
  }, [pagePath]);

  // Picking a campaign loads that campaign's UTM sources for its drill-down.
  useEffect(() => {
    setCampUtms([]);
    if (!campaignPath) return;
    adminApi.getLeadUtms(campaignPath)
      .then((r) => setCampUtms(r.utms || []))
      .catch(() => {});
  }, [campaignPath]);

  // Delete a lead (with confirm). Stops the row click so the drawer doesn't open.
  const onDelete = async (e, l) => {
    e.stopPropagation();
    const who = l.name || l.email || l.phone || 'this lead';
    if (!window.confirm(`Delete "${who}"? This permanently removes the lead and cannot be undone.`)) return;
    try {
      await adminApi.deleteLead(l._id);
      load();
    } catch (err) {
      window.alert(err.message || 'Could not delete the lead.');
    }
  };

  useEffect(() => { load(); }, [load]);

  // Build filter dropdown options once — pages from the leads themselves,
  // sources/UTMs from the overview stats.
  useEffect(() => {
    Promise.all([
      adminApi.getLeadPages(),
      adminApi.getStats(),
      // Tolerated separately: this endpoint is newer than the deployed API may
      // be, and one missing facet shouldn't take the other filters with it.
      adminApi.getLeadBackgrounds().catch(() => ({ backgrounds: [] })),
    ])
      .then(([p, s, b]) => setFacets({
        pages: p.pages || [],
        sources: s.bySource.map((x) => x.label).filter((x) => x && x !== '—'),
        utmSources: (s.byUtmSource || []).map((x) => x.label).filter(Boolean),
        backgrounds: b.backgrounds || [],
      }))
      .catch(() => {});
  }, []);

  const onSearch = (e) => { setPage(1); setSearch(e.target.value); };

  return (
    <div>
      <div className="admin-toolbar">
        <input
          className="admin-search"
          type="search"
          placeholder="Search name, email, phone, message…"
          value={search}
          onChange={onSearch}
        />
        <select value={pagePath} onChange={(e) => { setPage(1); setPagePath(e.target.value); setCampaignPath(''); setUtmSource(''); }}>
          <option value="">All pages</option>
          {facets.pages.filter((p) => !p.page.startsWith('/campaign/') && p.page !== '/checkout').map((p) => (
            <option key={p.page} value={p.page}>{pageLabel(p.page)} ({p.count})</option>
          ))}
        </select>
        {pagePath && (
          <select value={section} onChange={(e) => { setPage(1); setSection(e.target.value); }}>
            <option value="">All sections</option>
            {sections.map((s) => <option key={s.section} value={s.section}>{s.section} ({s.count})</option>)}
          </select>
        )}
        <select value={campaignPath} onChange={(e) => { setPage(1); setCampaignPath(e.target.value); setPagePath(''); setSection(''); setUtmSource(''); }}>
          <option value="">All campaigns</option>
          {facets.pages.filter((p) => p.page.startsWith('/campaign/')).map((p) => (
            <option key={p.page} value={p.page}>{p.page.slice('/campaign/'.length)} ({p.count})</option>
          ))}
        </select>
        {campaignPath && (
          <select value={utmSource} onChange={(e) => { setPage(1); setUtmSource(e.target.value); }}>
            <option value="">All UTM sources</option>
            <option value="__none__">(No UTM source)</option>
            {campUtms.map((u) => <option key={u.utm} value={u.utm}>{u.utm} ({u.count})</option>)}
          </select>
        )}
        <select value={source} onChange={(e) => { setPage(1); setSource(e.target.value); }}>
          <option value="">All sources</option>
          {facets.sources.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={utmSource} onChange={(e) => { setPage(1); setUtmSource(e.target.value); }}>
          <option value="">All UTM sources</option>
          <option value="__none__">(No UTM source)</option>
          {facets.utmSources.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select value={background} onChange={(e) => { setPage(1); setBackground(e.target.value); }}>
          <option value="">All backgrounds</option>
          {facets.backgrounds.map((x) => (
            <option key={x.background} value={x.background}>{x.background} ({x.count})</option>
          ))}
          <option value="__none__">(Not given)</option>
        </select>
        <select value={checkout} onChange={(e) => { setPage(1); setCheckout(e.target.value); }}>
          <option value="">All checkout</option>
          <option value="paid">Paid</option>
          <option value="done">Done</option>
          <option value="pending">Pending</option>
        </select>
        <select value={sort} onChange={(e) => { setPage(1); setSort(e.target.value); }}>
          {LEAD_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <label className="admin-date"><span>From</span>
          <input type="date" value={from} max={to || undefined} onChange={(e) => { setPage(1); setFrom(e.target.value); }} />
        </label>
        <label className="admin-date"><span>To</span>
          <input type="date" value={to} min={from || undefined} onChange={(e) => { setPage(1); setTo(e.target.value); }} />
        </label>
        {(from || to) && (
          <button className="admin-btn" onClick={() => { setPage(1); setFrom(''); setTo(''); }}>Clear dates</button>
        )}
        <button
          className="admin-btn"
          onClick={() => adminApi.downloadCsv('leads', { search, page_path: effectivePage, section, source, utm_source: utmSource, checkout, from, to })}
        >
          ⭳ Export CSV
        </button>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th><th>Email</th><th>Phone</th>
              <th>Background</th><th>Source</th><th>Checkout</th><th>Section</th><th>CTA / button</th><th>Created</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={10} className="admin-empty">Loading…</td></tr>}
            {!loading && data.rows.length === 0 && (
              <tr><td colSpan={10} className="admin-empty">No leads found.</td></tr>
            )}
            {!loading && data.rows.map((l) => (
              <tr key={l._id} onClick={() => setSelected(l)}>
                <td>{dash(l.name)}</td>
                <td>{dash(l.email)}</td>
                <td>
                  <span className="admin-phonecell">
                    {dash(l.phone)}
                    <ContactButtons phone={l.phone} message={leadMessage(l.name, leadProgram(l))} />
                  </span>
                </td>
                <td className="admin-muted">{dash(l.background)}</td>
                <td>{dash(l.source)}</td>
                <td>
                  {l.extra?.paid_amount
                    ? <span className="admin-badge admin-badge--paid">Paid ₹{l.extra.paid_amount}</span>
                    : l.checkout_completed
                      ? <span className="admin-badge admin-badge--ok">Done</span>
                      : (l.source === 'campaign-workshop' ? <span className="admin-badge">Pending</span> : '—')}
                </td>
                <td className="admin-muted">{dash(l.section)}</td>
                <td className="admin-muted">{dash(l.cta_label || l.resource)}</td>
                <td className="admin-muted">{fmtDate(l.createdAt)}</td>
                <td>
                  <button className="admin-del" title="Delete lead" aria-label="Delete lead" onClick={(e) => onDelete(e, l)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7" />
                      <path d="M10 11v5M14 11v5" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pager page={data.page} limit={data.limit} total={data.total} onPage={setPage} />

      {selected && (
        <Drawer
          title="Lead detail"
          onClose={() => setSelected(null)}
          fields={[
            ['Name', selected.name],
            ['Email', selected.email],
            ['Phone', selected.phone],
            ['Program', selected.program],
            ['Track', selected.track],
            ['Background', selected.background],
            ['College', selected.extra?.college],
            ['Graduation year', selected.extra?.graduation_year],
            ['Message', selected.message],
            ['Checkout completed', selected.checkout_completed ? `Yes${selected.checkout_at ? ' · ' + fmtDate(selected.checkout_at) : ''}` : 'No'],
            ['Paid', selected.extra?.paid_amount ? `₹${selected.extra.paid_amount}${selected.extra.order_id ? ' · ' + selected.extra.order_id : ''}` : 'No'],
            ['Source', selected.source],
            ['Section', selected.section],
            ['CTA / button', selected.cta_label],
            ['Resource', selected.resource],
            ['Report link', selected.report_url],
            ['Page', selected.page],
            ['UTM Source', selected.utm_source],
            ['UTM Medium', selected.utm_medium],
            ['UTM Campaign', selected.utm_campaign],
            ['UTM Content', selected.utm_content],
            ['UTM Term', selected.utm_term],
            ['Google Click ID (gclid)', selected.gclid],
            ['Facebook Click ID (fbclid)', selected.fbclid],
            ['Communication opt-in', selected.communication_optin === false ? 'No' : 'Yes'],
            ['Referrer URL', selected.referrer_url],
            ['Page URL', selected.page_url],
            // Asked after verification on the Fellowship campaign. Labelled with
            // the question itself: "Immediately" on its own tells admissions
            // nothing about what was being answered.
            ...(GENERALIST_QUALIFY.some((q) => selected.extra?.[q.key])
              ? [{ heading: 'Qualifying answers' }, ...GENERALIST_QUALIFY.map((q) => [q.label, selected.extra?.[q.key]])]
              : []),
            ['Extra fields', selected.extra && Object.keys(selected.extra).length ? selected.extra : '—'],
            ['Created', fmtDate(selected.createdAt)],
            ['Updated', fmtDate(selected.updatedAt)],
            ['Record ID', selected._id],
          ]}
        />
      )}
    </div>
  );
}

/* ── Users tab ───────────────────────────────────────────────────────────── */

/* Refunds, as the row shows them. PROCESSING is ours (asked, no answer on
 * file yet); the rest are Cashfree's own statuses. */
const REFUND_PENDING = new Set(['PROCESSING', 'PENDING', 'ONHOLD']);
const refundState = (r) => {
  const s = r?.extra?.refund?.status;
  if (!s) return 'none';
  if (s === 'SUCCESS') return 'done';
  if (REFUND_PENDING.has(s)) return 'pending';
  return 'failed';
};
/* A refund goes back through Cashfree, so the row needs a real Cashfree order
 * behind it — an entry typed in by hand and never verified has none. */
const canRefund = (r) => !/^MANUAL_/.test(r.order_id || '') && ['none', 'failed'].includes(refundState(r));

function UsersTab() {
  const [search, setSearch] = useState('');
  const [batch, setBatch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, limit: 25 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '', email: '', phone: '', amount: '', program: '', otherProgram: '', paid_at: '', batch: '', txn_id: '', note: '',
    actual_price: '', sold_price: '', payment_parts: '1',
  });
  const [addErr, setAddErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [ref, setRef] = useState('');
  const [found, setFound] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [verifyRow, setVerifyRow] = useState(null);
  const [verifyRef, setVerifyRef] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyErr, setVerifyErr] = useState('');
  const [verifyDone, setVerifyDone] = useState(null);
  const [refundRow, setRefundRow] = useState(null);
  // The row open in Edit payment (details + later instalments).
  const [editRow, setEditRow] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundNote, setRefundNote] = useState('');
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundErr, setRefundErr] = useState('');
  const [refundDone, setRefundDone] = useState(null);
  // Every refund is approved by a code texted to the owner's phone:
  // 'form' (amount, reason, security check) → 'code' (type the code).
  const [refundStep, setRefundStep] = useState('form');
  const [refundCaptcha, setRefundCaptcha] = useState('');
  const [refundCaptchaKey, setRefundCaptchaKey] = useState(0);
  const [refundApproval, setRefundApproval] = useState(null);
  const [refundOtp, setRefundOtp] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await adminApi.getPaidUsers({ search, batch, page, limit: 25 }));
    } finally {
      setLoading(false);
    }
  }, [search, batch, page]);

  useEffect(() => { load(); }, [load]);

  const setF = (k, v) => setAddForm((f) => ({ ...f, [k]: v }));

  const closeAdd = () => {
    setAdding(false);
    setRef(''); setFound(null); setAddErr(''); setManualMode(false);
    setAddForm({ name: '', email: '', phone: '', amount: '', program: '', otherProgram: '', paid_at: '', batch: '', txn_id: '', note: '', actual_price: '', sold_price: '', payment_cycle: '1' });
  };

  // Escape closes it, and the page behind stays put while it's open.
  //
  // body{overflow:hidden} alone isn't enough here: Lenis drives the page from
  // wheel events, so it keeps scrolling the background regardless. It has to be
  // stopped explicitly, and the modal itself carries data-lenis-prevent so the
  // wheel still reaches its own scrollbar.
  useEffect(() => {
    if (!adding) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeAdd(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      window.__lenis?.start();
    };
  }, [adding]);

  const sendPack = async (row) => {
    const who = row.customer_email || row.customer_name || 'this buyer';
    if (!window.confirm(`Email the resource pack to ${who}?`)) return;
    try {
      const r = await adminApi.resendPack(row._id);
      window.alert(`Sent ${r.sent} file${r.sent === 1 ? '' : 's'} to ${r.to}.`);
      load();
    } catch (e) {
      window.alert(e.message || 'Could not send the resources.');
    }
  };

  const openVerify = (row) => {
    // Whatever reference the row already carries is worth trying on its own —
    // a real order id, or the transaction id that was typed in. Only if neither
    // resolves does anyone have to go and fetch something.
    const known = (!/^MANUAL_/.test(row.order_id) && row.order_id)
      || row.extra?.cf_payment_id || row.extra?.txn_id || '';
    setVerifyRow(row);
    setVerifyRef(known);
    setVerifyErr(''); setVerifyDone(null);
    if (known) runExistingVerify(row, known);
  };

  const runExistingVerify = async (row, raw) => {
    const target = row || verifyRow;
    const value = String(raw ?? verifyRef).trim();
    if (!target || !value) return;
    setVerifyBusy(true); setVerifyErr(''); setVerifyDone(null);
    try {
      const res = await adminApi.verifyExisting(target._id, value);
      setVerifyDone(res);
      load();
    } catch (err) {
      setVerifyErr(err.message || 'Could not verify that payment.');
    } finally {
      setVerifyBusy(false);
    }
  };

  // Back to the first step with a fresh security check (each one works once).
  const refundToForm = (msg = '') => {
    setRefundStep('form');
    setRefundApproval(null); setRefundOtp('');
    setRefundCaptcha(''); setRefundCaptchaKey((k) => k + 1);
    setRefundErr(msg);
  };

  const openRefund = (row) => {
    setRefundRow(row);
    setRefundAmount(String(row.amount));
    setRefundNote('');
    setRefundDone(null);
    refundToForm();
  };

  const sendRefundOtp = async () => {
    if (!refundRow) return;
    setRefundBusy(true); setRefundErr('');
    try {
      const res = await adminApi.refundOtp(refundRow._id, {
        amount: Number(refundAmount), note: refundNote.trim(), captchaToken: refundCaptcha,
      });
      setRefundApproval(res);
      setRefundOtp('');
      setRefundStep('code');
    } catch (err) {
      refundToForm(err.message || 'Could not send the code.');
    } finally {
      setRefundBusy(false);
    }
  };

  const doRefund = async () => {
    if (!refundRow || !refundApproval) return;
    setRefundBusy(true); setRefundErr('');
    try {
      const res = await adminApi.refundPayment(refundRow._id, { approvalId: refundApproval.approvalId, otp: refundOtp });
      setRefundDone(res.refund);
      load();
    } catch (err) {
      // An expired or used-up code sends them back to ask for a new one.
      if (err.status === 400 && /expired|no longer|new one/i.test(err.message || '')) refundToForm(err.message);
      else setRefundErr(err.message || 'Could not start the refund.');
      load();   // an uncertain attempt leaves the row marked; show it
    } finally {
      setRefundBusy(false);
    }
  };

  const checkRefund = async (e, row) => {
    e?.stopPropagation();
    try {
      const res = await adminApi.refundStatus(row._id);
      window.alert(`Cashfree says: ${res.refund.status}${res.refund.status_description ? ' — ' + res.refund.status_description : ''}`);
      load();
    } catch (err) {
      window.alert(err.message || 'Could not reach Cashfree.');
    }
  };

  const doVerify = async (raw) => {
    const value = String(raw ?? ref).trim();
    if (!value) return;
    setVerifying(true); setAddErr(''); setFound(null);
    try {
      const res = await adminApi.verifyPayment(value);
      if (res.duplicate) {
        setAddErr(`Already recorded — ${res.duplicate.name || 'an existing entry'} has this payment. Adding it again would double-count your revenue.`);
        return;
      }
      setFound(res);
      // Fill in what Cashfree knows. The course is left alone — only you know that.
      const p = res.payment;
      setAddForm((f) => ({
        ...f,
        name: p.customer.name || f.name,
        email: p.customer.email || f.email,
        phone: p.customer.phone || f.phone,
        amount: String(p.amount),
        txn_id: p.cf_payment_id || f.txn_id,
        paid_at: p.paid_at ? new Date(p.paid_at).toISOString().slice(0, 10) : f.paid_at,
      }));
    } catch (err) {
      setAddErr(err.message || 'Could not check that reference.');
    } finally {
      setVerifying(false);
    }
  };

  const saveManual = async (e) => {
    e.preventDefault();
    setAddErr('');
    setSaving(true);
    try {
      const program = addForm.program === '__other'
        ? (addForm.otherProgram || '').trim()
        : addForm.program;
      await adminApi.addPaidUser({
        ...addForm,
        program,
        amount: Number(addForm.amount),
        actual_price: addForm.actual_price === '' ? '' : Number(addForm.actual_price),
        sold_price: addForm.sold_price === '' ? '' : Number(addForm.sold_price),
        payment_parts: addForm.payment_parts === '' ? '' : Number(addForm.payment_parts),
        reference: manualMode ? '' : ref.trim(),
        unverified: manualMode,   // the server refuses a blank reference without this
      });
      closeAdd();
      load();
    } catch (err) {
      setAddErr(err.message || 'Could not add the payment.');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (e, r) => {
    e.stopPropagation();
    if (!window.confirm(`Delete the manual entry for "${r.customer_name || r.customer_email}"?`)) return;
    try { await adminApi.deletePaidUser(r._id); load(); }
    catch (err) { window.alert(err.message || 'Could not delete.'); }
  };

  const sum = data.summary || {};
  const cohortCourse = COHORT_COURSES.has(addForm.program);
  // Reuse the programme names already in use, so the same thing doesn't end up
  // recorded three ways ("library", "Library", "libary") and split the reports.
  const programOptions = [...new Set(
    data.rows.map((r) => (r.program || '').trim()).filter((p) => p && p !== 'manual'),
  )].slice(0, 6);

  return (
    <div>
      <div className="admin-money">
        <div className="admin-money-box">
          <span>{search ? 'Revenue (matching)' : 'Total revenue'}</span>
          <b>₹{(sum.revenue || 0).toLocaleString('en-IN')}</b>
          {sum.refunds > 0 && (
            <span className="admin-subline" title="Refunded money is taken off the revenue figures">
              after ₹{(sum.refunded || 0).toLocaleString('en-IN')} refunded ({sum.refunds})
            </span>
          )}
        </div>
        <div className="admin-money-box">
          <span>This month</span>
          <b>₹{(sum.thisMonth || 0).toLocaleString('en-IN')}</b>
        </div>
        <div className="admin-money-box">
          <span>Payments</span>
          <b>{(sum.count || 0).toLocaleString('en-IN')}</b>
        </div>
        <div className="admin-money-box">
          <span>Added by hand</span>
          <b>{(sum.manual || 0).toLocaleString('en-IN')}</b>
        </div>
      </div>

      {sum.unverified > 0 && (
        <div className="admin-note admin-note--warn">
          <b>{sum.unverified} payment{sum.unverified === 1 ? '' : 's'} in this list {sum.unverified === 1 ? 'was' : 'were'} typed
          in by hand and never checked.</b>{' '}
          Those amounts may not match what Cashfree actually received. In the <b>Via</b> column
          below, look for the amber{' '}
          <span className="admin-verifybtn admin-verifybtn--inline">
            <span className="admin-verifybtn-dot" aria-hidden="true" />Unverified
            <span className="admin-verifybtn-cta">Verify&nbsp;→</span>
          </span>{' '}
          marker and click it — each one checks itself against Cashfree and corrects the row.
        </div>
      )}

      <div className="admin-toolbar">
        <input
          className="admin-search"
          type="search"
          placeholder="Search name, email, phone, program, order id…"
          value={search}
          onChange={(e) => { setPage(1); setSearch(e.target.value); }}
        />
        <select className="admin-search" style={{ flex: '0 0 210px', minWidth: 170 }}
          value={batch} onChange={(e) => { setPage(1); setBatch(e.target.value); }}>
          <option value="">All batches</option>
          {(data.batches || []).map((b) => (
            <option key={b.batch} value={b.batch}>
              {monthLabel(b.batch)} — {b.count} · ₹{b.revenue.toLocaleString('en-IN')}
            </option>
          ))}
          {data.unbatched > 0 && <option value="none">No batch set — {data.unbatched}</option>}
        </select>
        <button className="admin-btn admin-btn--primary" onClick={() => { setAddErr(''); setAdding(true); }}>+ Record a payment</button>
        <button className="admin-btn" onClick={() => adminApi.downloadCsv('paid', { search, batch })}>
          ⭳ Export CSV
        </button>
        <button className="admin-btn" title="Every paid order's GST invoice in one zip, with a CSV summary. Refunds are left out."
          onClick={(e) => { const b = e.currentTarget; const label = b.textContent; b.disabled = true; b.textContent = 'Preparing…';
            adminApi.downloadAllInvoices((done, total) => { b.textContent = total ? `Preparing ${done}/${total}…` : 'Preparing…'; }).catch((err) => alert(err.message)).finally(() => { b.disabled = false; b.textContent = label; }); }}>
          ⭳ All invoices
        </button>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th><th>Email</th><th>Phone</th>
              <th>Program</th><th>Batch</th><th>Amount</th><th>Resources</th><th>Via</th><th>Paid on</th><th />
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={10} className="admin-empty">Loading…</td></tr>}
            {!loading && data.rows.length === 0 && (
              <tr><td colSpan={10} className="admin-empty">No paid users yet.</td></tr>
            )}
            {!loading && data.rows.map((r) => (
              <tr key={r._id} onClick={() => setSelected(r)}>
                <td>{dash(r.customer_name)}</td>
                <td>{dash(r.customer_email)}</td>
                <td>
                  <span className="admin-phonecell">
                    {dash(r.customer_phone)}
                    <ContactButtons phone={r.customer_phone} message={buyerMessage(r.customer_name, courseLabel(r.program))} />
                  </span>
                </td>
                <td>
                  <span className="admin-pill">{dash(r.program)}</span>
                  {/* Which campaign or page sold it, under the thing it sold.
                      A row that says only "generalist · ₹59,999" can't tell
                      you which ad paid for itself. */}
                  {originOf(r) && <span className="admin-subline" title="Where this buyer came from">{originOf(r)}</span>}
                </td>
                <td>
                  {/* Editable in place: the website never asks which cohort
                      someone is joining, so gateway rows arrive without one. */}
                  <input
                    type="month"
                    className="admin-batchcell"
                    value={r.extra?.batch || ''}
                    onClick={(e) => e.stopPropagation()}
                    onChange={async (e) => {
                      e.stopPropagation();
                      try { await adminApi.setBatch(r._id, e.target.value); load(); }
                      catch (err) { window.alert(err.message || 'Could not set the batch.'); }
                    }}
                  />
                </td>
                <td>
                  <b>₹{r.amount.toLocaleString('en-IN')}</b>
                  {refundState(r) === 'done' && (
                    <span className="admin-badge admin-badge--refund" title={r.extra.refund.processed_at ? `Refunded on ${fmtDate(r.extra.refund.processed_at)}` : ''}>
                      Refunded ₹{Number(r.extra.refund.amount).toLocaleString('en-IN')}
                    </span>
                  )}
                  {refundState(r) === 'pending' && (
                    <span className="admin-badge admin-badge--warn admin-badge--refundpending" title="Cashfree has the refund and is processing it">
                      Refund pending · ₹{Number(r.extra.refund.amount).toLocaleString('en-IN')}
                    </span>
                  )}
                  {refundState(r) === 'failed' && (
                    <span className="admin-subline" title={r.extra.refund.error || r.extra.refund.status_description || ''}>Refund failed</span>
                  )}
                  {/* How many payments so far, and of what deal — only on rows
                      paid in parts or with a deal recorded. Counted from the
                      payments themselves: the stored cycle on older rows holds
                      the number of parts, not the payment number. */}
                  {(paymentCount(r) > 1 || r.extra?.payment_parts > 1 || r.extra?.sold_price) && (
                    <span className="admin-subline"
                      title={r.extra?.actual_price ? `List price ₹${r.extra.actual_price.toLocaleString('en-IN')}` : ''}>
                      Payment {paymentCount(r)}{r.extra?.payment_parts > 1 ? ` of ${r.extra.payment_parts}` : ''}
                      {r.extra?.sold_price ? ` · sold ₹${r.extra.sold_price.toLocaleString('en-IN')}` : ''}
                      {r.extra?.sold_price > r.amount ? ` · ₹${(r.extra.sold_price - r.amount).toLocaleString('en-IN')} due` : ''}
                    </span>
                  )}
                  {/* How it was paid, under what was paid. EMI is called out
                      rather than left as one label among several: it's the
                      one that means the money arrives in instalments. */}
                  {r.extra?.payment?.emi
                    ? <span className="admin-emi" title={r.extra.payment.detail || 'Paid in instalments'}>EMI</span>
                    : methodLabel(r) && <span className="admin-subline" title={r.extra?.payment?.detail || ''}>{methodLabel(r)}</span>}
                </td>
                <td>
                  {/* Only programmes that ship files can be undelivered. */}
                  {!r.packExpected ? <span className="admin-muted">—</span>
                    : r.packSent
                      ? <span className="admin-badge admin-badge--ok">Sent</span>
                      : (
                        <button type="button" className="admin-verifybtn"
                          title="This buyer never received their playbooks — click to send them now"
                          onClick={(e) => { e.stopPropagation(); sendPack(r); }}>
                          <span className="admin-verifybtn-dot" aria-hidden="true" />
                          Not sent
                          <span className="admin-verifybtn-cta">Send&nbsp;→</span>
                        </button>
                      )}
                </td>
                <td>
                  {!r.extra?.manual
                    ? <span className="admin-badge admin-badge--ok">Website</span>
                    : r.extra?.verified
                      ? <span className="admin-badge admin-badge--ok" title={`Checked against Cashfree${r.extra.verified_at ? ' on ' + fmtDate(r.extra.verified_at) : ''}`}>Link · verified</span>
                      : (
                        // The badge is also the fix, so it has to read as a
                        // control: a verb, an arrow, and a button's affordances.
                        // "unverified" alone states a problem and offers nothing.
                        <button type="button" className="admin-verifybtn"
                          title="This amount was typed in, not confirmed. Click to check it against Cashfree."
                          onClick={(e) => { e.stopPropagation(); openVerify(r); }}>
                          <span className="admin-verifybtn-dot" aria-hidden="true" />
                          Unverified
                          <span className="admin-verifybtn-cta">Verify&nbsp;→</span>
                        </button>
                      )}
                </td>
                <td className="admin-muted">{fmtDate(r.paid_at || r.createdAt)}</td>
                <td className="admin-rowacts">
                  <button type="button" className="admin-refundbtn" title="Edit details, or record the next instalment on this row"
                    onClick={(e) => { e.stopPropagation(); setEditRow(r); }}>
                    Edit
                  </button>
                  {/* Paid in parts: each payment has its own invoice, so this
                      opens the payments, where each one has its download. */}
                  <button type="button" className="admin-refundbtn"
                    title={paymentCount(r) > 1
                      ? 'Each payment has its own GST invoice. Opens the payments to download them.'
                      : 'Download the GST tax invoice (for our records; not sent to the buyer)'}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (paymentCount(r) > 1) setEditRow(r);
                      else adminApi.downloadInvoice(r._id).catch((err) => alert(err.message));
                    }}>
                    {paymentCount(r) > 1 ? 'Invoices' : 'Invoice'}
                  </button>
                  {canRefund(r) && (
                    <button type="button" className="admin-refundbtn" title="Send this payment back through Cashfree"
                      onClick={(e) => { e.stopPropagation(); openRefund(r); }}>
                      Refund
                    </button>
                  )}
                  {refundState(r) === 'pending' && (
                    <button type="button" className="admin-refundbtn" title="Ask Cashfree where this refund stands"
                      onClick={(e) => checkRefund(e, r)}>
                      Check status
                    </button>
                  )}
                  {r.extra?.manual && !r.extra?.refund?.refund_id && (
                    <button className="admin-del" title="Delete manual entry" aria-label="Delete manual entry" onClick={(e) => onDelete(e, r)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7" />
                        <path d="M10 11v5M14 11v5" />
                      </svg>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pager page={data.page} limit={data.limit} total={data.total} onPage={setPage} />

      {selected && (
        <Drawer
          title="Payment detail"
          onClose={() => setSelected(null)}
          fields={[
            ['Name', selected.customer_name],
            ['Email', selected.customer_email],
            ['Phone', selected.customer_phone],
            ['Program', selected.program],
            ['Batch', selected.extra?.batch ? monthLabel(selected.extra.batch) : 'not set'],
            ['Amount', `₹${selected.amount}`],
            ...(selected.extra?.actual_price ? [['Actual price', `₹${selected.extra.actual_price.toLocaleString('en-IN')}`]] : []),
            ...(selected.extra?.sold_price ? [['Sold price', `₹${selected.extra.sold_price.toLocaleString('en-IN')}`
              + (selected.extra?.actual_price && selected.extra.sold_price < selected.extra.actual_price
                ? ` (₹${(selected.extra.actual_price - selected.extra.sold_price).toLocaleString('en-IN')} off)` : '')]] : []),
            ...(paymentCount(selected) > 1 || selected.extra?.payment_parts > 1
              ? [['Payments', `${paymentCount(selected)}${selected.extra?.payment_parts > 1 ? ` of ${selected.extra.payment_parts}` : ''}`]] : []),
            ['Status', selected.status],
            ['Via', selected.extra?.manual
              ? `Cashfree payment link${selected.extra?.verified ? ' — verified against Cashfree' : ' — never verified'}`
              : 'Cashfree (paid on the website)'],
            ['Order ID', selected.order_id],
            ['Transaction ID', selected.extra?.cf_payment_id || selected.extra?.txn_id || '—'],
            ['Paid at', fmtDate(selected.paid_at || selected.createdAt)],
            ...(selected.extra?.verified_at ? [['Verified on', fmtDate(selected.extra.verified_at)]] : []),

            ...(selected.extra?.refund?.refund_id ? [
              { heading: 'Refund' },
              ['Refund status', selected.extra.refund.status === 'SUCCESS' ? 'Refunded'
                : REFUND_PENDING.has(selected.extra.refund.status) ? 'Pending with Cashfree' : `Failed (${selected.extra.refund.status})`],
              ['Refund amount', `₹${Number(selected.extra.refund.amount).toLocaleString('en-IN')}${selected.extra.refund.full ? ' (full)' : ' (partial)'}`],
              ['Requested on', fmtDate(selected.extra.refund.requested_at)],
              ...(selected.extra.refund.processed_at ? [['Refunded on', fmtDate(selected.extra.refund.processed_at)]] : []),
              ['Refund ID', selected.extra.refund.refund_id],
              ...(selected.extra.refund.arn ? [['Bank reference (ARN)', selected.extra.refund.arn]] : []),
              ...(selected.extra.refund.note ? [['Reason', selected.extra.refund.note]] : []),
              ...(selected.extra.refund.error ? [['Error', selected.extra.refund.error]] : []),
            ] : []),

            { heading: 'How it was paid' },
            ['Method', methodLabel(selected) || '—'],
            ['Instalments (EMI)', selected.extra?.payment
              ? (selected.extra.payment.emi ? 'Yes — paid in instalments' : 'No — paid in full')
              : 'Not recorded'],
            ...(selected.extra?.payment?.detail ? [['Card / account', selected.extra.payment.detail]] : []),
            ...(selected.extra?.payment?.bank ? [['Bank', selected.extra.payment.bank]] : []),
            ...(selected.extra?.payment?.reference ? [['Bank reference', selected.extra.payment.reference]] : []),

            { heading: 'Where they came from' },
            ...(selected.attribution ? [
              // Always shown, blank or not: an empty "Campaign" is itself the
              // answer to "which campaign was this?".
              ['Campaign', selected.attribution.campaign],
              ['Landing page', selected.attribution.page],
              ['Lead source', selected.attribution.source],
              ['Background', selected.attribution.background],
              /* The rest only appear when they carry something. Most sales
                 have no ad tags at all, and thirteen rows of "—" bury the
                 four lines above that always do say something. */
              ...([
                ['UTM source', selected.attribution.utm_source],
                ['UTM medium', selected.attribution.utm_medium],
                ['UTM campaign', selected.attribution.utm_campaign],
                ['UTM content', selected.attribution.utm_content],
                ['UTM term', selected.attribution.utm_term],
                ['Google Click ID', selected.attribution.gclid],
                ['Facebook Click ID', selected.attribution.fbclid],
                ['Referrer', selected.attribution.referrer],
                ['CTA / button', selected.attribution.cta_label],
                ['Section', selected.attribution.section],
              ].filter(([, v]) => v)),
              // The gap between this and "Paid at" is how long they took to
              // decide — the one figure here that isn't on the lead itself.
              ['First seen', selected.attribution.first_seen ? fmtDate(selected.attribution.first_seen) : '—'],
            ] : [
              // Say which of the two it is. "No attribution" reads as "this
              // person came from nowhere", when usually it means the payment
              // was recorded by hand and never had a form behind it.
              ['Attribution', 'No matching lead — this payment has no signup form behind it, so where they came from was never captured.'],
            ]),

            ...(selected.extra?.note ? [{ heading: 'Note' }, ['Note', selected.extra.note]] : []),
          ]}
        />
      )}

      {editRow && (
        <EditPaymentModal
          row={editRow}
          courseOptions={COURSE_OPTIONS}
          onClose={() => setEditRow(null)}
          onSaved={load}
        />
      )}

      {refundRow && (
        <div className="admin-modal-backdrop" onClick={() => !refundBusy && setRefundRow(null)} role="presentation" data-lenis-prevent>
          <div className="admin-modal admin-modal--sm" onClick={(e) => e.stopPropagation()}
            role="dialog" aria-modal="true" aria-labelledby="cf-refund-title">
            <div className="admin-modal-head">
              <div>
                <h2 id="cf-refund-title">Refund this payment</h2>
                <p>{refundRow.customer_name || refundRow.customer_email || 'This buyer'} · paid ₹{refundRow.amount.toLocaleString('en-IN')} · {refundRow.program}</p>
              </div>
              <button className="admin-modal-close" onClick={() => setRefundRow(null)} aria-label="Close" disabled={refundBusy}>×</button>
            </div>

            <div className="admin-modal-body admin-addpay">
              {refundDone ? (
                <>
                  <div className={`admin-note ${refundDone.status === 'SUCCESS' ? 'admin-note--ok' : 'admin-note--warn'}`}>
                    <b>{refundDone.status === 'SUCCESS' ? 'Refunded.' : 'Refund started.'}</b>{' '}
                    ₹{Number(refundDone.amount).toLocaleString('en-IN')} is going back to the way they paid.
                    {refundDone.status !== 'SUCCESS' && ' Cashfree is processing it — the row shows “Refund pending” until it lands.'}
                  </div>
                  <p className="admin-addpay-help">
                    Money usually reaches the buyer in 5–7 working days, depending on their bank. Refund ID: <b>{refundDone.refund_id}</b>
                  </p>
                  <div className="admin-modal-foot">
                    <button className="admin-btn admin-btn--primary" type="button" onClick={() => setRefundRow(null)}>Done</button>
                  </div>
                </>
              ) : (
                <>
                  {refundStep === 'code' && refundApproval ? (
                  <>
                    <div className="admin-note admin-note--ok">
                      <b>Code sent to {refundApproval.phone}.</b> Type the 6-digit code below. It approves a
                      refund of <b>₹{Number(refundAmount).toLocaleString('en-IN')}</b> for this payment only.
                    </div>
                    <label className="admin-field"><span>Approval code</span>
                      <input className="admin-search admin-otp-input" inputMode="numeric" autoComplete="one-time-code"
                        maxLength={6} placeholder="6-digit code" autoFocus value={refundOtp} disabled={refundBusy}
                        onChange={(e) => { setRefundOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setRefundErr(''); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && refundOtp.length === 6 && !refundBusy) doRefund(); }} />
                      <em className="admin-field-hint">
                        The code works for 10 minutes. Didn&rsquo;t get it?{' '}
                        <button type="button" className="admin-linkbtn" disabled={refundBusy} onClick={() => refundToForm()}>Send a new one</button>
                      </em>
                    </label>
                    {refundErr && <div className="admin-note admin-note--bad">{refundErr}</div>}
                    <div className="admin-modal-foot">
                      <button className="admin-btn" type="button" onClick={() => refundToForm()} disabled={refundBusy}>Back</button>
                      <button className="admin-btn admin-btn--danger" type="button" onClick={doRefund}
                        disabled={refundBusy || refundOtp.length !== 6}>
                        {refundBusy ? 'Refunding…' : `Verify & refund ₹${Number(refundAmount || 0).toLocaleString('en-IN')}`}
                      </button>
                    </div>
                  </>
                  ) : (
                  <>
                  <div className="admin-note admin-note--warn">
                    <b>This sends real money back and cannot be undone.</b> It goes through Cashfree to
                    the card, UPI or bank account that paid. Every refund needs a code sent to the owner&rsquo;s phone.
                  </div>
                  <label className="admin-field"><span>Refund amount (₹)</span>
                    <input className="admin-search" type="number" min="1" max={refundRow.amount} step="any"
                      value={refundAmount} disabled={refundBusy}
                      onChange={(e) => { setRefundAmount(e.target.value); setRefundErr(''); }} />
                    <em className="admin-field-hint">
                      The full ₹{refundRow.amount.toLocaleString('en-IN')} by default. Lower it for a partial refund.
                    </em>
                  </label>
                  <label className="admin-field"><span>Reason <span className="admin-muted">— kept on the record</span></span>
                    <input className="admin-search" placeholder="e.g. Could not attend the batch" maxLength={100}
                      value={refundNote} disabled={refundBusy} onChange={(e) => setRefundNote(e.target.value)} />
                  </label>
                  {!CODES_FROM_CRM && <RefundCaptcha key={refundCaptchaKey} onToken={setRefundCaptcha} />}
                  {refundErr && <div className="admin-note admin-note--bad">{refundErr}</div>}
                  <div className="admin-modal-foot">
                    <button className="admin-btn" type="button" onClick={() => setRefundRow(null)} disabled={refundBusy}>Cancel</button>
                    <button className="admin-btn admin-btn--danger" type="button" onClick={sendRefundOtp}
                      disabled={refundBusy || (!refundCaptcha && !CODES_FROM_CRM) || !(Number(refundAmount) > 0) || Number(refundAmount) > refundRow.amount}>
                      {refundBusy ? 'Sending code…' : 'Send OTP to approve'}
                    </button>
                  </div>
                  </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {verifyRow && (
        <div className="admin-modal-backdrop" onClick={() => setVerifyRow(null)} role="presentation" data-lenis-prevent>
          <div className="admin-modal admin-modal--sm" onClick={(e) => e.stopPropagation()}
            role="dialog" aria-modal="true" aria-labelledby="cf-verify-title">
            <div className="admin-modal-head">
              <div>
                <h2 id="cf-verify-title">Verify against Cashfree</h2>
                <p>{verifyRow.customer_name || verifyRow.customer_email || 'This entry'} · ₹{verifyRow.amount}</p>
              </div>
              <button className="admin-modal-close" onClick={() => setVerifyRow(null)} aria-label="Close">×</button>
            </div>

            <div className="admin-modal-body admin-addpay">
              {verifyDone ? (
                <>
                  <div className="admin-note admin-note--ok">
                    <b>Verified.</b> This row is now marked <b>Link · verified</b>.
                  </div>
                  {(verifyDone.changed?.amount || verifyDone.changed?.name) ? (
                    <div className="admin-note admin-note--warn">
                      <b>Cashfree disagreed with what was typed, and Cashfree wins:</b>
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                        {verifyDone.changed.amount && (
                          <li>Amount ₹{verifyDone.changed.amount.from.toLocaleString('en-IN')} → <b>₹{verifyDone.changed.amount.to.toLocaleString('en-IN')}</b></li>
                        )}
                        {verifyDone.changed.name && (
                          <li>Name “{verifyDone.changed.name.from}” → <b>“{verifyDone.changed.name.to}”</b></li>
                        )}
                      </ul>
                    </div>
                  ) : (
                    <p className="admin-addpay-help">Everything on the row matched what Cashfree holds.</p>
                  )}
                  <div className="admin-modal-foot">
                    <button className="admin-btn admin-btn--primary" type="button"
                      onClick={() => setVerifyRow(null)}>Done</button>
                  </div>
                </>
              ) : (
                <>
                  {verifyBusy ? (
                    <p className="admin-addpay-help" style={{ marginTop: 0 }}>
                      Checking <b>{verifyRef}</b> with Cashfree…
                    </p>
                  ) : (
                    <p className="admin-addpay-help" style={{ marginTop: 0 }}>
                      This entry was typed in by hand, so its amount has never been checked.
                      Paste the <b>transaction ID</b> or the <b>Order ID</b> — either is tried
                      against Cashfree, and the amount and payer are replaced with theirs.
                    </p>
                  )}
                  <label className="admin-field"><span>Transaction ID or Order ID</span>
                    <input className="admin-search admin-mono-input" placeholder="5114772211 or order_1739…"
                      value={verifyRef} autoFocus spellCheck="false" disabled={verifyBusy}
                      onChange={(e) => { setVerifyRef(e.target.value); setVerifyErr(''); }}
                      onPaste={(e) => {
                        const pasted = (e.clipboardData || window.clipboardData)?.getData('text') || '';
                        if (pasted.trim()) { e.preventDefault(); setVerifyRef(pasted.trim()); runExistingVerify(null, pasted.trim()); }
                      }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runExistingVerify(); } }} />
                  </label>
                  {verifyErr && <div className="admin-note admin-note--bad">{verifyErr}</div>}
                  <div className="admin-modal-foot">
                    <button className="admin-btn" type="button" onClick={() => setVerifyRow(null)}>Cancel</button>
                    <button className="admin-btn admin-btn--primary" type="button"
                      onClick={() => runExistingVerify()} disabled={verifyBusy || !verifyRef.trim()}>
                      {verifyBusy ? 'Checking…' : 'Verify'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {adding && (
        <div className="admin-modal-backdrop" onClick={closeAdd} role="presentation" data-lenis-prevent>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}
            role="dialog" aria-modal="true" aria-labelledby="cf-modal-title">
            <div className="admin-modal-head">
              <div>
                <h2 id="cf-modal-title">Record a Cashfree payment</h2>
                <p>For money taken through a payment link, not the website.</p>
              </div>
              <button className="admin-modal-close" onClick={closeAdd} aria-label="Close">×</button>
            </div>

            <form onSubmit={saveManual} className="admin-modal-body admin-addpay">
              {/* Verification is the default path, not a shortcut. Pasting is
                  enough — there's nothing to press. The unverified route stays
                  reachable, because a payment you can't find an ID for still
                  happened, but it has to be chosen deliberately. */}
              <div className={`admin-lookup-box ${found ? 'is-ok' : ''}`}>
                <label className="admin-addpay-label" htmlFor="cf-ref">
                  Cashfree Order ID or Transaction ID {manualMode
                    ? <span className="admin-muted">— skipped</span>
                    : <span className="admin-req">*</span>}
                </label>
                <div className="admin-lookup">
                  <input
                    id="cf-ref"
                    className="admin-lookup-input"
                    placeholder="5114772211 or order_1739…"
                    value={ref}
                    disabled={manualMode}
                    spellCheck="false"
                    autoComplete="off"
                    onChange={(e) => { setRef(e.target.value); setFound(null); setAddErr(''); }}
                    onPaste={(e) => {
                      // Verify straight off the paste — waiting for a button press
                      // is a step that exists only because the code needed it to.
                      const pasted = (e.clipboardData || window.clipboardData)?.getData('text') || '';
                      if (pasted.trim()) { e.preventDefault(); setRef(pasted.trim()); doVerify(pasted.trim()); }
                    }}
                    onBlur={() => { if (ref.trim() && !found && !verifying) doVerify(); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); doVerify(); } }}
                  />
                  <button className="admin-btn" type="button"
                    onClick={() => doVerify()} disabled={!ref.trim() || verifying || manualMode}>
                    {verifying ? 'Checking…' : found ? 'Re-check' : 'Verify'}
                  </button>
                </div>

                {found ? (
                  <p className="admin-lookup-ok">
                    ✓ Verified with Cashfree — ₹{found.payment.amount.toLocaleString('en-IN')} received
                    {found.payment.cf_payment_id ? ` · txn ${found.payment.cf_payment_id}` : ''}.
                    The details below came from Cashfree.
                  </p>
                ) : manualMode ? (
                  <p className="admin-addpay-help">
                    Recording without verification.{' '}
                    <button type="button" className="admin-linkbtn"
                      onClick={() => { setManualMode(false); setAddErr(''); }}>
                      Verify with an Order ID instead
                    </button>
                  </p>
                ) : (
                  <p className="admin-addpay-help">
                    Paste it and it checks itself — no need to press anything. Cashfree
                    dashboard → Payments → open the payment → copy the <b>Order ID</b>.
                  </p>
                )}

                {addErr && <div className="admin-note admin-note--bad" style={{ marginTop: 10, marginBottom: 0 }}>{addErr}</div>}

                {!found && !manualMode && (
                  <p className="admin-addpay-help" style={{ marginTop: 8 }}>
                    <button type="button" className="admin-linkbtn"
                      onClick={() => { setManualMode(true); setRef(''); setFound(null); setAddErr(''); }}>
                      Can’t find the Order ID? Record it unverified
                    </button>
                  </p>
                )}
              </div>

              {manualMode && (
                <div className="admin-note admin-note--warn">
                  <b>Recording without verification.</b> Fill everything in yourself, including
                  the Transaction ID at the bottom — that’s required here, since it’s the only
                  reference tying the row to a real payment. On save it goes into the list like
                  any other, counts towards your revenue, and is marked{' '}
                  <b>Link · unverified</b> so everyone can see the amount was typed rather than
                  read from Cashfree.
                </div>
              )}

              <div className="admin-grid2">
                <label className="admin-field"><span>Full name *</span>
                  <input className="admin-search" required value={addForm.name} readOnly={Boolean(found)}
                    onChange={(e) => setF('name', e.target.value)} />
                </label>
                <label className="admin-field"><span>Email</span>
                  <input className="admin-search" type="email" value={addForm.email} readOnly={Boolean(found)}
                    onChange={(e) => setF('email', e.target.value)} />
                </label>
                <label className="admin-field"><span>Phone</span>
                  <input className="admin-search" value={addForm.phone} readOnly={Boolean(found)}
                    onChange={(e) => setF('phone', e.target.value)} />
                </label>
                <label className="admin-field"><span>Paid on</span>
                  <input className="admin-search" type="date" value={addForm.paid_at} readOnly={Boolean(found)}
                    onChange={(e) => setF('paid_at', e.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Batch month {cohortCourse && <span className="admin-req">*</span>}</span>
                  <input className="admin-search" type="month" value={addForm.batch}
                    required={cohortCourse}
                    onChange={(e) => setF('batch', e.target.value)} />
                  <em className="admin-field-hint">
                    Which monthly cohort they’re joining. Not the same as when they paid —
                    someone paying late in August can still start in September.
                  </em>
                </label>
              </div>

              <label className="admin-field"><span>Course / what they paid for *</span>
                <select className="admin-search" required value={addForm.program}
                  onChange={(e) => {
                    const v = e.target.value;
                    setF('program', v);
                    // Fill the usual price, still editable for part payments.
                    const known = COURSE_OPTIONS.find((c) => c.key === v);
                    if (known && !found) setF('amount', String(known.amount));
                    // The list price is the course's; the sold price starts
                    // there too, unless someone has already typed a deal in.
                    if (known) {
                      setF('actual_price', String(known.amount));
                      if (!addForm.sold_price || addForm.sold_price === addForm.actual_price) setF('sold_price', String(known.amount));
                    }
                    // Suggest the month they paid in — right most of the time,
                    // and a wrong suggestion is easier to correct than a blank.
                    if (COHORT_COURSES.has(v) && !addForm.batch) {
                      setF('batch', (addForm.paid_at || new Date().toISOString().slice(0, 10)).slice(0, 7));
                    }
                  }}>
                  <option value="">Select a course…</option>
                  {COURSE_OPTIONS.map((c) => (
                    <option key={c.key} value={c.key}>{c.label} — ₹{c.amount.toLocaleString('en-IN')}</option>
                  ))}
                  {programOptions.filter((p) => !COURSE_OPTIONS.some((c) => c.key === p)).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                  <option value="__other">Something else…</option>
                </select>
              </label>

              {addForm.program === '__other' && (
                <label className="admin-field"><span>Name it</span>
                  <input className="admin-search" required placeholder="e.g. workshop, mentoring"
                    value={addForm.otherProgram || ''} onChange={(e) => setF('otherProgram', e.target.value)} />
                </label>
              )}

              {/* The deal behind this payment: what the course lists at, what
                  this student was sold it for, and which instalment this is.
                  A payment of ₹20,000 means nothing on its own — first of
                  three on a ₹60,000 deal, or the last of a discounted one. */}
              <div className="admin-grid3">
                <label className="admin-field"><span>Actual price (₹)</span>
                  <input className="admin-search" type="number" min="1" placeholder="Course list price"
                    value={addForm.actual_price} onChange={(e) => setF('actual_price', e.target.value)} />
                </label>
                <label className="admin-field"><span>Sold price (₹)</span>
                  <input className="admin-search" type="number" min="1" placeholder="What they were charged"
                    value={addForm.sold_price} onChange={(e) => setF('sold_price', e.target.value)} />
                  {Number(addForm.actual_price) > 0 && Number(addForm.sold_price) > 0
                    && Number(addForm.sold_price) < Number(addForm.actual_price) && (
                    <em className="admin-field-hint">
                      ₹{(Number(addForm.actual_price) - Number(addForm.sold_price)).toLocaleString('en-IN')} off
                      ({Math.round((1 - Number(addForm.sold_price) / Number(addForm.actual_price)) * 100)}% discount)
                    </em>
                  )}
                </label>
                <label className="admin-field"><span>Paid in how many parts?</span>
                  <select className="admin-search" value={addForm.payment_parts}
                    onChange={(e) => setF('payment_parts', e.target.value)}>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={String(n)}>{n === 1 ? '1 — paid in full' : `${n} parts`}</option>
                    ))}
                  </select>
                  <em className="admin-field-hint">This payment is part 1. Record the later parts with Edit → Add payment on this row.</em>
                </label>
              </div>

              <label className="admin-field">
                <span>Amount paid (₹) *{found && <em className="admin-field-ok"> — from Cashfree</em>}</span>
                <input className="admin-search" required type="number" min="1" value={addForm.amount}
                  readOnly={Boolean(found)} onChange={(e) => setF('amount', e.target.value)} />
              </label>

              <label className="admin-field">
                <span>
                  Cashfree Transaction ID
                  {found ? <em className="admin-field-ok"> — filled in from Cashfree</em>
                    : <span className="admin-req"> *</span>}
                </span>
                <input className="admin-search admin-mono-input" placeholder="e.g. 5114772211"
                  value={addForm.txn_id} readOnly={Boolean(found)} required={manualMode}
                  onChange={(e) => setF('txn_id', e.target.value)} />
                {!found && (
                  <em className="admin-field-hint">
                    Required when you’re recording without verification — it’s the only thing
                    tying this row back to a real payment, so you can match it against a
                    settlement later. Copy it from the Cashfree dashboard.
                  </em>
                )}
              </label>

              <label className="admin-field"><span>Note <span className="admin-muted">— optional</span></span>
                <input className="admin-search" placeholder="Anything worth remembering"
                  value={addForm.note} onChange={(e) => setF('note', e.target.value)} />
              </label>

              <div className="admin-modal-foot">
                {!found && !manualMode && (
                  <span className="admin-foot-hint">Verify the Order ID above to save.</span>
                )}
                <button className="admin-btn" type="button" onClick={closeAdd}>Cancel</button>
                <button className="admin-btn admin-btn--primary admin-addpay-save" type="submit"
                  disabled={saving || (!found && !manualMode)}>
                  {saving ? 'Saving…' : found ? `Save verified ₹${found.payment.amount.toLocaleString('en-IN')}` : 'Save payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Campaigns tab (per-campaign Zoom link — admin only) ─────────────────── */

function CampaignsTab() {
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({}); // slug -> zoom link being edited
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingSlug, setSavingSlug] = useState('');
  const [savedSlug, setSavedSlug] = useState('');
  const [newSlug, setNewSlug] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const d = await adminApi.getCampaigns();
      const list = d.rows || [];
      setRows(list);
      setDrafts(Object.fromEntries(list.map((r) => [r.slug, r.zoomLink || ''])));
    } catch (e) {
      setError(e.message || 'Could not load campaigns.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (slug) => {
    setSavingSlug(slug);
    setSavedSlug('');
    setError('');
    try {
      await adminApi.saveCampaign(slug, { zoomLink: drafts[slug] || '' });
      setRows((rs) => rs.map((r) => (r.slug === slug ? { ...r, zoomLink: drafts[slug] || '' } : r)));
      setSavedSlug(slug);
      setTimeout(() => setSavedSlug((s) => (s === slug ? '' : s)), 2000);
    } catch (e) {
      setError(e.message || 'Could not save the link.');
    } finally {
      setSavingSlug('');
    }
  };

  const addCampaign = async (e) => {
    e.preventDefault();
    const slug = newSlug.trim();
    if (!slug) return;
    setError('');
    setSavingSlug(slug);
    try {
      // Persist immediately so the campaign survives navigation / reload.
      await adminApi.saveCampaign(slug, { zoomLink: drafts[slug] || '' });
      setNewSlug('');
      await load();
    } catch (e2) {
      setError(e2.message || 'Could not add the campaign — is the admin API running?');
    } finally {
      setSavingSlug('');
    }
  };

  return (
    <div>
      <div className="admin-panel-card" style={{ marginBottom: 16 }}>
        <p className="admin-card-title">Campaign Zoom links</p>
        <p className="admin-empty" style={{ textAlign: 'left', margin: '0 0 12px' }}>
          Set the Zoom / meeting link for each campaign. These are <b>internal only</b> — the link is never shown on the website. It is keyed by the campaign URL slug ({'menler.in/campaign/<slug>'}). Campaigns that have received registrations appear automatically; use the box below to add one before any leads arrive.
        </p>
        <form className="admin-toolbar" onSubmit={addCampaign}>
          <input
            className="admin-search"
            placeholder="Add a campaign slug (e.g. claude-mastery-for-ai-native-careers)"
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
          />
          <button className="admin-btn admin-btn--primary" type="submit">+ Add campaign</button>
        </form>
      </div>

      {error && <p className="admin-empty">{error}</p>}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Campaign (slug)</th><th>Leads</th><th>Zoom link</th><th /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="admin-empty">Loading…</td></tr>}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={4} className="admin-empty">No campaigns yet.</td></tr>
            )}
            {!loading && rows.map((r) => (
              <tr key={r.slug}>
                <td>
                  <strong>{r.slug}</strong>
                  {r.title && <div className="admin-muted">{r.title}</div>}
                </td>
                <td className="admin-muted">{r.leads || 0}</td>
                <td>
                  <input
                    className="admin-search"
                    style={{ minWidth: 280, width: '100%' }}
                    type="url"
                    placeholder="https://zoom.us/j/…"
                    value={drafts[r.slug] ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [r.slug]: e.target.value }))}
                  />
                </td>
                <td>
                  <button
                    className="admin-btn admin-btn--primary"
                    disabled={savingSlug === r.slug}
                    onClick={() => save(r.slug)}
                  >
                    {savingSlug === r.slug ? 'Saving…' : savedSlug === r.slug ? 'Saved ✓' : 'Save'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Short links tab (branded URL shortener — admin only) ────────────────── */

// Where the short links live. Defaults to the API origin + /MNLRAI so links
// work out of the box; set VITE_SHORT_BASE to "https://go.menler.in/MNLRAI"
// once that subdomain points at the API.
const SHORT_BASE = (import.meta.env.VITE_SHORT_BASE || '').trim()
  || `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '')}/MNLRAI`;

function ShortLinksTab() {
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({}); // code -> target being edited
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingCode, setSavingCode] = useState('');
  const [copied, setCopied] = useState('');
  // Create form
  const [target, setTarget] = useState('');
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const d = await adminApi.getShortLinks();
      const list = d.rows || [];
      setRows(list);
      setDrafts(Object.fromEntries(list.map((r) => [r.code, r.target])));
    } catch (e) {
      setError(e.message || 'Could not load short links.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const shortUrl = (c) => `${SHORT_BASE}/${c}`;

  const copy = async (c) => {
    try { await navigator.clipboard.writeText(shortUrl(c)); setCopied(c); setTimeout(() => setCopied((x) => (x === c ? '' : x)), 1500); } catch { /* clipboard blocked */ }
  };

  const create = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      await adminApi.createShortLink({ target: target.trim(), code: code.trim(), label: label.trim() });
      setTarget(''); setCode(''); setLabel('');
      await load();
    } catch (e2) {
      setError(e2.message || 'Could not create the short link.');
    } finally {
      setCreating(false);
    }
  };

  const saveTarget = async (c) => {
    setSavingCode(c);
    setError('');
    try {
      await adminApi.updateShortLink(c, { target: (drafts[c] || '').trim() });
      setRows((rs) => rs.map((r) => (r.code === c ? { ...r, target: drafts[c] } : r)));
    } catch (e) {
      setError(e.message || 'Could not update.');
    } finally {
      setSavingCode('');
    }
  };

  const remove = async (c) => {
    setError('');
    try {
      await adminApi.deleteShortLink(c);
      setRows((rs) => rs.filter((r) => r.code !== c));
    } catch (e) {
      setError(e.message || 'Could not delete.');
    }
  };

  return (
    <div>
      <div className="admin-panel-card" style={{ marginBottom: 16 }}>
        <p className="admin-card-title">Create a short link</p>
        <p className="admin-empty" style={{ textAlign: 'left', margin: '0 0 12px' }}>
          Paste a long URL (a campaign, a Zoom link, anything) and get a short link at <b>{SHORT_BASE}/…</b>. Great for SMS — the short domain is whitelisted once, then every code under it is covered. Leave the code blank for a random one, or type your own (e.g. <b>cm</b>).
        </p>
        <form className="admin-toolbar" onSubmit={create}>
          <input className="admin-search" style={{ flex: 2 }} type="url" required placeholder="https://menler.in/campaign/…  (long URL)" value={target} onChange={(e) => setTarget(e.target.value)} />
          <input className="admin-search" style={{ maxWidth: 150 }} placeholder="code (optional)" value={code} onChange={(e) => setCode(e.target.value)} />
          <input className="admin-search" style={{ maxWidth: 180 }} placeholder="label (optional)" value={label} onChange={(e) => setLabel(e.target.value)} />
          <button className="admin-btn admin-btn--primary" type="submit" disabled={creating}>{creating ? 'Creating…' : '+ Create'}</button>
        </form>
      </div>

      {error && <p className="admin-empty">{error}</p>}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Short link</th><th>Target URL</th><th>Clicks</th><th /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="admin-empty">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={4} className="admin-empty">No short links yet.</td></tr>}
            {!loading && rows.map((r) => (
              <tr key={r.code}>
                <td>
                  <button className="admin-btn" onClick={() => copy(r.code)} title="Copy short link" style={{ fontFamily: 'monospace' }}>
                    {copied === r.code ? 'Copied ✓' : `/${r.code}`}
                  </button>
                  {r.label && <div className="admin-muted" style={{ marginTop: 4 }}>{r.label}</div>}
                </td>
                <td>
                  <input
                    className="admin-search"
                    style={{ width: '100%', minWidth: 260 }}
                    type="url"
                    value={drafts[r.code] ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [r.code]: e.target.value }))}
                  />
                </td>
                <td className="admin-muted">{r.clicks || 0}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="admin-btn admin-btn--primary" disabled={savingCode === r.code} onClick={() => saveTarget(r.code)}>
                    {savingCode === r.code ? 'Saving…' : 'Save'}
                  </button>{' '}
                  <button className="admin-btn" onClick={() => remove(r.code)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Certificates ────────────────────────────────────────────────────────── */

/** Minimal RFC-4180-ish parser — handles quoted fields, commas and tabs. */
function parseDelimited(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const delim = text.split('\n')[0].includes('\t') ? '\t' : ',';

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 1; } else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"') { quoted = true; continue; }
    if (c === delim) { row.push(field); field = ''; continue; }
    if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      if (row.some((f) => f.trim())) rows.push(row);
      row = [];
      continue;
    }
    field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim())) rows.push(row);
  return rows;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Pulls {name,email} out of a parsed sheet, with or without a header row. */
function toRecipients(rows) {
  if (!rows.length) return [];

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const nameIdx = header.findIndex((h) => /^(name|full ?name|participant|student)$/.test(h));
  const emailIdx = header.findIndex((h) => /^(e-?mail|email ?address)$/.test(h));
  const hasHeader = nameIdx !== -1 || emailIdx !== -1;

  const body = hasHeader ? rows.slice(1) : rows;
  // No header — fall back to "whichever column looks like an email".
  const guessEmail = (r) => r.findIndex((c) => EMAIL_RE.test(c.trim()));

  return body
    .map((r) => {
      const ei = emailIdx !== -1 ? emailIdx : guessEmail(r);
      const ni = nameIdx !== -1 ? nameIdx : r.findIndex((c, i) => i !== ei && c.trim());
      return { name: (r[ni] || '').trim(), email: (r[ei] || '').trim().toLowerCase() };
    })
    .filter((r) => r.name || r.email);
}

// Kept in sync with the server defaults in server/utils/certificate.js.
const DEFAULT_EMAIL_HEADING = 'Hi {first_name},';
const DEFAULT_EMAIL_MESSAGE = [
  "We're glad you made it to Menler Live Masterclass — **{program}**",
  "Your certificate of participation is attached. It's yours to keep, share, and add to your LinkedIn profile.",
  'Before you go, we have one small ask.',
  'Tell us how the session was for you. Honestly. It takes just a minute, and every response helps us make the next session better.',
].join('\n\n');
const DEFAULT_EMAIL_CLOSING = [
  "If today's session sparked something for you, here's where to go next.",
  'Menler Claude AI Generalist Fellowship is designed to take you from where you are today to where AI-native professionals are headed.',
].join('\n\n');

function CertificatesTab() {
  const [programName, setProgramName] = useState('');
  const [mentorName, setMentorName] = useState('Nitin K Sethi');
  const [mentorRole, setMentorRole] = useState('Ex-McKinsey | MIT & UT Mentor');
  const [founderName, setFounderName] = useState('Sachin Roy');
  const [founderRole, setFounderRole] = useState('Founder, Menler');
  const [oneSignature, setOneSignature] = useState(false);
  const [subject, setSubject] = useState('');
  const [emailHeading, setEmailHeading] = useState(DEFAULT_EMAIL_HEADING);
  const [emailMessage, setEmailMessage] = useState(DEFAULT_EMAIL_MESSAGE);
  const [emailClosing, setEmailClosing] = useState(DEFAULT_EMAIL_CLOSING);
  const [feedbackUrl, setFeedbackUrl] = useState('');
  const [deckUrl, setDeckUrl] = useState('');
  const [recipients, setRecipients] = useState([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [results, setResults] = useState(null);
  const [progress, setProgress] = useState(null);
  const [mail, setMail] = useState(null);

  const checkMail = async () => {
    setMail({ checking: true });
    try {
      const s = await adminApi.mailStatus();
      setMail(s.ok
        ? { ok: true, msg: 'Email server connected — sending will work.' }
        : { ok: false, msg: s.error || 'Email server is not reachable.' });
    } catch (err) {
      setMail({ ok: false, msg: err.message || 'Could not check the email server.' });
    }
  };

  const valid = recipients.filter((r) => r.name && EMAIL_RE.test(r.email));
  const invalid = recipients.filter((r) => !(r.name && EMAIL_RE.test(r.email)));

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setResults(null);
    try {
      // .xlsx/.xls are zip/OLE binaries — read as text they parse into garbage
      // rows rather than failing, so reject them up front with a clear fix.
      if (/\.xlsx?$/i.test(file.name)) {
        throw new Error('Excel files aren’t supported yet. In Excel: File → Save As → CSV (Comma delimited), then upload that .csv.');
      }
      const list = toRecipients(parseDelimited(await file.text()));
      if (!list.length) throw new Error('No rows found — the file needs a name and an email per participant.');
      if (!list.some((r) => EMAIL_RE.test(r.email))) {
        throw new Error('No email addresses found in that file. It needs a column of emails alongside the names.');
      }
      setRecipients(list);
      setFileName(file.name);
    } catch (err) {
      setRecipients([]);
      setFileName('');
      setError(err.message || 'Could not read that file.');
    }
    e.target.value = ''; // let the same file be picked again
  };

  const preview = async () => {
    setError('');
    if (!programName.trim()) return setError('Enter the program name first.');
    setBusy('preview');
    try {
      await adminApi.previewCertificate({
        name: valid[0]?.name || 'Your Name',
        programName: programName.trim(),
        ...(oneSignature ? { mentorName: '', mentorRole: '' } : { mentorName, mentorRole }),
        founderName, founderRole,
      });
    } catch (err) {
      setError(err.message || 'Could not generate the preview.');
    } finally {
      setBusy('');
    }
  };

  const previewEmail = async () => {
    setError('');
    if (!programName.trim()) return setError('Enter the program name first.');
    setBusy('email');
    try {
      await adminApi.previewCertificateEmail({
        name: valid[0]?.name || 'Aarav Sharma',
        programName: programName.trim(),
        emailHeading, emailMessage, emailClosing, feedbackUrl, deckUrl,
      });
    } catch (err) {
      setError(err.message || 'Could not preview the email.');
    } finally {
      setBusy('');
    }
  };

  // Each certificate costs ~0.2s to render plus an SMTP round trip, so a whole
  // cohort in one request would run for minutes and trip the gateway timeout —
  // the browser would error while mail kept going out, and a retry would send
  // twice. Sending in small batches keeps every request short and lets results
  // land incrementally, so a failure halfway is visible and recoverable.
  const CHUNK = 20;

  const send = async () => {
    setError('');
    setBusy('send');
    setConfirming(false);

    const done = [];
    const tally = (list) => ({
      sent: list.filter((r) => r.ok).length,
      failed: list.filter((r) => !r.ok).length,
      results: [...list],
    });

    try {
      for (let i = 0; i < valid.length; i += CHUNK) {
        setProgress({ done: i, total: valid.length });
        const r = await adminApi.sendCertificates({
          recipients: valid.slice(i, i + CHUNK),
          programName: programName.trim(),
          ...(oneSignature ? { mentorName: '', mentorRole: '' } : { mentorName, mentorRole }),
        founderName, founderRole,
          subject: subject.trim(),
          emailHeading, emailMessage, emailClosing, feedbackUrl, deckUrl,
        });
        done.push(...(r.results || []));
        setResults(tally(done));
      }
      setProgress(null);
    } catch (err) {
      setResults(tally(done));
      setError(
        `Stopped after ${done.length} of ${valid.length}. ${err.message || 'Request failed.'} ` +
        'Everyone marked “Sent” below did receive their certificate — use “Remove already-sent” before retrying so nobody gets two.',
      );
    } finally {
      setBusy('');
      setProgress(null);
    }
  };

  // Retry-safe: drops the recipients that already went out.
  const dropSent = () => {
    const sent = new Set((results?.results || []).filter((r) => r.ok).map((r) => r.email));
    setRecipients((rs) => rs.filter((r) => !sent.has(r.email)));
    setResults(null);
  };

  return (
    <div>
      <div className="admin-panel-card" style={{ marginBottom: 16 }}>
        <p className="admin-card-title">Certificate details</p>
        <p className="admin-empty" style={{ textAlign: 'left', margin: '0 0 12px' }}>
          Upload a participants <b>.csv</b> (in Excel/Sheets: <i>File → Save As → CSV</i>) with a <b>name</b> and an <b>email</b> column — names are picked up automatically, with or without a header row.
          Each participant gets their own certificate PDF, emailed to them. <b>Always hit Preview first.</b>
        </p>
        <div className="admin-toolbar">
          <input className="admin-search" style={{ flex: 1 }} placeholder="Program name — printed on the certificate" value={programName} onChange={(e) => setProgramName(e.target.value)} />
        </div>
        <label className="admin-onesig">
          <input type="checkbox" checked={oneSignature}
            onChange={(e) => setOneSignature(e.target.checked)} />
          <span>
            <b>One signature only</b>
            <em>Tick this when the founder ran the session himself — the left signature is
              left off entirely and only the right one is printed.</em>
          </span>
        </label>

        <div className="admin-toolbar" style={{ marginTop: 10 }}>
          {/* Hidden rather than disabled when unused: a greyed-out name still
              reads as "this will be printed", which is the confusion here. */}
          {!oneSignature && (
            <>
              <input className="admin-search" style={{ maxWidth: 170 }} placeholder="Left signature name" value={mentorName} onChange={(e) => setMentorName(e.target.value)} />
              <input className="admin-search" style={{ flex: 1 }} placeholder="Left signature role" value={mentorRole} onChange={(e) => setMentorRole(e.target.value)} />
            </>
          )}
          <input className="admin-search" style={{ maxWidth: 170 }} placeholder={oneSignature ? 'Signature name' : 'Right signature name'} value={founderName} onChange={(e) => setFounderName(e.target.value)} />
          <input className="admin-search" style={{ flex: 1 }} placeholder={oneSignature ? 'Signature role' : 'Right signature role'} value={founderRole} onChange={(e) => setFounderRole(e.target.value)} />
        </div>
        <div className="admin-toolbar" style={{ marginTop: 10 }}>
          <input className="admin-search" style={{ flex: 2 }} placeholder="Email subject (optional — defaults to “Your … certificate”)" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <label className="admin-btn" style={{ cursor: 'pointer' }}>
            {fileName ? `📄 ${fileName}` : '⬆ Upload participants file'}
            <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={onFile} style={{ display: 'none' }} />
          </label>
          <button className="admin-btn" onClick={preview} disabled={busy === 'preview'}>
            {busy === 'preview' ? 'Rendering…' : '👁 Preview certificate'}
          </button>
          <button className="admin-btn" onClick={checkMail} disabled={mail?.checking}>
            {mail?.checking ? 'Checking…' : '✉ Check email connection'}
          </button>
        </div>

        <div style={{ marginTop: 16, borderTop: '1px solid #ECECF2', paddingTop: 16 }}>
          <p className="admin-card-title" style={{ margin: '0 0 4px' }}>Email write-up</p>
          <p className="admin-empty" style={{ textAlign: 'left', margin: '0 0 12px' }}>
            The message that goes in the email body (the certificate PDF is always attached). Use <b>{'{first_name}'}</b>, <b>{'{name}'}</b> and <b>{'{program}'}</b> — they’re filled in per person. <b>{'**bold**'}</b> works, and a blank line starts a new paragraph.
          </p>
          <input
            className="admin-search"
            style={{ width: '100%', marginBottom: 10 }}
            placeholder="Email heading"
            value={emailHeading}
            onChange={(e) => setEmailHeading(e.target.value)}
          />
          <textarea
            className="admin-search"
            style={{ width: '100%', minHeight: 120, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
            placeholder="Email message"
            value={emailMessage}
            onChange={(e) => setEmailMessage(e.target.value)}
          />
          <input
            className="admin-search"
            style={{ width: '100%', marginTop: 10 }}
            type="url"
            placeholder="Feedback form link (leave blank to hide the feedback button)"
            value={feedbackUrl}
            onChange={(e) => setFeedbackUrl(e.target.value)}
          />
          <input
            className="admin-search"
            style={{ width: '100%', marginTop: 10 }}
            type="url"
            placeholder="Session slides link (leave blank to hide the “Download the session slides” button)"
            value={deckUrl}
            onChange={(e) => setDeckUrl(e.target.value)}
          />
          <textarea
            className="admin-search"
            style={{ width: '100%', minHeight: 90, marginTop: 10, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
            placeholder="Closing copy — shown above the “Explore program and enroll” button"
            value={emailClosing}
            onChange={(e) => setEmailClosing(e.target.value)}
          />
          <div className="admin-toolbar" style={{ marginTop: 10 }}>
            <button className="admin-btn" onClick={previewEmail} disabled={busy === 'email'}>
              {busy === 'email' ? 'Rendering…' : '👁 Preview email'}
            </button>
            <button
              className="admin-btn"
              onClick={() => { setEmailHeading(DEFAULT_EMAIL_HEADING); setEmailMessage(DEFAULT_EMAIL_MESSAGE); setEmailClosing(DEFAULT_EMAIL_CLOSING); }}
            >
              ↺ Reset to default
            </button>
          </div>
        </div>
        {mail && !mail.checking && (
          <p className="admin-empty" style={{ textAlign: 'left', margin: '10px 0 0', color: mail.ok ? '#1D9E75' : undefined }}>
            {mail.ok ? '✓ ' : '⚠ '}{mail.msg}
          </p>
        )}
      </div>

      {error && <p className="admin-empty">{error}</p>}

      {recipients.length > 0 && (
        <>
          <div className="admin-toolbar" style={{ marginBottom: 12, alignItems: 'center' }}>
            <span className="admin-muted">
              <b>{valid.length}</b> ready to send{invalid.length ? ` · ${invalid.length} skipped (missing name or invalid email)` : ''}
            </span>
            <span style={{ flex: 1 }} />
            {results?.sent > 0 && (
              <button className="admin-btn" onClick={dropSent}>Remove already-sent ({results.sent})</button>
            )}
            <button className="admin-btn" onClick={() => { setRecipients([]); setFileName(''); setResults(null); }}>Clear list</button>
            <button
              className="admin-btn admin-btn--primary"
              disabled={!valid.length || !programName.trim() || busy === 'send'}
              onClick={() => setConfirming(true)}
            >
              {busy === 'send'
                ? `Sending… ${progress ? `${progress.done}/${progress.total}` : ''}`
                : `✉ Send ${valid.length} certificate${valid.length === 1 ? '' : 's'}`}
            </button>
          </div>

          {confirming && (
            <div className="admin-panel-card" style={{ marginBottom: 12, borderColor: '#E0B23C' }}>
              <p className="admin-card-title">Send for real?</p>
              <p className="admin-empty" style={{ textAlign: 'left', margin: '0 0 12px' }}>
                This emails <b>{valid.length}</b> {valid.length === 1 ? 'person' : 'people'} a certificate for <b>{programName.trim()}</b>. It can't be undone — make sure you've previewed the design.
                {valid.length > CHUNK && <> Sending goes out in batches of {CHUNK}, so keep this tab open until it finishes.</>}
              </p>
              <button className="admin-btn admin-btn--primary" onClick={send}>Yes, send them</button>{' '}
              <button className="admin-btn" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Status</th><th /></tr></thead>
              <tbody>
                {recipients.map((r, i) => {
                  const res = results?.results?.find((x) => x.email === r.email && x.name === r.name);
                  const ok = r.name && EMAIL_RE.test(r.email);
                  return (
                    <tr key={`${r.email}-${i}`}>
                      <td className="admin-muted">{i + 1}</td>
                      <td>
                        <input className="admin-search" style={{ width: '100%', minWidth: 160 }} value={r.name}
                          onChange={(e) => setRecipients((rs) => rs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      </td>
                      <td>
                        <input className="admin-search" style={{ width: '100%', minWidth: 200 }} value={r.email}
                          onChange={(e) => setRecipients((rs) => rs.map((x, j) => (j === i ? { ...x, email: e.target.value.trim() } : x)))} />
                      </td>
                      <td className="admin-muted" style={{ whiteSpace: 'nowrap' }}>
                        {res ? (res.ok ? `✓ Sent · ${res.certId}` : `✗ ${res.error}`) : ok ? 'Ready' : 'Needs fixing'}
                      </td>
                      <td>
                        <button className="admin-btn" onClick={() => setRecipients((rs) => rs.filter((_, j) => j !== i))}>Remove</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {results && (
        <p className="admin-empty" style={{ marginTop: 12 }}>
          Done — <b>{results.sent}</b> sent{results.failed ? `, ${results.failed} failed` : ''}.
        </p>
      )}
    </div>
  );
}

/* ── Shell ───────────────────────────────────────────────────────────────── */

/* ── Errors ──────────────────────────────────────────────────────────────
   Failures visitors hit while registering or paying, reported by the page
   itself (src/lib/friendlyError.js). No names or contact details — only which
   step failed, how, and where. */

const STAGE_LABELS = {
  otp: 'Code verification',
  register: 'Saving registration',
  order: 'Starting payment',
  payment: 'Payment',
  confirm: 'Confirming payment',
};

const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function ErrorsTab() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await adminApi.getClientErrors());
    } catch (e) {
      setError(e?.message || 'Could not load errors.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="admin-panel-card">
      <div className="admin-toolbar">
        <p className="admin-card-title">Registration &amp; checkout errors</p>
        <button type="button" className="admin-btn" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
      </div>
      {error && <p className="admin-empty">{error}</p>}
      {data && (
        <>
          <p className="admin-muted">Last 7 days, by step and kind</p>
          {data.last7Days.length === 0 ? (
            <p className="admin-empty">No errors in the last 7 days.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Step</th><th>Kind</th><th>Count</th><th>Last seen</th></tr></thead>
                <tbody>
                  {data.last7Days.map((k) => (
                    <tr key={`${k.stage}-${k.code}`}>
                      <td>{STAGE_LABELS[k.stage] || k.stage}</td>
                      <td>{k.code}</td>
                      <td><b>{k.count}</b></td>
                      <td>{when(k.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="admin-muted" style={{ marginTop: 20 }}>Latest {data.latest.length}</p>
          {data.latest.length === 0 ? (
            <p className="admin-empty">Nothing reported yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>When</th><th>Step</th><th>Kind</th><th>Campaign / page</th><th>Message</th></tr></thead>
                <tbody>
                  {data.latest.map((r) => (
                    <tr key={r._id}>
                      <td>{when(r.createdAt)}</td>
                      <td>{STAGE_LABELS[r.stage] || r.stage}</td>
                      <td>{r.code}{r.status ? ` (${r.status})` : ''}</td>
                      <td>{r.campaign || r.page}</td>
                      <td>{r.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'leads', label: 'Leads' },
  { key: 'users', label: 'Paid users' },
  { key: 'campaigns', label: 'Campaigns' },
  { key: 'pdfpages', label: 'PDF pages' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'shortlinks', label: 'Short links' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'errors', label: 'Errors' },
];

function AdminPanel({ onLogout }) {
  const [tab, setTab] = useState('overview');
  // Search runs across leads, payments and accounts, whatever tab is open.
  const [query, setQuery] = useState('');
  const searching = query.trim().length >= 3;

  return (
    <div className="admin-shell">
      <Seo noindex />
      <header className="admin-topbar">
        <div className="admin-topbar-brand">
          menler <span>admin</span>
        </div>
        <nav className="admin-tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`admin-tab${tab === t.key ? ' is-active' : ''}`}
              onClick={() => { setTab(t.key); setQuery(''); }}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="admin-search-box">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email or phone…"
            aria-label="Search leads, payments and accounts"
          />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
        </div>
        <NotificationBell />
        <button className="admin-btn admin-logout" onClick={onLogout}>Log Out</button>
      </header>

      <main className="admin-main">
        {searching && <SearchResults q={query.trim()} />}
        {!searching && tab === 'overview' && <Overview />}
        {!searching && tab === 'leads' && <LeadsTab />}
        {!searching && tab === 'users' && <UsersTab />}
        {!searching && tab === 'campaigns' && <CampaignsTab />}
        {!searching && tab === 'pdfpages' && <PdfPagesTab />}
        {!searching && tab === 'shortlinks' && <ShortLinksTab />}
        {!searching && tab === 'certificates' && <CertificatesTab />}
        {!searching && tab === 'attendance' && <AttendanceTab />}
        {!searching && tab === 'errors' && <ErrorsTab />}
      </main>
    </div>
  );
}

/* ── Entry ───────────────────────────────────────────────────────────────── */

export default function Admin() {
  const [authed, setAuthed] = useState(null); // null = checking, false/true known

  useEffect(() => {
    adminApi.getSession()
      .then(() => setAuthed(true))
      .catch(() => setAuthed(false));
  }, []);

  const logout = async () => {
    try { await adminApi.logout(); } catch { /* ignore */ }
    setAuthed(false);
  };

  if (authed === null) {
    return <div className="admin-login-wrap"><p className="admin-empty">Loading…</p></div>;
  }
  if (!authed) return <AdminLogin onSuccess={() => setAuthed(true)} />;
  return <AdminPanel onLogout={logout} />;
}

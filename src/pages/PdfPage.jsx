import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import MenlerWordmark from '../components/common/MenlerWordmark';
import PhoneField from '../components/forms/PhoneField';
import Seo from '../components/common/Seo';
import { apiFetch } from '../lib/apiFetch';
import { friendlyError } from '../lib/friendlyError';
import { formatPhone, phoneMinLength } from '../lib/phone';
import { getTracking } from '../services/leadService';
import '../styles/pdf-page.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Remembered for this visit, so going back or refreshing does not ask again.
const memory = {
  get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  set(key, v) { try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } },
};

/** /free/:slug — a PDF shared from the admin panel. Details first, then the PDF. */
export default function PdfPage() {
  const { slug } = useParams();
  return <PdfPageFor key={slug} slug={slug} />;
}

function PdfPageFor({ slug }) {
  const [page, setPage] = useState(null);
  const [failed, setFailed] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [files, setFiles] = useState(() => {
    const m = memory.get(`pdf_files_${slug}`);
    return m && m.until > Date.now() ? m.files : null;
  });
  const [form, setForm] = useState({ name: '', email: '', countryCode: '+91', phone: '', hp_field: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    let current = true;
    const seen = memory.get(`pdf_seen_${slug}`);
    memory.set(`pdf_seen_${slug}`, 1);
    apiFetch(`${API_URL}/pdf-pages/${encodeURIComponent(slug)}${seen ? '' : '?visit=1'}`, {}, { timeoutMs: 60000 })
      .then((d) => { if (current) setPage(d); })
      .catch((e) => { if (current) setFailed(e); });
    return () => { current = false; };
  }, [slug, attempt]);

  const submit = async (e) => {
    e.preventDefault();
    if (form.phone.length < phoneMinLength(form.countryCode)) { setError('Please enter a valid phone number.'); return; }
    setSending(true); setError('');
    try {
      const d = await apiFetch(`${API_URL}/pdf-pages/${encodeURIComponent(slug)}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...getTracking(), name: form.name, email: form.email, phone: formatPhone(form.countryCode, form.phone), hp_field: form.hp_field,
        }),
      }, { timeoutMs: 60000 });
      memory.set(`pdf_files_${slug}`, { files: d.files, until: Date.now() + 23 * 3600 * 1000 });
      setFiles(d.files);
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: page.title });
      window.scrollTo(0, 0);
    } catch (err) {
      setError(friendlyError(err, 'register').message);
    } finally {
      setSending(false);
    }
  };

  const many = page?.count > 1;
  return (
    <div className="pdfpg">
      <Seo title={page ? `${page.title} | Menler` : 'Menler'} description={page?.description || undefined} noindex />
      <div className="pdfpg-card">
        <a className="pdfpg-logo" href="/" aria-label="menler — home"><MenlerWordmark size={26} theme="light" /></a>

        {!page && !failed && <p className="pdfpg-note" role="status">Loading…</p>}

        {failed && (failed.status === 404 ? (
          <>
            <h1>This link is not available any more</h1>
            <a className="pdfpg-btn" href="/resources">See our free resources</a>
          </>
        ) : (
          <>
            <h1>We could not load this page</h1>
            <p className="pdfpg-note">{friendlyError(failed).message}</p>
            <button type="button" className="pdfpg-btn" onClick={() => { setFailed(null); setAttempt((n) => n + 1); }}>Try again</button>
          </>
        ))}

        {page && !files && (
          <>
            <h1>{page.title}</h1>
            {page.description && <p className="pdfpg-lead">{page.description}</p>}
            <p className="pdfpg-note">Fill in your details to get the {many ? `${page.count} free PDFs` : 'free PDF'}.</p>
            <form onSubmit={submit}>
              <label>Name
                <input type="text" autoComplete="name" required minLength={2} maxLength={120} value={form.name} onChange={(e) => set('name', e.target.value)} />
              </label>
              <label>Email
                <input type="email" autoComplete="email" required maxLength={200} value={form.email} onChange={(e) => set('email', e.target.value)} />
              </label>
              <div className="pdfpg-field"><span aria-hidden="true">Phone</span>
                <PhoneField countryCode={form.countryCode} phone={form.phone} onCountryCode={(v) => set('countryCode', v)} onPhone={(v) => set('phone', v)} />
              </div>
              <input className="pdfpg-hp" type="text" name="hp_field" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.hp_field} onChange={(e) => set('hp_field', e.target.value)} />
              {error && <p className="pdfpg-error" role="alert">{error}</p>}
              <button type="submit" className="pdfpg-btn" disabled={sending}>{sending ? 'Please wait…' : `Get the PDF${many ? 's' : ''}`}</button>
              <p className="pdfpg-fine">By continuing you agree that Menler may contact you about its programs. See our <a href="/policy/privacy">privacy policy</a>.</p>
            </form>
          </>
        )}

        {page && files && (
          <>
            <h1>{files.length > 1 ? 'Your PDFs are ready' : 'Your PDF is ready'}</h1>
            <ul className="pdfpg-files">
              {files.map((f) => (
                <li key={f.path}>
                  <span className="pdfpg-name">{f.name}</span>
                  <a className="pdfpg-btn" href={`${API_URL}${f.path}`}>Download</a>
                  <a className="pdfpg-open" href={`${API_URL}${f.path}&open=1`} target="_blank" rel="noreferrer">Open it here</a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

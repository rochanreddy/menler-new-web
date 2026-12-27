import { useEffect, useRef, useState } from 'react';
import { adminApi } from '../../lib/adminApi';

/* Upload a PDF, get a link. People who open it leave their name, email and
   phone, and then get the PDF. Leads land in the Leads tab as "PDF page". */

// The platform is added to the link, so each lead shows where it came from.
const PLATFORMS = [
  ['Instagram', 'instagram'], ['Facebook', 'facebook'], ['LinkedIn', 'linkedin'],
  ['WhatsApp', 'whatsapp'], ['YouTube', 'youtube'],
];
const MAX_MB = 25;
const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const linkFor = (page, platform) => `${window.location.origin}/free/${page.slug}`
  + (platform ? `?utm_source=${platform}&utm_medium=social&utm_campaign=${page.slug}` : '');
const problemWith = (file) => {
  if (!/\.pdf$/i.test(file.name)) return `"${file.name}" is not a PDF.`;
  if (file.size > MAX_MB * 1048576) return `"${file.name}" is too big. The limit is ${MAX_MB} MB.`;
  return '';
};

function CopyButton({ text, children, primary }) {
  const [state, setState] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('Copied ✓'); } catch { setState('Copy failed'); }
    setTimeout(() => setState(''), 1500);
  };
  return <button type="button" className={`admin-btn${primary ? ' admin-btn--primary' : ''}`} onClick={copy}>{state || children}</button>;
}

function PageCard({ page, isNew, onChange, onRemove }) {
  const [title, setTitle] = useState(page.title);
  const [description, setDescription] = useState(page.description);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);
  const changed = title.trim() !== page.title || description.trim() !== page.description;

  const run = async (label, fn) => {
    setBusy(label); setError('');
    try { return await fn(); } catch (e) { setError(e.message); return null; } finally { setBusy(''); }
  };
  const save = (body) => run('Saving…', async () => {
    const { page: p } = await adminApi.updatePdfPage(page.id, body);
    if ('title' in body) { setTitle(p.title); setDescription(p.description); }
    onChange(p);
  });
  const addFile = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const problem = problemWith(file);
    if (problem) { setError(problem); return; }
    run('Uploading… 0%', async () => {
      const { page: p } = await adminApi.uploadPdf(file, { id: page.id }, (n) => setBusy(`Uploading… ${n}%`));
      onChange(p);
    });
  };

  return (
    <section className={`admin-panel-card pdfp-card${isNew ? ' is-new' : ''}`} aria-label={page.title}>
      {isNew && <p className="pdfp-ready">Your link is ready. Copy it and share it.</p>}
      <div className="pdfp-head">
        <a className="pdfp-link" href={linkFor(page)} target="_blank" rel="noreferrer">{linkFor(page).replace(/^https?:\/\//, '')}</a>
        <span className={`pdfp-state${page.live ? ' is-live' : ''}`}>{page.live ? 'Live' : 'Off'}</span>
        <span className="admin-muted">{page.views} views · {page.leads} leads · {page.downloads} opens</span>
      </div>

      <div className="pdfp-row">
        <CopyButton text={linkFor(page)} primary>Copy link</CopyButton>
        <span className="admin-muted">or for:</span>
        {PLATFORMS.map(([label, key]) => <CopyButton key={key} text={linkFor(page, key)}>{label}</CopyButton>)}
      </div>

      <div className="pdfp-fields">
        <label>Title people see
          <input className="admin-search" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>Short text under it (optional)
          <input className="admin-search" value={description} maxLength={400} placeholder="What they will get from this PDF" onChange={(e) => setDescription(e.target.value)} />
        </label>
      </div>

      <ul className="pdfp-files">
        {page.files.map((f) => (
          <li key={f.id}>
            <span>{f.name} <span className="admin-muted">{size(f.size)}</span></span>
            {page.files.length > 1 && (
              <button type="button" className="admin-btn" disabled={!!busy} aria-label={`Remove ${f.name}`}
                onClick={() => run('Removing…', async () => onChange((await adminApi.deletePdfFile(page.id, f.id)).page))}>Remove</button>
            )}
          </li>
        ))}
      </ul>

      {error && <p className="pdfp-error" role="alert">{error}</p>}
      <div className="pdfp-row">
        {changed && <button type="button" className="admin-btn admin-btn--primary" disabled={!!busy || !title.trim()} onClick={() => save({ title, description })}>Save changes</button>}
        <label className={`admin-btn pdfp-file${busy ? ' is-off' : ''}`}>Add another PDF
          <input type="file" accept="application/pdf,.pdf" disabled={!!busy} onChange={addFile} />
        </label>
        <button type="button" className="admin-btn" disabled={!!busy} onClick={() => save({ live: !page.live })}>{page.live ? 'Turn off' : 'Turn on'}</button>
        {asking ? (
          <>
            <span className="admin-muted">Delete this link and its PDFs? The leads are kept.</span>
            <button type="button" className="admin-btn admin-btn--danger" disabled={!!busy}
              onClick={() => run('Deleting…', async () => { await adminApi.deletePdfPage(page.id); onRemove(page.id); })}>Yes, delete</button>
            <button type="button" className="admin-btn" onClick={() => setAsking(false)}>Keep</button>
          </>
        ) : <button type="button" className="admin-btn" disabled={!!busy} onClick={() => setAsking(true)}>Delete</button>}
        {busy && <span className="admin-muted" role="status">{busy}</span>}
      </div>
    </section>
  );
}

export default function PdfPagesTab() {
  const [pages, setPages] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [over, setOver] = useState(false);
  const [newId, setNewId] = useState('');
  const input = useRef(null);

  useEffect(() => {
    adminApi.getPdfPages().then((d) => setPages(d.rows), (e) => { setError(e.message); setPages([]); });
  }, []);

  const put = (p) => setPages((all) => all.map((x) => (x.id === p.id ? p : x)));

  // Several files chosen together become one link that gives all of them.
  const upload = async (list) => {
    const files = [...list];
    if (!files.length || busy) return;
    setError('');
    const problem = files.map(problemWith).find(Boolean) || (files.length > 10 ? 'Choose up to 10 PDFs for one link.' : '');
    if (problem) { setError(problem); return; }
    const say = (i) => (n) => setBusy(`Uploading ${files.length > 1 ? `${i + 1} of ${files.length} ` : ''}${n}%`);
    let page = null;
    try {
      for (let i = 0; i < files.length; i++) {
        say(i)(0);
        page = (await adminApi.uploadPdf(files[i], page ? { id: page.id } : {}, say(i))).page;
      }
    } catch (e) {
      setError(page ? `The link was made with ${page.files.length} of ${files.length} PDFs. ${e.message}` : e.message);
    }
    if (page) { setPages((all) => [page, ...(all || [])]); setNewId(page.id); }
    setBusy('');
  };

  return (
    <div>
      <div
        className={`admin-panel-card pdfp-drop${over ? ' is-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}
      >
        <p className="admin-card-title">Upload a PDF, get a link</p>
        <p className="admin-muted">Anyone who opens the link fills in their name, email and phone, and then gets the PDF. Choose several PDFs together to give them all from one link.</p>
        <button type="button" className="admin-btn admin-btn--primary" disabled={!!busy} onClick={() => input.current.click()}>{busy || 'Choose PDF'}</button>
        <span className="admin-muted">or drop it here · up to {MAX_MB} MB each</span>
        <input ref={input} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
        {error && <p className="pdfp-error" role="alert">{error}</p>}
      </div>

      {pages === null && <p className="admin-empty">Loading…</p>}
      {pages?.length === 0 && !error && <p className="admin-empty">No links yet. Upload your first PDF above.</p>}
      {pages?.map((p) => (
        <PageCard key={p.id} page={p} isNew={p.id === newId} onChange={put} onRemove={(id) => setPages((all) => all.filter((x) => x.id !== id))} />
      ))}
    </div>
  );
}

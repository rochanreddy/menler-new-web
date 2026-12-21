import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../lib/adminApi';

/* Menler CRM accounts: add salespeople, give a new password, switch someone off.
 * The CRM reads the same accounts, so a person added here can sign in there at
 * once. Server: routes/salesTeam.js. */

const ROLES = {
  sales: ['Sales', 'Sees only the leads assigned to them.'],
  manager: ['Manager', 'Sees their own team and unassigned leads, and assigns within the team.'],
  admin: ['Admin', 'Sees every lead, assigns them, and changes people and settings.'],
};
const num = (n) => Number(n || 0).toLocaleString('en-IN');
const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const BLANK = { name: '', email: '', phone: '', role: 'sales' };

function Dialog({ title, onClose, children, foot }) {
  return (
    <div className="admin-modal-backdrop">
      <div className="admin-modal admin-modal--sm" role="dialog" aria-modal="true" aria-label={title}>
        <div className="admin-modal-head">
          <h2>{title}</h2>
          <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="admin-modal-body">
          {children}
          <div className="admin-modal-foot">{foot}</div>
        </div>
      </div>
    </div>
  );
}

function AddPerson({ onClose, onMade }) {
  const [v, setV] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const field = (k) => ({ className: 'admin-search', value: v[k], onChange: (e) => setV({ ...v, [k]: e.target.value }) });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { onMade(await adminApi.addSalesPerson(v)); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <Dialog title="Add a person" onClose={onClose} foot={(
      <>
        <button type="button" className="admin-btn" onClick={onClose}>Cancel</button>
        <button type="submit" form="sales-person" className="admin-btn admin-btn--primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </>
    )}>
      <form id="sales-person" onSubmit={submit}>
        <label className="admin-field"><span>Name</span><input required autoFocus maxLength={80} {...field('name')} /></label>
        <label className="admin-field"><span>Email</span><input type="email" required {...field('email')} /></label>
        <label className="admin-field"><span>Phone (optional)</span><input type="tel" maxLength={30} {...field('phone')} /></label>
        <label className="admin-field">
          <span>Role</span>
          <select {...field('role')}>{Object.entries(ROLES).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</select>
          <em className="admin-field-hint">{ROLES[v.role][1]}</em>
        </label>
        {err && <div className="admin-note admin-note--bad" role="alert">{err}</div>}
      </form>
    </Dialog>
  );
}

function SignInDetails({ made, crmUrl, onClose }) {
  const [copied, setCopied] = useState('');
  const details = [`Menler CRM${crmUrl ? `: ${crmUrl}` : ''}`, `Email: ${made.person.email}`, `Temporary password: ${made.password}`, 'You will be asked to set your own password.'].join('\n');
  const copy = () => navigator.clipboard.writeText(details).then(() => setCopied('Copied'), () => setCopied('Select the text to copy it'));
  return (
    <Dialog title={`Sign-in details for ${made.person.name}`} onClose={onClose} foot={(
      <>
        <button type="button" className="admin-btn" onClick={onClose}>Close</button>
        <button type="button" className="admin-btn admin-btn--primary" onClick={copy}>{copied || 'Copy'}</button>
      </>
    )}>
      <p className="admin-muted">Send this to them now. The password is not shown again.</p>
      <pre className="admin-secret">{details}</pre>
      {!crmUrl && <p className="admin-muted">The CRM address is not set on the website server yet, so it is missing above.</p>}
    </Dialog>
  );
}

export default function SalesTeamTab() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [adding, setAdding] = useState(false);
  const [made, setMade] = useState(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => adminApi.getSalesTeam().then((d) => { setData(d); setErr(''); }).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const act = async (person, run) => {
    setBusy(person.id); setErr('');
    try { const r = await run(); if (r.password) setMade(r); await load(); } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };
  const newPassword = (p) => window.confirm(`Give ${p.name} a new password? Their current one stops working.`)
    && act(p, () => adminApi.resetSalesPassword(p.id));
  const setActive = (p, active) => (active || window.confirm(`Switch off ${p.name}? They are signed out straight away.${p.openLeads ? ` Their ${num(p.openLeads)} open leads stay in their name until you reassign them in the CRM.` : ''}`))
    && act(p, () => adminApi.setSalesActive(p.id, active));

  const l = data?.leads;
  return (
    <div>
      <div className="admin-toolbar">
        <div style={{ flex: '1 1 260px' }}>
          <p className="admin-card-title" style={{ margin: 0 }}>Sales team</p>
          {l && (
            <p className="admin-muted" style={{ margin: '4px 0 0' }}>
              {l.lastSyncAt
                ? `${num(l.website)} website sign-ups are ${num(l.crm)} people in the CRM, ${num(l.unassigned)} not assigned yet. Last collected ${when(l.lastSyncAt)}.`
                : 'Website leads have not been collected into the CRM yet.'}
            </p>
          )}
        </div>
        {data?.crmUrl && <a className="admin-btn" href={data.crmUrl} target="_blank" rel="noopener noreferrer">Open CRM</a>}
        <button type="button" className="admin-btn admin-btn--primary" onClick={() => setAdding(true)}>Add person</button>
      </div>

      {err && <div className="admin-note admin-note--bad" role="alert">{err}</div>}
      {!data && !err && <p className="admin-empty">Loading…</p>}
      {data && data.people.length === 0 && (
        <div className="admin-table-wrap"><div className="admin-empty"><b>No accounts yet</b>Add an admin first, then each salesperson. They sign in to the CRM with the details you send them.</div></div>
      )}
      {data && data.people.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table admin-table--still">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Open leads</th><th>Last signed in</th><th>Account</th></tr></thead>
            <tbody>
              {data.people.map((p) => (
                <tr key={p.id} style={p.active ? undefined : { opacity: 0.6 }}>
                  <td><b>{p.name}</b>{p.phone && <><br /><span className="admin-muted">{p.phone}</span></>}</td>
                  <td>{p.email}</td>
                  <td><span className="admin-pill">{ROLES[p.role]?.[0] || p.role}</span></td>
                  <td>{num(p.openLeads)}</td>
                  <td>{!p.active ? 'Switched off' : p.lastLoginAt ? when(p.lastLoginAt) : 'Not yet'}</td>
                  <td>
                    <span className="admin-row-actions">
                      {p.active && <button type="button" className="admin-btn" disabled={busy === p.id} onClick={() => newPassword(p)}>New password</button>}
                      <button type="button" className="admin-btn" disabled={busy === p.id} onClick={() => setActive(p, !p.active)}>{p.active ? 'Switch off' : 'Switch on'}</button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && <AddPerson onClose={() => setAdding(false)} onMade={(r) => { setAdding(false); setMade(r); load(); }} />}
      {made && <SignInDetails made={made} crmUrl={data?.crmUrl} onClose={() => setMade(null)} />}
    </div>
  );
}

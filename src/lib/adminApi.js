/**
 * Admin API client — talks to the read-only /admin endpoints on the Menler API.
 * Mirrors the fetch pattern used in src/lib/supabase.js (cookie-based session).
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* no JSON body */
  }
  if (!res.ok) {
    const err = new Error(data?.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

/** POSTs a body and opens the returned document (PDF or HTML) in a new tab. */
async function openPreview(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let msg = 'Preview failed';
    try { msg = (await res.json())?.error || msg; } catch { /* not JSON */ }
    throw new Error(msg);
  }
  const url = URL.createObjectURL(await res.blob());
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** GETs a file and saves it under the name the server gives it. */
async function download(path) {
  const res = await fetch(`${API_URL}${path}`, { credentials: 'include' });
  if (!res.ok) {
    let msg = 'Download failed';
    try { msg = (await res.json())?.error || msg; } catch { /* not JSON */ }
    throw new Error(msg);
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'invoice.pdf';
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const qs = (params = {}) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, v);
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
};

export const adminApi = {
  login: (username, password) =>
    api('/admin/login', { method: 'POST', body: { username, password } }),
  logout: () => api('/admin/logout', { method: 'POST' }),
  getSession: () => api('/admin/session'),
  getStats: () => api('/admin/stats'),
  getClientErrors: () => api('/admin/client-errors'),
  getNotifications: () => api('/admin/notifications'),
  clearNotifications: () => api('/admin/notifications/clear', { method: 'POST' }),
  markNotificationsRead: (id) => api('/admin/notifications/read', { method: 'POST', body: id ? { id } : {} }),
  getCampaignStats: (slugs) => api(`/admin/campaign-stats${qs({ slugs: slugs.join(',') })}`),
  search: (q) => api(`/admin/search${qs({ q })}`),

  /** Leads count for one calendar day (IST). date = "YYYY-MM-DD". */
  getDayLeads: (from, to) => api(`/admin/stats/day${qs({ from, to: to || from })}`),

  /** Distinct pages leads were captured on (for the Pages filter). */
  getLeadPages: () => api('/admin/leads/pages'),

  /** Sections seen on one page (for the per-page section filter). */
  getLeadSections: (page) => api(`/admin/leads/sections?page=${encodeURIComponent(page)}`),

  /** UTM sources seen on one page (for the per-campaign UTM filter). */
  getLeadUtms: (page) => api(`/admin/leads/utms?page=${encodeURIComponent(page)}`),
  /** Backgrounds people have chosen, for the Leads filter. */
  getLeadBackgrounds: () => api('/admin/leads/backgrounds'),
  getLeads: (params) => api(`/admin/leads${qs(params)}`),
  deleteLead: (id) => api(`/admin/leads/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getUsers: (params) => api(`/admin/users${qs(params)}`),

  // Paid users — everyone with a confirmed PAID order (site-wide), plus
  // manually recorded Cashfree-payment-link payments.
  getPaidUsers: (params) => api(`/admin/paid-users${qs(params)}`),
  verifyPayment: (reference) => api('/admin/paid-users/verify', { method: 'POST', body: { reference } }),
  verifyExisting: (id, reference) =>
    api(`/admin/paid-users/${encodeURIComponent(id)}/verify`, { method: 'POST', body: { reference } }),
  // Blog
  posts: (params) => api(`/posts/admin/all${qs(params)}`),
  post: (id) => api(`/posts/admin/one/${encodeURIComponent(id)}`),
  createPost: (body) => api('/posts/admin', { method: 'POST', body }),
  updatePost: (id, body) => api(`/posts/admin/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  setPostStatus: (id, status) => api(`/posts/admin/${encodeURIComponent(id)}/status`, { method: 'POST', body: { status } }),
  deletePost: (id) => api(`/posts/admin/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  /** The post's shareable no-login preview token. `regenerate` kills the old one. */
  postPreviewToken: (id, regenerate = false) =>
    api(`/posts/admin/${encodeURIComponent(id)}/preview-token`, { method: 'POST', body: { regenerate } }),

  /* Blog portal — a separate login that unlocks the blog screens and nothing
   * else. Its own credentials and its own cookie; signing in here gives no
   * access to any other admin endpoint. */
  blogPortalLogin: (username, password) =>
    api('/posts/portal/login', { method: 'POST', body: { username, password } }),
  blogPortalLogout: () => api('/posts/portal/logout', { method: 'POST' }),
  blogPortalSession: () => api('/posts/portal/session'),

  resendPack: (id) => api('/admin/paid-users/' + encodeURIComponent(id) + '/resend-pack', { method: 'POST' }),
  setBatch: (id, batch) =>
    api(`/admin/paid-users/${encodeURIComponent(id)}/batch`, { method: 'PATCH', body: { batch } }),
  addPaidUser: (body) => api('/admin/paid-users', { method: 'POST', body }),
  /** Text the refund approval code to the approver's phone. body: { amount, note, captchaToken } */
  refundOtp: (id, body) =>
    api(`/admin/paid-users/${encodeURIComponent(id)}/refund/otp`, { method: 'POST', body }),
  /** Refund a paid order through Cashfree. body: { approvalId, otp } from refundOtp. */
  refundPayment: (id, body) =>
    api(`/admin/paid-users/${encodeURIComponent(id)}/refund`, { method: 'POST', body }),
  refundStatus: (id) =>
    api(`/admin/paid-users/${encodeURIComponent(id)}/refund/status`, { method: 'POST' }),
  deletePaidUser: (id) => api(`/admin/paid-users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  /** Edit a payment row's details (and, on an unverified row, its amount/date). */
  /** Starts the zip on the server, reports `done/total` while it builds, then downloads it. */
  async downloadAllInvoices(onProgress = () => {}) {
    let job = await api('/admin/paid-users/invoices.zip', { method: 'POST' });
    while (job.status === 'running') {
      onProgress(job.done, job.total);
      await new Promise((r) => setTimeout(r, 1500));
      job = await api('/admin/paid-users/invoices.zip/status');
    }
    if (job.status !== 'ready') throw new Error('Could not make the invoices. Try again.');
    await download(`/admin/paid-users/invoices.zip/download?id=${encodeURIComponent(job.id)}`);
  },
  // `payment` (1-based) picks one payment on a row paid in parts; each has its own invoice.
  downloadInvoice: (id, payment) => download(`/admin/paid-users/${encodeURIComponent(id)}/invoice${payment ? `?payment=${payment}` : ''}`),
  editPaidUser: (id, body) => api(`/admin/paid-users/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  /** Record the next instalment on a row. body: { reference } or { unverified: true, txn_id, amount }, plus paid_at, note. */
  addInstalment: (id, body) => api(`/admin/paid-users/${encodeURIComponent(id)}/instalments`, { method: 'POST', body }),
  /** Take back the latest instalment on a row. */
  removeInstalment: (id, cycle) => api(`/admin/paid-users/${encodeURIComponent(id)}/instalments/${cycle}`, { method: 'DELETE' }),

  // Zoom attendance for a campaign's session (admin-only).
  zoomMeetings: (slug) => api(`/admin/zoom/meetings${qs({ slug })}`),
  zoomInstances: (slug) => api(`/admin/zoom/instances${qs({ slug })}`),
  zoomAttendance: (slug, uuid) => api(`/admin/zoom/attendance${qs({ slug, uuid })}`),

  // Per-campaign Zoom links (admin-only; never shown on the public site).
  getCampaigns: () => api('/admin/campaigns'),
  saveCampaign: (slug, body) =>
    api(`/admin/campaigns/${encodeURIComponent(slug)}`, { method: 'PUT', body }),

  // PDF pages: upload a PDF, get a link that asks for details first.
  getPdfPages: () => api('/admin/pdf-pages'),
  /** Uploads a PDF as a new page, or onto the page `id`. onProgress gets 0 to 100. */
  uploadPdf: (file, { id, title, slug } = {}, onProgress = () => {}) => new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest(); // fetch() cannot report upload progress
    xhr.open('POST', `${API_URL}/admin/pdf-pages${id ? `/${encodeURIComponent(id)}/files` : ''}${qs({ name: file.name, title, slug })}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Content-Type', 'application/pdf');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onerror = () => reject(new Error('The upload was interrupted. Check your connection and try again.'));
    xhr.onload = () => {
      let data = null;
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300 && data) resolve(data);
      else reject(new Error(data?.error || 'Upload failed. Please try again.'));
    };
    xhr.send(file);
  }),
  updatePdfPage: (id, body) => api(`/admin/pdf-pages/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  deletePdfPage: (id) => api(`/admin/pdf-pages/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deletePdfFile: (id, fileId) =>
    api(`/admin/pdf-pages/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' }),

  // Branded URL shortener (admin-only).
  getShortLinks: () => api('/admin/shortlinks'),
  createShortLink: (body) => api('/admin/shortlinks', { method: 'POST', body }),
  updateShortLink: (code, body) =>
    api(`/admin/shortlinks/${encodeURIComponent(code)}`, { method: 'PUT', body }),
  deleteShortLink: (code) =>
    api(`/admin/shortlinks/${encodeURIComponent(code)}`, { method: 'DELETE' }),


  sendCertificates: (body) =>
    api('/admin/certificates/send', { method: 'POST', body }),

  mailStatus: () => api('/admin/certificates/mail-status'),

  /** Renders one sample certificate and opens it in a new tab for checking. */
  previewCertificate: (body) => openPreview('/admin/certificates/preview', body),

  /** Renders the covering email (with custom copy) in a new tab. */
  previewCertificateEmail: (body) => openPreview('/admin/certificates/email-preview', body),

  /** Fetches a CSV with credentials and triggers a browser download. */
  async downloadCsv(kind, params = {}) {
    const path = kind === 'users' ? '/admin/users/export.csv'
      : kind === 'paid' ? '/admin/paid-users/export.csv'
        : '/admin/leads/export.csv';
    const res = await fetch(`${API_URL}${path}${qs(params)}`, { credentials: 'include' });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

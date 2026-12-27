// PDF pages: upload a PDF in the admin, share the link, and people leave their
// details to get it. `adminPdfPages` is mounted behind the admin login.
import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

import { Lead } from '../models/Lead.js';
import { PdfPage } from '../models/PdfPage.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { validateEmail } from '../utils/emailValidation.js';
import { savePdf, openPdf, deletePdf } from '../utils/pdfStore.js';
import { forwardLeadToCrm } from './leads.js';

export const adminPdfPages = Router();
export const publicPdfPages = Router();

const MAX_FILES = 10;
const ID = /^[a-f\d]{24}$/i;
const text = (v, max) => (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
const fileName = (v) => {
  // eslint-disable-next-line no-control-regex
  const base = text(v, 150).replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\.pdf$/i, '').replace(/\s+/g, ' ').trim();
  return `${base || 'Menler'}.pdf`;
};

const view = (p) => ({
  id: String(p._id), slug: p.slug, title: p.title, description: p.description, live: p.live,
  views: p.views, leads: p.leads, downloads: p.downloads, createdAt: p.createdAt,
  files: p.files.map((f) => ({ id: String(f.fileId), name: f.name, size: f.size })),
});

const handle = (fallback, fn) => async (req, res) => {
  try { await fn(req, res); } catch (err) {
    if (res.headersSent) return res.destroy();
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error('pdf pages:', fallback, err);
    res.status(500).json({ error: fallback });
  }
};

/* ── Admin ───────────────────────────────────────────────────────────────── */

adminPdfPages.param('id', (req, res, next, id) => (ID.test(id) ? next() : res.status(400).json({ error: 'Invalid page.' })));

adminPdfPages.get('/', handle('Could not load the PDF pages.', async (_req, res) => {
  res.json({ rows: (await PdfPage.find({}).sort('-createdAt').lean()).map(view) });
}));

// Body: the PDF itself. ?name=file.pdf&title=&slug= — the link is ready when this answers.
adminPdfPages.post('/', handle('Could not upload the PDF. Please try again.', async (req, res) => {
  const name = fileName(req.query.name);
  const title = text(req.query.title, 120) || name.replace(/\.pdf$/, '').replace(/[-_]+/g, ' ').trim() || 'Free PDF';
  const wanted = text(req.query.slug, 80);
  const slug = slugify(wanted || title) || `pdf-${crypto.randomBytes(3).toString('hex')}`;
  if (wanted && await PdfPage.exists({ slug })) return res.status(409).json({ error: `The link /free/${slug} is already used. Choose another.` });

  const file = await savePdf(req, name);
  // A name the admin did not choose just gets a number added when it is taken.
  for (let n = 1; ; n++) {
    try {
      const page = await PdfPage.create({ slug: n === 1 ? slug : `${slug}-${n}`, title, files: [file] });
      return res.status(201).json({ page: view(page) });
    } catch (err) {
      if (err.code === 11000 && !wanted && n < 50) continue;
      await deletePdf(file.fileId);
      if (err.code === 11000) return res.status(409).json({ error: `The link /free/${slug} is already used. Choose another.` });
      throw err;
    }
  }
}));

adminPdfPages.patch('/:id', handle('Could not save the changes.', async (req, res) => {
  const set = {};
  if (typeof req.body?.title === 'string') {
    set.title = text(req.body.title, 120);
    if (!set.title) return res.status(400).json({ error: 'The page needs a title.' });
  }
  if (typeof req.body?.description === 'string') set.description = text(req.body.description, 400);
  if (typeof req.body?.live === 'boolean') set.live = req.body.live;
  const page = await PdfPage.findByIdAndUpdate(req.params.id, { $set: set }, { new: true });
  if (!page) return res.status(404).json({ error: 'Page not found.' });
  res.json({ page: view(page) });
}));

adminPdfPages.post('/:id/files', handle('Could not upload the PDF. Please try again.', async (req, res) => {
  const page = await PdfPage.findById(req.params.id);
  if (!page) return res.status(404).json({ error: 'Page not found.' });
  if (page.files.length >= MAX_FILES) return res.status(400).json({ error: `A page can hold ${MAX_FILES} PDFs.` });
  const file = await savePdf(req, fileName(req.query.name));
  const saved = await PdfPage.findOneAndUpdate(
    { _id: page._id, [`files.${MAX_FILES - 1}`]: { $exists: false } }, { $push: { files: file } }, { new: true },
  );
  if (!saved) { await deletePdf(file.fileId); return res.status(409).json({ error: 'The page changed while uploading. Refresh and try again.' }); }
  res.status(201).json({ page: view(saved) });
}));

adminPdfPages.delete('/:id/files/:fileId', handle('Could not remove the PDF.', async (req, res) => {
  if (!ID.test(req.params.fileId)) return res.status(400).json({ error: 'Invalid file.' });
  // Only while another PDF remains: a page with nothing to give would still take details.
  const page = await PdfPage.findOneAndUpdate(
    { _id: req.params.id, 'files.fileId': req.params.fileId, 'files.1': { $exists: true } },
    { $pull: { files: { fileId: req.params.fileId } } }, { new: true },
  );
  if (!page) return res.status(400).json({ error: 'A page needs at least one PDF. Add the new one first, then remove this.' });
  await deletePdf(req.params.fileId);
  res.json({ page: view(page) });
}));

adminPdfPages.delete('/:id', handle('Could not delete the page.', async (req, res) => {
  const page = await PdfPage.findByIdAndDelete(req.params.id);
  if (page) await Promise.all(page.files.map((f) => deletePdf(f.fileId)));
  res.json({ ok: true });
}));

/* ── Public ──────────────────────────────────────────────────────────────── */

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
};
const PASS = 'pdf-page';
const GONE = 'This link is not available any more.';
const findLive = (slug) => PdfPage.findOne({ slug: String(slug).toLowerCase(), live: true });

publicPdfPages.get('/:slug', handle('Could not load this page.', async (req, res) => {
  const page = await findLive(req.params.slug);
  if (!page) return res.status(404).json({ error: GONE });
  if (req.query.visit === '1') PdfPage.updateOne({ _id: page._id }, { $inc: { views: 1 } }).catch(() => {});
  res.set('Cache-Control', 'no-store');
  res.json({ title: page.title, description: page.description, count: page.files.length });
}));

const TRACKING = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_source_platform',
  'ad_id', 'adset_id', 'campaign_id', 'placement', 'gclid', 'fbclid', 'page_url', 'referrer_url'];

/** "+919876543210", or '' when it cannot be a phone number. */
function cleanPhone(v) {
  const phone = `+${text(v, 30).replace(/\D/g, '')}`;
  return (phone.startsWith('+91') ? /^\+91[6-9]\d{9}$/ : /^\+\d{7,15}$/).test(phone) ? phone : '';
}

publicPdfPages.post('/:slug/unlock',
  rateLimit({ name: 'pdf-unlock', max: 40, windowMs: 10 * 60 * 1000 }),
  handle('Could not submit. Please try again.', async (req, res) => {
    const body = req.body || {};
    const page = await findLive(req.params.slug);
    if (!page) return res.status(404).json({ error: GONE });
    if (body.hp_field) return res.status(201).json({ files: [] }); // a hidden field only bots fill

    const name = text(body.name, 120);
    const email = text(body.email, 200).toLowerCase();
    // Stored in the shape the rest of the site uses: dialling code, space, number.
    const phone = cleanPhone(body.phone).replace(/^\+91/, '+91 ');
    if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
    if (!phone) return res.status(400).json({ error: 'Please enter a valid phone number.' });
    const v = await validateEmail(email);
    if (!v.ok) return res.status(400).json({ error: v.reason });

    const at = `/free/${page.slug}`;
    // Someone who fills the form again is the same lead, not a second one.
    if (!await Lead.exists({ page: at, email, phone })) {
      const doc = {
        name, email, phone, source: 'PDF page', page: at, section: 'PDF page', resource: page.title, cta_label: page.title,
        extra: { campaign: page.slug, ...(body.visitor_id ? { visitor_id: text(body.visitor_id, 60) } : {}) },
      };
      for (const k of TRACKING) if (body[k]) doc[k] = text(body[k], 500);
      const lead = await Lead.create(doc);
      forwardLeadToCrm(lead); // not awaited: it only logs its own failures
      await PdfPage.updateOne({ _id: page._id }, { $inc: { leads: 1 } });
    }

    const pass = jwt.sign({ use: PASS, page: String(page._id) }, secret(), { expiresIn: '24h' });
    res.status(201).json({
      files: page.files.map((f) => ({
        name: f.name.replace(/\.pdf$/, ''), size: f.size, path: `/pdf-pages/${page.slug}/file/${f.fileId}?pass=${pass}`,
      })),
    });
  }));

publicPdfPages.get('/:slug/file/:fileId', handle('Could not open the PDF.', async (req, res) => {
  const page = await findLive(req.params.slug);
  const file = page?.files.find((f) => String(f.fileId) === req.params.fileId);
  if (!file) return res.status(404).send('This PDF is not available any more.');
  let pass = null;
  try { pass = jwt.verify(String(req.query.pass || ''), secret()); } catch { /* expired or made up */ }
  if (pass?.use !== PASS || pass.page !== String(page._id)) return res.redirect(302, `${(process.env.FRONTEND_URL || 'https://menler.in').split(',')[0].trim().replace(/\/+$/, '')}/free/${page.slug}`);

  const ascii = file.name.replace(/[^\x20-\x7e]/g, '_');
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Length': String(file.size),
    'Content-Disposition': `${req.query.open === '1' ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
  });
  if (req.method === 'HEAD') return res.end();
  PdfPage.updateOne({ _id: page._id }, { $inc: { downloads: 1 } }).catch(() => {});
  openPdf(file.fileId).on('error', (err) => {
    console.error('pdf download failed', err.message);
    if (res.headersSent) return res.destroy();
    res.removeHeader('Content-Length'); res.removeHeader('Content-Disposition');
    res.status(404).type('text').send('This PDF is not available any more.');
  }).pipe(res);
}));

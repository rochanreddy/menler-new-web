import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { CrmUser } from '../models/CrmUser.js';
import { Lead } from '../models/Lead.js';
import { requireAdmin } from '../middleware/adminAuth.js';

/* Menler CRM accounts, managed from the website admin (Sales team tab).
 * Moving leads between people stays in the CRM, which records who did it. */

const router = Router();
router.use(requireAdmin);

const ROLES = ['sales', 'manager', 'admin'];
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const crm = (name) => mongoose.connection.collection(name);

const view = (u) => ({
  id: String(u._id), name: u.name, email: u.email, phone: u.phone, role: u.role,
  active: u.active, mustChangePassword: u.mustChangePassword, lastLoginAt: u.lastLoginAt,
});

// No look-alike characters: these get read out over the phone.
function tempPassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const pick = (set, n) => Array.from({ length: n }, () => set[crypto.randomInt(set.length)]).join('');
  return pick(letters, 8) + pick('23456789', 4);
}

// Shows in the CRM's own record of who changed what.
const audit = (action, detail) => crm('crm_audit').insertOne({ user: null, action: `${action} (website admin)`, detail, at: new Date() });

async function findPerson(req, res) {
  const person = mongoose.isValidObjectId(req.params.id) ? await CrmUser.findById(req.params.id) : null;
  if (!person) res.status(404).json({ error: 'Person not found.' });
  return person;
}

router.get('/', async (_req, res) => {
  const live = { deletedAt: null };
  const [people, held, websiteLeads, crmLeads, unassigned, sync] = await Promise.all([
    CrmUser.find().sort({ active: -1, name: 1 }).lean(),
    crm('crm_leads').aggregate([
      { $match: { ...live, wonAt: null, closedAt: null, owner: { $ne: null } } },
      { $group: { _id: '$owner', n: { $sum: 1 } } },
    ]).toArray(),
    Lead.estimatedDocumentCount(),
    crm('crm_leads').countDocuments(live),
    crm('crm_leads').countDocuments({ ...live, owner: null }),
    crm('crm_config').findOne({ _id: 'sync' }),
  ]);
  const open = new Map(held.map((h) => [String(h._id), h.n]));
  res.json({
    people: people.map((u) => ({ ...view(u), openLeads: open.get(String(u._id)) || 0 })),
    leads: { website: websiteLeads, crm: crmLeads, unassigned, lastSyncAt: sync?.value?.lastRunAt || null },
    crmUrl: (process.env.CRM_APP_URL || '').trim().replace(/\/+$/, ''),
  });
});

router.post('/', async (req, res) => {
  const name = text(req.body?.name, 80);
  const email = text(req.body?.email, 200).toLowerCase();
  const role = req.body?.role || 'sales';
  if (!name) return res.status(400).json({ error: 'Enter their name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email.' });
  if (!ROLES.includes(role)) return res.status(400).json({ error: 'Choose a role.' });

  const password = tempPassword();
  let person;
  try {
    if (await CrmUser.exists({ email })) throw Object.assign(new Error(), { code: 11000 });
    person = await CrmUser.create({ name, email, phone: text(req.body?.phone, 30), role, passwordHash: await bcrypt.hash(password, 10) });
  } catch (err) {
    if (err.code !== 11000) throw err;
    return res.status(409).json({ error: 'Someone already has that email.' });
  }
  await audit('Added a person', `${name} (${role})`);
  return res.status(201).json({ person: view(person), password });
});

// Switch an account off or on. Off signs them out straight away.
router.patch('/:id', async (req, res) => {
  const person = await findPerson(req, res);
  if (!person) return undefined;
  const { active } = req.body || {};
  if (typeof active !== 'boolean') return res.status(400).json({ error: 'Nothing to change.' });
  if (!active && person.role === 'admin' && person.active
    && !(await CrmUser.exists({ _id: { $ne: person._id }, role: 'admin', active: true }))) {
    return res.status(400).json({ error: 'This is the only admin. Add another admin first.' });
  }
  if (!active && person.active) person.tokenVersion += 1;
  person.active = active;
  await person.save();
  await audit('Changed a person', `${person.name}: switched ${active ? 'on' : 'off'}`);
  return res.json({ person: view(person) });
});

// PUT, not POST: another site cannot send one with the admin's cookie.
router.put('/:id/password', async (req, res) => {
  const person = await findPerson(req, res);
  if (!person) return undefined;
  const password = tempPassword();
  person.passwordHash = await bcrypt.hash(password, 10);
  person.mustChangePassword = true;
  person.tokenVersion += 1;
  await person.save();
  await audit('Reset a password', person.name);
  return res.json({ person: view(person), password });
});

export default router;

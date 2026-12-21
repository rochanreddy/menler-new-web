import mongoose from 'mongoose';

// A Menler CRM account. The CRM (github.com/rochanreddy/menler-crm) shares this
// database and signs people in from this collection, so the fields must stay
// the same as `userSchema` in its server/lib/models.js.
const crmUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'manager', 'sales'], default: 'sales' },
    manager: { type: mongoose.Schema.Types.ObjectId, default: null },
    active: { type: Boolean, default: true },
    available: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 }, // raised to sign someone out everywhere
    lastLoginAt: { type: Date, default: null },
    lastAutoAssignedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'crm_users' },
);

export const CrmUser = mongoose.model('CrmUser', crmUserSchema);

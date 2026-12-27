import mongoose from 'mongoose';

// One shareable link at /free/:slug. A visitor leaves their details there and
// gets the PDFs. The files themselves are in GridFS (see utils/pdfStore.js):
// Render's disk is wiped on every deploy.
const pdfPageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    files: [{
      _id: false,
      fileId: { type: mongoose.Schema.Types.ObjectId, required: true },
      name: { type: String, required: true },
      size: { type: Number, default: 0 },
    }],
    live: { type: Boolean, default: true },
    views: { type: Number, default: 0 },
    leads: { type: Number, default: 0 },
    downloads: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const PdfPage = mongoose.model('PdfPage', pdfPageSchema);

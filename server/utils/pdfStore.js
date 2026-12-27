// PDFs uploaded in the admin, kept in MongoDB (GridFS).
import mongoose from 'mongoose';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export const MAX_PDF_MB = 25;
const MAX_BYTES = MAX_PDF_MB * 1024 * 1024;

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'pdfpages' });

const refuse = (message, status) => Object.assign(new Error(message), { status });
const tooBig = () => refuse(`This PDF is too big. The limit is ${MAX_PDF_MB} MB.`, 413);

/** Saves the request body as a PDF. Nothing is kept if it is not one, or is too big. */
export async function savePdf(req, name) {
  if (Number(req.headers['content-length']) > MAX_BYTES) throw tooBig();
  let size = 0;
  let head = Buffer.alloc(0);
  let checked = false;
  const check = new Transform({
    transform(chunk, _enc, done) {
      size += chunk.length;
      if (size > MAX_BYTES) return done(tooBig());
      if (checked) return done(null, chunk);
      head = Buffer.concat([head, chunk]);
      if (head.length < 5) return done();
      if (head.subarray(0, 5).toString('latin1') !== '%PDF-') return done(refuse('That file is not a PDF.', 400));
      checked = true;
      return done(null, head);
    },
    flush(done) { done(checked ? null : refuse('That file is not a PDF.', 400)); },
  });
  const out = bucket().openUploadStream(name, { metadata: { contentType: 'application/pdf' } });
  await pipeline(req, check, out);
  return { fileId: out.id, name, size };
}

export const openPdf = (fileId) => bucket().openDownloadStream(fileId);

/** Removes a stored PDF. One that is already gone is not an error. */
export async function deletePdf(fileId) {
  try { await bucket().delete(fileId); } catch (err) {
    if (!/file not found/i.test(err.message)) throw err;
  }
}

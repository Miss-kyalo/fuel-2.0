import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const getUploadRoot = () => path.resolve(process.env.STORAGE_DIR || './storage/uploads');
const maxFileSize = 10 * 1024 * 1024;
const allowedTypes = new Map([
  ['.pdf', new Set(['application/pdf'])],
  ['.csv', new Set(['text/csv', 'application/vnd.ms-excel', 'application/octet-stream'])],
  ['.txt', new Set(['text/plain', 'application/octet-stream'])],
  ['.png', new Set(['image/png'])],
  ['.jpg', new Set(['image/jpeg'])],
  ['.jpeg', new Set(['image/jpeg'])],
]);

export function validateUpload(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    return 'No file provided.';
  }
  if (file.size > maxFileSize) return 'File exceeds the 10 MB limit.';
  const extension = path.extname(path.basename(file.originalname || '')).toLowerCase();
  const mimeTypes = allowedTypes.get(extension);
  if (!mimeTypes || !mimeTypes.has(file.mimetype)) {
    return 'Unsupported file type. Upload PDF, CSV, TXT, PNG, or JPEG documents.';
  }
  if (extension === '.pdf' && file.buffer.subarray(0, 5).toString() !== '%PDF-') {
    return 'The uploaded file does not have a valid PDF signature.';
  }
  if (extension === '.png' && file.buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    return 'The uploaded file does not have a valid PNG signature.';
  }
  if (['.jpg', '.jpeg'].includes(extension) &&
      !(file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff)) {
    return 'The uploaded file does not have a valid JPEG signature.';
  }
  if (['.csv', '.txt'].includes(extension) && file.buffer.includes(0)) {
    return 'The uploaded text file contains binary data.';
  }
  return null;
}

export async function saveUploadedFile(file, category = 'documents') {
  const validationError = validateUpload(file);
  if (validationError) {
    const error = new Error(validationError);
    error.status = 400;
    throw error;
  }

  const safeCategory = String(category).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'documents';
  const uploadRoot = getUploadRoot();
  const categoryDirectory = path.join(uploadRoot, safeCategory);
  const originalName = path.basename(file.originalname).slice(0, 200);
  const extension = path.extname(originalName).toLowerCase();
  const storedName = `${randomUUID()}${extension}`;
  const absolutePath = path.join(categoryDirectory, storedName);

  await fs.mkdir(categoryDirectory, { recursive: true, mode: 0o700 });
  await fs.writeFile(absolutePath, file.buffer, { flag: 'wx', mode: 0o600 });

  return {
    id: `FILE-${randomUUID()}`,
    category: safeCategory,
    originalName,
    storedName,
    relativePath: path.join(safeCategory, storedName),
    mimeType: file.mimetype,
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
  };
}

export async function listStoredFiles() {
  const uploadRoot = getUploadRoot();
  const files = [];
  async function walk(directory) {
    let entries;
    try {
      entries = await fs.readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') return;
      throw error;
    }
    for (const entry of entries) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(absolutePath);
      } else {
        const info = await fs.stat(absolutePath);
        files.push({
          relativePath: path.relative(uploadRoot, absolutePath),
          sizeBytes: info.size,
          modifiedAt: info.mtime.toISOString(),
        });
      }
    }
  }
  await walk(uploadRoot);
  return files;
}

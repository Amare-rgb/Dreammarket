'use strict';

const fs = require('fs');
const path = require('path');

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;

let cloudinary = null;

function isConfigured() {
  return Boolean(CLOUD_NAME && API_KEY && API_SECRET);
}

function getClient() {
  if (!isConfigured()) return null;
  if (!cloudinary) {
    cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: CLOUD_NAME,
      api_key: API_KEY,
      api_secret: API_SECRET,
      secure: true,
    });
  }
  return cloudinary;
}

function detectResourceType(mimeType, filename) {
  const mime = String(mimeType || '').toLowerCase();
  const name = String(filename || '').toLowerCase();
  if (mime.startsWith('video/') || /\.(mp4|mov|mkv|webm|avi|m4v|mpg|mpeg|ts|m2ts)$/.test(name)) {
    return 'video';
  }
  if (mime === 'application/pdf' || /\.pdf$/.test(name)) {
    return 'raw';
  }
  return 'image';
}

/**
 * Upload a file from disk (multer diskStorage path) to Cloudinary,
 * then delete the local temp file.
 * Returns { url, publicId, resourceType } or null when not configured.
 */
async function uploadFile(file, folder) {
  const cld = getClient();
  if (!cld || !file || !file.path) return null;

  const resourceType = detectResourceType(file.mimetype, file.originalname || file.path);
  const result = await cld.uploader.upload(file.path, {
    folder: folder || 'dreammar',
    resource_type: resourceType,
    use_filename: true,
    unique_filename: true,
    overwrite: false,
  });

  // Best-effort cleanup of the temp file
  fs.promises.unlink(file.path).catch(() => {});

  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType,
  };
}

/**
 * Upload an in-memory buffer (multer memoryStorage) to Cloudinary.
 * Returns { url, publicId, resourceType } or null when not configured.
 */
async function uploadBuffer(buffer, { folder, filename, mimetype } = {}) {
  const cld = getClient();
  if (!cld || !buffer) return null;

  const resourceType = detectResourceType(mimetype, filename);
  const dataUri = `data:${mimetype || 'application/octet-stream'};base64,${buffer.toString('base64')}`;
  const result = await cld.uploader.upload(dataUri, {
    folder: folder || 'dreammar',
    resource_type: resourceType,
    use_filename: Boolean(filename),
    unique_filename: true,
    overwrite: false,
    ...(filename ? { public_id: path.parse(filename).name } : {}),
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType,
  };
}

/**
 * Delete an asset from Cloudinary by public_id.
 * Tries image, video and raw resource types.
 */
async function destroy(publicId) {
  const cld = getClient();
  if (!cld || !publicId) return { success: false };

  for (const resourceType of ['image', 'video', 'raw']) {
    try {
      const result = await cld.uploader.destroy(publicId, { resource_type: resourceType });
      if (result && result.result === 'ok') {
        return { success: true, resourceType };
      }
    } catch (_) {
      // try next resource type
    }
  }
  return { success: false };
}

module.exports = {
  isConfigured,
  uploadFile,
  uploadBuffer,
  destroy,
};

const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const cloudinary = require('../lib/cloudinary');
const UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');
const SUBFOLDERS = {
  image: 'products',
  images: 'products',
  product: 'products',
  avatar: 'avatars',
  documents: 'documents',
  document: 'documents',
  receipt: 'receipts',
  receipts: 'receipts',
  screenshot: 'payments',
  payment: 'payments',
  paymentproof: 'payments',
  article: 'articles',
  logo: 'settings',
};
const makeError = (code, message) =>
  Object.assign(new Error(message), { code });
const fileFilter = (req, file, cb) => {
  const validTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'image/svg+xml',
    'application/pdf',
  ];
  const validExtensions = [
    '.jpeg',
    '.jpg',
    '.png',
    '.webp',
    '.gif',
    '.avif',
    '.svg',
    '.pdf',
  ];
  const ext = path.extname(file.originalname).toLowerCase();
  if (validTypes.includes(file.mimetype) || validExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid file type. Allowed: JPEG, PNG, WEBP, GIF, AVIF, SVG, PDF'
      )
    );
  }
};
const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};
const memoryStorage = multer.memoryStorage();
const attachUrls = async (req, res, next) => {
  const useCloudinary = cloudinary.isConfigured();
  const processFile = async (file) => {
    if (!file) return null;
    const subfolder = SUBFOLDERS[file.fieldname] || 'products';
    if (useCloudinary) {
      const result = await cloudinary.uploadBuffer(file.buffer, {
        folder: `dreammar/${subfolder}`,
        filename: file.originalname,
        mimetype: file.mimetype,
      });
      if (result) {
        file.url = result.url;
        file.location = result.url;
        file.secure_url = result.url;
        file.public_id = result.publicId;
        return null;
      }
    }
    // Fallback: save to local disk (development without Cloudinary env)
    const extension =
      EXT_BY_MIME[file.mimetype] ||
      path.extname(file.originalname || '').toLowerCase() ||
      '';
    const filename = `${randomUUID()}${extension}`;
    const destination = path.resolve(UPLOAD_ROOT, subfolder);
    const filePath = path.join(destination, filename);
    await fs.promises.mkdir(destination, { recursive: true });
    await fs.promises.writeFile(filePath, file.buffer);
    file.path = filePath;
    const relativePath = path.relative(UPLOAD_ROOT, filePath);
    if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
      return new Error('Uploaded file is outside the local uploads folder');
    }
    const publicPath = `/uploads/${relativePath
      .split(path.sep)
      .map((segment) => encodeURIComponent(segment))
      .join('/')}`;
    const url = `${req.protocol}://${req.get('host')}${publicPath}`;
    const publicId = relativePath.split(path.sep).join('/');
    file.url = url;
    file.location = url;
    file.secure_url = url;
    file.public_id = publicId;
    return null;
  };
  try {
    let error = req.file ? await processFile(req.file) : null;
    if (Array.isArray(req.files)) {
      for (const file of req.files) {
        error = error || (await processFile(file));
      }
    } else if (req.files && typeof req.files === 'object') {
      for (const files of Object.values(req.files)) {
        if (!Array.isArray(files)) continue;
        for (const file of files) {
          error = error || (await processFile(file));
        }
      }
    }
    next(error || undefined);
  } catch (err) {
    next(err);
  }
};
const withStorage = (multerMiddleware) => (req, res, next) => {
  multerMiddleware(req, res, (err) => {
    if (err) return next(err);
    return attachUrls(req, res, next);
  });
};
const single = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, 
    files: 1,
  },
  fileFilter,
});
const multiple = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, 
    files: 10,
  },
  fileFilter,
});
const uploadSingle = withStorage(single.single('image'));
const uploadAvatar = withStorage(single.single('avatar'));
const uploadDocuments = withStorage(multiple.array('documents', 5));
const uploadMultiple = withStorage(multiple.array('images', 5));
const upload = {
  single: (field) => withStorage(single.single(field)),
  array: (field, max) => withStorage(multiple.array(field, max)),
  fields: (fields) => withStorage(multiple.fields(fields)),
  any: () => withStorage(multiple.any()),
};
const handleUpload = (uploadMiddleware) => {
  return (req, res, next) => {
    uploadMiddleware(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            error: 'File too large. Maximum size is 10MB.',
            code: 'FILE_TOO_LARGE',
          });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({
            error: 'Unexpected field name in the request.',
            code: 'UNEXPECTED_FIELD',
          });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({
            error: 'Too many files.',
            code: 'TOO_MANY_FILES',
          });
        }
        if (err.message && err.message.includes('Invalid file type')) {
          return res.status(400).json({
            error: err.message,
            code: 'INVALID_FILE_TYPE',
          });
        }
        return res.status(400).json({
          error: err.message || 'Upload failed',
          code: 'UPLOAD_FAILED',
        });
      }
      next();
    });
  };
};
module.exports = {
  upload,
  uploadSingle,
  uploadAvatar,
  uploadDocuments,
  uploadMultiple,
  handleUpload,
};
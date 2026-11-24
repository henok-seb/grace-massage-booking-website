/**
 * Grace Touch Massage - Secure File Upload Middleware (Multer)
 * Stores files outside public web root, checks MIME type, and restricts size
 */

import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import config from '../../config/default.js';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.upload.dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const randomName = `receipt_${Date.now()}_${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, randomName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPG, PNG, and PDF files are allowed.'), false);
  }
};

export const receiptUpload = multer({
  storage,
  limits: {
    fileSize: config.upload.maxSizeMb * 1024 * 1024 // 5 MB
  },
  fileFilter
});

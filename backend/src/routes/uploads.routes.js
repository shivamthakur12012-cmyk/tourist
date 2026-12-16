const express = require('express');
const path = require('path');
const { authenticate } = require('../middleware/auth');
const { upload, uploadDir } = require('../middleware/upload');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const router = express.Router();

router.post(
  '/',
  authenticate,
  upload.array('files', 5),
  asyncHandler(async (req, res) => {
    if (!req.files || !req.files.length) {
      throw new AppError('No valid files uploaded', 400);
    }
    const files = req.files.map((f) => ({
      filename: f.filename,
      originalName: f.originalname,
      mimetype: f.mimetype,
      size: f.size,
      url: `/api/uploads/${f.filename}`,
    }));
    res.status(201).json({ success: true, files });
  })
);

router.get(
  '/:filename',
  authenticate,
  asyncHandler(async (req, res) => {
    const safeName = path.basename(req.params.filename);
    const filePath = path.join(uploadDir, safeName);
    res.sendFile(filePath, (err) => {
      if (err) {
        res.status(404).json({ success: false, message: 'File not found' });
      }
    });
  })
);

module.exports = router;

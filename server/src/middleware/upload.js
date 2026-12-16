const multer = require('multer');

// Files are held in memory (max 5 MB), validated, then streamed to Cloudinary. Nothing touches disk.
exports.MAX_FILE_BYTES = 5 * 1024 * 1024;
exports.singleFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: exports.MAX_FILE_BYTES, files: 1, fields: 5 },
}).single('file');

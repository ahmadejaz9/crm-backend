const multer = require("multer");

// Use disk storage for uploaded files
const storage = multer.diskStorage({
  filename: function (req, file, cb) { 
    cb(null, file.originalname); // Keep the original file name
  }
});

const fileFilter = (req, file, cb) => {
  console.log('file', file)
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true); // Accept the file
  } else {
    cb(new Error('Unsupported file type'), false); // Reject the file
  }
};

// Configure multer for handling multiple files
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // Limit file size to 5MB
});

module.exports = upload;

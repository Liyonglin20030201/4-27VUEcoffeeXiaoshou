const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const UPLOAD_DIR = path.join(__dirname, '../uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const uploadPath = path.join(UPLOAD_DIR, `${year}/${month}`);
    
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const ext = path.extname(file.originalname);
    const filename = `img_${timestamp}_${random}${ext}`;
    
    cb(null, filename);
  }
});

const fileFilter = function (req, file, cb) {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('只支持图片文件上传'));
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: fileFilter
});

router.post('/image', authenticateToken, requireAdmin, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请选择要上传的文件' });
    }

    const relativePath = req.file.path.replace(UPLOAD_DIR, '').replace(/\\/g, '/');
    const fileUrl = `/uploads${relativePath}`;

    res.json({
      message: '上传成功',
      file: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        url: fileUrl,
        path: req.file.path
      }
    });
  } catch (error) {
    console.error('文件上传错误:', error);
    res.status(500).json({ message: '上传失败', error: error.message });
  }
});

router.post('/images', authenticateToken, requireAdmin, upload.array('files', 9), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: '请选择要上传的文件' });
    }

    const files = req.files.map(file => {
      const relativePath = file.path.replace(UPLOAD_DIR, '').replace(/\\/g, '/');
      const fileUrl = `/uploads${relativePath}`;

      return {
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        url: fileUrl,
        path: file.path
      };
    });

    res.json({
      message: '上传成功',
      files,
      count: files.length
    });
  } catch (error) {
    console.error('多文件上传错误:', error);
    res.status(500).json({ message: '上传失败', error: error.message });
  }
});

router.delete('/image', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ message: '请提供文件URL' });
    }

    const relativePath = url.replace('/uploads', '');
    const filePath = path.join(UPLOAD_DIR, relativePath);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: '文件不存在' });
    }

    fs.unlinkSync(filePath);

    res.json({
      message: '删除成功',
      url
    });
  } catch (error) {
    console.error('删除文件错误:', error);
    res.status(500).json({ message: '删除失败', error: error.message });
  }
});

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: '文件大小不能超过5MB' });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: '一次最多上传9个文件' });
    }
    return res.status(400).json({ message: '文件上传错误', error: error.message });
  }
  
  console.error('上传中间件错误:', error);
  res.status(500).json({ message: error.message || '服务器内部错误' });
});

module.exports = {
  uploadRouter: router,
  UPLOAD_DIR
};

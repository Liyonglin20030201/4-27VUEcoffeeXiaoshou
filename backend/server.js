require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

const API_PREFIX = process.env.API_PREFIX || '/api/v1';

const { uploadRouter, UPLOAD_DIR } = require('./routes/upload');
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/', (req, res) => {
  res.json({ 
    message: '咖啡销售系统API', 
    version: '1.1.0',
    endpoints: {
      auth: `${API_PREFIX}/auth`,
      products: `${API_PREFIX}/products`,
      categories: `${API_PREFIX}/categories`,
      cart: `${API_PREFIX}/cart`,
      orders: `${API_PREFIX}/orders`,
      favorites: `${API_PREFIX}/favorites`,
      admin: `${API_PREFIX}/admin`,
      upload: `${API_PREFIX}/upload`,
      payments: `${API_PREFIX}/payments`,
      reviews: `${API_PREFIX}/reviews`,
      coupons: `${API_PREFIX}/coupons`,
      points: `${API_PREFIX}/points`,
      logs: `${API_PREFIX}/admin-logs`,
      export: `${API_PREFIX}/export`
    }
  });
});

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const favoriteRoutes = require('./routes/favorites');
const adminRoutes = require('./routes/admin');
const paymentRoutes = require('./routes/payments');
const reviewRoutes = require('./routes/reviews');
const couponRoutes = require('./routes/coupons');
const pointsRoutes = require('./routes/points');
const adminLogRoutes = require('./routes/adminLogs');
const exportRoutes = require('./routes/export');

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/products`, productRoutes);
app.use(`${API_PREFIX}/categories`, categoryRoutes);
app.use(`${API_PREFIX}/cart`, cartRoutes);
app.use(`${API_PREFIX}/orders`, orderRoutes);
app.use(`${API_PREFIX}/favorites`, favoriteRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);
app.use(`${API_PREFIX}/upload`, uploadRouter);
app.use(`${API_PREFIX}/payments`, paymentRoutes);
app.use(`${API_PREFIX}/reviews`, reviewRoutes);
app.use(`${API_PREFIX}/coupons`, couponRoutes);
app.use(`${API_PREFIX}/points`, pointsRoutes);
app.use(`${API_PREFIX}/admin-logs`, adminLogRoutes);
app.use(`${API_PREFIX}/export`, exportRoutes);

app.use((req, res) => {
  res.status(404).json({ message: '接口不存在' });
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ 
    message: '服务器内部错误', 
    error: process.env.NODE_ENV === 'development' ? err.message : undefined 
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
  console.log(`API地址: http://localhost:${PORT}${API_PREFIX}`);
  console.log(`上传目录: ${UPLOAD_DIR}`);
});

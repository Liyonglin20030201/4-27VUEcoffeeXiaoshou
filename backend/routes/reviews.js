const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireMember } = require('../middleware/auth');
const Review = require('../models/Review');
const Product = require('../models/Product');
const User = require('../models/User');
const PointsService = require('../services/PointsService');

router.get('/product/:productId', [
  param('productId')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数'),
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间')
], async (req, res) => {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    const result = await Review.getProductReviews(productId, page, limit);
    const ratingInfo = await Review.getAverageRating(productId);

    res.json({
      reviews: result.reviews,
      pagination: result.pagination,
      rating: {
        average: ratingInfo.avgRating,
        total: ratingInfo.totalCount
      }
    });
  } catch (error) {
    console.error('获取商品评价错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

router.get('/my', authenticateToken, requireMember, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows } = await Review.findAndCountAll({
      where: { userId },
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'image', 'price']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      reviews: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('获取我的评价错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

router.post('/', authenticateToken, requireMember, [
  body('productId')
    .notEmpty().withMessage('商品ID不能为空')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数'),
  body('rating')
    .notEmpty().withMessage('评分不能为空')
    .isInt({ min: 1, max: 5 }).withMessage('评分必须在1-5之间'),
  body('content')
    .optional()
    .isLength({ min: 5 }).withMessage('评价内容至少5个字符')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, orderId, rating, content, images, isAnonymous = false } = req.body;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    const canReview = await Review.checkUserCanReview(userId, productId);
    if (!canReview) {
      return res.status(400).json({ message: '您已评价过该商品或未购买过该商品' });
    }

    const review = await Review.create({
      userId,
      productId,
      orderId: orderId || null,
      rating,
      content: content || '',
      images: images || null,
      isAnonymous,
      status: 1
    });

    let pointsEarned = 0;
    try {
      const result = await PointsService.earnByRule(
        userId,
        'review',
        String(review.id)
      );
      if (result) {
        pointsEarned = result.pointsEarned;
      }
    } catch (pointsError) {
      console.error('发放评价积分失败:', pointsError);
    }

    res.status(201).json({
      message: '评价提交成功',
      review,
      pointsEarned
    });
  } catch (error) {
    console.error('提交评价错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

router.put('/:id', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('评价ID必须是正整数'),
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 }).withMessage('评分必须在1-5之间'),
  body('content')
    .optional()
    .isLength({ min: 5 }).withMessage('评价内容至少5个字符')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { rating, content, images } = req.body;

    const review = await Review.findOne({
      where: { id, userId }
    });

    if (!review) {
      return res.status(404).json({ message: '评价不存在' });
    }

    const updateData = {};
    if (rating !== undefined) updateData.rating = rating;
    if (content !== undefined) updateData.content = content;
    if (images !== undefined) updateData.images = images;

    await review.update(updateData);

    res.json({
      message: '评价更新成功',
      review
    });
  } catch (error) {
    console.error('更新评价错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

router.delete('/:id', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('评价ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const review = await Review.findOne({
      where: { id, userId }
    });

    if (!review) {
      return res.status(404).json({ message: '评价不存在' });
    }

    await review.destroy();

    res.json({
      message: '评价删除成功'
    });
  } catch (error) {
    console.error('删除评价错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

router.get('/check/:productId', authenticateToken, requireMember, [
  param('productId')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.params;

    const canReview = await Review.checkUserCanReview(userId, productId);

    const existingReview = await Review.findOne({
      where: { userId, productId }
    });

    res.json({
      canReview,
      hasReviewed: !!existingReview,
      review: existingReview
    });
  } catch (error) {
    console.error('检查评价权限错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

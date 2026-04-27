const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireMember } = require('../middleware/auth');
const Favorite = require('../models/Favorite');
const Product = require('../models/Product');

// 获取收藏列表
router.get('/', authenticateToken, requireMember, [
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

    // 查询收藏总数
    const total = await Favorite.count({
      where: { userId }
    });

    // 查询收藏列表
    const favorites = await Favorite.findAll({
      where: { userId },
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'price', 'originalPrice', 'image', 'stock', 'sales']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      favorites,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取收藏列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 添加收藏
router.post('/', authenticateToken, requireMember, [
  body('productId')
    .notEmpty().withMessage('商品ID不能为空')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.body;

    // 检查商品是否存在
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    // 检查是否已收藏
    const existingFavorite = await Favorite.findOne({
      where: { userId, productId }
    });

    if (existingFavorite) {
      return res.status(400).json({ message: '已收藏该商品' });
    }

    // 创建收藏
    const favorite = await Favorite.create({
      userId,
      productId
    });

    res.status(201).json({
      message: '收藏成功',
      favorite
    });
  } catch (error) {
    console.error('添加收藏错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 取消收藏
router.delete('/:id', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('收藏ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 查找收藏
    const favorite = await Favorite.findOne({
      where: { id, userId }
    });

    if (!favorite) {
      return res.status(404).json({ message: '收藏不存在' });
    }

    await favorite.destroy();

    res.json({
      message: '取消收藏成功'
    });
  } catch (error) {
    console.error('取消收藏错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 批量取消收藏
router.delete('/', authenticateToken, requireMember, [
  body('ids')
    .notEmpty().withMessage('收藏ID列表不能为空')
    .isArray({ min: 1 }).withMessage('收藏ID必须是数组')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { ids } = req.body;

    // 删除收藏
    await Favorite.destroy({
      where: {
        id: ids,
        userId
      }
    });

    res.json({
      message: '取消收藏成功'
    });
  } catch (error) {
    console.error('批量取消收藏错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 检查商品是否已收藏
router.get('/check/:productId', authenticateToken, requireMember, [
  param('productId')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.params;

    const favorite = await Favorite.findOne({
      where: { userId, productId }
    });

    res.json({
      isFavorite: !!favorite,
      favoriteId: favorite ? favorite.id : null
    });
  } catch (error) {
    console.error('检查收藏状态错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 切换收藏状态（添加/取消）
router.post('/toggle', authenticateToken, requireMember, [
  body('productId')
    .notEmpty().withMessage('商品ID不能为空')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.body;

    // 检查商品是否存在
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    // 检查是否已收藏
    const existingFavorite = await Favorite.findOne({
      where: { userId, productId }
    });

    if (existingFavorite) {
      // 取消收藏
      await existingFavorite.destroy();
      res.json({
        message: '取消收藏成功',
        isFavorite: false
      });
    } else {
      // 添加收藏
      await Favorite.create({
        userId,
        productId
      });
      res.status(201).json({
        message: '收藏成功',
        isFavorite: true
      });
    }
  } catch (error) {
    console.error('切换收藏状态错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

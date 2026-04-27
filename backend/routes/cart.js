const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { authenticateToken, requireMember } = require('../middleware/auth');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ProductOption = require('../models/ProductOption');

// 获取购物车列表
router.get('/', authenticateToken, requireMember, async (req, res) => {
  try {
    const userId = req.user.id;

    const cartItems = await Cart.findAll({
      where: { userId },
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'price', 'originalPrice', 'image', 'stock']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    // 计算购物车总价
    let totalAmount = 0;
    for (const item of cartItems) {
      const productPrice = item.product ? item.product.price : 0;
      const priceAdjustment = item.priceAdjustment || 0;
      totalAmount += (productPrice + priceAdjustment) * item.quantity;
    }

    res.json({
      cartItems,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      itemCount: cartItems.length
    });
  } catch (error) {
    console.error('获取购物车列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 添加商品到购物车
router.post('/', authenticateToken, requireMember, [
  body('productId')
    .notEmpty().withMessage('商品ID不能为空')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数'),
  body('quantity')
    .optional()
    .isInt({ min: 1 }).withMessage('数量必须是正整数'),
  body('selectedGrind')
    .optional()
    .isString().withMessage('研磨度格式不正确'),
  body('selectedRoast')
    .optional()
    .isString().withMessage('烘焙度格式不正确'),
  body('priceAdjustment')
    .optional()
    .isFloat({ min: 0 }).withMessage('价格调整必须是非负数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, quantity = 1, selectedGrind, selectedRoast, priceAdjustment = 0 } = req.body;

    // 检查商品是否存在
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    if (product.status !== 1) {
      return res.status(400).json({ message: '商品已下架' });
    }

    // 检查库存
    if (product.stock < quantity) {
      return res.status(400).json({ message: '库存不足' });
    }
    
    // 检查是否有相同商品、相同选项的购物车项
    const existingCartItem = await Cart.findOne({
      where: {
        userId,
        productId,
        selectedGrind: selectedGrind || null,
        selectedRoast: selectedRoast || null
      }
    });

    if (existingCartItem) {
      // 更新现有购物车项的数量
      const newQuantity = existingCartItem.quantity + quantity;
      
      if (product.stock < newQuantity) {
        return res.status(400).json({ message: '库存不足' });
      }

      await existingCartItem.update({ 
        quantity: newQuantity,
        priceAdjustment: parseFloat(priceAdjustment) || existingCartItem.priceAdjustment
      });
      
      res.json({
        message: '购物车已更新',
        cartItem: existingCartItem
      });
    } else {
      // 创建新的购物车项
      const cartItem = await Cart.create({
        userId,
        productId,
        quantity,
        selectedGrind,
        selectedRoast,
        priceAdjustment: parseFloat(priceAdjustment) || 0
      });

      res.status(201).json({
        message: '已添加到购物车',
        cartItem
      });
    }
  } catch (error) {
    console.error('添加购物车错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 更新购物车项数量
router.put('/:id', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('购物车项ID必须是正整数'),
  body('quantity')
    .notEmpty().withMessage('数量不能为空')
    .isInt({ min: 1 }).withMessage('数量必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { quantity } = req.body;

    // 查找购物车项
    const cartItem = await Cart.findOne({
      where: { id, userId },
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'stock']
        }
      ]
    });

    if (!cartItem) {
      return res.status(404).json({ message: '购物车项不存在' });
    }

    // 检查库存
    if (cartItem.product && cartItem.product.stock < quantity) {
      return res.status(400).json({ message: '库存不足' });
    }

    await cartItem.update({ quantity });

    res.json({
      message: '购物车项已更新',
      cartItem
    });
  } catch (error) {
    console.error('更新购物车错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 删除购物车项
router.delete('/:id', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('购物车项ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 查找购物车项
    const cartItem = await Cart.findOne({
      where: { id, userId }
    });

    if (!cartItem) {
      return res.status(404).json({ message: '购物车项不存在' });
    }

    await cartItem.destroy();

    res.json({
      message: '购物车项已删除'
    });
  } catch (error) {
    console.error('删除购物车错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 清空购物车
router.delete('/', authenticateToken, requireMember, async (req, res) => {
  try {
    const userId = req.user.id;

    await Cart.destroy({
      where: { userId }
    });

    res.json({
      message: '购物车已清空'
    });
  } catch (error) {
    console.error('清空购物车错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取购物车数量
router.get('/count', authenticateToken, requireMember, async (req, res) => {
  try {
    const userId = req.user.id;

    const count = await Cart.count({
      where: { userId }
    });

    res.json({ count });
  } catch (error) {
    console.error('获取购物车数量错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

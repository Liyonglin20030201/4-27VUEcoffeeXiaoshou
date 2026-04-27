const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireMember } = require('../middleware/auth');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const sequelize = require('../config/database');

// 获取订单列表
router.get('/', authenticateToken, requireMember, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('status')
    .optional()
    .isIn(['pending', 'paid', 'shipped', 'completed', 'cancelled']).withMessage('订单状态无效')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 构建查询条件
    const whereClause = { userId };
    if (status) {
      whereClause.status = status;
    }

    // 查询订单总数
    const total = await Order.count({ where: whereClause });

    // 查询订单列表
    const orders = await Order.findAll({
      where: whereClause,
      include: [
        {
          model: OrderItem,
          as: 'items'
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取订单列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 创建订单
router.post('/', authenticateToken, requireMember, [
  body('shippingAddress')
    .notEmpty().withMessage('收货地址不能为空'),
  body('contactName')
    .notEmpty().withMessage('联系人姓名不能为空'),
  body('contactPhone')
    .notEmpty().withMessage('联系电话不能为空')
    .isMobilePhone('zh-CN').withMessage('联系电话格式不正确'),
  body('cartItemIds')
    .notEmpty().withMessage('购物车项ID不能为空')
    .isArray({ min: 1 }).withMessage('购物车项ID必须是数组')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const userId = req.user.id;
    const { shippingAddress, contactName, contactPhone, cartItemIds } = req.body;

    // 获取购物车项
    const cartItems = await Cart.findAll({
      where: { 
        id: cartItemIds,
        userId 
      },
      include: [
        {
          model: Product,
          as: 'product'
        }
      ],
      transaction
    });

    if (cartItems.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: '未找到有效的购物车项' });
    }

    // 计算订单金额
    let totalAmount = 0;
    const orderItemsData = [];

    for (const cartItem of cartItems) {
      const product = cartItem.product;
      
      if (!product) {
        await transaction.rollback();
        return res.status(400).json({ message: '商品不存在' });
      }

      if (product.status !== 1) {
        await transaction.rollback();
        return res.status(400).json({ message: `商品"${product.name}"已下架` });
      }

      if (product.stock < cartItem.quantity) {
        await transaction.rollback();
        return res.status(400).json({ message: `商品"${product.name}"库存不足` });
      }

      // 计算价格
      const productPrice = product.price;
      const priceAdjustment = cartItem.priceAdjustment || 0;
      const itemTotal = (productPrice + priceAdjustment) * cartItem.quantity;
      totalAmount += itemTotal;

      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        productPrice,
        quantity: cartItem.quantity,
        selectedGrind: cartItem.selectedGrind,
        selectedRoast: cartItem.selectedRoast,
        priceAdjustment,
        subtotal: itemTotal
      });
    }

    // 创建订单
    const orderNo = Order.generateOrderNo();
    const order = await Order.create({
      orderNo,
      userId,
      totalAmount,
      status: 'pending',
      shippingAddress,
      contactName,
      contactPhone
    }, { transaction });

    // 创建订单明细
    for (const itemData of orderItemsData) {
      await OrderItem.create({
        orderId: order.id,
        ...itemData
      }, { transaction });

      // 减少库存
      const product = await Product.findByPk(itemData.productId, { transaction });
      await product.reduceStock(itemData.quantity, order.id, '订单扣除');
    }

    // 删除购物车项
    await Cart.destroy({
      where: { id: cartItemIds },
      transaction
    });

    await transaction.commit();

    res.status(201).json({
      message: '订单创建成功',
      order: {
        ...order.toJSON(),
        items: orderItemsData
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error('创建订单错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取订单详情
router.get('/:id', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const order = await Order.findOne({
      where: { id, userId },
      include: [
        {
          model: OrderItem,
          as: 'items'
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    res.json({ order });
  } catch (error) {
    console.error('获取订单详情错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 取消订单
router.put('/:id/cancel', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const order = await Order.findOne({
      where: { id, userId },
      transaction
    });

    if (!order) {
      await transaction.rollback();
      return res.status(404).json({ message: '订单不存在' });
    }

    if (order.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({ message: '只有待支付订单可以取消' });
    }

    // 取消订单并恢复库存
    await order.cancelWithStockRestore('用户取消');

    await transaction.commit();

    res.json({
      message: '订单已取消',
      order
    });
  } catch (error) {
    await transaction.rollback();
    console.error('取消订单错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 支付订单（模拟）
router.put('/:id/pay', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数'),
  body('paymentMethod')
    .notEmpty().withMessage('支付方式不能为空')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { paymentMethod } = req.body;

    const order = await Order.findOne({
      where: { id, userId }
    });

    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: '订单状态不正确，无法支付' });
    }

    // 更新订单状态为已支付
    await order.updateStatus('paid', { paymentMethod });

    // 增加商品销量
    const orderItems = await OrderItem.findAll({
      where: { orderId: order.id }
    });

    for (const item of orderItems) {
      const product = await Product.findByPk(item.productId);
      if (product) {
        await product.increment('sales', { by: item.quantity });
      }
    }

    res.json({
      message: '支付成功',
      order
    });
  } catch (error) {
    console.error('支付订单错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 确认收货
router.put('/:id/confirm', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const order = await Order.findOne({
      where: { id, userId }
    });

    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    if (order.status !== 'shipped') {
      return res.status(400).json({ message: '只有已发货订单可以确认收货' });
    }

    // 更新订单状态为已完成
    await order.updateStatus('completed');

    res.json({
      message: '确认收货成功',
      order
    });
  } catch (error) {
    console.error('确认收货错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireMember } = require('../middleware/auth');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const UserCoupon = require('../models/UserCoupon');
const PointsService = require('../services/PointsService');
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

    const whereClause = { userId };
    if (status) {
      whereClause.status = status;
    }

    const total = await Order.count({ where: whereClause });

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
    .isArray({ min: 1 }).withMessage('购物车项ID必须是数组'),
  body('userCouponId')
    .optional()
    .isInt({ min: 1 }).withMessage('优惠券ID必须是正整数'),
  body('pointsToUse')
    .optional()
    .isInt({ min: 0 }).withMessage('使用积分必须是非负整数')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const userId = req.user.id;
    const { shippingAddress, contactName, contactPhone, cartItemIds, userCouponId, pointsToUse = 0 } = req.body;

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

    let couponDiscount = 0;
    let couponId = null;
    let couponCode = null;
    let selectedUserCoupon = null;

    if (userCouponId) {
      selectedUserCoupon = await UserCoupon.findByPk(userCouponId, {
        include: [{ model: Coupon, as: 'coupon' }],
        transaction,
        lock: true
      });

      if (!selectedUserCoupon) {
        await transaction.rollback();
        return res.status(400).json({ message: '优惠券不存在' });
      }

      if (selectedUserCoupon.userId !== userId) {
        await transaction.rollback();
        return res.status(400).json({ message: '无权使用该优惠券' });
      }

      if (selectedUserCoupon.status !== 'unused') {
        await transaction.rollback();
        return res.status(400).json({ message: '优惠券已使用或已过期' });
      }

      couponDiscount = Coupon.calculateDiscount(selectedUserCoupon.coupon, totalAmount);
      
      if (couponDiscount <= 0) {
        await transaction.rollback();
        return res.status(400).json({ message: '订单金额不满足优惠券使用条件' });
      }

      couponId = selectedUserCoupon.couponId;
      couponCode = selectedUserCoupon.code;
    }

    let pointsDiscount = 0;
    let pointsUsed = 0;

    if (pointsToUse > 0) {
      const userPointsInfo = await PointsService.getUserPointsInfo(userId);
      
      if (userPointsInfo.availablePoints < pointsToUse) {
        await transaction.rollback();
        return res.status(400).json({ message: '积分不足' });
      }

      pointsDiscount = PointsService.calculateDiscount(pointsToUse);
      pointsUsed = pointsToUse;

      if (pointsDiscount <= 0) {
        await transaction.rollback();
        return res.status(400).json({ message: '积分使用规则无效' });
      }
    }

    let payableAmount = totalAmount - couponDiscount - pointsDiscount;
    if (payableAmount < 0) payableAmount = 0;

    const orderNo = Order.generateOrderNo();
    const order = await Order.create({
      orderNo,
      userId,
      totalAmount,
      payableAmount,
      couponId,
      couponCode,
      couponDiscount,
      pointsUsed,
      pointsDiscount,
      pointsEarned: 0,
      status: 'pending',
      shippingAddress,
      contactName,
      contactPhone
    }, { transaction });

    for (const itemData of orderItemsData) {
      await OrderItem.create({
        orderId: order.id,
        ...itemData
      }, { transaction });

      const product = await Product.findByPk(itemData.productId, { transaction });
      await product.reduceStock(itemData.quantity, order.id, '订单扣除');
    }

    if (selectedUserCoupon) {
      await selectedUserCoupon.update({
        status: 'used',
        usedAt: new Date(),
        orderId: order.id
      }, { transaction });

      await selectedUserCoupon.coupon.increment('used_quantity', { transaction });
    }

    if (pointsUsed > 0) {
      await PointsService.spendPoints(
        userId,
        pointsUsed,
        'order',
        String(order.id),
        `订单${orderNo}使用${pointsUsed}积分抵扣${pointsDiscount}元`
      );
    }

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

    if (order.couponId) {
      await Coupon.refundCoupon(order.id);
    }

    if (order.pointsUsed > 0) {
      await PointsService.refundPoints(
        userId,
        order.pointsUsed,
        'order_cancel',
        String(order.id),
        `订单${order.orderNo}取消，退还${order.pointsUsed}积分`
      );
    }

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
  const transaction = await sequelize.transaction();
  
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { paymentMethod } = req.body;

    const order = await Order.findOne({
      where: { id, userId },
      include: [{ model: User, as: 'user' }],
      transaction,
      lock: true
    });

    if (!order) {
      await transaction.rollback();
      return res.status(404).json({ message: '订单不存在' });
    }

    if (order.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({ message: '订单状态不正确，无法支付' });
    }

    await order.updateStatus('paid', { paymentMethod });

    const orderItems = await OrderItem.findAll({
      where: { orderId: order.id },
      transaction
    });

    for (const item of orderItems) {
      const product = await Product.findByPk(item.productId, { transaction });
      if (product) {
        await product.increment('sales', { by: item.quantity, transaction });
      }
    }

    let pointsEarned = 0;
    try {
      const result = await PointsService.earnByRule(
        userId,
        'order_points',
        String(order.id),
        order.totalAmount
      );
      if (result) {
        pointsEarned = result.pointsEarned;
        await order.update({ pointsEarned }, { transaction });
      }
    } catch (pointsError) {
      console.error('发放订单积分失败:', pointsError);
    }

    await transaction.commit();

    res.json({
      message: '支付成功',
      order: {
        ...order.toJSON(),
        pointsEarned
      }
    });
  } catch (error) {
    await transaction.rollback();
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

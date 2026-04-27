const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireMember } = require('../middleware/auth');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Payment = require('../models/Payment');
const Product = require('../models/Product');
const User = require('../models/User');
const emailService = require('../services/emailService');
const sequelize = require('../config/database');

router.get('/qrcode/:paymentNo', async (req, res) => {
  try {
    const { paymentNo } = req.params;
    
    const payment = await Payment.findOne({
      where: { paymentNo },
      include: [
        {
          model: Order,
          as: 'order'
        }
      ]
    });

    if (!payment) {
      return res.status(404).json({ message: '支付记录不存在' });
    }

    const qrCode = Payment.generateMockQRCode(paymentNo, payment.amount);

    res.json({
      qrCode: qrCode.content,
      qrCodeUrl: qrCode.url,
      amount: payment.amount,
      paymentNo,
      expiresIn: qrCode.expiresIn
    });
  } catch (error) {
    console.error('获取二维码错误:', error);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/create', authenticateToken, requireMember, [
  body('orderId')
    .notEmpty().withMessage('订单ID不能为空')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数'),
  body('paymentMethod')
    .optional()
    .isIn(['wechat', 'alipay']).withMessage('支付方式无效')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const userId = req.user.id;
    const { orderId, paymentMethod = 'wechat' } = req.body;

    const order = await Order.findOne({
      where: { id: orderId, userId },
      transaction
    });

    if (!order) {
      await transaction.rollback();
      return res.status(404).json({ message: '订单不存在' });
    }

    if (order.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({ message: '订单状态不正确，无法支付' });
    }

    const existingPayment = await Payment.findOne({
      where: { orderId, status: 'pending' },
      transaction
    });

    if (existingPayment) {
      await transaction.rollback();
      return res.status(400).json({ message: '已有未完成的支付记录' });
    }

    const paymentNo = Payment.generatePaymentNo();
    const qrCode = Payment.generateMockQRCode(paymentNo, order.totalAmount);

    const payment = await Payment.create({
      orderId,
      userId,
      paymentNo,
      paymentMethod,
      amount: order.totalAmount,
      status: 'pending',
      qrCode: qrCode.content,
      qrCodeUrl: qrCode.url
    }, { transaction });

    await transaction.commit();

    res.status(201).json({
      message: '支付创建成功',
      payment: {
        id: payment.id,
        paymentNo: payment.paymentNo,
        amount: payment.amount,
        paymentMethod: payment.paymentMethod,
        qrCode: qrCode.content,
        qrCodeUrl: qrCode.url,
        expiresIn: qrCode.expiresIn
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error('创建支付错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

router.post('/pay/:paymentNo', authenticateToken, requireMember, [
  param('paymentNo')
    .notEmpty().withMessage('支付单号不能为空')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const userId = req.user.id;
    const { paymentNo } = req.params;

    const payment = await Payment.findOne({
      where: { paymentNo, userId, status: 'pending' },
      include: [
        {
          model: Order,
          as: 'order',
          include: [
            {
              model: User,
              as: 'user'
            }
          ]
        }
      ],
      transaction
    });

    if (!payment) {
      await transaction.rollback();
      return res.status(404).json({ message: '支付记录不存在或已处理' });
    }

    const order = payment.order;
    
    await payment.updateStatus('success', `MOCK_${Date.now()}`);
    
    await order.updateStatus('paid', { paymentMethod: payment.paymentMethod });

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

    await transaction.commit();

    if (order.user) {
      try {
        await emailService.sendOrderPaidNotification(order.user, order);
      } catch (emailError) {
        console.error('发送支付成功邮件失败:', emailError);
      }
    }

    res.json({
      message: '支付成功',
      payment: {
        id: payment.id,
        paymentNo: payment.paymentNo,
        status: payment.status,
        paidAt: payment.paidAt,
        transactionId: payment.transactionId
      },
      order: {
        id: order.id,
        orderNo: order.orderNo,
        status: order.status
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error('支付错误:', error);
    res.status(500).json({ message: '支付失败', error: error.message });
  }
});

router.post('/mock-callback', async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { paymentNo, status = 'success' } = req.body;

    const payment = await Payment.findOne({
      where: { paymentNo, status: 'pending' },
      include: [
        {
          model: Order,
          as: 'order',
          include: [
            {
              model: User,
              as: 'user'
            }
          ]
        }
      ],
      transaction
    });

    if (!payment) {
      await transaction.rollback();
      return res.status(404).json({ message: '支付记录不存在或已处理' });
    }

    const order = payment.order;

    if (status === 'success') {
      await payment.updateStatus('success', `MOCK_${Date.now()}`);
      await order.updateStatus('paid', { paymentMethod: payment.paymentMethod });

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
    } else {
      await payment.updateStatus('failed');
    }

    await transaction.commit();

    if (status === 'success' && order.user) {
      try {
        await emailService.sendOrderPaidNotification(order.user, order);
      } catch (emailError) {
        console.error('发送支付成功邮件失败:', emailError);
      }
    }

    res.json({
      message: '回调处理成功',
      paymentNo,
      status
    });
  } catch (error) {
    await transaction.rollback();
    console.error('支付回调错误:', error);
    res.status(500).json({ message: '回调处理失败', error: error.message });
  }
});

router.get('/status/:paymentNo', authenticateToken, requireMember, async (req, res) => {
  try {
    const userId = req.user.id;
    const { paymentNo } = req.params;

    const payment = await Payment.findOne({
      where: { paymentNo, userId },
      include: [
        {
          model: Order,
          as: 'order'
        }
      ]
    });

    if (!payment) {
      return res.status(404).json({ message: '支付记录不存在' });
    }

    res.json({
      payment: {
        id: payment.id,
        paymentNo: payment.paymentNo,
        amount: payment.amount,
        status: payment.status,
        paidAt: payment.paidAt,
        transactionId: payment.transactionId
      },
      order: payment.order ? {
        id: payment.order.id,
        orderNo: payment.order.orderNo,
        status: payment.order.status
      } : null
    });
  } catch (error) {
    console.error('获取支付状态错误:', error);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

module.exports = router;

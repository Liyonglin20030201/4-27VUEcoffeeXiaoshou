const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireAdmin, requireMember } = require('../middleware/auth');
const Coupon = require('../models/Coupon');
const UserCoupon = require('../models/UserCoupon');
const sequelize = require('../config/database');

// ========== 管理员优惠券管理 ==========

// 获取优惠券列表（后台）
router.get('/admin/list', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('type')
    .optional()
    .isIn(['fixed', 'discount', 'percent']).withMessage('类型无效'),
  query('isActive')
    .optional()
    .isInt().withMessage('状态必须是数字')
], async (req, res) => {
  try {
    const { page = 1, limit = 10, type, isActive } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const where = {};
    if (type) where.type = type;
    if (isActive !== undefined) where.isActive = parseInt(isActive);
    
    const { count, rows } = await Coupon.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });
    
    res.json({
      coupons: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取优惠券列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取优惠券详情（后台）
router.get('/admin/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('优惠券ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findByPk(id);
    
    if (!coupon) {
      return res.status(404).json({ message: '优惠券不存在' });
    }
    
    const usedCount = await UserCoupon.count({ where: { couponId: id, status: 'used' } });
    const receivedCount = await UserCoupon.count({ where: { couponId: id } });
    
    res.json({
      coupon: {
        ...coupon.toJSON(),
        usedCount,
        receivedCount
      }
    });
  } catch (error) {
    console.error('获取优惠券详情错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 创建优惠券（后台）
router.post('/admin', authenticateToken, requireAdmin, [
  body('name')
    .notEmpty().withMessage('优惠券名称不能为空')
    .isLength({ max: 100 }).withMessage('优惠券名称最多100个字符'),
  body('type')
    .notEmpty().withMessage('优惠券类型不能为空')
    .isIn(['fixed', 'discount', 'percent']).withMessage('优惠券类型无效'),
  body('value')
    .notEmpty().withMessage('面值不能为空')
    .isFloat({ min: 0 }).withMessage('面值必须是非负数'),
  body('minAmount')
    .optional()
    .isFloat({ min: 0 }).withMessage('最低消费必须是非负数'),
  body('quantity')
    .optional()
    .isInt({ min: -1 }).withMessage('发放数量无效'),
  body('perUserLimit')
    .optional()
    .isInt({ min: 1 }).withMessage('每人限领数量无效'),
  body('startTime')
    .optional()
    .isISO8601().withMessage('开始时间格式无效'),
  body('endTime')
    .optional()
    .isISO8601().withMessage('结束时间格式无效')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const {
      name,
      type,
      value,
      minAmount = 0,
      maxDiscount = null,
      quantity = -1,
      perUserLimit = 1,
      startTime,
      endTime,
      isActive = true,
      applicableProducts = null,
      applicableCategories = null,
      description = ''
    } = req.body;
    
    let code = req.body.code;
    if (!code) {
      code = Coupon.generateCode();
    }
    
    const existing = await Coupon.findOne({ where: { code }, transaction });
    if (existing) {
      await transaction.rollback();
      return res.status(400).json({ message: '优惠券码已存在' });
    }
    
    const coupon = await Coupon.create({
      name,
      code,
      type,
      value,
      minAmount,
      maxDiscount,
      quantity,
      perUserLimit,
      startTime: startTime || new Date(),
      endTime,
      isActive,
      applicableProducts: applicableProducts ? JSON.stringify(applicableProducts) : null,
      applicableCategories: applicableCategories ? JSON.stringify(applicableCategories) : null,
      description
    }, { transaction });
    
    await transaction.commit();
    
    res.status(201).json({
      message: '优惠券创建成功',
      coupon
    });
  } catch (error) {
    await transaction.rollback();
    console.error('创建优惠券错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 更新优惠券（后台）
router.put('/admin/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('优惠券ID必须是正整数'),
  body('name')
    .optional()
    .isLength({ max: 100 }).withMessage('优惠券名称最多100个字符'),
  body('type')
    .optional()
    .isIn(['fixed', 'discount', 'percent']).withMessage('优惠券类型无效'),
  body('value')
    .optional()
    .isFloat({ min: 0 }).withMessage('面值必须是非负数')
], async (req, res) => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findByPk(id);
    
    if (!coupon) {
      return res.status(404).json({ message: '优惠券不存在' });
    }
    
    const updateData = {};
    const fields = ['name', 'type', 'value', 'minAmount', 'maxDiscount', 
                    'quantity', 'perUserLimit', 'startTime', 'endTime', 
                    'isActive', 'description'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    if (req.body.applicableProducts !== undefined) {
      updateData.applicableProducts = req.body.applicableProducts ? JSON.stringify(req.body.applicableProducts) : null;
    }
    if (req.body.applicableCategories !== undefined) {
      updateData.applicableCategories = req.body.applicableCategories ? JSON.stringify(req.body.applicableCategories) : null;
    }
    
    await coupon.update(updateData);
    
    res.json({
      message: '优惠券更新成功',
      coupon
    });
  } catch (error) {
    console.error('更新优惠券错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 删除优惠券（后台）
router.delete('/admin/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('优惠券ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findByPk(id);
    
    if (!coupon) {
      return res.status(404).json({ message: '优惠券不存在' });
    }
    
    const usedCount = await UserCoupon.count({ where: { couponId: id, status: 'used' } });
    if (usedCount > 0) {
      return res.status(400).json({ message: '已有用户使用该优惠券，无法删除' });
    }
    
    await UserCoupon.destroy({ where: { couponId: id } });
    await coupon.destroy();
    
    res.json({ message: '优惠券删除成功' });
  } catch (error) {
    console.error('删除优惠券错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 启用/禁用优惠券（后台）
router.put('/admin/:id/status', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('优惠券ID必须是正整数'),
  body('isActive')
    .notEmpty().withMessage('状态不能为空')
    .isInt().withMessage('状态必须是数字')
], async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    const coupon = await Coupon.findByPk(id);
    
    if (!coupon) {
      return res.status(404).json({ message: '优惠券不存在' });
    }
    
    await coupon.update({ isActive: parseInt(isActive) });
    
    res.json({
      message: isActive ? '优惠券已启用' : '优惠券已禁用',
      coupon
    });
  } catch (error) {
    console.error('更新优惠券状态错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ========== 用户优惠券接口 ==========

// 获取我的优惠券
router.get('/my', authenticateToken, requireMember, [
  query('status')
    .optional()
    .isIn(['unused', 'used', 'expired']).withMessage('状态无效')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    
    let userCoupons;
    
    if (status) {
      userCoupons = await UserCoupon.getUserCoupons(userId, status);
    } else {
      userCoupons = await UserCoupon.getUserCoupons(userId);
    }
    
    const coupons = userCoupons.map(uc => ({
      ...uc.toJSON(),
      isExpired: uc.isExpired()
    }));
    
    res.json({ coupons });
  } catch (error) {
    console.error('获取我的优惠券错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取可用优惠券（用于下单）
router.get('/available', authenticateToken, requireMember, [
  query('orderAmount')
    .optional()
    .isFloat({ min: 0 }).withMessage('订单金额必须是非负数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const orderAmount = req.query.orderAmount ? parseFloat(req.query.orderAmount) : null;
    
    const availableCoupons = await Coupon.getAvailableForUser(userId, orderAmount);
    
    res.json({ coupons: availableCoupons });
  } catch (error) {
    console.error('获取可用优惠券错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 领取优惠券
router.post('/claim/:id', authenticateToken, requireMember, [
  param('id')
    .isInt({ min: 1 }).withMessage('优惠券ID必须是正整数')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    const coupon = await Coupon.findByPk(id);
    if (!coupon) {
      return res.status(404).json({ message: '优惠券不存在' });
    }
    
    const isAvailable = await Coupon.isAvailable(coupon, userId);
    if (!isAvailable) {
      return res.status(400).json({ message: '优惠券不可领取' });
    }
    
    const userCoupon = await Coupon.issueToUser(id, userId);
    
    res.json({
      message: '领取成功',
      userCoupon
    });
  } catch (error) {
    console.error('领取优惠券错误:', error);
    res.status(500).json({ message: error.message || '服务器内部错误' });
  }
});

// 通过优惠券码领取
router.post('/claim-by-code', authenticateToken, requireMember, [
  body('code')
    .notEmpty().withMessage('优惠券码不能为空')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { code } = req.body;
    
    const coupon = await Coupon.findOne({ where: { code } });
    if (!coupon) {
      return res.status(404).json({ message: '优惠券不存在' });
    }
    
    const isAvailable = await Coupon.isAvailable(coupon, userId);
    if (!isAvailable) {
      return res.status(400).json({ message: '优惠券不可领取' });
    }
    
    const userCoupon = await Coupon.issueToUser(coupon.id, userId);
    
    res.json({
      message: '领取成功',
      userCoupon
    });
  } catch (error) {
    console.error('通过码领取优惠券错误:', error);
    res.status(500).json({ message: error.message || '服务器内部错误' });
  }
});

// 计算优惠金额
router.post('/calculate', authenticateToken, requireMember, [
  body('userCouponId')
    .optional()
    .isInt({ min: 1 }).withMessage('用户优惠券ID必须是正整数'),
  body('orderAmount')
    .notEmpty().withMessage('订单金额不能为空')
    .isFloat({ min: 0 }).withMessage('订单金额必须是非负数')
], async (req, res) => {
  try {
    const { userCouponId, orderAmount } = req.body;
    
    if (!userCouponId) {
      return res.json({
        discountAmount: 0,
        message: '未选择优惠券'
      });
    }
    
    const userCoupon = await UserCoupon.findByPk(userCouponId, {
      include: [{ model: Coupon, as: 'coupon' }]
    });
    
    if (!userCoupon) {
      return res.status(404).json({ message: '优惠券不存在' });
    }
    
    if (userCoupon.status !== 'unused') {
      return res.status(400).json({ message: '优惠券已使用或已过期' });
    }
    
    const discountAmount = Coupon.calculateDiscount(userCoupon.coupon, orderAmount);
    
    if (discountAmount <= 0) {
      return res.status(400).json({ message: '订单金额不满足优惠券使用条件' });
    }
    
    res.json({
      discountAmount,
      coupon: userCoupon.coupon,
      message: `可优惠 ${discountAmount} 元`
    });
  } catch (error) {
    console.error('计算优惠金额错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

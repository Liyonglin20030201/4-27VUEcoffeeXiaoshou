const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireAdmin, requireMember } = require('../middleware/auth');
const PointsService = require('../services/PointsService');
const PointsRule = require('../models/PointsRule');
const PointsLog = require('../models/PointsLog');
const UserPoints = require('../models/UserPoints');
const sequelize = require('../config/database');

// ========== 用户积分接口 ==========

// 获取我的积分信息
router.get('/my', authenticateToken, requireMember, async (req, res) => {
  try {
    const userId = req.user.id;
    const pointsInfo = await PointsService.getUserPointsInfo(userId);
    
    res.json({ pointsInfo });
  } catch (error) {
    console.error('获取积分信息错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取我的积分日志
router.get('/my-logs', authenticateToken, requireMember, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('type')
    .optional()
    .isIn(['earn', 'spend', 'refund', 'adjust']).withMessage('类型无效')
], async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, type } = req.query;
    
    const result = await PointsLog.getUserLogs(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      type
    });
    
    res.json({
      logs: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.count,
        totalPages: Math.ceil(result.count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取积分日志错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 计算积分抵扣金额
router.post('/calculate-discount', authenticateToken, requireMember, [
  body('points')
    .notEmpty().withMessage('积分数量不能为空')
    .isInt({ min: 0 }).withMessage('积分数量必须是非负整数')
], async (req, res) => {
  try {
    const { points } = req.body;
    const userId = req.user.id;
    
    const userPoints = await UserPoints.getOrCreate(userId);
    
    if (userPoints.availablePoints < points) {
      return res.status(400).json({ message: '积分不足' });
    }
    
    const discountAmount = PointsService.calculateDiscount(points);
    
    res.json({
      points,
      discountAmount,
      remainingPoints: userPoints.availablePoints - points,
      message: `${points} 积分可抵扣 ${discountAmount} 元`
    });
  } catch (error) {
    console.error('计算积分抵扣错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ========== 管理员积分规则管理 ==========

// 获取积分规则列表
router.get('/rules', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间')
], async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await PointsRule.findAndCountAll({
      order: [['created_at', 'ASC']],
      limit: parseInt(limit),
      offset
    });
    
    res.json({
      rules: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取积分规则错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取积分规则详情
router.get('/rules/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('规则ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;
    const rule = await PointsRule.findByPk(id);
    
    if (!rule) {
      return res.status(404).json({ message: '规则不存在' });
    }
    
    res.json({ rule });
  } catch (error) {
    console.error('获取积分规则错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 更新积分规则
router.put('/rules/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('规则ID必须是正整数'),
  body('points')
    .optional()
    .isInt().withMessage('积分必须是整数'),
  body('minAmount')
    .optional()
    .isFloat({ min: 0 }).withMessage('最低金额必须是非负数'),
  body('maxPoints')
    .optional()
    .isInt({ min: 0 }).withMessage('最大积分必须是非负整数'),
  body('isActive')
    .optional()
    .isInt().withMessage('状态必须是数字')
], async (req, res) => {
  try {
    const { id } = req.params;
    const rule = await PointsRule.findByPk(id);
    
    if (!rule) {
      return res.status(404).json({ message: '规则不存在' });
    }
    
    const updateData = {};
    const fields = ['points', 'minAmount', 'maxPoints', 'isActive', 'description', 'name'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    await rule.update(updateData);
    
    res.json({
      message: '规则更新成功',
      rule
    });
  } catch (error) {
    console.error('更新积分规则错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 启用/禁用积分规则
router.put('/rules/:id/status', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('规则ID必须是正整数'),
  body('isActive')
    .notEmpty().withMessage('状态不能为空')
    .isInt().withMessage('状态必须是数字')
], async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    const rule = await PointsRule.findByPk(id);
    
    if (!rule) {
      return res.status(404).json({ message: '规则不存在' });
    }
    
    await rule.update({ isActive: parseInt(isActive) });
    
    res.json({
      message: isActive ? '规则已启用' : '规则已禁用',
      rule
    });
  } catch (error) {
    console.error('更新规则状态错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ========== 管理员积分管理 ==========

// 获取用户积分列表
router.get('/user-points', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间')
], async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await UserPoints.findAndCountAll({
      include: [{ association: 'user', attributes: ['id', 'username', 'email'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });
    
    res.json({
      userPoints: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取用户积分列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 调整用户积分
router.post('/adjust', authenticateToken, requireAdmin, [
  body('userId')
    .notEmpty().withMessage('用户ID不能为空')
    .isInt({ min: 1 }).withMessage('用户ID必须是正整数'),
  body('points')
    .notEmpty().withMessage('积分数量不能为空')
    .isInt().withMessage('积分必须是整数'),
  body('description')
    .optional()
    .isLength({ max: 255 }).withMessage('描述最多255个字符')
], async (req, res) => {
  try {
    const { userId, points, description } = req.body;
    const adminId = req.user.id;
    
    const result = await PointsService.adjustPoints(
      userId,
      points,
      adminId,
      description
    );
    
    res.json({
      message: '积分调整成功',
      ...result
    });
  } catch (error) {
    console.error('调整积分错误:', error);
    res.status(500).json({ message: error.message || '服务器内部错误' });
  }
});

// 获取所有积分日志（管理员）
router.get('/logs', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('type')
    .optional()
    .isIn(['earn', 'spend', 'refund', 'adjust']).withMessage('类型无效'),
  query('userId')
    .optional()
    .isInt({ min: 1 }).withMessage('用户ID必须是正整数')
], async (req, res) => {
  try {
    const { page = 1, limit = 10, type, userId } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const where = {};
    if (type) where.type = type;
    if (userId) where.userId = userId;
    
    const { count, rows } = await PointsLog.findAndCountAll({
      where,
      include: [{ association: 'user', attributes: ['id', 'username', 'email'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });
    
    res.json({
      logs: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取积分日志错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

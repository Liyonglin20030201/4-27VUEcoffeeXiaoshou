const express = require('express');
const router = express.Router();
const { param, query } = require('express-validator');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const AdminLog = require('../models/AdminLog');

// 获取操作日志列表
router.get('/', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('userId')
    .optional()
    .isInt({ min: 1 }).withMessage('用户ID必须是正整数'),
  query('module')
    .optional()
    .isString().withMessage('模块必须是字符串'),
  query('action')
    .optional()
    .isString().withMessage('操作类型必须是字符串'),
  query('targetType')
    .optional()
    .isString().withMessage('目标类型必须是字符串'),
  query('startDate')
    .optional()
    .isISO8601().withMessage('开始时间格式无效'),
  query('endDate')
    .optional()
    .isISO8601().withMessage('结束时间格式无效'),
  query('status')
    .optional()
    .isInt().withMessage('状态必须是数字')
], async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      userId,
      module,
      action,
      targetType,
      startDate,
      endDate,
      status
    } = req.query;
    
    const options = {
      page: parseInt(page),
      limit: parseInt(limit)
    };
    
    if (userId) options.userId = parseInt(userId);
    if (module) options.module = module;
    if (action) options.action = action;
    if (targetType) options.targetType = targetType;
    if (startDate) options.startDate = startDate;
    if (endDate) options.endDate = endDate;
    if (status !== undefined) options.status = parseInt(status);
    
    const result = await AdminLog.queryLogs(options);
    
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
    console.error('获取操作日志错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取操作日志详情
router.get('/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('日志ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;
    const log = await AdminLog.findByPk(id);
    
    if (!log) {
      return res.status(404).json({ message: '日志不存在' });
    }
    
    res.json({ log });
  } catch (error) {
    console.error('获取日志详情错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取统计信息
router.get('/stats/summary', authenticateToken, requireAdmin, [
  query('startDate')
    .optional()
    .isISO8601().withMessage('开始时间格式无效'),
  query('endDate')
    .optional()
    .isISO8601().withMessage('结束时间格式无效')
], async (req, res) => {
  try {
    const { Op } = require('sequelize');
    const { startDate, endDate } = req.query;
    
    const where = {};
    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at[Op.gte] = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.created_at[Op.lte] = end;
      }
    }
    
    const totalCount = await AdminLog.count({ where });
    const successCount = await AdminLog.count({ where: { ...where, status: 1 } });
    const failCount = totalCount - successCount;
    
    const moduleStats = await AdminLog.findAll({
      where,
      attributes: ['module', [AdminLog.sequelize.fn('COUNT', AdminLog.sequelize.col('id')), 'count']],
      group: ['module'],
      order: [[AdminLog.sequelize.col('count'), 'DESC']]
    });
    
    const actionStats = await AdminLog.findAll({
      where,
      attributes: ['action', [AdminLog.sequelize.fn('COUNT', AdminLog.sequelize.col('id')), 'count']],
      group: ['action'],
      order: [[AdminLog.sequelize.col('count'), 'DESC']]
    });
    
    res.json({
      summary: {
        totalCount,
        successCount,
        failCount,
        successRate: totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 0
      },
      moduleStats,
      actionStats
    });
  } catch (error) {
    console.error('获取日志统计错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

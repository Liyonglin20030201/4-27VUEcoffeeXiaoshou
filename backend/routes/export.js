const express = require('express');
const router = express.Router();
const { query } = require('express-validator');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const ExcelJS = require('exceljs');
const Product = require('../models/Product');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const User = require('../models/User');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');

// 生成Excel文件并返回
const generateExcel = async (workbookConfig, res, filename) => {
  const workbook = new ExcelJS.Workbook();
  
  for (const sheetConfig of workbookConfig.sheets) {
    const worksheet = workbook.addWorksheet(sheetConfig.name);
    
    if (sheetConfig.columns) {
      worksheet.columns = sheetConfig.columns;
    }
    
    if (sheetConfig.headerStyle) {
      worksheet.getRow(1).font = { bold: true, size: 12 };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };
      worksheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    }
    
    if (sheetConfig.data && sheetConfig.data.length > 0) {
      if (sheetConfig.columns) {
        worksheet.addRows(sheetConfig.data);
      } else {
        const headers = Object.keys(sheetConfig.data[0]);
        worksheet.addRow(headers);
        worksheet.getRow(1).font = { bold: true, size: 12 };
        for (const row of sheetConfig.data) {
          worksheet.addRow(Object.values(row));
        }
      }
      
      worksheet.columns.forEach(column => {
        let maxLength = 0;
        column.eachCell({ includeEmpty: true }, cell => {
          const columnLength = cell.value ? cell.value.toString().length : 10;
          if (columnLength > maxLength) {
            maxLength = columnLength;
          }
        });
        column.width = Math.min(maxLength + 2, 50);
      });
    }
  }
  
  const buffer = await workbook.xlsx.writeBuffer();
  
  const timestamp = new Date().toISOString().slice(0, 10);
  const finalFilename = filename.replace('{timestamp}', timestamp);
  
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=${encodeURIComponent(finalFilename)}`);
  res.setHeader('Content-Length', buffer.length);
  
  res.send(buffer);
};

// ========== 商品导出 ==========

// 导出商品列表
router.get('/products', authenticateToken, requireAdmin, [
  query('categoryId')
    .optional()
    .isInt({ min: 1 }).withMessage('分类ID必须是正整数'),
  query('status')
    .optional()
    .isInt().withMessage('状态必须是数字'),
  query('keyword')
    .optional()
    .isString().withMessage('关键词必须是字符串')
], async (req, res) => {
  try {
    const { categoryId, status, keyword } = req.query;
    const { Op } = require('sequelize');
    
    const where = {};
    
    if (categoryId) where.categoryId = parseInt(categoryId);
    if (status !== undefined) where.status = parseInt(status);
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    const products = await Product.findAll({
      where,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] }
      ],
      order: [['created_at', 'DESC']]
    });
    
    const exportData = products.map((p, index) => ({
      序号: index + 1,
      商品ID: p.id,
      商品名称: p.name,
      分类: p.category?.name || '-',
      售价: parseFloat(p.price),
      原价: p.originalPrice ? parseFloat(p.originalPrice) : '-',
      库存: p.stock,
      销量: p.sales,
      状态: p.status === 1 ? '上架' : '下架',
      是否推荐: p.isFeatured === 1 ? '是' : '否',
      创建时间: p.createdAt ? new Date(p.createdAt).toLocaleString('zh-CN') : '-'
    }));
    
    const workbookConfig = {
      sheets: [{
        name: '商品列表',
        headerStyle: true,
        data: exportData
      }]
    };
    
    await generateExcel(workbookConfig, res, '商品列表_{timestamp}.xlsx');
  } catch (error) {
    console.error('导出商品列表错误:', error);
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// ========== 订单导出 ==========

// 导出订单列表
router.get('/orders', authenticateToken, requireAdmin, [
  query('status')
    .optional()
    .isIn(['pending', 'paid', 'shipped', 'completed', 'cancelled']).withMessage('状态无效'),
  query('startDate')
    .optional()
    .isISO8601().withMessage('开始时间格式无效'),
  query('endDate')
    .optional()
    .isISO8601().withMessage('结束时间格式无效')
], async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    const { Op } = require('sequelize');
    
    const where = {};
    
    if (status) where.status = status;
    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at[Op.gte] = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.created_at[Op.lte] = end;
      }
    }
    
    const orders = await Order.findAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'email', 'phone'] }
      ],
      order: [['created_at', 'DESC']]
    });
    
    const statusMap = {
      pending: '待支付',
      paid: '已支付',
      shipped: '已发货',
      completed: '已完成',
      cancelled: '已取消'
    };
    
    const exportData = orders.map((o, index) => ({
      序号: index + 1,
      订单ID: o.id,
      订单号: o.orderNo,
      用户名: o.user?.username || '-',
      联系电话: o.contactPhone,
      收货人: o.contactName,
      收货地址: o.shippingAddress,
      订单金额: parseFloat(o.totalAmount),
      优惠金额: o.couponDiscount ? parseFloat(o.couponDiscount) : 0,
      积分抵扣: o.pointsDiscount ? parseFloat(o.pointsDiscount) : 0,
      实付金额: o.payableAmount ? parseFloat(o.payableAmount) : parseFloat(o.totalAmount),
      支付方式: o.paymentMethod || '-',
      订单状态: statusMap[o.status] || o.status,
      创建时间: o.createdAt ? new Date(o.createdAt).toLocaleString('zh-CN') : '-',
      支付时间: o.paymentTime ? new Date(o.paymentTime).toLocaleString('zh-CN') : '-',
      发货时间: o.shippingTime ? new Date(o.shippingTime).toLocaleString('zh-CN') : '-',
      完成时间: o.completedTime ? new Date(o.completedTime).toLocaleString('zh-CN') : '-'
    }));
    
    const workbookConfig = {
      sheets: [{
        name: '订单列表',
        headerStyle: true,
        data: exportData
      }]
    };
    
    await generateExcel(workbookConfig, res, '订单列表_{timestamp}.xlsx');
  } catch (error) {
    console.error('导出订单列表错误:', error);
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// 导出订单详情（含商品明细）
router.get('/orders/detail/:orderId', authenticateToken, requireAdmin, [
  query('orderId')
    .optional()
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数')
], async (req, res) => {
  try {
    const { orderId } = req.params;
    
    const order = await Order.findByPk(orderId, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'email', 'phone'] }
      ]
    });
    
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    
    const orderItems = await OrderItem.findAll({
      where: { orderId },
      include: [
        { model: Product, as: 'product', attributes: ['id', 'name', 'image'] }
      ]
    });
    
    const statusMap = {
      pending: '待支付',
      paid: '已支付',
      shipped: '已发货',
      completed: '已完成',
      cancelled: '已取消'
    };
    
    const orderInfoData = [
      { 项目: '订单号', 值: order.orderNo },
      { 项目: '订单状态', 值: statusMap[order.status] || order.status },
      { 项目: '用户名', 值: order.user?.username || '-' },
      { 项目: '联系电话', 值: order.contactPhone },
      { 项目: '收货人', 值: order.contactName },
      { 项目: '收货地址', 值: order.shippingAddress },
      { 项目: '订单金额', 值: `¥${parseFloat(order.totalAmount)}` },
      { 项目: '优惠金额', 值: `¥${order.couponDiscount ? parseFloat(order.couponDiscount) : 0}` },
      { 项目: '积分抵扣', 值: `¥${order.pointsDiscount ? parseFloat(order.pointsDiscount) : 0}` },
      { 项目: '实付金额', 值: `¥${order.payableAmount ? parseFloat(order.payableAmount) : parseFloat(order.totalAmount)}` },
      { 项目: '支付方式', 值: order.paymentMethod || '-' },
      { 项目: '创建时间', 值: order.createdAt ? new Date(order.createdAt).toLocaleString('zh-CN') : '-' },
      { 项目: '支付时间', 值: order.paymentTime ? new Date(order.paymentTime).toLocaleString('zh-CN') : '-' },
      { 项目: '发货时间', 值: order.shippingTime ? new Date(order.shippingTime).toLocaleString('zh-CN') : '-' }
    ];
    
    const itemsData = orderItems.map((item, index) => ({
      序号: index + 1,
      商品名称: item.product?.name || '-',
      商品规格: item.grindOption || item.roastOption || '-',
      单价: parseFloat(item.price),
      数量: item.quantity,
      小计: parseFloat(item.price) * item.quantity
    }));
    
    const workbook = new ExcelJS.Workbook();
    
    const infoSheet = workbook.addWorksheet('订单信息');
    infoSheet.columns = [
      { header: '项目', key: '项目', width: 20 },
      { header: '值', key: '值', width: 50 }
    ];
    infoSheet.addRows(orderInfoData);
    infoSheet.getRow(1).font = { bold: true, size: 12 };
    infoSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    infoSheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    
    const itemsSheet = workbook.addWorksheet('商品明细');
    itemsSheet.columns = [
      { header: '序号', key: '序号', width: 10 },
      { header: '商品名称', key: '商品名称', width: 40 },
      { header: '商品规格', key: '商品规格', width: 20 },
      { header: '单价', key: '单价', width: 15 },
      { header: '数量', key: '数量', width: 10 },
      { header: '小计', key: '小计', width: 15 }
    ];
    itemsSheet.addRows(itemsData);
    itemsSheet.getRow(1).font = { bold: true, size: 12 };
    itemsSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    itemsSheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    
    const buffer = await workbook.xlsx.writeBuffer();
    const timestamp = new Date().toISOString().slice(0, 10);
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=订单详情_${order.orderNo}_${timestamp}.xlsx`);
    res.setHeader('Content-Length', buffer.length);
    
    res.send(buffer);
  } catch (error) {
    console.error('导出订单详情错误:', error);
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// ========== 优惠券导出 ==========

// 导出优惠券列表
router.get('/coupons', authenticateToken, requireAdmin, [
  query('type')
    .optional()
    .isIn(['fixed', 'discount', 'percent']).withMessage('类型无效'),
  query('isActive')
    .optional()
    .isInt().withMessage('状态必须是数字')
], async (req, res) => {
  try {
    const { type, isActive } = req.query;
    
    const where = {};
    if (type) where.type = type;
    if (isActive !== undefined) where.isActive = parseInt(isActive);
    
    const coupons = await Coupon.findAll({
      where,
      order: [['created_at', 'DESC']]
    });
    
    const typeMap = {
      fixed: '满减券',
      discount: '折扣券',
      percent: '百分比折扣券'
    };
    
    const exportData = coupons.map((c, index) => ({
      序号: index + 1,
      优惠券ID: c.id,
      优惠券名称: c.name,
      优惠券码: c.code,
      类型: typeMap[c.type] || c.type,
      面值折扣值: parseFloat(c.value),
      最低消费: parseFloat(c.minAmount),
      最大优惠: c.maxDiscount ? parseFloat(c.maxDiscount) : '无限制',
      发放数量: c.quantity === -1 ? '不限' : c.quantity,
      已使用数量: c.usedQuantity,
      每人限领: c.perUserLimit,
      状态: c.isActive === 1 ? '启用' : '禁用',
      开始时间: c.startTime ? new Date(c.startTime).toLocaleString('zh-CN') : '-',
      结束时间: c.endTime ? new Date(c.endTime).toLocaleString('zh-CN') : '长期有效',
      描述: c.description || '-'
    }));
    
    const workbookConfig = {
      sheets: [{
        name: '优惠券列表',
        headerStyle: true,
        data: exportData
      }]
    };
    
    await generateExcel(workbookConfig, res, '优惠券列表_{timestamp}.xlsx');
  } catch (error) {
    console.error('导出优惠券列表错误:', error);
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

module.exports = router;

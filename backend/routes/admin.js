const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { logProducts, logOrders, logCategories, logUsers } = require('../middleware/logMiddleware');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const User = require('../models/User');
const InventoryLog = require('../models/InventoryLog');
const sequelize = require('../config/database');
const emailService = require('../services/emailService');

// ============ 商品管理 ============

// 获取商品列表（后台）
router.get('/products', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('keyword')
    .optional()
    .isLength({ min: 1 }).withMessage('搜索关键词不能为空'),
  query('status')
    .optional()
    .isInt().withMessage('状态必须是数字')
], async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 构建查询条件
    const whereClause = {};
    if (keyword) {
      whereClause[require('sequelize').Op.or] = [
        { name: { [require('sequelize').Op.like]: `%${keyword}%` } },
        { description: { [require('sequelize').Op.like]: `%${keyword}%` } }
      ];
    }
    if (status !== undefined) {
      whereClause.status = parseInt(status);
    }

    // 查询商品总数
    const total = await Product.count({ where: whereClause });

    // 查询商品列表
    const products = await Product.findAll({
      where: whereClause,
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取后台商品列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 创建商品
router.post('/products', authenticateToken, requireAdmin, logProducts('create'), [
  body('name')
    .notEmpty().withMessage('商品名称不能为空'),
  body('price')
    .notEmpty().withMessage('价格不能为空')
    .isFloat({ min: 0 }).withMessage('价格必须是非负数'),
  body('categoryId')
    .notEmpty().withMessage('分类ID不能为空')
    .isInt({ min: 1 }).withMessage('分类ID必须是正整数'),
  body('stock')
    .optional()
    .isInt({ min: 0 }).withMessage('库存必须是非负整数')
], async (req, res) => {
  try {
    const { name, description, price, originalPrice, categoryId, image, images, stock = 0, status = 1, isFeatured = 0 } = req.body;

    // 检查分类是否存在
    const category = await Category.findByPk(categoryId);
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }

    // 创建商品
    const product = await Product.create({
      name,
      description,
      price,
      originalPrice,
      categoryId,
      image,
      images,
      stock,
      status,
      isFeatured
    });

    res.status(201).json({
      message: '商品创建成功',
      product
    });
  } catch (error) {
    console.error('创建商品错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 更新商品
router.put('/products/:id', authenticateToken, requireAdmin, logProducts('update'), [
  param('id')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数'),
  body('name')
    .optional()
    .notEmpty().withMessage('商品名称不能为空'),
  body('price')
    .optional()
    .isFloat({ min: 0 }).withMessage('价格必须是非负数')
], async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, originalPrice, categoryId, image, images, stock, status, isFeatured } = req.body;

    // 查找商品
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    // 如果更新了分类，检查分类是否存在
    if (categoryId) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return res.status(404).json({ message: '分类不存在' });
      }
    }

    // 更新商品
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = price;
    if (originalPrice !== undefined) updateData.originalPrice = originalPrice;
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (image !== undefined) updateData.image = image;
    if (images !== undefined) updateData.images = images;
    if (stock !== undefined) updateData.stock = stock;
    if (status !== undefined) updateData.status = status;
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured;

    await product.update(updateData);

    res.json({
      message: '商品更新成功',
      product
    });
  } catch (error) {
    console.error('更新商品错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 删除商品
router.delete('/products/:id', authenticateToken, requireAdmin, logProducts('delete'), [
  param('id')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;

    // 查找商品
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    // 软删除，这里直接物理删除
    await product.destroy();

    res.json({
      message: '商品删除成功'
    });
  } catch (error) {
    console.error('删除商品错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ============ 订单管理 ============

// 获取订单列表（后台）
router.get('/orders', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('status')
    .optional()
    .isIn(['pending', 'paid', 'shipped', 'completed', 'cancelled']).withMessage('订单状态无效'),
  query('orderNo')
    .optional()
    .isLength({ min: 1 }).withMessage('订单号不能为空')
], async (req, res) => {
  try {
    const { page = 1, limit = 10, status, orderNo } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 构建查询条件
    const whereClause = {};
    if (status) {
      whereClause.status = status;
    }
    if (orderNo) {
      whereClause.orderNo = { [require('sequelize').Op.like]: `%${orderNo}%` };
    }

    // 查询订单总数
    const total = await Order.count({ where: whereClause });

    // 查询订单列表
    const orders = await Order.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email']
        },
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
    console.error('获取后台订单列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取订单详情（后台）
router.get('/orders/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email']
        },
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
    console.error('获取后台订单详情错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 更新订单状态（后台）
router.put('/orders/:id/status', authenticateToken, requireAdmin, logOrders('update_status'), [
  param('id')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数'),
  body('status')
    .notEmpty().withMessage('订单状态不能为空')
    .isIn(['pending', 'paid', 'shipped', 'completed', 'cancelled']).withMessage('订单状态无效')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { id } = req.params;
    const { status } = req.body;

    const order = await Order.findByPk(id, { transaction });

    if (!order) {
      await transaction.rollback();
      return res.status(404).json({ message: '订单不存在' });
    }

    // 如果是取消订单，需要恢复库存
    if (status === 'cancelled' && order.status !== 'cancelled') {
      await order.cancelWithStockRestore('后台取消');
    } else {
      await order.updateStatus(status);
    }

    await transaction.commit();

    res.json({
      message: '订单状态更新成功',
      order
    });
  } catch (error) {
    await transaction.rollback();
    console.error('更新订单状态错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 发货
router.put('/orders/:id/ship', authenticateToken, requireAdmin, logOrders('ship'), [
  param('id')
    .isInt({ min: 1 }).withMessage('订单ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user'
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    if (order.status !== 'paid') {
      return res.status(400).json({ message: '只有已支付订单可以发货' });
    }

    await order.updateStatus('shipped');

    if (order.user && order.user.email) {
      try {
        await emailService.sendOrderShippedNotification(order.user, order);
        console.log(`发货邮件已发送: ${order.user.email}`);
      } catch (emailError) {
        console.error('发送发货邮件失败:', emailError);
      }
    }

    res.json({
      message: '发货成功',
      order
    });
  } catch (error) {
    console.error('发货错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ============ 分类管理 ============

// 获取分类列表（后台）
router.get('/categories', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const categories = await Category.findAll({
      order: [['sortOrder', 'ASC'], ['created_at', 'DESC']]
    });

    res.json({ categories });
  } catch (error) {
    console.error('获取后台分类列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 创建分类
router.post('/categories', authenticateToken, requireAdmin, [
  body('name')
    .notEmpty().withMessage('分类名称不能为空')
], async (req, res) => {
  try {
    const { name, description, parentId, sortOrder = 0, status = 1 } = req.body;

    // 检查父分类是否存在
    if (parentId) {
      const parentCategory = await Category.findByPk(parentId);
      if (!parentCategory) {
        return res.status(404).json({ message: '父分类不存在' });
      }
    }

    const category = await Category.create({
      name,
      description,
      parentId,
      sortOrder,
      status
    });

    res.status(201).json({
      message: '分类创建成功',
      category
    });
  } catch (error) {
    console.error('创建分类错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 更新分类
router.put('/categories/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('分类ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, parentId, sortOrder, status } = req.body;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }

    // 检查父分类是否存在
    if (parentId !== undefined && parentId !== null) {
      const parentCategory = await Category.findByPk(parentId);
      if (!parentCategory) {
        return res.status(404).json({ message: '父分类不存在' });
      }
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (parentId !== undefined) updateData.parentId = parentId;
    if (sortOrder !== undefined) updateData.sortOrder = sortOrder;
    if (status !== undefined) updateData.status = status;

    await category.update(updateData);

    res.json({
      message: '分类更新成功',
      category
    });
  } catch (error) {
    console.error('更新分类错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 删除分类
router.delete('/categories/:id', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('分类ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }

    // 检查是否有子分类
    const children = await Category.findAll({ where: { parentId: id } });
    if (children.length > 0) {
      return res.status(400).json({ message: '该分类下有子分类，无法删除' });
    }

    // 检查是否有商品
    const productCount = await Product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      return res.status(400).json({ message: '该分类下有商品，无法删除' });
    }

    await category.destroy();

    res.json({
      message: '分类删除成功'
    });
  } catch (error) {
    console.error('删除分类错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ============ 用户管理 ============

// 获取用户列表（后台）
router.get('/users', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('role')
    .optional()
    .isIn(['guest', 'member', 'admin']).withMessage('用户角色无效')
], async (req, res) => {
  try {
    const { page = 1, limit = 10, role } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 构建查询条件
    const whereClause = {};
    if (role) {
      whereClause.role = role;
    }

    // 查询用户总数
    const total = await User.count({ where: whereClause });

    // 查询用户列表
    const users = await User.findAll({
      where: whereClause,
      attributes: ['id', 'username', 'email', 'role', 'avatar', 'created_at', 'updated_at'],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取后台用户列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 更新用户角色
router.put('/users/:id/role', authenticateToken, requireAdmin, [
  param('id')
    .isInt({ min: 1 }).withMessage('用户ID必须是正整数'),
  body('role')
    .notEmpty().withMessage('用户角色不能为空')
    .isIn(['guest', 'member', 'admin']).withMessage('用户角色无效')
], async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    await user.update({ role });

    res.json({
      message: '用户角色更新成功',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('更新用户角色错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ============ 库存管理 ============

// 获取库存日志
router.get('/inventory-logs', authenticateToken, requireAdmin, [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('productId')
    .optional()
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数')
], async (req, res) => {
  try {
    const { page = 1, limit = 10, productId } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 构建查询条件
    const whereClause = {};
    if (productId) {
      whereClause.productId = parseInt(productId);
    }

    // 查询总数
    const total = await InventoryLog.count({ where: whereClause });

    // 查询列表
    const inventoryLogs = await InventoryLog.findAll({
      where: whereClause,
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      inventoryLogs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取库存日志错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 调整库存
router.post('/inventory-adjust', authenticateToken, requireAdmin, [
  body('productId')
    .notEmpty().withMessage('商品ID不能为空')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数'),
  body('quantity')
    .notEmpty().withMessage('数量不能为空')
    .isInt().withMessage('数量必须是整数'),
  body('reason')
    .optional()
    .isString().withMessage('原因必须是字符串')
], async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { productId, quantity, reason = '后台调整' } = req.body;

    const product = await Product.findByPk(productId, { transaction });
    if (!product) {
      await transaction.rollback();
      return res.status(404).json({ message: '商品不存在' });
    }

    const beforeQuantity = product.stock;
    const newQuantity = beforeQuantity + quantity;

    if (newQuantity < 0) {
      await transaction.rollback();
      return res.status(400).json({ message: '库存不能为负数' });
    }

    // 更新库存
    await product.update({ stock: newQuantity }, { transaction });

    // 记录库存日志
    await InventoryLog.create({
      productId,
      changeType: 'adjust',
      quantity: Math.abs(quantity),
      beforeQuantity,
      afterQuantity: newQuantity,
      reason
    }, { transaction });

    await transaction.commit();

    res.json({
      message: '库存调整成功',
      product: {
        id: product.id,
        name: product.name,
        beforeQuantity,
        afterQuantity: newQuantity
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error('调整库存错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// ============ 统计数据 ============

// 获取统计数据
router.get('/statistics', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // 订单统计
    const totalOrders = await Order.count();
    const pendingOrders = await Order.count({ where: { status: 'pending' } });
    const paidOrders = await Order.count({ where: { status: 'paid' } });
    const shippedOrders = await Order.count({ where: { status: 'shipped' } });
    const completedOrders = await Order.count({ where: { status: 'completed' } });
    const cancelledOrders = await Order.count({ where: { status: 'cancelled' } });

    // 销售额统计
    const salesResult = await Order.sum('totalAmount', {
      where: { status: ['paid', 'shipped', 'completed'] }
    });
    const totalSales = salesResult || 0;

    // 商品统计
    const totalProducts = await Product.count();
    const activeProducts = await Product.count({ where: { status: 1 } });
    const outOfStockProducts = await Product.count({ where: { stock: 0 } });

    // 用户统计
    const totalUsers = await User.count();
    const memberUsers = await User.count({ where: { role: 'member' } });
    const adminUsers = await User.count({ where: { role: 'admin' } });

    res.json({
      statistics: {
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          paid: paidOrders,
          shipped: shippedOrders,
          completed: completedOrders,
          cancelled: cancelledOrders
        },
        sales: {
          total: parseFloat(totalSales.toFixed(2))
        },
        products: {
          total: totalProducts,
          active: activeProducts,
          outOfStock: outOfStockProducts
        },
        users: {
          total: totalUsers,
          member: memberUsers,
          admin: adminUsers
        }
      }
    });
  } catch (error) {
    console.error('获取统计数据错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

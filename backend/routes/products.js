const express = require('express');
const router = express.Router();
const { query, param } = require('express-validator');
const Product = require('../models/Product');
const ProductOption = require('../models/ProductOption');
const Category = require('../models/Category');
const { authenticateToken } = require('../middleware/auth');

// 获取商品列表（支持分页、分类、搜索）
router.get('/', [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是正整数'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
  query('categoryId')
    .optional()
    .isInt({ min: 1 }).withMessage('分类ID必须是正整数'),
  query('keyword')
    .optional()
    .isLength({ min: 1 }).withMessage('搜索关键词不能为空'),
  query('sortBy')
    .optional()
    .isIn(['price_asc', 'price_desc', 'sales_desc', 'created_at_desc']).withMessage('排序方式无效'),
  query('isFeatured')
    .optional()
    .isBoolean().withMessage('是否推荐必须是布尔值')
], async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      categoryId, 
      keyword, 
      sortBy = 'created_at_desc',
      isFeatured 
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 构建查询条件
    const whereClause = { status: 1 };
    
    if (categoryId) {
      whereClause.categoryId = parseInt(categoryId);
    }
    
    if (keyword) {
      whereClause[require('sequelize').Op.or] = [
        { name: { [require('sequelize').Op.like]: `%${keyword}%` } },
        { description: { [require('sequelize').Op.like]: `%${keyword}%` } }
      ];
    }
    
    if (isFeatured !== undefined) {
      whereClause.isFeatured = isFeatured === 'true' ? 1 : 0;
    }

    // 构建排序条件
    let order = [];
    switch (sortBy) {
      case 'price_asc':
        order = [['price', 'ASC']];
        break;
      case 'price_desc':
        order = [['price', 'DESC']];
        break;
      case 'sales_desc':
        order = [['sales', 'DESC']];
        break;
      case 'created_at_desc':
      default:
        order = [['created_at', 'DESC']];
        break;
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
      order,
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
    console.error('获取商品列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取商品详情
router.get('/:id', [
  param('id')
    .isInt({ min: 1 }).withMessage('商品ID必须是正整数')
], async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(parseInt(id), {
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name', 'description']
        }
      ]
    });

    if (!product) {
      return res.status(404).json({ message: '商品不存在' });
    }

    // 获取商品选项
    const options = await product.getOptions();
    
    // 按类型分组
    const groupedOptions = {
      grind: options.filter(opt => opt.optionType === 'grind'),
      roast: options.filter(opt => opt.optionType === 'roast')
    };

    res.json({
      product,
      options: groupedOptions
    });
  } catch (error) {
    console.error('获取商品详情错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取推荐商品
router.get('/featured', async (req, res) => {
  try {
    const products = await Product.findAll({
      where: {
        status: 1,
        isFeatured: 1
      },
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: 8
    });

    res.json({ products });
  } catch (error) {
    console.error('获取推荐商品错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取热销商品
router.get('/hot', async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { status: 1 },
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name']
        }
      ],
      order: [['sales', 'DESC']],
      limit: 8
    });

    res.json({ products });
  } catch (error) {
    console.error('获取热销商品错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取新品商品
router.get('/new', async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { status: 1 },
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: 8
    });

    res.json({ products });
  } catch (error) {
    console.error('获取新品商品错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

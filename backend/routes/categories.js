const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Product = require('../models/Product');

// 获取所有分类（树形结构）
router.get('/', async (req, res) => {
  try {
    // 获取所有顶级分类
    const topCategories = await Category.findAll({
      where: { 
        parentId: null,
        status: 1 
      },
      order: [['sortOrder', 'ASC']]
    });

    // 递归获取子分类
    const getCategoryTree = async (categories) => {
      const result = [];
      
      for (const category of categories) {
        const children = await Category.findAll({
          where: { 
            parentId: category.id,
            status: 1 
          },
          order: [['sortOrder', 'ASC']]
        });
        
        const categoryData = category.toJSON();
        categoryData.children = children.length > 0 ? await getCategoryTree(children) : [];
        
        // 获取该分类下的商品数量
        const productCount = await Product.count({
          where: { 
            categoryId: category.id,
            status: 1 
          }
        });
        categoryData.productCount = productCount;
        
        result.push(categoryData);
      }
      
      return result;
    };

    const categoryTree = await getCategoryTree(topCategories);

    res.json({ categories: categoryTree });
  } catch (error) {
    console.error('获取分类列表错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取分类详情
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(parseInt(id));

    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }

    // 获取子分类
    const children = await Category.findAll({
      where: { 
        parentId: category.id,
        status: 1 
      },
      order: [['sortOrder', 'ASC']]
    });

    // 获取父分类
    let parent = null;
    if (category.parentId) {
      parent = await Category.findByPk(category.parentId);
    }

    // 获取该分类下的商品数量
    const productCount = await Product.count({
      where: { 
        categoryId: category.id,
        status: 1 
      }
    });

    res.json({
      category: {
        ...category.toJSON(),
        children,
        parent,
        productCount
      }
    });
  } catch (error) {
    console.error('获取分类详情错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

// 获取分类下的商品
router.get('/:id/products', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10, sortBy = 'created_at_desc' } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 检查分类是否存在
    const category = await Category.findByPk(parseInt(id));
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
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
    const total = await Product.count({
      where: { 
        categoryId: parseInt(id),
        status: 1 
      }
    });

    // 查询商品列表
    const products = await Product.findAll({
      where: { 
        categoryId: parseInt(id),
        status: 1 
      },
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
      category,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取分类商品错误:', error);
    res.status(500).json({ message: '服务器内部错误', error: error.message });
  }
});

module.exports = router;

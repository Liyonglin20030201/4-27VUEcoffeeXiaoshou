const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const Category = require('./Category');

class Product extends Model {
  // 获取商品的所有选项
  async getOptions() {
    const ProductOption = require('./ProductOption');
    return await ProductOption.findAll({
      where: { productId: this.id },
      order: [['sortOrder', 'ASC']]
    });
  }

  // 获取特定类型的选项
  async getOptionsByType(type) {
    const ProductOption = require('./ProductOption');
    return await ProductOption.findAll({
      where: { 
        productId: this.id,
        optionType: type
      },
      order: [['sortOrder', 'ASC']]
    });
  }

  // 检查库存
  hasStock(quantity = 1) {
    return this.stock >= quantity;
  }

  // 减少库存
  async reduceStock(quantity, orderId = null, reason = '订单扣除') {
    if (!this.hasStock(quantity)) {
      throw new Error('库存不足');
    }

    const beforeQuantity = this.stock;
    this.stock -= quantity;
    await this.save();

    // 记录库存日志
    const InventoryLog = require('./InventoryLog');
    await InventoryLog.create({
      productId: this.id,
      orderId,
      changeType: 'out',
      quantity,
      beforeQuantity,
      afterQuantity: this.stock,
      reason
    });

    return this.stock;
  }

  // 增加库存
  async addStock(quantity, reason = '库存补充') {
    const beforeQuantity = this.stock;
    this.stock += quantity;
    await this.save();

    // 记录库存日志
    const InventoryLog = require('./InventoryLog');
    await InventoryLog.create({
      productId: this.id,
      changeType: 'in',
      quantity,
      beforeQuantity,
      afterQuantity: this.stock,
      reason
    });

    return this.stock;
  }
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notNull: { msg: '商品名称不能为空' },
        notEmpty: { msg: '商品名称不能为空' }
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        notNull: { msg: '价格不能为空' },
        isDecimal: { msg: '价格格式不正确' },
        min: { args: [0], msg: '价格不能为负数' }
      }
    },
    originalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      field: 'original_price',
      validate: {
        isDecimal: { msg: '原价格式不正确' },
        min: { args: [0], msg: '原价不能为负数' }
      }
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'category_id',
      references: {
        model: Category,
        key: 'id'
      }
    },
    image: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    images: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    stock: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      validate: {
        min: { args: [0], msg: '库存不能为负数' }
      }
    },
    sales: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      allowNull: false
    },
    isFeatured: {
      type: DataTypes.TINYINT,
      defaultValue: 0,
      field: 'is_featured',
      allowNull: false
    }
  },
  {
    sequelize,
    modelName: 'Product',
    tableName: 'products',
    timestamps: true,
    underscored: true
  }
);

// 关联关系
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });

module.exports = Product;

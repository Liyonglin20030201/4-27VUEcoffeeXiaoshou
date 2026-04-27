const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const Order = require('./Order');
const Product = require('./Product');

class OrderItem extends Model {
  // 计算小计
  getSubtotal() {
    const productPrice = this.productPrice || 0;
    const priceAdjustment = this.priceAdjustment || 0;
    const quantity = this.quantity || 1;
    return (productPrice + priceAdjustment) * quantity;
  }
}

OrderItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'order_id',
      references: {
        model: Order,
        key: 'id'
      }
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'product_id',
      references: {
        model: Product,
        key: 'id'
      }
    },
    productName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'product_name',
      validate: {
        notNull: { msg: '商品名称不能为空' },
        notEmpty: { msg: '商品名称不能为空' }
      }
    },
    productPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'product_price',
      validate: {
        notNull: { msg: '商品价格不能为空' },
        isDecimal: { msg: '商品价格格式不正确' },
        min: { args: [0], msg: '商品价格不能为负数' }
      }
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: '数量不能为空' },
        min: { args: [1], msg: '数量不能小于1' }
      }
    },
    selectedGrind: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'selected_grind'
    },
    selectedRoast: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'selected_roast'
    },
    priceAdjustment: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.00,
      field: 'price_adjustment'
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        notNull: { msg: '小计不能为空' },
        isDecimal: { msg: '小计格式不正确' },
        min: { args: [0], msg: '小计不能为负数' }
      }
    }
  },
  {
    sequelize,
    modelName: 'OrderItem',
    tableName: 'order_items',
    timestamps: true,
    underscored: true
  }
);

// 关联关系
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
Product.hasMany(OrderItem, { foreignKey: 'productId', as: 'orderItems' });

module.exports = OrderItem;

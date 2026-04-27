const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const Product = require('./Product');
const Order = require('./Order');

class InventoryLog extends Model {}

InventoryLog.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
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
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'order_id',
      references: {
        model: Order,
        key: 'id'
      }
    },
    changeType: {
      type: DataTypes.ENUM('in', 'out', 'adjust'),
      allowNull: false,
      field: 'change_type',
      validate: {
        isIn: {
          args: [['in', 'out', 'adjust']],
          msg: '变更类型只能是in、out或adjust'
        }
      }
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: '数量不能为空' },
        min: { args: [0], msg: '数量不能为负数' }
      }
    },
    beforeQuantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'before_quantity',
      validate: {
        notNull: { msg: '变更前数量不能为空' },
        min: { args: [0], msg: '变更前数量不能为负数' }
      }
    },
    afterQuantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'after_quantity',
      validate: {
        notNull: { msg: '变更后数量不能为空' },
        min: { args: [0], msg: '变更后数量不能为负数' }
      }
    },
    reason: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'InventoryLog',
    tableName: 'inventory_logs',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: false
  }
);

// 关联关系
InventoryLog.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
InventoryLog.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Product.hasMany(InventoryLog, { foreignKey: 'productId', as: 'inventoryLogs' });
Order.hasMany(InventoryLog, { foreignKey: 'orderId', as: 'inventoryLogs' });

module.exports = InventoryLog;

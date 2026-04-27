const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const Product = require('./Product');

class ProductOption extends Model {}

ProductOption.init(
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
    optionType: {
      type: DataTypes.ENUM('grind', 'roast'),
      allowNull: false,
      field: 'option_type',
      validate: {
        isIn: {
          args: [['grind', 'roast']],
          msg: '选项类型只能是grind或roast'
        }
      }
    },
    optionName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'option_name',
      validate: {
        notNull: { msg: '选项名称不能为空' },
        notEmpty: { msg: '选项名称不能为空' }
      }
    },
    optionValue: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'option_value',
      validate: {
        notNull: { msg: '选项值不能为空' },
        notEmpty: { msg: '选项值不能为空' }
      }
    },
    priceAdjustment: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.00,
      field: 'price_adjustment'
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'sort_order'
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      allowNull: false
    }
  },
  {
    sequelize,
    modelName: 'ProductOption',
    tableName: 'product_options',
    timestamps: true,
    underscored: true
  }
);

// 关联关系
ProductOption.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
Product.hasMany(ProductOption, { foreignKey: 'productId', as: 'options' });

module.exports = ProductOption;

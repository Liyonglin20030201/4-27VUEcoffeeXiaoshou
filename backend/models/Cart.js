const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Product = require('./Product');

class Cart extends Model {
  // 计算购物车项的总价
  getTotalPrice() {
    const productPrice = this.product ? this.product.price : 0;
    const priceAdjustment = this.priceAdjustment || 0;
    const quantity = this.quantity || 1;
    return (productPrice + priceAdjustment) * quantity;
  }
}

Cart.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id',
      references: {
        model: User,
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
    quantity: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      validate: {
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
    }
  },
  {
    sequelize,
    modelName: 'Cart',
    tableName: 'carts',
    timestamps: true,
    underscored: true
  }
);

// 关联关系
Cart.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Cart.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

User.hasMany(Cart, { foreignKey: 'userId', as: 'cartItems' });
Product.hasMany(Cart, { foreignKey: 'productId', as: 'cartItems' });

module.exports = Cart;

const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Product = require('./Product');
const Order = require('./Order');

class Review extends Model {
  static async getProductReviews(productId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    const { count, rows } = await Review.findAndCountAll({
      where: { 
        productId,
        status: 1
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'avatar']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    return {
      reviews: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  static async getAverageRating(productId) {
    const result = await Review.findOne({
      where: { productId, status: 1 },
      attributes: [
        [sequelize.fn('AVG', sequelize.col('rating')), 'avgRating'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalCount']
      ],
      raw: true
    });

    return {
      avgRating: result.avgRating ? parseFloat(result.avgRating).toFixed(1) : 0,
      totalCount: result.totalCount || 0
    };
  }

  static async checkUserCanReview(userId, productId) {
    const hasPurchased = await Order.findOne({
      where: { userId, status: ['paid', 'shipped', 'completed'] },
      include: [
        {
          model: require('./OrderItem'),
          as: 'items',
          where: { productId }
        }
      ]
    });

    if (!hasPurchased) {
      return false;
    }

    const hasReviewed = await Review.findOne({
      where: { userId, productId }
    });

    return !hasReviewed;
  }
}

Review.init(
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
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'order_id',
      references: {
        model: Order,
        key: 'id'
      }
    },
    rating: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 5,
      validate: {
        min: 1,
        max: 5
      }
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    images: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    isAnonymous: {
      type: DataTypes.TINYINT,
      defaultValue: 0,
      field: 'is_anonymous'
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1
    }
  },
  {
    sequelize,
    modelName: 'Review',
    tableName: 'reviews',
    timestamps: true,
    underscored: true
  }
);

Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Review.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
Review.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

User.hasMany(Review, { foreignKey: 'userId', as: 'reviews' });
Product.hasMany(Review, { foreignKey: 'productId', as: 'reviews' });
Order.hasMany(Review, { foreignKey: 'orderId', as: 'reviews' });

module.exports = Review;

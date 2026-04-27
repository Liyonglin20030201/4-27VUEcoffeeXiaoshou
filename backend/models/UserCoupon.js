const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Coupon = require('./Coupon');

class UserCoupon extends Model {
  // 检查是否过期
  isExpired() {
    if (!this.coupon) return false;
    if (!this.coupon.endTime) return false;
    return new Date() > new Date(this.coupon.endTime);
  }

  // 获取用户所有优惠券
  static async getUserCoupons(userId, status = null) {
    const where = { userId };
    if (status) where.status = status;
    
    return await UserCoupon.findAll({
      where,
      include: [
        {
          model: Coupon,
          as: 'coupon'
        }
      ],
      order: [['created_at', 'DESC']]
    });
  }

  // 获取用户可用优惠券数量
  static async countAvailable(userId) {
    const now = new Date();
    return await UserCoupon.count({
      where: {
        userId,
        status: 'unused'
      },
      include: [
        {
          model: Coupon,
          as: 'coupon',
          where: {
            is_active: true,
            [Op.or]: [
              { end_time: null },
              { end_time: { [Op.gte]: now } }
            ]
          }
        }
      ]
    });
  }
}

UserCoupon.init(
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
    couponId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'coupon_id',
      references: {
        model: Coupon,
        key: 'id'
      }
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('unused', 'used', 'expired'),
      defaultValue: 'unused',
      allowNull: false
    },
    receivedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'received_at'
    },
    usedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'used_at'
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'order_id'
    }
  },
  {
    sequelize,
    modelName: 'UserCoupon',
    tableName: 'user_coupons',
    timestamps: true,
    underscored: true
  }
);

UserCoupon.belongsTo(User, { foreignKey: 'userId', as: 'user' });
UserCoupon.belongsTo(Coupon, { foreignKey: 'couponId', as: 'coupon' });
User.hasMany(UserCoupon, { foreignKey: 'userId', as: 'userCoupons' });
Coupon.hasMany(UserCoupon, { foreignKey: 'couponId', as: 'userCoupons' });

module.exports = UserCoupon;

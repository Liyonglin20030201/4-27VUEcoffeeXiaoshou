const { DataTypes, Model, Op } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

class Coupon extends Model {
  // 生成优惠券码
  static generateCode(prefix = 'COF', length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = prefix;
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // 检查优惠券是否可用
  static async isAvailable(coupon, userId = null) {
    if (!coupon.is_active) return false;
    
    const now = new Date();
    if (coupon.start_time && new Date(coupon.start_time) > now) return false;
    if (coupon.end_time && new Date(coupon.end_time) < now) return false;
    
    if (coupon.quantity > 0 && coupon.used_quantity >= coupon.quantity) return false;
    
    if (userId && coupon.per_user_limit > 0) {
      const UserCoupon = require('./UserCoupon');
      const count = await UserCoupon.count({
        where: { userId, couponId: coupon.id }
      });
      if (count >= coupon.per_user_limit) return false;
    }
    
    return true;
  }

  // 计算优惠金额
  static calculateDiscount(coupon, orderAmount) {
    if (coupon.min_amount > 0 && orderAmount < coupon.min_amount) {
      return 0;
    }
    
    let discount = 0;
    
    switch (coupon.type) {
      case 'fixed':
        discount = parseFloat(coupon.value);
        break;
        
      case 'percent':
        discount = orderAmount * (1 - parseFloat(coupon.value));
        if (coupon.max_discount > 0 && discount > coupon.max_discount) {
          discount = coupon.max_discount;
        }
        break;
        
      case 'discount':
        discount = orderAmount * (1 - parseFloat(coupon.value) / 10);
        if (coupon.max_discount > 0 && discount > coupon.max_discount) {
          discount = coupon.max_discount;
        }
        break;
    }
    
    return Math.min(discount, orderAmount);
  }

  // 获取用户可用优惠券
  static async getAvailableForUser(userId, orderAmount = null) {
    const UserCoupon = require('./UserCoupon');
    const now = new Date();
    
    const userCoupons = await UserCoupon.findAll({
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
            start_time: { [Op.lte]: now },
            [Op.or]: [
              { end_time: null },
              { end_time: { [Op.gte]: now } }
            ]
          },
          required: true
        }
      ],
      order: [['created_at', 'ASC']]
    });
    
    let available = userCoupons.map(uc => ({
      ...uc.toJSON(),
      coupon: uc.coupon.toJSON()
    }));
    
    if (orderAmount !== null) {
      available = available.filter(uc => 
        uc.coupon.min_amount <= 0 || orderAmount >= uc.coupon.min_amount
      );
      
      available = available.map(uc => ({
        ...uc,
        discountAmount: Coupon.calculateDiscount(uc.coupon, orderAmount)
      }));
    }
    
    return available;
  }

  // 发放优惠券给用户
  static async issueToUser(couponId, userId) {
    const UserCoupon = require('./UserCoupon');
    const coupon = await Coupon.findByPk(couponId);
    
    if (!coupon) throw new Error('优惠券不存在');
    
    const isAvailable = await Coupon.isAvailable(coupon, userId);
    if (!isAvailable) throw new Error('优惠券不可领取');
    
    const existing = await UserCoupon.findOne({
      where: { userId, couponId, status: 'unused' }
    });
    if (existing && coupon.per_user_limit <= 1) {
      throw new Error('您已领取过该优惠券');
    }
    
    const userCoupon = await UserCoupon.create({
      userId,
      couponId,
      code: coupon.code
    });
    
    return userCoupon;
  }

  // 使用优惠券
  static async useCoupon(userCouponId, orderId, orderAmount) {
    const UserCoupon = require('./UserCoupon');
    const transaction = await sequelize.transaction();
    
    try {
      const userCoupon = await UserCoupon.findByPk(userCouponId, {
        include: [{ model: Coupon, as: 'coupon' }],
        transaction,
        lock: true
      });
      
      if (!userCoupon) throw new Error('优惠券不存在');
      if (userCoupon.status !== 'unused') throw new Error('优惠券状态无效');
      
      const isAvailable = await Coupon.isAvailable(userCoupon.coupon);
      if (!isAvailable) throw new Error('优惠券已过期或已用完');
      
      const discount = Coupon.calculateDiscount(userCoupon.coupon, orderAmount);
      if (discount <= 0) throw new Error('订单金额不满足优惠券使用条件');
      
      await userCoupon.update({
        status: 'used',
        usedAt: new Date(),
        orderId
      }, { transaction });
      
      await userCoupon.coupon.increment('used_quantity', { transaction });
      
      await transaction.commit();
      
      return {
        userCoupon: userCoupon.toJSON(),
        discountAmount: discount
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  // 退还优惠券
  static async refundCoupon(orderId) {
    const UserCoupon = require('./UserCoupon');
    const transaction = await sequelize.transaction();
    
    try {
      const userCoupon = await UserCoupon.findOne({
        where: { orderId, status: 'used' },
        include: [{ model: Coupon, as: 'coupon' }],
        transaction
      });
      
      if (!userCoupon) return null;
      
      await userCoupon.update({
        status: 'unused',
        usedAt: null,
        orderId: null
      }, { transaction });
      
      await userCoupon.coupon.decrement('used_quantity', { transaction });
      
      await transaction.commit();
      
      return userCoupon.toJSON();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
}

Coupon.init(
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
        notNull: { msg: '优惠券名称不能为空' },
        notEmpty: { msg: '优惠券名称不能为空' }
      }
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        notNull: { msg: '优惠券码不能为空' },
        notEmpty: { msg: '优惠券码不能为空' }
      }
    },
    type: {
      type: DataTypes.ENUM('fixed', 'discount', 'percent'),
      defaultValue: 'fixed',
      allowNull: false
    },
    value: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        notNull: { msg: '面值不能为空' },
        min: { args: [0], msg: '面值不能为负数' }
      }
    },
    minAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      field: 'min_amount',
      validate: {
        min: { args: [0], msg: '最低消费不能为负数' }
      }
    },
    maxDiscount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      field: 'max_discount',
      validate: {
        min: { args: [0], msg: '最大优惠不能为负数' }
      }
    },
    quantity: {
      type: DataTypes.INTEGER,
      defaultValue: -1,
      comment: '-1表示不限制'
    },
    usedQuantity: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'used_quantity'
    },
    perUserLimit: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      field: 'per_user_limit',
      comment: '每人限领数量'
    },
    startTime: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'start_time'
    },
    endTime: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'end_time'
    },
    isActive: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      field: 'is_active'
    },
    applicableProducts: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'applicable_products',
      comment: '适用商品ID，JSON数组'
    },
    applicableCategories: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'applicable_categories',
      comment: '适用分类ID，JSON数组'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'Coupon',
    tableName: 'coupons',
    timestamps: true,
    underscored: true
  }
);

module.exports = Coupon;

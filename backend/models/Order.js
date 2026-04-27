const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

class Order extends Model {
  // 生成订单号
  static generateOrderNo() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    
    return `COF${year}${month}${day}${hours}${minutes}${seconds}${random}`;
  }

  // 获取订单明细
  async getOrderItems() {
    const OrderItem = require('./OrderItem');
    return await OrderItem.findAll({
      where: { orderId: this.id }
    });
  }

  // 更新订单状态
  async updateStatus(status, additionalData = {}) {
    this.status = status;
    
    const now = new Date();
    switch (status) {
      case 'paid':
        this.paymentTime = now;
        break;
      case 'shipped':
        this.shippingTime = now;
        break;
      case 'completed':
        this.completedTime = now;
        break;
    }
    
    // 合并额外数据
    Object.assign(this, additionalData);
    
    await this.save();
    return this;
  }

  // 取消订单并恢复库存
  async cancelWithStockRestore(reason = '用户取消') {
    const OrderItem = require('./OrderItem');
    const items = await this.getOrderItems();
    
    // 恢复库存
    for (const item of items) {
      const Product = require('./Product');
      const product = await Product.findByPk(item.productId);
      if (product) {
        await product.addStock(item.quantity, `订单取消恢复: ${this.orderNo}`);
      }
    }
    
    // 更新订单状态
    await this.updateStatus('cancelled');
    
    return this;
  }
}

Order.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    orderNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      field: 'order_no',
      validate: {
        notNull: { msg: '订单号不能为空' },
        notEmpty: { msg: '订单号不能为空' }
      }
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
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'total_amount',
      validate: {
        notNull: { msg: '订单金额不能为空' },
        isDecimal: { msg: '订单金额格式不正确' },
        min: { args: [0], msg: '订单金额不能为负数' }
      }
    },
    status: {
      type: DataTypes.ENUM('pending', 'paid', 'shipped', 'completed', 'cancelled'),
      defaultValue: 'pending',
      allowNull: false
    },
    shippingAddress: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'shipping_address',
      validate: {
        notNull: { msg: '收货地址不能为空' },
        notEmpty: { msg: '收货地址不能为空' }
      }
    },
    contactName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'contact_name',
      validate: {
        notNull: { msg: '联系人姓名不能为空' },
        notEmpty: { msg: '联系人姓名不能为空' }
      }
    },
    contactPhone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'contact_phone',
      validate: {
        notNull: { msg: '联系电话不能为空' },
        notEmpty: { msg: '联系电话不能为空' }
      }
    },
    paymentMethod: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'payment_method'
    },
    paymentTime: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'payment_time'
    },
    shippingTime: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'shipping_time'
    },
    completedTime: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'completed_time'
    }
  },
  {
    sequelize,
    modelName: 'Order',
    tableName: 'orders',
    timestamps: true,
    underscored: true
  }
);

// 关联关系
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });

module.exports = Order;

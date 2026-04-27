const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Order = require('./Order');

class Payment extends Model {
  static generatePaymentNo() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const random = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
    
    return `PAY${year}${month}${day}${hours}${minutes}${seconds}${random}`;
  }

  static generateMockQRCode(paymentNo, amount) {
    const mockQRContent = `weixin://wxpay/bizpayurl?pr=${paymentNo}&amt=${amount}`;
    return {
      content: mockQRContent,
      url: `/api/v1/payments/qrcode/${paymentNo}`,
      expiresIn: 300
    };
  }

  async updateStatus(status, transactionId = null) {
    this.status = status;
    if (status === 'success') {
      this.paidAt = new Date();
    }
    if (transactionId) {
      this.transactionId = transactionId;
    }
    await this.save();
    return this;
  }
}

Payment.init(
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
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id',
      references: {
        model: User,
        key: 'id'
      }
    },
    paymentNo: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      field: 'payment_no'
    },
    paymentMethod: {
      type: DataTypes.ENUM('wechat', 'alipay', 'other'),
      defaultValue: 'wechat',
      field: 'payment_method'
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'success', 'failed', 'refunded'),
      defaultValue: 'pending'
    },
    transactionId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'transaction_id'
    },
    paidAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'paid_at'
    },
    qrCode: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'qr_code'
    },
    qrCodeUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'qr_code_url'
    }
  },
  {
    sequelize,
    modelName: 'Payment',
    tableName: 'payments',
    timestamps: true,
    underscored: true
  }
);

Payment.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
Payment.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Order.hasMany(Payment, { foreignKey: 'orderId', as: 'payments' });
User.hasMany(Payment, { foreignKey: 'userId', as: 'payments' });

module.exports = Payment;

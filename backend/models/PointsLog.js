const { DataTypes, Model, Op } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

class PointsLog extends Model {
  // 获取用户积分日志
  static async getUserLogs(userId, options = {}) {
    const { page = 1, limit = 10, type = null, sourceType = null } = options;
    const offset = (page - 1) * limit;
    
    const where = { userId };
    if (type) where.type = type;
    if (sourceType) where.sourceType = sourceType;
    
    return await PointsLog.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });
  }

  // 检查用户今日是否已获得登录积分
  static async hasTodayLoginPoints(userId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const count = await PointsLog.count({
      where: {
        userId,
        sourceType: 'login',
        type: 'earn',
        created_at: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });

    return count > 0;
  }
}

PointsLog.init(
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
    type: {
      type: DataTypes.ENUM('earn', 'spend', 'refund', 'adjust'),
      allowNull: false,
      comment: 'earn-获得, spend-消费, refund-退回, adjust-调整'
    },
    points: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '正数增加，负数减少'
    },
    beforePoints: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'before_points',
      comment: '变更前可用积分'
    },
    afterPoints: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'after_points',
      comment: '变更后可用积分'
    },
    sourceType: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'source_type',
      comment: '来源类型'
    },
    sourceId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'source_id',
      comment: '来源ID'
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'PointsLog',
    tableName: 'points_logs',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: false
  }
);

PointsLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(PointsLog, { foreignKey: 'userId', as: 'pointsLogs' });

module.exports = PointsLog;

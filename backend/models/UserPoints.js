const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

class UserPoints extends Model {
  // 获取或创建用户积分账户
  static async getOrCreate(userId) {
    let userPoints = await UserPoints.findOne({ where: { userId } });
    
    if (!userPoints) {
      userPoints = await UserPoints.create({
        userId,
        totalPoints: 0,
        usedPoints: 0,
        availablePoints: 0,
        frozenPoints: 0
      });
    }
    
    return userPoints;
  }

  // 检查可用积分
  static async checkAvailable(userId, points) {
    const userPoints = await UserPoints.findOne({ where: { userId } });
    return userPoints && userPoints.availablePoints >= points;
  }
}

UserPoints.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: 'user_id',
      references: {
        model: User,
        key: 'id'
      }
    },
    totalPoints: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'total_points',
      validate: {
        min: { args: [0], msg: '累计积分不能为负数' }
      }
    },
    usedPoints: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'used_points',
      validate: {
        min: { args: [0], msg: '已使用积分不能为负数' }
      }
    },
    availablePoints: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'available_points',
      validate: {
        min: { args: [0], msg: '可用积分不能为负数' }
      }
    },
    frozenPoints: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'frozen_points',
      validate: {
        min: { args: [0], msg: '冻结积分不能为负数' }
      }
    }
  },
  {
    sequelize,
    modelName: 'UserPoints',
    tableName: 'user_points',
    timestamps: true,
    underscored: true
  }
);

UserPoints.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasOne(UserPoints, { foreignKey: 'userId', as: 'userPoints' });

module.exports = UserPoints;

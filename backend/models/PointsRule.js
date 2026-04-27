const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

class PointsRule extends Model {
  // 获取激活的规则
  static async getActiveRules() {
    return await PointsRule.findAll({
      where: { isActive: true },
      order: [['created_at', 'ASC']]
    });
  }

  // 通过key获取规则
  static async getByKey(ruleKey) {
    return await PointsRule.findOne({
      where: { ruleKey, isActive: true }
    });
  }
}

PointsRule.init(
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
        notNull: { msg: '规则名称不能为空' },
        notEmpty: { msg: '规则名称不能为空' }
      }
    },
    ruleKey: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      field: 'rule_key',
      validate: {
        notNull: { msg: '规则标识不能为空' },
        notEmpty: { msg: '规则标识不能为空' }
      }
    },
    points: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
    },
    minAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      field: 'min_amount',
      validate: {
        min: { args: [0], msg: '最低金额不能为负数' }
      }
    },
    maxPoints: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'max_points',
      validate: {
        min: { args: [0], msg: '最大积分不能为负数' }
      }
    },
    isActive: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      field: 'is_active'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'PointsRule',
    tableName: 'points_rules',
    timestamps: true,
    underscored: true
  }
);

module.exports = PointsRule;

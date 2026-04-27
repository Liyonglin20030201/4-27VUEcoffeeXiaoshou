const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

class Admin extends Model {}

Admin.init(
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
    adminLevel: {
      type: DataTypes.ENUM('super', 'normal'),
      defaultValue: 'normal',
      field: 'admin_level',
      allowNull: false
    },
    permissions: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'Admin',
    tableName: 'admins',
    timestamps: true,
    underscored: true
  }
);

// 关联关系
Admin.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasOne(Admin, { foreignKey: 'userId', as: 'admin' });

module.exports = Admin;

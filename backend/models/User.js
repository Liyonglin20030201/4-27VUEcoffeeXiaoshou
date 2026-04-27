const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

class User extends Model {
  // 验证密码
  async validatePassword(password) {
    return bcrypt.compare(password, this.password);
  }

  // 密码加密钩子
  static async hashPassword(user) {
    if (user.changed('password')) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(user.password, salt);
    }
  }
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    username: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        notNull: { msg: '用户名不能为空' },
        notEmpty: { msg: '用户名不能为空' }
      }
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        notNull: { msg: '邮箱不能为空' },
        notEmpty: { msg: '邮箱不能为空' },
        isEmail: { msg: '邮箱格式不正确' }
      }
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notNull: { msg: '密码不能为空' },
        notEmpty: { msg: '密码不能为空' }
      }
    },
    role: {
      type: DataTypes.ENUM('guest', 'member', 'admin'),
      defaultValue: 'guest',
      allowNull: false
    },
    avatar: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    timestamps: true,
    underscored: true,
    hooks: {
      beforeCreate: User.hashPassword,
      beforeUpdate: User.hashPassword
    }
  }
);

module.exports = User;

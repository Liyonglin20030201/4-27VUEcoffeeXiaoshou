const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

class Category extends Model {
  // 获取子分类
  async getChildren() {
    return await Category.findAll({
      where: { parentId: this.id }
    });
  }

  // 获取父分类
  async getParent() {
    if (!this.parentId) return null;
    return await Category.findByPk(this.parentId);
  }
}

Category.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        notNull: { msg: '分类名称不能为空' },
        notEmpty: { msg: '分类名称不能为空' }
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    parentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'parent_id'
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'sort_order'
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      allowNull: false
    }
  },
  {
    sequelize,
    modelName: 'Category',
    tableName: 'categories',
    timestamps: true,
    underscored: true
  }
);

// 自关联 - 分类可以有子分类
Category.hasMany(Category, { as: 'children', foreignKey: 'parentId' });
Category.belongsTo(Category, { as: 'parent', foreignKey: 'parentId' });

module.exports = Category;

const { DataTypes, Model, Op } = require('sequelize');
const sequelize = require('../config/database');

class AdminLog extends Model {
  // 记录操作日志
  static async log(options) {
    const {
      userId,
      username,
      module,
      action,
      targetType = null,
      targetId = null,
      targetName = null,
      oldValue = null,
      newValue = null,
      changes = null,
      ipAddress = null,
      userAgent = null,
      requestPath = null,
      requestMethod = null,
      status = 1,
      errorMessage = null
    } = options;

    return await AdminLog.create({
      userId,
      username,
      module,
      action,
      targetType,
      targetId,
      targetName,
      oldValue: oldValue ? JSON.stringify(oldValue) : null,
      newValue: newValue ? JSON.stringify(newValue) : null,
      changes: changes ? JSON.stringify(changes) : null,
      ipAddress,
      userAgent,
      requestPath,
      requestMethod,
      status,
      errorMessage
    });
  }

  // 查询日志列表
  static async queryLogs(options = {}) {
    const {
      page = 1,
      limit = 10,
      userId = null,
      module = null,
      action = null,
      targetType = null,
      targetId = null,
      startDate = null,
      endDate = null,
      status = null
    } = options;

    const offset = (page - 1) * limit;
    const where = {};

    if (userId) where.userId = userId;
    if (module) where.module = module;
    if (action) where.action = action;
    if (targetType) where.targetType = targetType;
    if (targetId) where.targetId = targetId;
    if (status !== null) where.status = status;

    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at[Op.gte] = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.created_at[Op.lte] = end;
      }
    }

    return await AdminLog.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });
  }
}

AdminLog.init(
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
      comment: '操作人ID'
    },
    username: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '操作人用户名'
    },
    module: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '模块'
    },
    action: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '操作类型'
    },
    targetType: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'target_type',
      comment: '目标类型'
    },
    targetId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'target_id',
      comment: '目标ID'
    },
    targetName: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'target_name',
      comment: '目标名称'
    },
    oldValue: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'old_value',
      comment: '旧值（JSON格式）'
    },
    newValue: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'new_value',
      comment: '新值（JSON格式）'
    },
    changes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '变更摘要'
    },
    ipAddress: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'ip_address',
      comment: 'IP地址'
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'user_agent',
      comment: '用户代理'
    },
    requestPath: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'request_path',
      comment: '请求路径'
    },
    requestMethod: {
      type: DataTypes.STRING(10),
      allowNull: true,
      field: 'request_method',
      comment: '请求方法'
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      comment: '操作状态：1-成功, 0-失败'
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'error_message',
      comment: '错误信息'
    }
  },
  {
    sequelize,
    modelName: 'AdminLog',
    tableName: 'admin_logs',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: false
  }
);

module.exports = AdminLog;

const AdminLog = require('../models/AdminLog');

const actionMap = {
  'GET': 'view',
  'POST': 'create',
  'PUT': 'update',
  'DELETE': 'delete',
  'PATCH': 'update'
};

const extractTargetName = (data, defaultName = null) => {
  if (!data) return defaultName;
  if (typeof data === 'object') {
    return data.name || data.username || data.orderNo || data.id || defaultName;
  }
  return String(data);
};

const logOperation = (options = {}) => {
  return async (req, res, next) => {
    const {
      module = 'system',
      action = null,
      targetType = null,
      targetNameFrom = null,
      targetIdFrom = null
    } = options;

    const userId = req.user?.id;
    const username = req.user?.username;

    if (!userId || !username) {
      console.warn('日志中间件警告：无法获取用户信息');
      return next();
    }

    const logData = {
      userId,
      username,
      module,
      action: action || actionMap[req.method] || req.method.toLowerCase(),
      targetType,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      requestPath: req.path,
      requestMethod: req.method,
      status: 1
    };

    if (targetIdFrom) {
      if (targetIdFrom === 'params') {
        const idKey = Object.keys(req.params).find(k => k.toLowerCase().includes('id'));
        if (idKey) {
          logData.targetId = parseInt(req.params[idKey]) || req.params[idKey];
        }
      } else if (typeof targetIdFrom === 'function') {
        logData.targetId = targetIdFrom(req);
      }
    }

    if (!logData.targetId && req.params.id) {
      logData.targetId = parseInt(req.params.id) || req.params.id;
    }

    const oldResJson = res.json.bind(res);
    res.json = function(body) {
      try {
        if (targetNameFrom) {
          if (typeof targetNameFrom === 'function') {
            logData.targetName = targetNameFrom(req, body);
          } else if (targetNameFrom === 'body') {
            logData.targetName = extractTargetName(req.body);
          } else if (targetNameFrom === 'response') {
            logData.targetName = extractTargetName(body?.data || body);
          }
        }

        if (!logData.targetName) {
          logData.targetName = extractTargetName(body?.data || body) || extractTargetName(req.body);
        }

        if (logData.action === 'update' || logData.action === 'delete') {
          logData.oldValue = JSON.stringify(req.body);
        } else if (logData.action === 'create') {
          logData.newValue = JSON.stringify(req.body);
        }

        if (logData.action === 'update' && req.body) {
          const changes = [];
          if (req.body.status !== undefined) {
            const statusText = req.body.status === 1 ? '上架' : '下架';
            changes.push(`状态变更为: ${statusText}`);
          }
          if (changes.length > 0) {
            logData.changes = JSON.stringify(changes);
          }
        }

        if (req.path.includes('/status')) {
          logData.action = 'update_status';
          if (req.body?.status !== undefined) {
            logData.changes = JSON.stringify([`状态变更为: ${req.body.status === 1 ? '启用' : '禁用'}`]);
          }
        }

        if (req.path.includes('/ship')) {
          logData.action = 'ship';
          logData.changes = JSON.stringify(['订单发货']);
        }

        AdminLog.log(logData).catch(err => {
          console.error('记录操作日志失败:', err);
        });

      } catch (err) {
        console.error('日志处理失败:', err);
      }

      return oldResJson(body);
    };

    next();
  };
};

const logProducts = (action) => {
  return logOperation({
    module: 'products',
    action,
    targetType: 'Product'
  });
};

const logOrders = (action) => {
  return logOperation({
    module: 'orders',
    action,
    targetType: 'Order'
  });
};

const logCategories = (action) => {
  return logOperation({
    module: 'categories',
    action,
    targetType: 'Category'
  });
};

const logUsers = (action) => {
  return logOperation({
    module: 'users',
    action,
    targetType: 'User'
  });
};

const logCoupons = (action) => {
  return logOperation({
    module: 'coupons',
    action,
    targetType: 'Coupon'
  });
};

module.exports = {
  logOperation,
  logProducts,
  logOrders,
  logCategories,
  logUsers,
  logCoupons
};

const UserPoints = require('../models/UserPoints');
const PointsLog = require('../models/PointsLog');
const PointsRule = require('../models/PointsRule');
const sequelize = require('../config/database');

class PointsService {
  // 获得积分
  static async earnPoints(userId, points, sourceType, sourceId = null, description = '') {
    const transaction = await sequelize.transaction();
    
    try {
      const userPoints = await UserPoints.getOrCreate(userId);
      const beforePoints = userPoints.availablePoints;
      const afterPoints = beforePoints + points;
      
      await userPoints.update({
        totalPoints: userPoints.totalPoints + points,
        availablePoints: afterPoints
      }, { transaction });
      
      await PointsLog.create({
        userId,
        type: 'earn',
        points,
        beforePoints,
        afterPoints,
        sourceType,
        sourceId,
        description
      }, { transaction });
      
      await transaction.commit();
      
      return {
        userPoints: userPoints.toJSON(),
        pointsEarned: points,
        beforePoints,
        afterPoints
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  // 消费积分
  static async spendPoints(userId, points, sourceType, sourceId = null, description = '') {
    const transaction = await sequelize.transaction();
    
    try {
      const userPoints = await UserPoints.getOrCreate(userId);
      const beforePoints = userPoints.availablePoints;
      
      if (beforePoints < points) {
        throw new Error('积分不足');
      }
      
      const afterPoints = beforePoints - points;
      
      await userPoints.update({
        usedPoints: userPoints.usedPoints + points,
        availablePoints: afterPoints
      }, { transaction });
      
      await PointsLog.create({
        userId,
        type: 'spend',
        points: -points,
        beforePoints,
        afterPoints,
        sourceType,
        sourceId,
        description
      }, { transaction });
      
      await transaction.commit();
      
      return {
        userPoints: userPoints.toJSON(),
        pointsSpent: points,
        beforePoints,
        afterPoints
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  // 退还积分
  static async refundPoints(userId, points, sourceType, sourceId = null, description = '') {
    const transaction = await sequelize.transaction();
    
    try {
      const userPoints = await UserPoints.getOrCreate(userId);
      const beforePoints = userPoints.availablePoints;
      const afterPoints = beforePoints + points;
      
      await userPoints.update({
        usedPoints: Math.max(0, userPoints.usedPoints - points),
        availablePoints: afterPoints
      }, { transaction });
      
      await PointsLog.create({
        userId,
        type: 'refund',
        points,
        beforePoints,
        afterPoints,
        sourceType,
        sourceId,
        description
      }, { transaction });
      
      await transaction.commit();
      
      return {
        userPoints: userPoints.toJSON(),
        pointsRefunded: points,
        beforePoints,
        afterPoints
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  // 调整积分（后台操作）
  static async adjustPoints(userId, points, adminId, description = '') {
    const transaction = await sequelize.transaction();
    
    try {
      const userPoints = await UserPoints.getOrCreate(userId);
      const beforePoints = userPoints.availablePoints;
      const afterPoints = beforePoints + points;
      
      if (afterPoints < 0) {
        throw new Error('调整后积分不能为负数');
      }
      
      const updateData = { availablePoints: afterPoints };
      if (points > 0) {
        updateData.totalPoints = userPoints.totalPoints + points;
      } else if (points < 0) {
        updateData.usedPoints = userPoints.usedPoints - points;
      }
      
      await userPoints.update(updateData, { transaction });
      
      await PointsLog.create({
        userId,
        type: 'adjust',
        points,
        beforePoints,
        afterPoints,
        sourceType: 'admin',
        sourceId: adminId ? String(adminId) : null,
        description: description || `管理员调整积分: ${points > 0 ? '+' : ''}${points}`
      }, { transaction });
      
      await transaction.commit();
      
      return {
        userPoints: userPoints.toJSON(),
        pointsAdjusted: points,
        beforePoints,
        afterPoints
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  // 根据规则获得积分
  static async earnByRule(userId, ruleKey, sourceId = null, amount = 0) {
    const rule = await PointsRule.getByKey(ruleKey);
    if (!rule) {
      return null;
    }
    
    let points = rule.points;
    let description = rule.description || rule.name;
    
    if (ruleKey === 'order_points' && amount > 0) {
      points = Math.floor(amount * points);
      if (rule.maxPoints > 0 && points > rule.maxPoints) {
        points = rule.maxPoints;
      }
      description = `下单获得积分，消费${amount}元`;
    }
    
    if (points > 0) {
      return await this.earnPoints(userId, points, ruleKey, sourceId, description);
    }
    
    return null;
  }

  // 计算积分抵扣金额
  static calculateDiscount(points) {
    if (points <= 0) return 0;
    
    const rule = PointsRule.getByKey('points_spend');
    if (!rule) {
      return 0;
    }
    
    const pointsPerYuan = rule.points || 100;
    return Math.floor(points / pointsPerYuan);
  }

  // 获取用户积分信息
  static async getUserPointsInfo(userId) {
    const userPoints = await UserPoints.getOrCreate(userId);
    return {
      totalPoints: userPoints.totalPoints,
      usedPoints: userPoints.usedPoints,
      availablePoints: userPoints.availablePoints,
      frozenPoints: userPoints.frozenPoints
    };
  }
}

module.exports = PointsService;

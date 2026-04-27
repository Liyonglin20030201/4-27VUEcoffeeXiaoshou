import request from '@/utils/request'

// ============ 用户积分接口 ============

// 获取我的积分信息
export function getMyPoints() {
  return request({
    url: '/points/my',
    method: 'get'
  })
}

// 获取我的积分日志
export function getMyPointsLogs(params) {
  return request({
    url: '/points/my-logs',
    method: 'get',
    params
  })
}

// 计算积分抵扣金额
export function calculatePointsDiscount(points) {
  return request({
    url: '/points/calculate-discount',
    method: 'post',
    data: { points }
  })
}

// ============ 管理员积分规则管理 ============

// 获取积分规则列表
export function getPointsRules(params) {
  return request({
    url: '/points/rules',
    method: 'get',
    params
  })
}

// 获取积分规则详情
export function getPointsRuleDetail(id) {
  return request({
    url: `/points/rules/${id}`,
    method: 'get'
  })
}

// 更新积分规则
export function updatePointsRule(id, data) {
  return request({
    url: `/points/rules/${id}`,
    method: 'put',
    data
  })
}

// 更新积分规则状态
export function updatePointsRuleStatus(id, isActive) {
  return request({
    url: `/points/rules/${id}/status`,
    method: 'put',
    data: { isActive }
  })
}

// ============ 管理员积分管理 ============

// 获取用户积分列表
export function getUsersPoints(params) {
  return request({
    url: '/points/user-points',
    method: 'get',
    params
  })
}

// 调整用户积分
export function adjustUserPoints(data) {
  return request({
    url: '/points/adjust',
    method: 'post',
    data
  })
}

// 获取所有积分日志（管理员）
export function getAllPointsLogs(params) {
  return request({
    url: '/points/logs',
    method: 'get',
    params
  })
}

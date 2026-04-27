import request from '@/utils/request'

// ============ 管理员优惠券管理 ============

// 获取优惠券列表（后台）
export function getAdminCoupons(params) {
  return request({
    url: '/coupons/admin/list',
    method: 'get',
    params
  })
}

// 获取优惠券详情（后台）
export function getAdminCouponDetail(id) {
  return request({
    url: `/coupons/admin/${id}`,
    method: 'get'
  })
}

// 创建优惠券
export function createCoupon(data) {
  return request({
    url: '/coupons/admin',
    method: 'post',
    data
  })
}

// 更新优惠券
export function updateCoupon(id, data) {
  return request({
    url: `/coupons/admin/${id}`,
    method: 'put',
    data
  })
}

// 删除优惠券
export function deleteCoupon(id) {
  return request({
    url: `/coupons/admin/${id}`,
    method: 'delete'
  })
}

// 更新优惠券状态
export function updateCouponStatus(id, isActive) {
  return request({
    url: `/coupons/admin/${id}/status`,
    method: 'put',
    data: { isActive }
  })
}

// ============ 用户优惠券接口 ============

// 获取我的优惠券
export function getMyCoupons(status) {
  return request({
    url: '/coupons/my',
    method: 'get',
    params: { status }
  })
}

// 获取可用优惠券（用于下单）
export function getAvailableCoupons(orderAmount) {
  return request({
    url: '/coupons/available',
    method: 'get',
    params: { orderAmount }
  })
}

// 领取优惠券
export function claimCoupon(id) {
  return request({
    url: `/coupons/claim/${id}`,
    method: 'post'
  })
}

// 通过优惠券码领取
export function claimCouponByCode(code) {
  return request({
    url: '/coupons/claim-by-code',
    method: 'post',
    data: { code }
  })
}

// 计算优惠金额
export function calculateCouponDiscount(userCouponId, orderAmount) {
  return request({
    url: '/coupons/calculate',
    method: 'post',
    data: { userCouponId, orderAmount }
  })
}

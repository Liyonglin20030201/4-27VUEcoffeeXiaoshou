import request from '@/utils/request'

// ============ 商品管理 ============

// 获取商品列表（后台）
export function getAdminProducts(params) {
  return request({
    url: '/admin/products',
    method: 'get',
    params
  })
}

// 创建商品
export function createProduct(data) {
  return request({
    url: '/admin/products',
    method: 'post',
    data
  })
}

// 更新商品
export function updateProduct(id, data) {
  return request({
    url: `/admin/products/${id}`,
    method: 'put',
    data
  })
}

// 删除商品
export function deleteProduct(id) {
  return request({
    url: `/admin/products/${id}`,
    method: 'delete'
  })
}

// ============ 订单管理 ============

// 获取订单列表（后台）
export function getAdminOrders(params) {
  return request({
    url: '/admin/orders',
    method: 'get',
    params
  })
}

// 获取订单详情（后台）
export function getAdminOrderDetail(id) {
  return request({
    url: `/admin/orders/${id}`,
    method: 'get'
  })
}

// 更新订单状态
export function updateOrderStatus(id, data) {
  return request({
    url: `/admin/orders/${id}/status`,
    method: 'put',
    data
  })
}

// 发货
export function shipOrder(id) {
  return request({
    url: `/admin/orders/${id}/ship`,
    method: 'put'
  })
}

// ============ 分类管理 ============

// 获取分类列表（后台）
export function getAdminCategories() {
  return request({
    url: '/admin/categories',
    method: 'get'
  })
}

// 创建分类
export function createCategory(data) {
  return request({
    url: '/admin/categories',
    method: 'post',
    data
  })
}

// 更新分类
export function updateCategory(id, data) {
  return request({
    url: `/admin/categories/${id}`,
    method: 'put',
    data
  })
}

// 删除分类
export function deleteCategory(id) {
  return request({
    url: `/admin/categories/${id}`,
    method: 'delete'
  })
}

// ============ 用户管理 ============

// 获取用户列表（后台）
export function getAdminUsers(params) {
  return request({
    url: '/admin/users',
    method: 'get',
    params
  })
}

// 更新用户角色
export function updateUserRole(id, data) {
  return request({
    url: `/admin/users/${id}/role`,
    method: 'put',
    data
  })
}

// ============ 库存管理 ============

// 获取库存日志
export function getInventoryLogs(params) {
  return request({
    url: '/admin/inventory-logs',
    method: 'get',
    params
  })
}

// 调整库存
export function adjustInventory(data) {
  return request({
    url: '/admin/inventory-adjust',
    method: 'post',
    data
  })
}

// ============ 统计数据 ============

// 获取统计数据
export function getStatistics() {
  return request({
    url: '/admin/statistics',
    method: 'get'
  })
}

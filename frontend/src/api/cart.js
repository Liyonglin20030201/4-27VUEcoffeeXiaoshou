import request from '@/utils/request'

// 获取购物车列表
export function getCart() {
  return request({
    url: '/cart',
    method: 'get'
  })
}

// 添加商品到购物车
export function addToCart(data) {
  return request({
    url: '/cart',
    method: 'post',
    data
  })
}

// 更新购物车项数量
export function updateCartItem(id, data) {
  return request({
    url: `/cart/${id}`,
    method: 'put',
    data
  })
}

// 删除购物车项
export function removeCartItem(id) {
  return request({
    url: `/cart/${id}`,
    method: 'delete'
  })
}

// 清空购物车
export function clearCart() {
  return request({
    url: '/cart',
    method: 'delete'
  })
}

// 获取购物车数量
export function getCartCount() {
  return request({
    url: '/cart/count',
    method: 'get'
  })
}

import request from '@/utils/request'

// 获取商品列表
export function getProducts(params) {
  return request({
    url: '/products',
    method: 'get',
    params
  })
}

// 获取商品详情
export function getProductDetail(id) {
  return request({
    url: `/products/${id}`,
    method: 'get'
  })
}

// 获取推荐商品
export function getFeaturedProducts() {
  return request({
    url: '/products/featured',
    method: 'get'
  })
}

// 获取热销商品
export function getHotProducts() {
  return request({
    url: '/products/hot',
    method: 'get'
  })
}

// 获取新品商品
export function getNewProducts() {
  return request({
    url: '/products/new',
    method: 'get'
  })
}

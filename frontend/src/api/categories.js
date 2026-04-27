import request from '@/utils/request'

// 获取所有分类（树形结构）
export function getCategories() {
  return request({
    url: '/categories',
    method: 'get'
  })
}

// 获取分类详情
export function getCategoryDetail(id) {
  return request({
    url: `/categories/${id}`,
    method: 'get'
  })
}

// 获取分类下的商品
export function getCategoryProducts(id, params) {
  return request({
    url: `/categories/${id}/products`,
    method: 'get',
    params
  })
}

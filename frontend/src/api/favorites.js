import request from '@/utils/request'

// 获取收藏列表
export function getFavorites(params) {
  return request({
    url: '/favorites',
    method: 'get',
    params
  })
}

// 添加收藏
export function addFavorite(data) {
  return request({
    url: '/favorites',
    method: 'post',
    data
  })
}

// 取消收藏
export function removeFavorite(id) {
  return request({
    url: `/favorites/${id}`,
    method: 'delete'
  })
}

// 批量取消收藏
export function batchRemoveFavorites(data) {
  return request({
    url: '/favorites',
    method: 'delete',
    data
  })
}

// 检查商品是否已收藏
export function checkFavorite(productId) {
  return request({
    url: `/favorites/check/${productId}`,
    method: 'get'
  })
}

// 切换收藏状态
export function toggleFavorite(data) {
  return request({
    url: '/favorites/toggle',
    method: 'post',
    data
  })
}

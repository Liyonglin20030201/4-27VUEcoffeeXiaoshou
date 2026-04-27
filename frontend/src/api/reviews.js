import request from '@/utils/request'

export function getProductReviews(productId, params) {
  return request({
    url: `/reviews/product/${productId}`,
    method: 'get',
    params
  })
}

export function getMyReviews(params) {
  return request({
    url: '/reviews/my',
    method: 'get',
    params
  })
}

export function createReview(data) {
  return request({
    url: '/reviews',
    method: 'post',
    data
  })
}

export function updateReview(id, data) {
  return request({
    url: `/reviews/${id}`,
    method: 'put',
    data
  })
}

export function deleteReview(id) {
  return request({
    url: `/reviews/${id}`,
    method: 'delete'
  })
}

export function checkReviewPermission(productId) {
  return request({
    url: `/reviews/check/${productId}`,
    method: 'get'
  })
}

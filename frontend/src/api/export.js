import request from '@/utils/request'

// 导出商品列表
export function exportProducts(params) {
  return request({
    url: '/export/products',
    method: 'get',
    params,
    responseType: 'blob'
  })
}

// 导出订单列表
export function exportOrders(params) {
  return request({
    url: '/export/orders',
    method: 'get',
    params,
    responseType: 'blob'
  })
}

// 导出订单详情
export function exportOrderDetail(orderId) {
  return request({
    url: `/export/orders/detail/${orderId}`,
    method: 'get',
    responseType: 'blob'
  })
}

// 导出优惠券列表
export function exportCoupons(params) {
  return request({
    url: '/export/coupons',
    method: 'get',
    params,
    responseType: 'blob'
  })
}

// 处理导出文件下载
export function handleExport(response, filename) {
  const blob = new Blob([response.data], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  })
  
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename || `export_${Date.now()}.xlsx`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

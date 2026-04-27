import request from '@/utils/request'

// 获取操作日志列表
export function getAdminLogs(params) {
  return request({
    url: '/admin-logs',
    method: 'get',
    params
  })
}

// 获取操作日志详情
export function getAdminLogDetail(id) {
  return request({
    url: `/admin-logs/${id}`,
    method: 'get'
  })
}

// 获取统计信息
export function getAdminLogsStats(params) {
  return request({
    url: '/admin-logs/stats/summary',
    method: 'get',
    params
  })
}

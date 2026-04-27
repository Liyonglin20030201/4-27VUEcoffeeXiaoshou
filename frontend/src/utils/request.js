import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

// 创建axios实例
const service = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    // 添加token
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    console.error('响应错误:', error)
    
    if (error.response) {
      const { status, data } = error.response
      
      switch (status) {
        case 401:
          // 未授权，清除登录状态并跳转登录页
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          
          ElMessage.error(data.message || '登录已过期，请重新登录')
          
          // 如果当前不是登录页，跳转到登录页
          if (router.currentRoute.value.name !== 'Login') {
            router.push({ 
              name: 'Login', 
              query: { redirect: router.currentRoute.value.fullPath } 
            })
          }
          break
          
        case 403:
          ElMessage.error(data.message || '没有权限访问此资源')
          break
          
        case 404:
          ElMessage.error(data.message || '请求的资源不存在')
          break
          
        case 400:
          ElMessage.error(data.message || '请求参数错误')
          break
          
        case 500:
          ElMessage.error(data.message || '服务器内部错误')
          break
          
        default:
          ElMessage.error(data.message || '请求失败')
      }
    } else {
      ElMessage.error('网络错误，请检查网络连接')
    }
    
    return Promise.reject(error)
  }
)

export default service

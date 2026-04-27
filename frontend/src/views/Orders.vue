<template>
  <div class="orders-page">
    <div class="container">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item>
          <router-link to="/">首页</router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item>我的订单</el-breadcrumb-item>
      </el-breadcrumb>
      
      <div class="orders-content">
        <!-- 订单状态筛选 -->
        <div class="order-tabs">
          <el-tabs v-model="activeStatus" @tab-change="handleStatusChange">
            <el-tab-pane label="全部订单" name="">
              <template #label>
                <span>全部订单</span>
                <span class="tab-count" v-if="orderCounts.total > 0">({{ orderCounts.total }})</span>
              </template>
            </el-tab-pane>
            <el-tab-pane label="待付款" name="pending">
              <template #label>
                <span>待付款</span>
                <span class="tab-count pending" v-if="orderCounts.pending > 0">({{ orderCounts.pending }})</span>
              </template>
            </el-tab-pane>
            <el-tab-pane label="待发货" name="paid">
              <template #label>
                <span>待发货</span>
                <span class="tab-count" v-if="orderCounts.paid > 0">({{ orderCounts.paid }})</span>
              </template>
            </el-tab-pane>
            <el-tab-pane label="待收货" name="shipped">
              <template #label>
                <span>待收货</span>
                <span class="tab-count" v-if="orderCounts.shipped > 0">({{ orderCounts.shipped }})</span>
              </template>
            </el-tab-pane>
            <el-tab-pane label="已完成" name="completed">
              <template #label>
                <span>已完成</span>
                <span class="tab-count" v-if="orderCounts.completed > 0">({{ orderCounts.completed }})</span>
              </template>
            </el-tab-pane>
          </el-tabs>
        </div>
        
        <!-- 订单列表 -->
        <div class="order-list" v-loading="loading">
          <template v-if="orders.length > 0">
            <div 
              v-for="order in orders" 
              :key="order.id" 
              class="order-card"
            >
              <!-- 订单头部 -->
              <div class="order-header">
                <div class="order-info">
                  <span class="order-time">{{ formatDate(order.createdAt) }}</span>
                  <span class="order-no">订单号：{{ order.orderNo }}</span>
                </div>
                <div class="order-status" :class="order.status">
                  {{ getStatusLabel(order.status) }}
                </div>
              </div>
              
              <!-- 订单商品 -->
              <div class="order-items">
                <div 
                  v-for="item in order.items" 
                  :key="item.id" 
                  class="order-item"
                >
                  <div class="item-image">
                    <img :src="getItemImage(item)" :alt="item.productName" />
                  </div>
                  <div class="item-info">
                    <h3 class="item-name">{{ item.productName }}</h3>
                    <div class="item-options" v-if="item.selectedGrind || item.selectedRoast">
                      <span v-if="item.selectedGrind" class="option-tag">
                        研磨度: {{ getGrindLabel(item.selectedGrind) }}
                      </span>
                      <span v-if="item.selectedRoast" class="option-tag">
                        烘焙度: {{ getRoastLabel(item.selectedRoast) }}
                      </span>
                    </div>
                  </div>
                  <div class="item-price">
                    ¥{{ item.productPrice }}
                    <span v-if="item.priceAdjustment > 0" class="price-adjust">
                      (+¥{{ item.priceAdjustment }})
                    </span>
                  </div>
                  <div class="item-quantity">x{{ item.quantity }}</div>
                  <div class="item-subtotal">
                    ¥{{ item.subtotal }}
                  </div>
                </div>
              </div>
              
              <!-- 订单底部 -->
              <div class="order-footer">
                <div class="order-total">
                  <span class="total-label">订单金额：</span>
                  <span class="total-price">¥{{ order.totalAmount }}</span>
                </div>
                <div class="order-actions">
                  <router-link :to="`/orders/${order.id}`" class="action-link">
                    查看详情
                  </router-link>
                  
                  <!-- 待付款状态操作 -->
                  <template v-if="order.status === 'pending'">
                    <el-button type="primary" size="small" @click="handlePay(order)">
                      立即付款
                    </el-button>
                    <el-button size="small" @click="handleCancel(order)">
                      取消订单
                    </el-button>
                  </template>
                  
                  <!-- 待收货状态操作 -->
                  <template v-if="order.status === 'shipped'">
                    <el-button type="success" size="small" @click="handleConfirm(order)">
                      确认收货
                    </el-button>
                  </template>
                </div>
              </div>
            </div>
          </template>
          
          <!-- 空状态 -->
          <div class="empty-state" v-else>
            <el-icon class="empty-icon"><Document /></el-icon>
            <p class="empty-text">暂无订单</p>
            <el-button type="primary" @click="router.push('/products')">
              去逛逛
            </el-button>
          </div>
        </div>
        
        <!-- 分页 -->
        <div class="pagination" v-if="total > 0">
          <el-pagination
            v-model:current-page="page"
            v-model:page-size="limit"
            :page-sizes="[10, 20, 50]"
            :total="total"
            layout="total, sizes, prev, pager, next"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as orderApi from '@/api/orders'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()

const loading = ref(false)
const orders = ref([])
const total = ref(0)
const page = ref(1)
const limit = ref(10)
const activeStatus = ref('')

const orderCounts = reactive({
  total: 0,
  pending: 0,
  paid: 0,
  shipped: 0,
  completed: 0
})

// 状态标签映射
const statusLabels = {
  pending: '待付款',
  paid: '待发货',
  shipped: '待收货',
  completed: '已完成',
  cancelled: '已取消'
}

// 格式化日期
const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// 获取状态标签
const getStatusLabel = (status) => {
  return statusLabels[status] || status
}

// 获取商品图片
const getItemImage = (item) => {
  return '/images/default-product.jpg'
}

// 获取研磨度标签
const getGrindLabel = (value) => {
  const labels = {
    whole_bean: '整豆',
    coarse: '粗磨',
    medium_coarse: '中粗',
    medium: '中磨',
    medium_fine: '中细',
    fine: '细磨'
  }
  return labels[value] || value
}

// 获取烘焙度标签
const getRoastLabel = (value) => {
  const labels = {
    light: '浅度烘焙',
    medium: '中度烘焙',
    medium_dark: '中深烘焙',
    dark: '深度烘焙'
  }
  return labels[value] || value
}

// 获取订单列表
const fetchOrders = async () => {
  loading.value = true
  try {
    const params = {
      page: page.value,
      limit: limit.value
    }
    
    if (activeStatus.value) {
      params.status = activeStatus.value
    }
    
    const response = await orderApi.getOrders(params)
    orders.value = response.data.orders || []
    total.value = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取订单列表失败:', error)
    ElMessage.error('获取订单列表失败')
  } finally {
    loading.value = false
  }
}

// 状态切换
const handleStatusChange = () => {
  page.value = 1
  fetchOrders()
}

// 分页变化
const handlePageChange = () => {
  fetchOrders()
}

const handleSizeChange = () => {
  page.value = 1
  fetchOrders()
}

// 支付
const handlePay = async (order) => {
  try {
    await ElMessageBox.confirm(
      `确认支付订单 ¥${order.totalAmount}？`,
      '确认支付',
      {
        confirmButtonText: '确认支付',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    
    await orderApi.payOrder(order.id, {
      paymentMethod: 'alipay'
    })
    
    ElMessage.success('支付成功')
    fetchOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('支付失败:', error)
      const message = error.response?.data?.message || '支付失败'
      ElMessage.error(message)
    }
  }
}

// 取消订单
const handleCancel = async (order) => {
  try {
    await ElMessageBox.confirm(
      '确定要取消该订单吗？',
      '取消订单',
      {
        confirmButtonText: '确定',
        cancelButtonText: '再想想',
        type: 'warning'
      }
    )
    
    await orderApi.cancelOrder(order.id)
    
    ElMessage.success('订单已取消')
    fetchOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消订单失败:', error)
      const message = error.response?.data?.message || '取消订单失败'
      ElMessage.error(message)
    }
  }
}

// 确认收货
const handleConfirm = async (order) => {
  try {
    await ElMessageBox.confirm(
      '确认已收到商品吗？',
      '确认收货',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await orderApi.confirmOrder(order.id)
    
    ElMessage.success('确认收货成功')
    fetchOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('确认收货失败:', error)
      const message = error.response?.data?.message || '确认收货失败'
      ElMessage.error(message)
    }
  }
}

onMounted(() => {
  fetchOrders()
})
</script>

<style scoped lang="scss">
.orders-page {
  background: #f5f5f5;
  min-height: calc(100vh - 300px);
  padding-top: 20px;
  padding-bottom: 40px;
}

.breadcrumb {
  margin-bottom: 20px;
  
  :deep(.el-breadcrumb__inner) {
    color: #666;
    
    a:hover {
      color: #8B4513;
    }
  }
}

.orders-content {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
}

// 订单状态筛选
.order-tabs {
  margin-bottom: 20px;
  
  :deep(.el-tabs__item) {
    font-size: 16px;
    height: 50px;
    line-height: 50px;
  }
  
  :deep(.el-tabs__item.is-active) {
    color: #8B4513;
  }
  
  :deep(.el-tabs__active-bar) {
    background: #8B4513;
  }
  
  .tab-count {
    margin-left: 5px;
    font-size: 12px;
    color: #999;
    
    &.pending {
      color: #f56c6c;
    }
  }
}

// 订单列表
.order-list {
  .order-card {
    border: 1px solid #e5e5e5;
    border-radius: 8px;
    margin-bottom: 20px;
    
    .order-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      background: #fafafa;
      border-radius: 8px 8px 0 0;
      
      .order-info {
        display: flex;
        align-items: center;
        
        .order-time {
          font-size: 14px;
          color: #666;
          margin-right: 20px;
        }
        
        .order-no {
          font-size: 14px;
          color: #999;
        }
      }
      
      .order-status {
        font-size: 14px;
        font-weight: bold;
        
        &.pending {
          color: #f56c6c;
        }
        
        &.paid {
          color: #e6a23c;
        }
        
        &.shipped {
          color: #409eff;
        }
        
        &.completed {
          color: #67c23a;
        }
        
        &.cancelled {
          color: #999;
        }
      }
    }
    
    .order-items {
      padding: 15px 20px;
      
      .order-item {
        display: flex;
        align-items: center;
        padding: 10px 0;
        border-bottom: 1px dashed #e5e5e5;
        
        &:last-child {
          border-bottom: none;
        }
        
        .item-image {
          width: 80px;
          height: 80px;
          flex-shrink: 0;
          
          img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 4px;
          }
        }
        
        .item-info {
          flex: 2;
          padding: 0 20px;
          
          .item-name {
            font-size: 14px;
            color: #333;
            margin-bottom: 8px;
            line-height: 1.4;
          }
          
          .item-options {
            .option-tag {
              display: inline-block;
              background: #f5f5f5;
              color: #666;
              padding: 2px 8px;
              font-size: 12px;
              border-radius: 4px;
              margin-right: 10px;
            }
          }
        }
        
        .item-price,
        .item-quantity,
        .item-subtotal {
          flex: 1;
          text-align: center;
          font-size: 14px;
          color: #333;
          
          .price-adjust {
            font-size: 12px;
            color: #f56c6c;
          }
        }
        
        .item-subtotal {
          font-weight: bold;
          color: #f56c6c;
        }
      }
    }
    
    .order-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      border-top: 1px solid #e5e5e5;
      background: #fafafa;
      border-radius: 0 0 8px 8px;
      
      .order-total {
        font-size: 14px;
        
        .total-label {
          color: #666;
        }
        
        .total-price {
          font-size: 20px;
          font-weight: bold;
          color: #f56c6c;
        }
      }
      
      .order-actions {
        display: flex;
        align-items: center;
        
        .action-link {
          color: #666;
          margin-right: 20px;
          font-size: 14px;
          
          &:hover {
            color: #8B4513;
          }
        }
      }
    }
  }
}

// 空状态
.empty-state {
  text-align: center;
  padding: 60px 20px;
  
  .empty-icon {
    font-size: 80px;
    color: #ddd;
    margin-bottom: 20px;
  }
  
  .empty-text {
    font-size: 16px;
    color: #999;
    margin-bottom: 20px;
  }
}

// 分页
.pagination {
  margin-top: 30px;
  text-align: center;
}
</style>

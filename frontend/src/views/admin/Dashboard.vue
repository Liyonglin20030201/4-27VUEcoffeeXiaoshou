<template>
  <div class="dashboard-page">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card sales-card">
          <div class="card-content">
            <div class="card-icon">
              <el-icon><Money /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-value">¥{{ statistics.sales?.total?.toFixed(2) || '0.00' }}</div>
              <div class="card-label">总销售额</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card orders-card">
          <div class="card-content">
            <div class="card-icon">
              <el-icon><Document /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-value">{{ statistics.orders?.total || 0 }}</div>
              <div class="card-label">总订单数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card products-card">
          <div class="card-content">
            <div class="card-icon">
              <el-icon><Goods /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-value">{{ statistics.products?.total || 0 }}</div>
              <div class="card-label">商品总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card users-card">
          <div class="card-content">
            <div class="card-icon">
              <el-icon><User /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-value">{{ statistics.users?.total || 0 }}</div>
              <div class="card-label">注册用户</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- 订单状态统计 -->
    <el-row :gutter="20" class="order-stats">
      <el-col :span="24">
        <el-card shadow="hover" class="order-stats-card">
          <template #header>
            <div class="card-header">
              <span>订单状态统计</span>
              <el-button type="text" @click="router.push('/admin/orders')">
                查看全部 <el-icon><ArrowRight /></el-icon>
              </el-button>
            </div>
          </template>
          
          <el-row :gutter="20">
            <el-col :span="4" v-for="(count, status) in orderStatusMap" :key="status">
              <div class="status-item" :class="status">
                <div class="status-count">{{ statistics.orders?.[status] || 0 }}</div>
                <div class="status-label">{{ getStatusLabel(status) }}</div>
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- 商品和用户统计 -->
    <el-row :gutter="20" class="bottom-section">
      <!-- 商品统计 -->
      <el-col :span="12">
        <el-card shadow="hover" class="section-card">
          <template #header>
            <div class="card-header">
              <span>商品统计</span>
            </div>
          </template>
          
          <el-table :data="productStats" style="width: 100%">
            <el-table-column label="统计项" prop="name" />
            <el-table-column label="数量" prop="value" />
            <el-table-column label="操作">
              <template #default="scope">
                <el-button 
                  type="text" 
                  @click="handleProductAction(scope.row.type)"
                >
                  查看
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
      
      <!-- 快捷操作 -->
      <el-col :span="12">
        <el-card shadow="hover" class="section-card">
          <template #header>
            <div class="card-header">
              <span>快捷操作</span>
            </div>
          </template>
          
          <div class="quick-actions">
            <el-button type="primary" size="large" @click="router.push('/admin/products/add')">
              <el-icon><Plus /></el-icon>
              添加商品
            </el-button>
            <el-button type="success" size="large" @click="router.push('/admin/orders')">
              <el-icon><Document /></el-icon>
              订单管理
            </el-button>
            <el-button type="warning" size="large" @click="router.push('/admin/categories')">
              <el-icon><Menu /></el-icon>
              分类管理
            </el-button>
            <el-button type="info" size="large" @click="router.push('/admin/users')">
              <el-icon><User /></el-icon>
              用户管理
            </el-button>
            <el-button type="danger" size="large" @click="router.push('/admin/inventory')">
              <el-icon><Box /></el-icon>
              库存管理
            </el-button>
            <el-button size="large" @click="router.push('/')">
              <el-icon><HomeFilled /></el-icon>
              前台首页
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as adminApi from '@/api/admin'
import { ElMessage } from 'element-plus'

const router = useRouter()

const loading = ref(false)
const statistics = ref({
  sales: { total: 0 },
  orders: { total: 0, pending: 0, paid: 0, shipped: 0, completed: 0, cancelled: 0 },
  products: { total: 0, active: 0, outOfStock: 0 },
  users: { total: 0, member: 0, admin: 0 }
})

// 订单状态映射
const orderStatusMap = computed(() => ({
  pending: '待付款',
  paid: '待发货',
  shipped: '待收货',
  completed: '已完成',
  cancelled: '已取消'
}))

// 商品统计数据
const productStats = computed(() => [
  { name: '总商品数', value: statistics.value.products?.total || 0, type: 'all' },
  { name: '上架商品', value: statistics.value.products?.active || 0, type: 'active' },
  { name: '缺货商品', value: statistics.value.products?.outOfStock || 0, type: 'outOfStock' }
])

// 获取状态标签
const getStatusLabel = (status) => {
  const labels = {
    pending: '待付款',
    paid: '待发货',
    shipped: '待收货',
    completed: '已完成',
    cancelled: '已取消'
  }
  return labels[status] || status
}

// 获取统计数据
const fetchStatistics = async () => {
  loading.value = true
  try {
    const response = await adminApi.getStatistics()
    statistics.value = response.data.statistics || statistics.value
  } catch (error) {
    console.error('获取统计数据失败:', error)
    ElMessage.error('获取统计数据失败')
  } finally {
    loading.value = false
  }
}

// 商品统计操作
const handleProductAction = (type) => {
  switch (type) {
    case 'all':
      router.push('/admin/products')
      break
    case 'active':
      router.push('/admin/products?status=1')
      break
    case 'outOfStock':
      router.push('/admin/products')
      break
  }
}

onMounted(() => {
  fetchStatistics()
})
</script>

<style scoped lang="scss">
.dashboard-page {
  // 统计卡片
  .stats-cards {
    margin-bottom: 20px;
    
    .stats-card {
      :deep(.el-card__body) {
        padding: 20px;
      }
      
      .card-content {
        display: flex;
        align-items: center;
        
        .card-icon {
          width: 60px;
          height: 60px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 20px;
          
          .el-icon {
            font-size: 32px;
            color: #fff;
          }
        }
        
        .card-info {
          .card-value {
            font-size: 28px;
            font-weight: bold;
            color: #333;
            margin-bottom: 5px;
          }
          
          .card-label {
            font-size: 14px;
            color: #999;
          }
        }
      }
      
      &.sales-card .card-icon {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      }
      
      &.orders-card .card-icon {
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      }
      
      &.products-card .card-icon {
        background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
      }
      
      &.users-card .card-icon {
        background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
      }
    }
  }
  
  // 订单状态统计
  .order-stats {
    margin-bottom: 20px;
    
    .order-stats-card {
      :deep(.el-card__header) {
        padding: 15px 20px;
        
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-weight: bold;
        }
      }
      
      .status-item {
        text-align: center;
        padding: 20px;
        border-radius: 8px;
        
        .status-count {
          font-size: 32px;
          font-weight: bold;
          margin-bottom: 8px;
        }
        
        .status-label {
          font-size: 14px;
          color: #666;
        }
        
        &.pending .status-count { color: #f56c6c; }
        &.paid .status-count { color: #e6a23c; }
        &.shipped .status-count { color: #409eff; }
        &.completed .status-count { color: #67c23a; }
        &.cancelled .status-count { color: #909399; }
      }
    }
  }
  
  // 底部区域
  .bottom-section {
    .section-card {
      :deep(.el-card__header) {
        padding: 15px 20px;
        
        .card-header {
          font-weight: bold;
        }
      }
      
      .quick-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 15px;
        
        .el-button {
          flex: 0 0 calc(33.333% - 10px);
          min-width: 120px;
        }
      }
    }
  }
}
</style>

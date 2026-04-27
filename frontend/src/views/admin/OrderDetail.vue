<template>
  <div class="order-detail-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>订单详情</span>
          <el-button @click="router.back()">
            <el-icon><ArrowLeft /></el-icon>
            返回列表
          </el-button>
        </div>
      </template>

      <div v-loading="loading" class="order-detail">
        <template v-if="order">
          <div class="order-status-section">
            <div class="status-info">
              <el-tag :type="getStatusType(order.status)" size="large">
                {{ getStatusLabel(order.status) }}
              </el-tag>
              <span class="order-no">订单号：{{ order.orderNo }}</span>
            </div>
            <div class="status-actions">
              <el-button
                v-if="order.status === 'paid'"
                type="success"
                @click="handleShip"
              >
                <el-icon><Truck /></el-icon>
                发货
              </el-button>
              <el-button
                v-if="order.status !== 'completed' && order.status !== 'cancelled'"
                @click="handleUpdateStatus"
              >
                <el-icon><Edit /></el-icon>
                修改状态
              </el-button>
            </div>
          </div>

          <el-descriptions :column="2" border class="info-section">
            <el-descriptions-item label="下单时间">
              {{ formatDate(order.created_at) }}
            </el-descriptions-item>
            <el-descriptions-item label="支付时间">
              {{ order.paymentTime ? formatDate(order.paymentTime) : '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="发货时间">
              {{ order.shippingTime ? formatDate(order.shippingTime) : '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="完成时间">
              {{ order.completedTime ? formatDate(order.completedTime) : '-' }}
            </el-descriptions-item>
          </el-descriptions>

          <div class="section-title">收货信息</div>
          <el-descriptions :column="2" border class="info-section">
            <el-descriptions-item label="收货人">
              {{ order.contactName }}
            </el-descriptions-item>
            <el-descriptions-item label="联系电话">
              {{ order.contactPhone }}
            </el-descriptions-item>
            <el-descriptions-item label="收货地址" :span="2">
              {{ order.shippingAddress }}
            </el-descriptions-item>
          </el-descriptions>

          <div class="section-title">商品信息</div>
          <el-table :data="order.items" stripe>
            <el-table-column label="商品图片" width="100">
              <template #default="scope">
                <el-image
                  :src="getProductImage(scope.row)"
                  :preview-src-list="[getProductImage(scope.row)]"
                  fit="cover"
                  class="product-image"
                />
              </template>
            </el-table-column>
            <el-table-column label="商品名称" min-width="200">
              <template #default="scope">
                <div class="product-name">{{ scope.row.productName }}</div>
                <div class="product-options" v-if="scope.row.selectedGrind || scope.row.selectedRoast">
                  <span v-if="scope.row.selectedGrind" class="option-tag">
                    研磨度: {{ getGrindLabel(scope.row.selectedGrind) }}
                  </span>
                  <span v-if="scope.row.selectedRoast" class="option-tag">
                    烘焙度: {{ getRoastLabel(scope.row.selectedRoast) }}
                  </span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="单价" width="120">
              <template #default="scope">
                <span>¥{{ scope.row.productPrice }}</span>
                <span v-if="scope.row.priceAdjustment > 0" class="price-adjust">
                  (+¥{{ scope.row.priceAdjustment }})
                </span>
              </template>
            </el-table-column>
            <el-table-column label="数量" width="80">
              {{ scope.row.quantity }}
            </el-table-column>
            <el-table-column label="小计" width="120">
              <span class="subtotal">¥{{ scope.row.subtotal }}</span>
            </el-table-column>
          </el-table>

          <div class="price-summary">
            <div class="summary-row">
              <span class="label">商品金额：</span>
              <span class="value">¥{{ order.totalAmount }}</span>
            </div>
            <div class="summary-row total-row">
              <span class="label">订单总金额：</span>
              <span class="value">¥{{ order.totalAmount }}</span>
            </div>
          </div>
        </template>

        <el-empty v-else description="订单不存在" />
      </div>
    </el-card>

    <el-dialog v-model="statusDialogVisible" title="修改订单状态" width="400px">
      <el-form label-width="100px">
        <el-form-item label="当前状态">
          <el-tag :type="getStatusType(order?.status)">
            {{ getStatusLabel(order?.status) }}
          </el-tag>
        </el-form-item>
        <el-form-item label="新状态">
          <el-select v-model="newStatus" placeholder="请选择新状态" style="width: 100%">
            <el-option label="待付款" value="pending" />
            <el-option label="待发货" value="paid" />
            <el-option label="待收货" value="shipped" />
            <el-option label="已完成" value="completed" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="statusDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmUpdateStatus" :loading="statusUpdating">
          确认
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as adminApi from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const order = ref(null)

const statusDialogVisible = ref(false)
const newStatus = ref('')
const statusUpdating = ref(false)

const statusMap = {
  pending: { label: '待付款', type: 'danger' },
  paid: { label: '待发货', type: 'warning' },
  shipped: { label: '待收货', type: 'primary' },
  completed: { label: '已完成', type: 'success' },
  cancelled: { label: '已取消', type: 'info' }
}

const getStatusLabel = (status) => {
  return statusMap[status]?.label || status
}

const getStatusType = (status) => {
  return statusMap[status]?.type || 'info'
}

const formatDate = (date) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleString('zh-CN')
}

const getProductImage = (item) => {
  return '/images/default-product.jpg'
}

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

const getRoastLabel = (value) => {
  const labels = {
    light: '浅度烘焙',
    medium: '中度烘焙',
    medium_dark: '中深烘焙',
    dark: '深度烘焙'
  }
  return labels[value] || value
}

const fetchOrderDetail = async () => {
  loading.value = true
  try {
    const response = await adminApi.getAdminOrderDetail(route.params.id)
    order.value = response.data.order
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败')
  } finally {
    loading.value = false
  }
}

const handleShip = async () => {
  try {
    await ElMessageBox.confirm('确定要发货吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await adminApi.shipOrder(order.value.id)
    ElMessage.success('发货成功')
    fetchOrderDetail()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('发货失败:', error)
      ElMessage.error('发货失败')
    }
  }
}

const handleUpdateStatus = () => {
  newStatus.value = order.value.status
  statusDialogVisible.value = true
}

const confirmUpdateStatus = async () => {
  statusUpdating.value = true
  try {
    await adminApi.updateOrderStatus(order.value.id, { status: newStatus.value })
    ElMessage.success('状态更新成功')
    statusDialogVisible.value = false
    fetchOrderDetail()
  } catch (error) {
    console.error('状态更新失败:', error)
    const message = error.response?.data?.message || '状态更新失败'
    ElMessage.error(message)
  } finally {
    statusUpdating.value = false
  }
}

onMounted(() => {
  if (route.params.id) {
    fetchOrderDetail()
  }
})
</script>

<style scoped lang="scss">
.order-detail-page {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .order-status-section {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px;
    background: #f5f7fa;
    border-radius: 8px;
    margin-bottom: 20px;

    .status-info {
      display: flex;
      align-items: center;
      gap: 20px;

      .order-no {
        color: #666;
        font-size: 14px;
      }
    }
  }

  .section-title {
    font-size: 16px;
    font-weight: bold;
    margin: 20px 0 15px;
    color: #333;
  }

  .info-section {
    margin-bottom: 15px;
  }

  .product-image {
    width: 60px;
    height: 60px;
    border-radius: 4px;
  }

  .product-name {
    font-size: 14px;
    color: #333;
    margin-bottom: 5px;
  }

  .product-options {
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

  .price-adjust {
    font-size: 12px;
    color: #f56c6c;
  }

  .subtotal {
    color: #f56c6c;
    font-weight: bold;
  }

  .price-summary {
    margin-top: 20px;
    padding: 20px;
    background: #fafafa;
    border-radius: 8px;

    .summary-row {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 10px;
      font-size: 14px;

      .label {
        color: #666;
        margin-right: 20px;
      }

      .value {
        color: #333;
      }

      &.total-row {
        font-size: 18px;
        font-weight: bold;

        .value {
          color: #f56c6c;
        }
      }
    }
  }
}
</style>

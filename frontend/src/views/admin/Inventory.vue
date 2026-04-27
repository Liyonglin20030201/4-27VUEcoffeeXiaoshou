<template>
  <div class="inventory-page">
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="商品ID">
          <el-input v-model="searchForm.productId" placeholder="请输入商品ID" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>库存日志</span>
          <el-button type="primary" @click="handleAdjust">
            <el-icon><Plus /></el-icon>
            调整库存
          </el-button>
        </div>
      </template>

      <el-table :data="inventoryLogs" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="productId" label="商品ID" width="100" />
        <el-table-column prop="product" label="商品名称" min-width="150">
          <template #default="scope">
            {{ scope.row.product?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="changeType" label="变动类型" width="100">
          <template #default="scope">
            <el-tag :type="getChangeType(scope.row.changeType)">
              {{ getChangeLabel(scope.row.changeType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="变动数量" width="100">
          <template #default="scope">
            <span :class="scope.row.changeType === 'in' ? 'positive' : 'negative'">
              {{ scope.row.changeType === 'in' ? '+' : '-' }}{{ scope.row.quantity }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="beforeQuantity" label="变动前" width="100" />
        <el-table-column prop="afterQuantity" label="变动后" width="100" />
        <el-table-column prop="orderId" label="关联订单" width="120">
          <template #default="scope">
            {{ scope.row.orderId || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="150" />
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.limit"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="fetchLogs"
        @current-change="fetchLogs"
        class="pagination"
      />
    </el-card>

    <el-dialog v-model="adjustDialogVisible" title="调整库存" width="500px">
      <el-form
        ref="adjustFormRef"
        :model="adjustForm"
        :rules="adjustRules"
        label-width="100px"
      >
        <el-form-item label="商品ID" prop="productId">
          <el-input-number v-model="adjustForm.productId" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="调整类型">
          <el-radio-group v-model="adjustForm.changeType">
            <el-radio value="in">增加库存</el-radio>
            <el-radio value="out">减少库存</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="调整数量" prop="quantity">
          <el-input-number v-model="adjustForm.quantity" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input
            v-model="adjustForm.reason"
            type="textarea"
            :rows="2"
            placeholder="请输入调整原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleAdjustSubmit" :loading="adjustSubmitting">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import * as adminApi from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const inventoryLogs = ref([])

const searchForm = reactive({
  productId: null
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const adjustDialogVisible = ref(false)
const adjustSubmitting = ref(false)
const adjustFormRef = ref(null)

const adjustForm = reactive({
  productId: null,
  changeType: 'in',
  quantity: 1,
  reason: '后台调整'
})

const adjustRules = {
  productId: [
    { required: true, message: '请输入商品ID', trigger: 'blur' }
  ],
  quantity: [
    { required: true, message: '请输入调整数量', trigger: 'blur' }
  ]
}

const changeTypeMap = {
  in: { label: '入库', type: 'success' },
  out: { label: '出库', type: 'danger' },
  adjust: { label: '调整', type: 'warning' }
}

const getChangeLabel = (type) => {
  return changeTypeMap[type]?.label || type
}

const getChangeType = (type) => {
  return changeTypeMap[type]?.type || 'info'
}

const formatDate = (date) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleString('zh-CN')
}

const fetchLogs = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit
    }
    if (searchForm.productId) {
      params.productId = searchForm.productId
    }

    const response = await adminApi.getInventoryLogs(params)
    inventoryLogs.value = response.data.inventoryLogs || []
    pagination.total = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取库存日志失败:', error)
    ElMessage.error('获取库存日志失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchLogs()
}

const handleReset = () => {
  searchForm.productId = null
  pagination.page = 1
  fetchLogs()
}

const handleAdjust = () => {
  adjustForm.productId = null
  adjustForm.changeType = 'in'
  adjustForm.quantity = 1
  adjustForm.reason = '后台调整'
  adjustDialogVisible.value = true
}

const handleAdjustSubmit = async () => {
  if (!adjustFormRef.value) return

  await adjustFormRef.value.validate(async (valid) => {
    if (valid) {
      adjustSubmitting.value = true
      try {
        const quantity = adjustForm.changeType === 'in' 
          ? adjustForm.quantity 
          : -adjustForm.quantity

        await adminApi.adjustInventory({
          productId: adjustForm.productId,
          quantity,
          reason: adjustForm.reason
        })

        ElMessage.success('库存调整成功')
        adjustDialogVisible.value = false
        fetchLogs()
      } catch (error) {
        console.error('库存调整失败:', error)
        const message = error.response?.data?.message || '库存调整失败'
        ElMessage.error(message)
      } finally {
        adjustSubmitting.value = false
      }
    }
  })
}

onMounted(() => {
  fetchLogs()
})
</script>

<style scoped lang="scss">
.inventory-page {
  .search-card {
    margin-bottom: 20px;
  }

  .table-card {
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  }

  .positive {
    color: #67c23a;
    font-weight: bold;
  }

  .negative {
    color: #f56c6c;
    font-weight: bold;
  }

  .pagination {
    margin-top: 20px;
    justify-content: flex-end;
    display: flex;
  }
}
</style>

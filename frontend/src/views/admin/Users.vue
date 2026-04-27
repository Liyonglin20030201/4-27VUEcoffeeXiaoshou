<template>
  <div class="users-page">
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="用户角色">
          <el-select v-model="searchForm.role" placeholder="全部角色" clearable>
            <el-option label="游客" value="guest" />
            <el-option label="会员" value="member" />
            <el-option label="管理员" value="admin" />
          </el-select>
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
          <span>用户列表</span>
        </div>
      </template>

      <el-table :data="users" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="email" label="邮箱" width="180" />
        <el-table-column prop="role" label="角色" width="100">
          <template #default="scope">
            <el-tag :type="getRoleType(scope.row.role)">
              {{ getRoleLabel(scope.row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="avatar" label="头像" width="80">
          <template #default="scope">
            <el-avatar :size="40" :src="scope.row.avatar">
              <el-icon><UserFilled /></el-icon>
            </el-avatar>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-dropdown @command="(cmd) => handleChangeRole(scope.row, cmd)" trigger="click">
              <el-button type="primary" link>
                <el-icon><User /></el-icon>
                修改角色
                <el-icon><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    :disabled="scope.row.role === 'guest'"
                    command="guest"
                  >
                    设置为游客
                  </el-dropdown-item>
                  <el-dropdown-item
                    :disabled="scope.row.role === 'member'"
                    command="member"
                  >
                    设置为会员
                  </el-dropdown-item>
                  <el-dropdown-item
                    :disabled="scope.row.role === 'admin'"
                    command="admin"
                  >
                    设置为管理员
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.limit"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="fetchUsers"
        @current-change="fetchUsers"
        class="pagination"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import * as adminApi from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const users = ref([])

const searchForm = reactive({
  role: null
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const roleMap = {
  guest: { label: '游客', type: 'info' },
  member: { label: '会员', type: 'success' },
  admin: { label: '管理员', type: 'warning' }
}

const getRoleLabel = (role) => {
  return roleMap[role]?.label || role
}

const getRoleType = (role) => {
  return roleMap[role]?.type || 'info'
}

const formatDate = (date) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleString('zh-CN')
}

const fetchUsers = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit
    }
    if (searchForm.role) {
      params.role = searchForm.role
    }

    const response = await adminApi.getAdminUsers(params)
    users.value = response.data.users || []
    pagination.total = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取用户列表失败:', error)
    ElMessage.error('获取用户列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchUsers()
}

const handleReset = () => {
  searchForm.role = null
  pagination.page = 1
  fetchUsers()
}

const handleChangeRole = async (row, newRole) => {
  try {
    await ElMessageBox.confirm(
      `确定要将用户"${row.username}"设置为${getRoleLabel(newRole)}吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await adminApi.updateUserRole(row.id, { role: newRole })
    ElMessage.success('角色修改成功')
    fetchUsers()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('修改角色失败:', error)
      ElMessage.error('修改角色失败')
    }
  }
}

onMounted(() => {
  fetchUsers()
})
</script>

<style scoped lang="scss">
.users-page {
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

  .pagination {
    margin-top: 20px;
    justify-content: flex-end;
    display: flex;
  }
}
</style>

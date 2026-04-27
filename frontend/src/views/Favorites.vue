<template>
  <div class="favorites-page">
    <div class="container">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item>
          <router-link to="/">首页</router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item>我的收藏</el-breadcrumb-item>
      </el-breadcrumb>
      
      <div class="favorites-content">
        <!-- 批量操作 -->
        <div class="favorites-header" v-if="favorites.length > 0">
          <div class="batch-actions">
            <el-checkbox v-model="isAllSelected" @change="handleSelectAll">
              全选
            </el-checkbox>
            <el-button 
              type="danger" 
              size="small" 
              :disabled="selectedIds.length === 0"
              @click="handleBatchDelete"
            >
              批量删除
            </el-button>
          </div>
          <div class="favorites-count">
            共 <span class="highlight">{{ total }}</span> 件收藏商品
          </div>
        </div>
        
        <!-- 收藏列表 -->
        <div class="favorites-list" v-loading="loading">
          <template v-if="favorites.length > 0">
            <div 
              v-for="item in favorites" 
              :key="item.id" 
              class="favorite-item"
            >
              <div class="item-select">
                <el-checkbox 
                  :model-value="selectedIds.includes(item.id)"
                  @change="(val) => handleItemSelect(item.id, val)"
                />
              </div>
              
              <div class="item-image">
                <router-link :to="`/products/${item.productId}`">
                  <img :src="item.product?.image || '/images/default-product.jpg'" :alt="item.product?.name" />
                </router-link>
              </div>
              
              <div class="item-info">
                <router-link :to="`/products/${item.productId}`" class="item-name">
                  {{ item.product?.name }}
                </router-link>
                <p class="item-desc">{{ item.product?.description }}</p>
                <div class="item-price">
                  <span class="current-price">¥{{ item.product?.price || 0 }}</span>
                  <span class="original-price" v-if="item.product?.originalPrice">
                    ¥{{ item.product.originalPrice }}
                  </span>
                </div>
                <div class="item-meta">
                  <span class="sales">已售{{ item.product?.sales || 0 }}件</span>
                  <span class="stock" :class="{ 'out-of-stock': item.product?.stock === 0 }">
                    {{ item.product?.stock > 0 ? `库存${item.product.stock}件` : '缺货' }}
                  </span>
                </div>
              </div>
              
              <div class="item-actions">
                <el-button 
                  type="primary" 
                  size="small"
                  :disabled="item.product?.stock === 0"
                  @click="handleAddToCart(item)"
                >
                  加入购物车
                </el-button>
                <el-button 
                  type="danger" 
                  size="small"
                  text
                  @click="handleRemoveFavorite(item)"
                >
                  取消收藏
                </el-button>
              </div>
            </div>
          </template>
          
          <!-- 空状态 -->
          <div class="empty-state" v-else>
            <el-icon class="empty-icon"><Heart /></el-icon>
            <p class="empty-text">暂无收藏商品</p>
            <p class="empty-tip">快去浏览商品，收藏喜欢的商品吧~</p>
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
            :page-sizes="[12, 24, 48]"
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
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as favoriteApi from '@/api/favorites'
import * as cartApi from '@/api/cart'
import { useCartStore } from '@/stores/user'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const cartStore = useCartStore()

const loading = ref(false)
const favorites = ref([])
const total = ref(0)
const page = ref(1)
const limit = ref(12)
const selectedIds = ref([])

// 是否全选
const isAllSelected = computed({
  get: () => favorites.value.length > 0 && selectedIds.value.length === favorites.value.length,
  set: (val) => {
    if (val) {
      selectedIds.value = favorites.value.map(item => item.id)
    } else {
      selectedIds.value = []
    }
  }
})

// 获取收藏列表
const fetchFavorites = async () => {
  loading.value = true
  try {
    const params = {
      page: page.value,
      limit: limit.value
    }
    
    const response = await favoriteApi.getFavorites(params)
    favorites.value = response.data.favorites || []
    total.value = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取收藏列表失败:', error)
    ElMessage.error('获取收藏列表失败')
  } finally {
    loading.value = false
  }
}

// 全选切换
const handleSelectAll = (val) => {
  if (val) {
    selectedIds.value = favorites.value.map(item => item.id)
  } else {
    selectedIds.value = []
  }
}

// 单个商品选择
const handleItemSelect = (id, selected) => {
  if (selected) {
    if (!selectedIds.value.includes(id)) {
      selectedIds.value.push(id)
    }
  } else {
    const index = selectedIds.value.indexOf(id)
    if (index > -1) {
      selectedIds.value.splice(index, 1)
    }
  }
}

// 分页变化
const handlePageChange = () => {
  selectedIds.value = []
  fetchFavorites()
}

const handleSizeChange = () => {
  page.value = 1
  selectedIds.value = []
  fetchFavorites()
}

// 批量删除
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的商品')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedIds.value.length} 件商品吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await favoriteApi.batchRemoveFavorites({
      ids: selectedIds.value
    })
    
    selectedIds.value = []
    ElMessage.success('删除成功')
    fetchFavorites()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 取消单个收藏
const handleRemoveFavorite = async (item) => {
  try {
    await ElMessageBox.confirm(
      '确定要取消收藏该商品吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await favoriteApi.removeFavorite(item.id)
    
    // 从选中列表中移除
    const index = selectedIds.value.indexOf(item.id)
    if (index > -1) {
      selectedIds.value.splice(index, 1)
    }
    
    ElMessage.success('已取消收藏')
    fetchFavorites()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消收藏失败:', error)
      ElMessage.error('操作失败')
    }
  }
}

// 加入购物车
const handleAddToCart = async (item) => {
  if (item.product?.stock === 0) {
    ElMessage.warning('商品已缺货')
    return
  }
  
  try {
    await cartApi.addToCart({
      productId: item.productId,
      quantity: 1
    })
    
    await cartStore.fetchCartCount()
    ElMessage.success('已添加到购物车')
  } catch (error) {
    console.error('添加到购物车失败:', error)
    const message = error.response?.data?.message || '添加失败'
    ElMessage.error(message)
  }
}

onMounted(() => {
  fetchFavorites()
})
</script>

<style scoped lang="scss">
.favorites-page {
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

.favorites-content {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
}

.favorites-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 15px;
  border-bottom: 1px solid #e5e5e5;
  margin-bottom: 20px;
  
  .batch-actions {
    display: flex;
    align-items: center;
    gap: 15px;
  }
  
  .favorites-count {
    font-size: 14px;
    color: #666;
    
    .highlight {
      font-weight: bold;
      color: #8B4513;
    }
  }
}

.favorites-list {
  .favorite-item {
    display: flex;
    align-items: center;
    padding: 20px;
    border: 1px solid #e5e5e5;
    border-radius: 8px;
    margin-bottom: 15px;
    transition: box-shadow 0.3s;
    
    &:hover {
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    }
    
    .item-select {
      width: 40px;
      flex-shrink: 0;
    }
    
    .item-image {
      width: 120px;
      height: 120px;
      flex-shrink: 0;
      margin-right: 20px;
      
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 4px;
      }
    }
    
    .item-info {
      flex: 1;
      padding-right: 20px;
      
      .item-name {
        font-size: 16px;
        color: #333;
        margin-bottom: 10px;
        line-height: 1.4;
        display: block;
        
        &:hover {
          color: #8B4513;
        }
      }
      
      .item-desc {
        font-size: 13px;
        color: #666;
        margin-bottom: 12px;
        line-height: 1.5;
        height: 40px;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
      }
      
      .item-price {
        margin-bottom: 10px;
        
        .current-price {
          font-size: 20px;
          font-weight: bold;
          color: #f56c6c;
        }
        
        .original-price {
          font-size: 14px;
          color: #999;
          text-decoration: line-through;
          margin-left: 10px;
        }
      }
      
      .item-meta {
        display: flex;
        gap: 20px;
        font-size: 13px;
        color: #999;
        
        .stock.out-of-stock {
          color: #f56c6c;
        }
      }
    }
    
    .item-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex-shrink: 0;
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
    font-size: 18px;
    color: #666;
    margin-bottom: 10px;
  }
  
  .empty-tip {
    font-size: 14px;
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

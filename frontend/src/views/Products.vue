<template>
  <div class="products-page">
    <div class="container">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item>
          <router-link to="/">首页</router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item v-if="currentCategory">
          {{ currentCategory.name }}
        </el-breadcrumb-item>
        <el-breadcrumb-item v-else-if="keyword">
          搜索: "{{ keyword }}"
        </el-breadcrumb-item>
        <el-breadcrumb-item v-else>
          全部商品
        </el-breadcrumb-item>
      </el-breadcrumb>
      
      <div class="products-main">
        <!-- 筛选侧边栏 -->
        <div class="filter-sidebar">
          <!-- 分类筛选 -->
          <div class="filter-section">
            <h3 class="filter-title">商品分类</h3>
            <div class="filter-options">
              <div 
                class="filter-item" 
                :class="{ active: !categoryId }"
                @click="handleCategoryChange(null)"
              >
                全部
              </div>
              <div 
                v-for="category in categories" 
                :key="category.id"
                class="filter-item"
                :class="{ active: categoryId === category.id }"
                @click="handleCategoryChange(category.id)"
              >
                {{ category.name }}
                <span class="item-count">({{ category.productCount || 0 }})</span>
              </div>
            </div>
          </div>
          
          <!-- 价格筛选 -->
          <div class="filter-section">
            <h3 class="filter-title">价格区间</h3>
            <div class="filter-options">
              <div 
                class="filter-item" 
                :class="{ active: !priceRange }"
                @click="handlePriceChange(null)"
              >
                全部
              </div>
              <div 
                v-for="(range, index) in priceRanges" 
                :key="index"
                class="filter-item"
                :class="{ active: priceRange === range.value }"
                @click="handlePriceChange(range.value)"
              >
                {{ range.label }}
              </div>
            </div>
          </div>
          
          <!-- 其他筛选 -->
          <div class="filter-section">
            <h3 class="filter-title">其他筛选</h3>
            <div class="filter-options">
              <el-checkbox v-model="filterOptions.isFeatured" @change="handleFilterChange">
                推荐商品
              </el-checkbox>
              <el-checkbox v-model="filterOptions.inStock" @change="handleFilterChange">
                有货
              </el-checkbox>
            </div>
          </div>
        </div>
        
        <!-- 商品列表 -->
        <div class="products-content">
          <!-- 排序和视图切换 -->
          <div class="sort-bar">
            <div class="sort-options">
              <span class="sort-label">排序：</span>
              <el-radio-group v-model="sortBy" size="small" @change="handleSortChange">
                <el-radio-button value="created_at_desc">最新</el-radio-button>
                <el-radio-button value="sales_desc">销量</el-radio-button>
                <el-radio-button value="price_asc">价格升序</el-radio-button>
                <el-radio-button value="price_desc">价格降序</el-radio-button>
              </el-radio-group>
            </div>
            <div class="sort-info">
              共 <span class="highlight">{{ total }}</span> 件商品
            </div>
          </div>
          
          <!-- 商品列表 -->
          <div class="product-list" v-loading="loading">
            <template v-if="products.length > 0">
              <div 
                v-for="product in products" 
                :key="product.id" 
                class="product-card-wrapper"
              >
                <router-link :to="`/products/${product.id}`" class="product-card">
                  <div class="product-image">
                    <img :src="product.image || '/images/default-product.jpg'" :alt="product.name" />
                    <div class="product-tag" v-if="product.originalPrice && product.price < product.originalPrice">
                      特惠
                    </div>
                    <div class="product-actions">
                      <el-button 
                        type="primary" 
                        size="small" 
                        circle
                        @click.stop="handleAddToCart(product)"
                        v-if="userStore.isLoggedIn"
                      >
                        <el-icon><ShoppingCart /></el-icon>
                      </el-button>
                      <el-button 
                        type="warning" 
                        size="small" 
                        circle
                        @click.stop="handleToggleFavorite(product)"
                        v-if="userStore.isLoggedIn"
                      >
                        <el-icon><Heart /></el-icon>
                      </el-button>
                    </div>
                  </div>
                  <div class="product-info">
                    <h3 class="product-name">{{ product.name }}</h3>
                    <div class="product-price">
                      <span class="current-price">¥{{ product.price }}</span>
                      <span class="original-price" v-if="product.originalPrice">¥{{ product.originalPrice }}</span>
                    </div>
                    <div class="product-meta">
                      <span class="sales">已售{{ product.sales }}件</span>
                      <span class="stock" :class="{ 'out-of-stock': product.stock === 0 }">
                        {{ product.stock > 0 ? `库存${product.stock}件` : '缺货' }}
                      </span>
                    </div>
                  </div>
                </router-link>
              </div>
            </template>
            
            <!-- 空状态 -->
            <div class="empty-state" v-else>
              <el-icon class="empty-icon"><Search /></el-icon>
              <p>没有找到相关商品</p>
              <el-button type="primary" @click="resetFilters">
                清除筛选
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
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handlePageChange"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore, useCartStore } from '@/stores/user'
import * as productApi from '@/api/products'
import * as categoryApi from '@/api/categories'
import * as cartApi from '@/api/cart'
import * as favoriteApi from '@/api/favorites'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

// 商品数据
const products = ref([])
const categories = ref([])
const loading = ref(false)
const total = ref(0)

// 分页和筛选
const page = ref(1)
const limit = ref(12)
const sortBy = ref('created_at_desc')
const categoryId = ref(null)
const keyword = ref('')
const priceRange = ref(null)

const filterOptions = reactive({
  isFeatured: false,
  inStock: false
})

// 当前分类信息
const currentCategory = ref(null)

// 价格区间选项
const priceRanges = [
  { label: '0-50元', value: '0-50' },
  { label: '50-100元', value: '50-100' },
  { label: '100-200元', value: '100-200' },
  { label: '200元以上', value: '200-' }
]

// 获取商品列表
const fetchProducts = async () => {
  loading.value = true
  try {
    const params = {
      page: page.value,
      limit: limit.value,
      sortBy: sortBy.value
    }
    
    if (categoryId.value) {
      params.categoryId = categoryId.value
    }
    
    if (keyword.value) {
      params.keyword = keyword.value
    }
    
    if (filterOptions.isFeatured) {
      params.isFeatured = true
    }
    
    const response = await productApi.getProducts(params)
    products.value = response.data.products || []
    total.value = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取商品列表失败:', error)
    ElMessage.error('获取商品列表失败')
  } finally {
    loading.value = false
  }
}

// 获取分类列表
const fetchCategories = async () => {
  try {
    const response = await categoryApi.getCategories()
    categories.value = response.data.categories || []
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

// 获取分类详情
const fetchCategoryDetail = async (id) => {
  if (!id) {
    currentCategory.value = null
    return
  }
  
  try {
    const response = await categoryApi.getCategoryDetail(id)
    currentCategory.value = response.data.category
  } catch (error) {
    console.error('获取分类详情失败:', error)
  }
}

// 分类切换
const handleCategoryChange = (id) => {
  categoryId.value = id
  page.value = 1
  fetchCategoryDetail(id)
  
  // 更新URL
  if (id) {
    router.push({ query: { ...route.query, categoryId: id, page: undefined } })
  } else {
    const { categoryId: _, page: __, ...restQuery } = route.query
    router.push({ query: restQuery })
  }
  
  fetchProducts()
}

// 价格切换
const handlePriceChange = (value) => {
  priceRange.value = value
  page.value = 1
  fetchProducts()
}

// 筛选切换
const handleFilterChange = () => {
  page.value = 1
  fetchProducts()
}

// 排序切换
const handleSortChange = () => {
  page.value = 1
  fetchProducts()
}

// 分页变化
const handlePageChange = () => {
  fetchProducts()
}

const handleSizeChange = () => {
  page.value = 1
  fetchProducts()
}

// 重置筛选
const resetFilters = () => {
  categoryId.value = null
  keyword.value = ''
  priceRange.value = null
  filterOptions.isFeatured = false
  filterOptions.inStock = false
  sortBy.value = 'created_at_desc'
  page.value = 1
  
  router.push({ path: '/products', query: {} })
  fetchProducts()
}

// 添加到购物车
const handleAddToCart = async (product) => {
  if (product.stock === 0) {
    ElMessage.warning('商品已缺货')
    return
  }
  
  try {
    await cartApi.addToCart({
      productId: product.id,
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

// 切换收藏
const handleToggleFavorite = async (product) => {
  try {
    const response = await favoriteApi.toggleFavorite({ productId: product.id })
    ElMessage.success(response.data.isFavorite ? '已添加到收藏' : '已取消收藏')
  } catch (error) {
    console.error('切换收藏失败:', error)
    const message = error.response?.data?.message || '操作失败'
    ElMessage.error(message)
  }
}

// 监听路由参数变化
watch(
  () => route.query,
  (query) => {
    if (query.categoryId) {
      categoryId.value = parseInt(query.categoryId)
      fetchCategoryDetail(categoryId.value)
    } else {
      categoryId.value = null
      currentCategory.value = null
    }
    
    if (query.keyword) {
      keyword.value = query.keyword
    } else {
      keyword.value = ''
    }
    
    if (query.page) {
      page.value = parseInt(query.page)
    } else {
      page.value = 1
    }
    
    fetchProducts()
  },
  { immediate: true }
)

onMounted(() => {
  fetchCategories()
})
</script>

<style scoped lang="scss">
.products-page {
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

.products-main {
  display: flex;
  gap: 20px;
}

// 筛选侧边栏
.filter-sidebar {
  width: 220px;
  flex-shrink: 0;
  
  .filter-section {
    background: #fff;
    border-radius: 8px;
    padding: 15px;
    margin-bottom: 15px;
    
    .filter-title {
      font-size: 14px;
      font-weight: bold;
      color: #333;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e5e5e5;
    }
    
    .filter-options {
      .filter-item {
        padding: 8px 10px;
        font-size: 13px;
        color: #666;
        cursor: pointer;
        border-radius: 4px;
        margin-bottom: 5px;
        transition: all 0.3s;
        
        &:hover {
          background: #f5f5f5;
          color: #8B4513;
        }
        
        &.active {
          background: #8B4513;
          color: #fff;
          
          .item-count {
            color: rgba(255, 255, 255, 0.8);
          }
        }
        
        .item-count {
          color: #999;
          margin-left: 5px;
        }
      }
      
      .el-checkbox {
        display: block;
        margin-bottom: 10px;
        
        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }
}

// 商品内容区
.products-content {
  flex: 1;
  
  .sort-bar {
    background: #fff;
    border-radius: 8px;
    padding: 15px 20px;
    margin-bottom: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .sort-options {
      display: flex;
      align-items: center;
      
      .sort-label {
        font-size: 14px;
        color: #666;
        margin-right: 10px;
      }
    }
    
    .sort-info {
      font-size: 14px;
      color: #666;
      
      .highlight {
        color: #8B4513;
        font-weight: bold;
      }
    }
  }
  
  .product-list {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    
    .product-card-wrapper {
      position: relative;
    }
    
    .product-card {
      background: #fff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
      transition: box-shadow 0.3s, transform 0.3s;
      
      &:hover {
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        transform: translateY(-5px);
        
        .product-actions {
          opacity: 1;
        }
      }
      
      .product-image {
        position: relative;
        height: 200px;
        overflow: hidden;
        
        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s;
        }
        
        &:hover img {
          transform: scale(1.05);
        }
        
        .product-tag {
          position: absolute;
          top: 10px;
          right: 10px;
          background: #f56c6c;
          color: #fff;
          padding: 4px 10px;
          font-size: 12px;
          border-radius: 4px;
        }
        
        .product-actions {
          position: absolute;
          bottom: 10px;
          right: 10px;
          opacity: 0;
          transition: opacity 0.3s;
          
          .el-button {
            margin-left: 5px;
          }
        }
      }
      
      .product-info {
        padding: 15px;
        
        .product-name {
          font-size: 14px;
          color: #333;
          margin-bottom: 10px;
          height: 40px;
          line-height: 1.4;
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }
        
        .product-price {
          display: flex;
          align-items: baseline;
          margin-bottom: 10px;
          
          .current-price {
            font-size: 18px;
            font-weight: bold;
            color: #f56c6c;
          }
          
          .original-price {
            font-size: 12px;
            color: #999;
            text-decoration: line-through;
            margin-left: 8px;
          }
        }
        
        .product-meta {
          display: flex;
          justify-content: space-between;
          font-size: 12px;
          color: #999;
          
          .stock.out-of-stock {
            color: #f56c6c;
          }
        }
      }
    }
  }
  
  .empty-state {
    grid-column: 1 / -1;
    text-align: center;
    padding: 60px 20px;
    
    .empty-icon {
      font-size: 80px;
      color: #ddd;
      margin-bottom: 20px;
    }
    
    p {
      font-size: 16px;
      color: #999;
      margin-bottom: 20px;
    }
  }
  
  .pagination {
    margin-top: 30px;
    text-align: center;
  }
}
</style>

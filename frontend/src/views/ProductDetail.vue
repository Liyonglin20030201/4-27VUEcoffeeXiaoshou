<template>
  <div class="product-detail-page">
    <div class="container">
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item>
          <router-link to="/">首页</router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item v-if="product?.category">
          <router-link :to="`/products?categoryId=${product.category.id}`">
            {{ product.category.name }}
          </router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item>
          {{ product?.name || '商品详情' }}
        </el-breadcrumb-item>
      </el-breadcrumb>
      
      <div class="product-detail" v-loading="loading">
        <div class="product-gallery">
          <div class="main-image">
            <img :src="product?.image || '/images/default-product.jpg'" :alt="product?.name" />
          </div>
        </div>
        
        <div class="product-info">
          <div class="product-header">
            <h1 class="product-name">{{ product?.name }}</h1>
            <p class="product-desc">{{ product?.description }}</p>
          </div>
          
          <div class="product-price-section">
            <div class="price-row">
              <span class="price-label">售价</span>
              <span class="current-price">¥{{ displayPrice.toFixed(2) }}</span>
              <span class="original-price" v-if="currentPriceAdjustment > 0">
                (基础价 ¥{{ product?.price }} + 选项调整 +¥{{ currentPriceAdjustment.toFixed(2) }})
              </span>
              <span class="original-price" v-else-if="product?.originalPrice">
                ¥{{ product.originalPrice }}
              </span>
              <span class="discount-tag" v-if="product?.originalPrice && product.price < product.originalPrice">
                {{ Math.round((1 - product.price / product.originalPrice) * 100) }}折
              </span>
            </div>
          </div>
          
          <div class="product-specs">
            <div class="spec-item">
              <span class="spec-label">销量</span>
              <span class="spec-value">{{ product?.sales }}件</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">库存</span>
              <span class="spec-value" :class="{ 'out-of-stock': product?.stock === 0 }">
                {{ product?.stock > 0 ? `${product.stock}件` : '缺货' }}
              </span>
            </div>
            <div class="spec-item">
              <span class="spec-label">商品编号</span>
              <span class="spec-value">#{{ product?.id }}</span>
            </div>
            <div class="spec-item" v-if="ratingInfo?.totalCount > 0">
              <span class="spec-label">评分</span>
              <span class="spec-value rating-score">
                <el-rate v-model="starRating" disabled show-score text-color="#ff9900" score-template="{value}分" />
                <span class="review-count">({{ ratingInfo.totalCount }}人评价)</span>
              </span>
            </div>
          </div>
          
          <div class="product-options" v-if="options?.grind?.length > 0">
            <div class="option-section">
              <span class="option-label">研磨度：</span>
              <div class="option-values">
                <el-radio-group v-model="selectedOptions.grind" size="small">
                  <el-radio-button 
                    v-for="option in options.grind" 
                    :key="option.id"
                    :value="option.optionValue"
                  >
                    {{ option.optionName }}
                    <span v-if="option.priceAdjustment > 0" class="price-adjust">
                      +¥{{ option.priceAdjustment }}
                    </span>
                  </el-radio-button>
                </el-radio-group>
              </div>
            </div>
          </div>
          
          <div class="product-options" v-if="options?.roast?.length > 0">
            <div class="option-section">
              <span class="option-label">烘焙度：</span>
              <div class="option-values">
                <el-radio-group v-model="selectedOptions.roast" size="small">
                  <el-radio-button 
                    v-for="option in options.roast" 
                    :key="option.id"
                    :value="option.optionValue"
                  >
                    {{ option.optionName }}
                    <span v-if="option.priceAdjustment > 0" class="price-adjust">
                      +¥{{ option.priceAdjustment }}
                    </span>
                  </el-radio-button>
                </el-radio-group>
              </div>
            </div>
          </div>
          
          <div class="quantity-section">
            <span class="quantity-label">数量：</span>
            <el-input-number
              v-model="quantity"
              :min="1"
              :max="product?.stock || 100"
              :disabled="product?.stock === 0"
            />
            <span class="stock-tip" v-if="product?.stock > 0 && product.stock <= 10">
              仅剩{{ product.stock }}件
            </span>
          </div>
          
          <div class="action-buttons">
            <el-button 
              type="primary" 
              size="large" 
              class="add-cart-btn"
              :loading="addToCartLoading"
              :disabled="product?.stock === 0"
              @click="handleAddToCart"
            >
              <el-icon><ShoppingCart /></el-icon>
              加入购物车
            </el-button>
            <el-button 
              type="warning" 
              size="large" 
              class="buy-now-btn"
              :disabled="product?.stock === 0"
              @click="handleBuyNow"
            >
              立即购买
            </el-button>
            <el-button 
              :type="isFavorite ? 'danger' : 'default'"
              size="large"
              class="favorite-btn"
              :loading="favoriteLoading"
              @click="handleToggleFavorite"
              v-if="userStore.isLoggedIn"
            >
              <el-icon><Heart :filled="isFavorite" /></el-icon>
              {{ isFavorite ? '已收藏' : '收藏' }}
            </el-button>
          </div>
          
          <div class="service-guarantee">
            <div class="guarantee-item">
              <el-icon><Promotion /></el-icon>
              <span>正品保障</span>
            </div>
            <div class="guarantee-item">
              <el-icon><Truck /></el-icon>
              <span>免费配送</span>
            </div>
            <div class="guarantee-item">
              <el-icon><Refund /></el-icon>
              <span>7天无理由</span>
            </div>
            <div class="guarantee-item">
              <el-icon><Service /></el-icon>
              <span>售后保障</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="product-tabs">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="商品详情" name="detail">
            <div class="tab-content">
              <h3>商品介绍</h3>
              <p>{{ product?.description }}</p>
              
              <h3 v-if="options?.grind?.length > 0">研磨度说明</h3>
              <div class="option-explain" v-if="options?.grind?.length > 0">
                <div v-for="option in options.grind" :key="option.id" class="explain-item">
                  <strong>{{ option.optionName }}</strong>
                  <span v-if="option.optionValue === 'coarse'">：适合法压壶、冷萃等</span>
                  <span v-if="option.optionValue === 'medium_coarse'">：适合手冲、滤杯等</span>
                  <span v-if="option.optionValue === 'medium'">：适合虹吸壶、爱乐压等</span>
                  <span v-if="option.optionValue === 'medium_fine'">：适合爱乐压、手冲等</span>
                  <span v-if="option.optionValue === 'fine'">：适合意式咖啡机、摩卡壶等</span>
                  <span v-if="option.optionValue === 'whole_bean'">：整颗咖啡豆，需要自行研磨</span>
                </div>
              </div>
              
              <h3 v-if="options?.roast?.length > 0">烘焙度说明</h3>
              <div class="option-explain" v-if="options?.roast?.length > 0">
                <div v-for="option in options.roast" :key="option.id" class="explain-item">
                  <strong>{{ option.optionName }}</strong>
                  <span v-if="option.optionValue === 'light'">：浅度烘焙，保留更多咖啡豆本身的风味，酸度较高</span>
                  <span v-if="option.optionValue === 'medium'">：中度烘焙，平衡的酸度和苦味，适合大多数人</span>
                  <span v-if="option.optionValue === 'medium_dark'">：中深烘焙，苦味逐渐明显，焦糖风味</span>
                  <span v-if="option.optionValue === 'dark'">：深度烘焙，浓郁的苦味和烟熏味，适合意式咖啡</span>
                </div>
              </div>
            </div>
          </el-tab-pane>
          <el-tab-pane label="规格参数" name="specs">
            <div class="tab-content">
              <el-table :data="specsData" border show-header="false">
                <el-table-column prop="label" width="120" align="right" />
                <el-table-column prop="value" />
              </el-table>
            </div>
          </el-tab-pane>
          <el-tab-pane :label="`用户评价(${ratingInfo?.totalCount || 0})`" name="reviews">
            <div class="tab-content">
              <div class="reviews-header" v-if="ratingInfo?.totalCount > 0">
                <div class="rating-summary">
                  <span class="avg-rating">{{ ratingInfo.avgRating || 0 }}</span>
                  <span class="rating-text">分</span>
                  <el-rate v-model="starRating" disabled />
                  <span class="review-count">共 {{ ratingInfo.totalCount }} 人评价</span>
                </div>
              </div>
              
              <div class="review-form-section" v-if="userStore.isLoggedIn && canReview">
                <div class="form-header">
                  <h4>发表评价</h4>
                  <span class="form-hint">您已购买此商品，可发表真实评价</span>
                </div>
                <el-form :model="reviewForm" label-position="top">
                  <el-form-item label="评分">
                    <el-rate 
                      v-model="reviewForm.rating" 
                      show-score 
                      text-color="#ff9900"
                      class="review-rating"
                    />
                  </el-form-item>
                  <el-form-item label="评价内容">
                    <el-input
                      v-model="reviewForm.content"
                      type="textarea"
                      :rows="4"
                      placeholder="分享您对这款商品的使用体验..."
                      maxlength="500"
                      show-word-limit
                    />
                  </el-form-item>
                  <el-form-item>
                    <el-button 
                      type="primary" 
                      @click="handleSubmitReview"
                      :loading="submittingReview"
                    >
                      提交评价
                    </el-button>
                  </el-form-item>
                </el-form>
              </div>
              
              <div class="review-list">
                <div class="review-item" v-for="review in reviews" :key="review.id">
                  <div class="review-header">
                    <el-avatar :size="40" :src="review.user?.avatar">
                      <el-icon><UserFilled /></el-icon>
                    </el-avatar>
                    <div class="review-user-info">
                      <span class="username">{{ review.isAnonymous ? '匿名用户' : review.user?.username }}</span>
                      <el-rate v-model="review.rating" disabled show-text text-color="#ff9900" />
                    </div>
                    <span class="review-time">{{ formatDate(review.created_at) }}</span>
                  </div>
                  <div class="review-content">
                    {{ review.content }}
                  </div>
                </div>
                
                <el-empty v-if="reviews.length === 0 && !loadingReviews" description="暂无评价，快来发表第一条评价吧！" />
                
                <el-pagination
                  v-if="reviewPagination.total > 0"
                  v-model:current-page="reviewPagination.page"
                  v-model:page-size="reviewPagination.limit"
                  :page-sizes="[5, 10, 20]"
                  :total="reviewPagination.total"
                  layout="prev, pager, next"
                  @size-change="fetchReviews"
                  @current-change="fetchReviews"
                  class="review-pagination"
                />
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore, useCartStore } from '@/stores/user'
import * as productApi from '@/api/products'
import * as cartApi from '@/api/cart'
import * as favoriteApi from '@/api/favorites'
import * as reviewApi from '@/api/reviews'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

const product = ref(null)
const options = ref({ grind: [], roast: [] })
const loading = ref(false)
const activeTab = ref('detail')

const selectedOptions = reactive({
  grind: 'whole_bean',
  roast: 'medium'
})

const quantity = ref(1)

const addToCartLoading = ref(false)
const favoriteLoading = ref(false)

const isFavorite = ref(false)

const currentPriceAdjustment = computed(() => {
  let totalAdjustment = 0
  
  if (options.value.grind?.length > 0) {
    const grindOption = options.value.grind.find(o => o.optionValue === selectedOptions.grind)
    if (grindOption && grindOption.priceAdjustment) {
      totalAdjustment += parseFloat(grindOption.priceAdjustment)
    }
  }
  
  if (options.value.roast?.length > 0) {
    const roastOption = options.value.roast.find(o => o.optionValue === selectedOptions.roast)
    if (roastOption && roastOption.priceAdjustment) {
      totalAdjustment += parseFloat(roastOption.priceAdjustment)
    }
  }
  
  return totalAdjustment
})

const displayPrice = computed(() => {
  if (!product.value) return 0
  return parseFloat(product.value.price) + currentPriceAdjustment.value
})

const specsData = computed(() => {
  if (!product.value) return []
  
  return [
    { label: '商品名称', value: product.value.name },
    { label: '商品价格', value: `¥${product.value.price}` },
    { label: '商品库存', value: `${product.value.stock}件` },
    { label: '商品销量', value: `${product.value.sales}件` },
    { label: '商品编号', value: `#${product.value.id}` }
  ]
})

const reviews = ref([])
const ratingInfo = ref({ avgRating: 0, totalCount: 0 })
const starRating = ref(0)
const canReview = ref(false)
const loadingReviews = ref(false)
const submittingReview = ref(false)

const reviewPagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const reviewForm = reactive({
  rating: 5,
  content: ''
})

const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN')
}

const fetchReviews = async () => {
  if (!route.params.id) return
  
  loadingReviews.value = true
  try {
    const response = await reviewApi.getProductReviews(route.params.id, {
      page: reviewPagination.page,
      limit: reviewPagination.limit
    })
    
    reviews.value = response.data.reviews || []
    ratingInfo.value = response.data.rating || { avgRating: 0, totalCount: 0 }
    starRating.value = parseFloat(ratingInfo.value.avgRating) || 0
    reviewPagination.total = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取评价列表失败:', error)
  } finally {
    loadingReviews.value = false
  }
}

const checkReviewPermission = async () => {
  if (!userStore.isLoggedIn || !route.params.id) {
    canReview.value = false
    return
  }
  
  try {
    const response = await reviewApi.checkReviewPermission(route.params.id)
    canReview.value = response.data.canReview
  } catch (error) {
    console.error('检查评价权限失败:', error)
    canReview.value = false
  }
}

const handleSubmitReview = async () => {
  if (!reviewForm.content || reviewForm.content.trim() === '') {
    ElMessage.warning('请输入评价内容')
    return
  }
  
  if (reviewForm.content.trim().length < 5) {
    ElMessage.warning('评价内容至少5个字符')
    return
  }
  
  submittingReview.value = true
  try {
    await reviewApi.createReview({
      productId: product.value.id,
      rating: reviewForm.rating,
      content: reviewForm.content
    })
    
    ElMessage.success('评价提交成功')
    
    reviewForm.rating = 5
    reviewForm.content = ''
    
    canReview.value = false
    fetchReviews()
  } catch (error) {
    console.error('提交评价失败:', error)
    const message = error.response?.data?.message || '提交失败'
    ElMessage.error(message)
  } finally {
    submittingReview.value = false
  }
}

const fetchProductDetail = async (id) => {
  loading.value = true
  try {
    const response = await productApi.getProductDetail(id)
    product.value = response.data.product
    options.value = response.data.options || { grind: [], roast: [] }
    
    if (options.value.grind?.length > 0) {
      selectedOptions.grind = options.value.grind[0].optionValue
    }
    if (options.value.roast?.length > 0) {
      selectedOptions.roast = options.value.roast[0].optionValue
    }
    
    if (userStore.isLoggedIn) {
      checkFavoriteStatus(id)
      checkReviewPermission()
    }
    
    fetchReviews()
  } catch (error) {
    console.error('获取商品详情失败:', error)
    ElMessage.error('获取商品详情失败')
  } finally {
    loading.value = false
  }
}

const checkFavoriteStatus = async (productId) => {
  try {
    const response = await favoriteApi.checkFavorite(productId)
    isFavorite.value = response.data.isFavorite
  } catch (error) {
    console.error('检查收藏状态失败:', error)
  }
}

const handleAddToCart = async () => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    router.push({ name: 'Login', query: { redirect: route.fullPath } })
    return
  }
  
  addToCartLoading.value = true
  try {
    await cartApi.addToCart({
      productId: product.value.id,
      quantity: quantity.value,
      selectedGrind: selectedOptions.grind,
      selectedRoast: selectedOptions.roast,
      priceAdjustment: currentPriceAdjustment.value
    })
    
    await cartStore.fetchCartCount()
    ElMessage.success('已添加到购物车')
  } catch (error) {
    console.error('添加到购物车失败:', error)
    const message = error.response?.data?.message || '添加失败'
    ElMessage.error(message)
  } finally {
    addToCartLoading.value = false
  }
}

const handleBuyNow = async () => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    router.push({ name: 'Login', query: { redirect: route.fullPath } })
    return
  }
  
  await handleAddToCart()
  router.push('/cart')
}

const handleToggleFavorite = async () => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    router.push({ name: 'Login', query: { redirect: route.fullPath } })
    return
  }
  
  favoriteLoading.value = true
  try {
    const response = await favoriteApi.toggleFavorite({ productId: product.value.id })
    isFavorite.value = response.data.isFavorite
    ElMessage.success(response.data.isFavorite ? '已添加到收藏' : '已取消收藏')
  } catch (error) {
    console.error('切换收藏失败:', error)
    const message = error.response?.data?.message || '操作失败'
    ElMessage.error(message)
  } finally {
    favoriteLoading.value = false
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (id) {
      reviews.value = []
      reviewPagination.page = 1
      fetchProductDetail(id)
    }
  },
  { immediate: true }
)

watch(
  () => activeTab.value,
  (tab) => {
    if (tab === 'reviews' && reviews.value.length === 0) {
      fetchReviews()
    }
  }
)

onMounted(() => {
  const id = route.params.id
  if (id) {
    fetchProductDetail(id)
  }
})
</script>

<style scoped lang="scss">
.product-detail-page {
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

.product-detail {
  display: flex;
  gap: 40px;
  background: #fff;
  border-radius: 8px;
  padding: 30px;
  margin-bottom: 20px;
}

.product-gallery {
  width: 400px;
  flex-shrink: 0;
  
  .main-image {
    width: 400px;
    height: 400px;
    border: 1px solid #e5e5e5;
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    
    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
  }
}

.product-info {
  flex: 1;
  
  .product-header {
    margin-bottom: 20px;
    
    .product-name {
      font-size: 24px;
      font-weight: bold;
      color: #333;
      margin-bottom: 10px;
      line-height: 1.4;
    }
    
    .product-desc {
      font-size: 14px;
      color: #666;
      line-height: 1.6;
    }
  }
  
  .product-price-section {
    background: #fff9f5;
    padding: 20px;
    border-radius: 8px;
    margin-bottom: 20px;
    
    .price-row {
      display: flex;
      align-items: baseline;
      
      .price-label {
        font-size: 14px;
        color: #666;
        margin-right: 15px;
      }
      
      .current-price {
        font-size: 28px;
        font-weight: bold;
        color: #f56c6c;
      }
      
      .original-price {
        font-size: 16px;
        color: #999;
        text-decoration: line-through;
        margin-left: 10px;
      }
      
      .discount-tag {
        background: #f56c6c;
        color: #fff;
        padding: 2px 8px;
        font-size: 12px;
        border-radius: 4px;
        margin-left: 10px;
      }
    }
  }
  
  .product-specs {
    display: flex;
    flex-wrap: wrap;
    gap: 30px;
    margin-bottom: 20px;
    padding-bottom: 20px;
    border-bottom: 1px dashed #e5e5e5;
    
    .spec-item {
      display: flex;
      align-items: center;
      font-size: 14px;
      
      .spec-label {
        color: #666;
        margin-right: 8px;
      }
      
      .spec-value {
        color: #333;
        
        &.out-of-stock {
          color: #f56c6c;
        }
        
        &.rating-score {
          display: flex;
          align-items: center;
          
          .review-count {
            font-size: 12px;
            color: #999;
            margin-left: 5px;
          }
        }
      }
    }
  }
  
  .product-options {
    margin-bottom: 20px;
    
    .option-section {
      display: flex;
      align-items: flex-start;
      margin-bottom: 15px;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .option-label {
        font-size: 14px;
        color: #666;
        margin-right: 15px;
        line-height: 32px;
        min-width: 60px;
      }
      
      .option-values {
        flex: 1;
        
        .price-adjust {
          font-size: 12px;
          color: #f56c6c;
          margin-left: 5px;
        }
      }
    }
  }
  
  .quantity-section {
    display: flex;
    align-items: center;
    margin-bottom: 25px;
    
    .quantity-label {
      font-size: 14px;
      color: #666;
      margin-right: 15px;
      line-height: 40px;
    }
    
    .stock-tip {
      font-size: 12px;
      color: #f56c6c;
      margin-left: 15px;
    }
  }
  
  .action-buttons {
    display: flex;
    gap: 15px;
    margin-bottom: 25px;
    
    .el-button {
      height: 50px;
      padding: 0 40px;
      font-size: 16px;
      border-radius: 4px;
    }
    
    .add-cart-btn {
      background: #8B4513;
      border: none;
      
      &:hover {
        background: #6B3410;
      }
    }
    
    .buy-now-btn {
      background: #f56c6c;
      border: none;
      color: #fff;
      
      &:hover {
        background: #e64340;
      }
    }
    
    .favorite-btn {
      border-color: #ddd;
    }
  }
  
  .service-guarantee {
    display: flex;
    gap: 30px;
    
    .guarantee-item {
      display: flex;
      align-items: center;
      font-size: 13px;
      color: #666;
      
      .el-icon {
        margin-right: 5px;
        color: #8B4513;
      }
    }
  }
}

.product-tabs {
  background: #fff;
  border-radius: 8px;
  padding: 0 20px;
  
  :deep(.el-tabs__header) {
    margin-bottom: 0;
  }
  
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
  
  .tab-content {
    padding: 20px 0;
    
    h3 {
      font-size: 18px;
      font-weight: bold;
      color: #333;
      margin-bottom: 15px;
      margin-top: 25px;
      
      &:first-child {
        margin-top: 0;
      }
    }
    
    p {
      font-size: 14px;
      color: #666;
      line-height: 1.8;
      margin-bottom: 10px;
    }
    
    .option-explain {
      .explain-item {
        font-size: 14px;
        color: #666;
        margin-bottom: 10px;
        line-height: 1.6;
        
        strong {
          color: #333;
        }
      }
    }
    
    .reviews-header {
      margin-bottom: 20px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e5e5e5;
      
      .rating-summary {
        display: flex;
        align-items: center;
        
        .avg-rating {
          font-size: 36px;
          font-weight: bold;
          color: #f56c6c;
          margin-right: 5px;
        }
        
        .rating-text {
          font-size: 14px;
          color: #666;
          margin-right: 10px;
        }
        
        .review-count {
          font-size: 14px;
          color: #999;
          margin-left: 10px;
        }
      }
    }
    
    .review-form-section {
      background: #f9f9f9;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      
      .form-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
        
        h4 {
          margin: 0;
          font-size: 16px;
          color: #333;
        }
        
        .form-hint {
          font-size: 12px;
          color: #999;
        }
      }
      
      .review-rating {
        font-size: 20px;
      }
    }
    
    .review-list {
      .review-item {
        padding: 20px 0;
        border-bottom: 1px dashed #e5e5e5;
        
        &:last-child {
          border-bottom: none;
        }
        
        .review-header {
          display: flex;
          align-items: center;
          margin-bottom: 10px;
          
          .review-user-info {
            flex: 1;
            margin-left: 15px;
            
            .username {
              display: block;
              font-size: 14px;
              color: #333;
              margin-bottom: 5px;
            }
          }
          
          .review-time {
            font-size: 12px;
            color: #999;
          }
        }
        
        .review-content {
          font-size: 14px;
          color: #666;
          line-height: 1.8;
          padding-left: 55px;
        }
      }
      
      .review-pagination {
        margin-top: 20px;
        justify-content: center;
        display: flex;
      }
    }
    
    .empty-reviews {
      text-align: center;
      padding: 60px 20px;
      
      .el-icon {
        font-size: 64px;
        color: #ddd;
        margin-bottom: 15px;
      }
      
      p {
        font-size: 16px;
        color: #999;
      }
    }
  }
}
</style>

<template>
  <div class="product-reviews">
    <div class="reviews-header" v-if="ratingInfo?.totalCount > 0">
      <div class="rating-summary">
        <span class="avg-rating">{{ ratingInfo.avgRating || 0 }}</span>
        <span class="rating-text">分</span>
        <el-rate v-model="starRating" disabled />
        <span class="review-count">共 {{ ratingInfo.totalCount }} 人评价</span>
      </div>
    </div>

    <div class="review-form-section" v-if="userStore.isLoggedIn">
      <template v-if="canReview">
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
      </template>
      <template v-else-if="hasReviewed">
        <el-alert 
          title="您已评价过此商品" 
          type="info" 
          :closable="false"
          show-icon
        />
      </template>
      <template v-else>
        <el-alert 
          title="请先购买此商品后再进行评价" 
          type="warning" 
          :closable="false"
          show-icon
        />
      </template>
    </div>

    <div class="review-list-section">
      <div class="list-header">
        <h4>全部评价 ({{ reviewPagination.total }})</h4>
      </div>
      
      <div class="review-list">
        <div class="review-item" v-for="review in reviews" :key="review.id">
          <div class="review-header">
            <el-avatar :size="40" :src="review.user?.avatar">
              <el-icon><UserFilled /></el-icon>
            </el-avatar>
            <div class="review-user-info">
              <span class="username">{{ review.isAnonymous ? '匿名用户' : review.user?.username }}</span>
              <div class="rating-time">
                <el-rate v-model="review.rating" disabled size="small" />
                <span class="review-time">{{ formatDate(review.created_at) }}</span>
              </div>
            </div>
          </div>
          <div class="review-content">
            {{ review.content }}
          </div>
          <div class="review-images" v-if="review.images && review.images.length > 0">
            <el-image
              v-for="(img, idx) in review.images"
              :key="idx"
              :src="img"
              :preview-src-list="review.images"
              :preview-teleported="true"
              fit="cover"
              class="review-image"
            />
          </div>
        </div>
        
        <el-empty v-if="reviews.length === 0 && !loadingReviews" description="暂无评价，快来发表第一条评价吧！" />
        
        <div class="loading-wrapper" v-if="loadingReviews">
          <el-icon class="loading-icon"><Loading /></el-icon>
          <span>加载中...</span>
        </div>
      </div>
      
      <div class="pagination-wrapper">
        <el-pagination
          v-if="reviewPagination.total > 0"
          v-model:current-page="reviewPagination.page"
          v-model:page-size="reviewPagination.limit"
          :page-sizes="[5, 10, 20]"
          :total="reviewPagination.total"
          layout="total, sizes, prev, pager, next"
          @size-change="onPageChange"
          @current-change="onPageChange"
          class="review-pagination"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import * as reviewApi from '@/api/reviews'

const props = defineProps({
  productId: {
    type: [Number, String],
    required: true
  }
})

const emit = defineEmits(['review-submitted'])

const userStore = useUserStore()

const reviews = ref([])
const ratingInfo = ref({ avgRating: 0, totalCount: 0 })
const starRating = ref(0)
const canReview = ref(false)
const hasReviewed = ref(false)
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
  if (!props.productId) return
  
  loadingReviews.value = true
  try {
    const response = await reviewApi.getProductReviews(props.productId, {
      page: reviewPagination.page,
      limit: reviewPagination.limit
    })
    
    reviews.value = response.data.reviews || []
    ratingInfo.value = response.data.rating || { avgRating: 0, totalCount: 0 }
    starRating.value = parseFloat(ratingInfo.value.avgRating) || 0
    reviewPagination.total = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取评价列表失败:', error)
    ElMessage.error('获取评价列表失败')
  } finally {
    loadingReviews.value = false
  }
}

const checkReviewPermission = async () => {
  if (!userStore.isLoggedIn || !props.productId) {
    canReview.value = false
    hasReviewed.value = false
    return
  }
  
  try {
    const response = await reviewApi.checkReviewPermission(props.productId)
    canReview.value = response.data.canReview
    hasReviewed.value = response.data.hasReviewed
  } catch (error) {
    console.error('检查评价权限失败:', error)
    canReview.value = false
    hasReviewed.value = false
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
      productId: props.productId,
      rating: reviewForm.rating,
      content: reviewForm.content
    })
    
    ElMessage.success('评价提交成功')
    
    reviewForm.rating = 5
    reviewForm.content = ''
    
    canReview.value = false
    hasReviewed.value = true
    
    fetchReviews()
    
    emit('review-submitted', {
      productId: props.productId
    })
  } catch (error) {
    console.error('提交评价失败:', error)
    const message = error.response?.data?.message || '提交失败'
    ElMessage.error(message)
  } finally {
    submittingReview.value = false
  }
}

const onPageChange = () => {
  fetchReviews()
}

const refresh = () => {
  reviewPagination.page = 1
  fetchReviews()
  if (userStore.isLoggedIn) {
    checkReviewPermission()
  }
}

watch(
  () => props.productId,
  (newId) => {
    if (newId) {
      reviews.value = []
      reviewPagination.page = 1
      fetchReviews()
      if (userStore.isLoggedIn) {
        checkReviewPermission()
      }
    }
  },
  { immediate: true }
)

watch(
  () => userStore.isLoggedIn,
  () => {
    if (props.productId) {
      checkReviewPermission()
    }
  }
)

defineExpose({
  refresh,
  fetchReviews
})
</script>

<style scoped lang="scss">
.product-reviews {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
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

.review-list-section {
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    
    h4 {
      margin: 0;
      font-size: 16px;
      color: #333;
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
          
          .rating-time {
            display: flex;
            align-items: center;
            
            .review-time {
              font-size: 12px;
              color: #999;
              margin-left: 10px;
            }
          }
        }
      }
      
      .review-content {
        font-size: 14px;
        color: #666;
        line-height: 1.8;
        padding-left: 55px;
      }
      
      .review-images {
        display: flex;
        gap: 10px;
        margin-top: 10px;
        padding-left: 55px;
        
        .review-image {
          width: 80px;
          height: 80px;
          border-radius: 4px;
          cursor: pointer;
        }
      }
    }
    
    .loading-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 0;
      color: #999;
      font-size: 14px;
      
      .loading-icon {
        font-size: 24px;
        animation: rotating 1s linear infinite;
        margin-bottom: 10px;
      }
    }
  }
  
  .pagination-wrapper {
    margin-top: 20px;
    display: flex;
    justify-content: center;
  }
}

@keyframes rotating {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>

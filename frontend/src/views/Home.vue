<template>
  <div class="home">
    <!-- 轮播图 -->
    <div class="banner-section">
      <el-carousel height="400px" indicator-position="outside">
        <el-carousel-item v-for="(banner, index) in banners" :key="index">
          <div class="banner-item" :style="{ background: banner.bg }">
            <div class="container banner-content">
              <div class="banner-text">
                <h2>{{ banner.title }}</h2>
                <p>{{ banner.description }}</p>
                <el-button type="primary" size="large" @click="handleBannerClick(banner)">
                  立即选购
                </el-button>
              </div>
              <div class="banner-image">
                <el-icon style="font-size: 200px; opacity: 0.3;"><Coffee /></el-icon>
              </div>
            </div>
          </div>
        </el-carousel-item>
      </el-carousel>
    </div>

    <!-- 快捷入口 -->
    <div class="quick-entry-section">
      <div class="container">
        <div class="quick-entry-list">
          <div class="quick-entry-item" v-for="(item, index) in quickEntries" :key="index" @click="handleQuickEntry(item)">
            <el-icon class="entry-icon">{{ item.icon }}</el-icon>
            <span class="entry-text">{{ item.name }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 推荐商品 -->
    <div class="section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">
            <el-icon><Star /></el-icon>
            推荐商品
          </h2>
          <router-link to="/products?isFeatured=true" class="more-link">
            查看更多 <el-icon><ArrowRight /></el-icon>
          </router-link>
        </div>
        <div class="product-list">
          <div class="loading" v-if="loadingFeatured">
            <el-skeleton :rows="3" animated />
          </div>
          <template v-else>
            <div 
              v-for="product in featuredProducts" 
              :key="product.id" 
              class="product-card-wrapper"
            >
              <router-link :to="`/products/${product.id}`" class="product-card">
                <div class="product-image">
                  <img :src="product.image || '/images/default-product.jpg'" :alt="product.name" />
                  <div class="product-tag" v-if="product.originalPrice && product.price < product.originalPrice">
                    热卖
                  </div>
                </div>
                <div class="product-info">
                  <h3 class="product-name">{{ product.name }}</h3>
                  <p class="product-desc">{{ product.description }}</p>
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
        </div>
      </div>
    </div>

    <!-- 热销商品 -->
    <div class="section bg-gray">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">
            <el-icon><Fire /></el-icon>
            热销榜单
          </h2>
          <router-link to="/products" class="more-link">
            查看更多 <el-icon><ArrowRight /></el-icon>
          </router-link>
        </div>
        <div class="product-list">
          <div class="loading" v-if="loadingHot">
            <el-skeleton :rows="3" animated />
          </div>
          <template v-else>
            <div 
              v-for="(product, index) in hotProducts" 
              :key="product.id" 
              class="product-card-wrapper"
            >
              <div class="rank-badge" :class="'rank-' + (index + 1)">
                {{ index + 1 }}
              </div>
              <router-link :to="`/products/${product.id}`" class="product-card">
                <div class="product-image">
                  <img :src="product.image || '/images/default-product.jpg'" :alt="product.name" />
                </div>
                <div class="product-info">
                  <h3 class="product-name">{{ product.name }}</h3>
                  <div class="product-price">
                    <span class="current-price">¥{{ product.price }}</span>
                  </div>
                  <div class="product-meta">
                    <span class="sales">已售{{ product.sales }}件</span>
                  </div>
                </div>
              </router-link>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 新品上市 -->
    <div class="section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">
            <el-icon><Promotion /></el-icon>
            新品上市
          </h2>
          <router-link to="/products" class="more-link">
            查看更多 <el-icon><ArrowRight /></el-icon>
          </router-link>
        </div>
        <div class="product-list">
          <div class="loading" v-if="loadingNew">
            <el-skeleton :rows="3" animated />
          </div>
          <template v-else>
            <div 
              v-for="product in newProducts" 
              :key="product.id" 
              class="product-card-wrapper"
            >
              <router-link :to="`/products/${product.id}`" class="product-card">
                <div class="product-image">
                  <img :src="product.image || '/images/default-product.jpg'" :alt="product.name" />
                  <div class="product-tag new-tag">新品</div>
                </div>
                <div class="product-info">
                  <h3 class="product-name">{{ product.name }}</h3>
                  <div class="product-price">
                    <span class="current-price">¥{{ product.price }}</span>
                    <span class="original-price" v-if="product.originalPrice">¥{{ product.originalPrice }}</span>
                  </div>
                </div>
              </router-link>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as productApi from '@/api/products'
import { ElMessage } from 'element-plus'

const router = useRouter()

// 轮播图数据
const banners = ref([
  {
    title: '精选咖啡豆',
    description: '来自全球各地的优质咖啡豆，为您带来纯正的咖啡体验',
    bg: 'linear-gradient(135deg, #8B4513 0%, #D2691E 100%)',
    link: '/products'
  },
  {
    title: '新品上市',
    description: '埃塞俄比亚耶加雪菲，花香馥郁，口感清爽',
    bg: 'linear-gradient(135deg, #2c3e50 0%, #34495e 100%)',
    link: '/products/1'
  },
  {
    title: '限时特惠',
    description: '全场咖啡豆8折起，数量有限，先到先得',
    bg: 'linear-gradient(135deg, #c0392b 0%, #e74c3c 100%)',
    link: '/products'
  }
])

// 快捷入口
const quickEntries = ref([
  { name: '咖啡豆', icon: 'Coffee', link: '/products?categoryId=1' },
  { name: '咖啡饮品', icon: 'Cup', link: '/products?categoryId=2' },
  { name: '咖啡器具', icon: 'Tools', link: '/products?categoryId=3' },
  { name: '限时特惠', icon: 'Ticket', link: '/products' },
  { name: '热销榜单', icon: 'TrendCharts', link: '/products' },
  { name: '新品上市', icon: 'Promotion', link: '/products' }
])

// 商品数据
const featuredProducts = ref([])
const hotProducts = ref([])
const newProducts = ref([])
const loadingFeatured = ref(false)
const loadingHot = ref(false)
const loadingNew = ref(false)

// 轮播图点击
const handleBannerClick = (banner) => {
  router.push(banner.link)
}

// 快捷入口点击
const handleQuickEntry = (item) => {
  router.push(item.link)
}

// 获取推荐商品
const fetchFeaturedProducts = async () => {
  loadingFeatured.value = true
  try {
    const response = await productApi.getFeaturedProducts()
    featuredProducts.value = response.data.products || []
  } catch (error) {
    console.error('获取推荐商品失败:', error)
    ElMessage.error('获取推荐商品失败')
  } finally {
    loadingFeatured.value = false
  }
}

// 获取热销商品
const fetchHotProducts = async () => {
  loadingHot.value = true
  try {
    const response = await productApi.getHotProducts()
    hotProducts.value = response.data.products || []
  } catch (error) {
    console.error('获取热销商品失败:', error)
    ElMessage.error('获取热销商品失败')
  } finally {
    loadingHot.value = false
  }
}

// 获取新品商品
const fetchNewProducts = async () => {
  loadingNew.value = true
  try {
    const response = await productApi.getNewProducts()
    newProducts.value = response.data.products || []
  } catch (error) {
    console.error('获取新品商品失败:', error)
    ElMessage.error('获取新品商品失败')
  } finally {
    loadingNew.value = false
  }
}

onMounted(() => {
  fetchFeaturedProducts()
  fetchHotProducts()
  fetchNewProducts()
})
</script>

<style scoped lang="scss">
.home {
  background: #f5f5f5;
}

// 轮播图
.banner-section {
  .el-carousel__item {
    height: 400px;
  }
  
  .banner-item {
    height: 100%;
    display: flex;
    align-items: center;
    
    .banner-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
    
    .banner-text {
      color: #fff;
      
      h2 {
        font-size: 42px;
        font-weight: bold;
        margin-bottom: 20px;
      }
      
      p {
        font-size: 18px;
        margin-bottom: 30px;
        opacity: 0.9;
      }
    }
    
    .banner-image {
      opacity: 0.5;
    }
  }
}

// 快捷入口
.quick-entry-section {
  background: #fff;
  padding: 30px 0;
  margin-top: -40px;
  position: relative;
  z-index: 10;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  width: 1200px;
  margin-left: auto;
  margin-right: auto;
  
  .quick-entry-list {
    display: flex;
    justify-content: space-around;
  }
  
  .quick-entry-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    transition: transform 0.3s;
    
    &:hover {
      transform: translateY(-5px);
      
      .entry-icon {
        color: #8B4513;
      }
    }
    
    .entry-icon {
      font-size: 36px;
      color: #666;
      margin-bottom: 10px;
      transition: color 0.3s;
    }
    
    .entry-text {
      font-size: 14px;
      color: #333;
    }
  }
}

// 通用区块
.section {
  padding: 40px 0;
  
  &.bg-gray {
    background: #fafafa;
  }
  
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    
    .section-title {
      display: flex;
      align-items: center;
      font-size: 24px;
      font-weight: bold;
      color: #333;
      
      .el-icon {
        margin-right: 10px;
        color: #8B4513;
      }
    }
    
    .more-link {
      display: flex;
      align-items: center;
      font-size: 14px;
      color: #666;
      
      &:hover {
        color: #8B4513;
      }
    }
  }
  
  .product-list {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    
    .product-card-wrapper {
      position: relative;
      
      .rank-badge {
        position: absolute;
        top: 10px;
        left: 10px;
        width: 30px;
        height: 30px;
        background: #f56c6c;
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        font-weight: bold;
        border-radius: 50%;
        z-index: 10;
        
        &.rank-1 {
          background: #ffd700;
        }
        
        &.rank-2 {
          background: #c0c0c0;
        }
        
        &.rank-3 {
          background: #cd7f32;
        }
      }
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
          
          &.new-tag {
            background: #67c23a;
          }
        }
      }
      
      .product-info {
        padding: 15px;
        
        .product-name {
          font-size: 14px;
          color: #333;
          margin-bottom: 8px;
          height: 40px;
          line-height: 1.4;
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }
        
        .product-desc {
          font-size: 12px;
          color: #999;
          margin-bottom: 10px;
          height: 34px;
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
}
</style>

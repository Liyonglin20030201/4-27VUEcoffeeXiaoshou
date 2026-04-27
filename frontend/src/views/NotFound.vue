<template>
  <div class="not-found-page">
    <div class="container">
      <div class="not-found-content">
        <div class="error-code">404</div>
        <h1 class="error-title">页面走丢了</h1>
        <p class="error-desc">抱歉，您访问的页面不存在或已被删除</p>
        <div class="error-actions">
          <el-button type="primary" size="large" @click="router.push('/')">
            返回首页
          </el-button>
          <el-button size="large" @click="router.back()">
            返回上一页
          </el-button>
        </div>
        <div class="search-box">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索商品..."
            @keyup.enter="handleSearch"
            style="width: 400px"
          >
            <template #append>
              <el-button @click="handleSearch">搜索</el-button>
            </template>
          </el-input>
        </div>
        <div class="quick-links">
          <h3>快速导航</h3>
          <div class="links">
            <router-link to="/" class="link-item">
              <el-icon><HomeFilled /></el-icon>
              <span>首页</span>
            </router-link>
            <router-link to="/products" class="link-item">
              <el-icon><Goods /></el-icon>
              <span>全部商品</span>
            </router-link>
            <router-link to="/cart" class="link-item" v-if="userStore.isLoggedIn">
              <el-icon><ShoppingCart /></el-icon>
              <span>购物车</span>
            </router-link>
            <router-link to="/orders" class="link-item" v-if="userStore.isLoggedIn">
              <el-icon><Document /></el-icon>
              <span>我的订单</span>
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const searchKeyword = ref('')

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push(`/products?keyword=${encodeURIComponent(searchKeyword.value.trim())}`)
  }
}
</script>

<style scoped lang="scss">
.not-found-page {
  background: #f5f5f5;
  min-height: calc(100vh - 300px);
  padding: 60px 0;
}

.not-found-content {
  text-align: center;
  max-width: 800px;
  margin: 0 auto;
  
  .error-code {
    font-size: 180px;
    font-weight: bold;
    color: #8B4513;
    line-height: 1;
    margin-bottom: 20px;
    text-shadow: 4px 4px 0 rgba(139, 69, 19, 0.2);
  }
  
  .error-title {
    font-size: 32px;
    color: #333;
    margin-bottom: 15px;
  }
  
  .error-desc {
    font-size: 16px;
    color: #666;
    margin-bottom: 40px;
  }
  
  .error-actions {
    display: flex;
    justify-content: center;
    gap: 20px;
    margin-bottom: 50px;
    
    .el-button {
      padding: 15px 40px;
      font-size: 16px;
    }
  }
  
  .search-box {
    margin-bottom: 50px;
  }
  
  .quick-links {
    background: #fff;
    border-radius: 8px;
    padding: 30px;
    
    h3 {
      font-size: 18px;
      color: #333;
      margin-bottom: 20px;
      text-align: left;
    }
    
    .links {
      display: flex;
      justify-content: center;
      gap: 30px;
      
      .link-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 20px 30px;
        background: #f5f5f5;
        border-radius: 8px;
        transition: all 0.3s;
        
        &:hover {
          background: #8B4513;
          color: #fff;
          
          .el-icon {
            color: #fff;
          }
        }
        
        .el-icon {
          font-size: 36px;
          color: #8B4513;
          margin-bottom: 10px;
          transition: color 0.3s;
        }
        
        span {
          font-size: 14px;
          color: #333;
          transition: color 0.3s;
        }
      }
    }
  }
}
</style>

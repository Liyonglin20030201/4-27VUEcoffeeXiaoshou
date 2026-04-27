<template>
  <header class="header">
    <div class="top-bar">
      <div class="container">
        <div class="top-bar-left">
          <span class="welcome-text">欢迎来到咖啡销售系统！</span>
        </div>
        <div class="top-bar-right">
          <template v-if="userStore.isLoggedIn">
            <span class="user-info">
              <el-icon class="user-icon"><User /></el-icon>
              {{ userStore.user.username }}
            </span>
            <el-dropdown @command="handleCommand">
              <span class="dropdown-trigger">
                个人中心
                <el-icon><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                  <el-dropdown-item command="orders">我的订单</el-dropdown-item>
                  <el-dropdown-item command="favorites">我的收藏</el-dropdown-item>
                  <el-dropdown-item command="admin" v-if="userStore.isAdmin">后台管理</el-dropdown-item>
                  <el-dropdown-item divided command="logout" style="color: #f56c6c">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <template v-else>
            <router-link to="/login" class="nav-link">登录</router-link>
            <span class="separator">|</span>
            <router-link to="/register" class="nav-link">注册</router-link>
          </template>
        </div>
      </div>
    </div>
    
    <div class="main-header">
      <div class="container">
        <div class="logo">
          <router-link to="/">
            <h1 class="logo-text">
              <el-icon class="logo-icon"><Coffee /></el-icon>
              咖啡销售系统
            </h1>
          </router-link>
        </div>
        
        <div class="search-box">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索咖啡..."
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <el-icon class="el-input__icon"><Search /></el-icon>
            </template>
            <template #append>
              <el-button @click="handleSearch">搜索</el-button>
            </template>
          </el-input>
        </div>
        
        <div class="header-right">
          <router-link to="/favorites" class="header-btn" v-if="userStore.isLoggedIn">
            <el-icon class="btn-icon"><Heart /></el-icon>
            <span class="btn-text">收藏夹</span>
          </router-link>
          
          <router-link to="/cart" class="header-btn cart-btn">
            <el-icon class="btn-icon"><ShoppingCart /></el-icon>
            <span class="btn-text">购物车</span>
            <el-badge :value="cartStore.itemCount" :hidden="cartStore.itemCount === 0" class="cart-badge">
            </el-badge>
          </router-link>
        </div>
      </div>
    </div>
    
    <div class="nav-bar">
      <div class="container">
        <div class="category-menu">
          <div class="category-trigger">
            <el-icon><Menu /></el-icon>
            <span>全部商品分类</span>
          </div>
          <div class="category-dropdown" v-show="showCategoryDropdown">
            <template v-if="loadingCategories">
              <div class="loading">加载中...</div>
            </template>
            <template v-else>
              <div 
                v-for="category in categories" 
                :key="category.id" 
                class="category-item"
                @mouseenter="handleCategoryHover(category)"
                @mouseleave="handleCategoryLeave"
              >
                <router-link :to="`/products?categoryId=${category.id}`">
                  <span class="category-name">{{ category.name }}</span>
                  <el-icon class="arrow-right"><ArrowRight /></el-icon>
                </router-link>
                
                <!-- 二级分类 -->
                <div 
                  class="sub-category-dropdown" 
                  v-if="category.children && category.children.length > 0"
                  :style="{ display: hoveredCategoryId === category.id ? 'block' : 'none' }"
                >
                  <div class="sub-category-list">
                    <router-link 
                      v-for="sub in category.children" 
                      :key="sub.id"
                      :to="`/products?categoryId=${sub.id}`"
                      class="sub-category-item"
                    >
                      {{ sub.name }}
                    </router-link>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
        
        <nav class="main-nav">
          <router-link to="/" class="nav-item" :class="{ active: $route.name === 'Home' }">首页</router-link>
          <router-link to="/products" class="nav-item" :class="{ active: $route.name === 'Products' }">全部商品</router-link>
          <router-link to="/products?isFeatured=true" class="nav-item">推荐商品</router-link>
          <router-link to="/orders" class="nav-item" v-if="userStore.isLoggedIn">我的订单</router-link>
        </nav>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore, useCartStore } from '@/stores/user'
import * as categoryApi from '@/api/categories'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

const searchKeyword = ref('')
const categories = ref([])
const loadingCategories = ref(false)
const showCategoryDropdown = ref(false)
const hoveredCategoryId = ref(null)

// 获取分类列表
const fetchCategories = async () => {
  loadingCategories.value = true
  try {
    const response = await categoryApi.getCategories()
    categories.value = response.data.categories || []
  } catch (error) {
    console.error('获取分类失败:', error)
  } finally {
    loadingCategories.value = false
  }
}

// 搜索
const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push(`/products?keyword=${encodeURIComponent(searchKeyword.value.trim())}`)
    searchKeyword.value = ''
  } else {
    ElMessage.warning('请输入搜索关键词')
  }
}

// 处理下拉菜单命令
const handleCommand = (command) => {
  switch (command) {
    case 'profile':
      router.push('/profile')
      break
    case 'orders':
      router.push('/orders')
      break
    case 'favorites':
      router.push('/favorites')
      break
    case 'admin':
      router.push('/admin')
      break
    case 'logout':
      ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        userStore.logout()
        cartStore.cartItems = []
        cartStore.itemCount = 0
        ElMessage.success('已退出登录')
        router.push('/')
      }).catch(() => {})
      break
  }
}

// 分类菜单悬停
const handleCategoryHover = (category) => {
  hoveredCategoryId.value = category.id
}

const handleCategoryLeave = () => {
  hoveredCategoryId.value = null
}

onMounted(() => {
  fetchCategories()
  // 如果已登录，获取购物车数量
  if (userStore.isLoggedIn) {
    cartStore.fetchCartCount().catch(() => {})
  }
})
</script>

<style scoped lang="scss">
.header {
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.top-bar {
  background: #f5f5f5;
  border-bottom: 1px solid #e5e5e5;
  padding: 8px 0;
  font-size: 12px;
  color: #666;
  
  .container {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .top-bar-right {
    display: flex;
    align-items: center;
    
    .nav-link {
      color: #666;
      
      &:hover {
        color: #8B4513;
      }
    }
    
    .separator {
      margin: 0 10px;
      color: #ddd;
    }
    
    .user-info {
      display: flex;
      align-items: center;
      margin-right: 15px;
      
      .user-icon {
        margin-right: 5px;
      }
    }
    
    .dropdown-trigger {
      cursor: pointer;
      display: flex;
      align-items: center;
      
      &:hover {
        color: #8B4513;
      }
    }
  }
}

.main-header {
  padding: 20px 0;
  
  .container {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  
  .logo {
    .logo-text {
      display: flex;
      align-items: center;
      font-size: 24px;
      font-weight: bold;
      color: #8B4513;
      margin: 0;
      
      .logo-icon {
        font-size: 32px;
        margin-right: 10px;
      }
    }
  }
  
  .search-box {
    flex: 0 0 500px;
  }
  
  .header-right {
    display: flex;
    align-items: center;
    
    .header-btn {
      display: flex;
      align-items: center;
      margin-left: 30px;
      padding: 10px 20px;
      border: 1px solid #e5e5e5;
      border-radius: 4px;
      color: #333;
      transition: all 0.3s;
      
      &:hover {
        border-color: #8B4513;
        color: #8B4513;
      }
      
      .btn-icon {
        font-size: 20px;
        margin-right: 8px;
      }
    }
    
    .cart-btn {
      position: relative;
      
      .cart-badge {
        position: absolute;
        top: -8px;
        right: -8px;
      }
    }
  }
}

.nav-bar {
  background: #8B4513;
  
  .container {
    display: flex;
    align-items: center;
  }
  
  .category-menu {
    position: relative;
    width: 220px;
    background: #6B3410;
    
    .category-trigger {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 50px;
      color: #fff;
      font-size: 14px;
      cursor: pointer;
      
      .el-icon {
        margin-right: 8px;
        font-size: 18px;
      }
    }
    
    .category-dropdown {
      position: absolute;
      top: 50px;
      left: 0;
      width: 220px;
      background: #fff;
      border: 1px solid #e5e5e5;
      border-top: none;
      z-index: 1000;
      
      .category-item {
        position: relative;
        padding: 12px 20px;
        border-bottom: 1px solid #f5f5f5;
        cursor: pointer;
        transition: background 0.3s;
        
        &:hover {
          background: #fafafa;
          
          .category-name {
            color: #8B4513;
          }
        }
        
        .category-name {
          color: #333;
          font-size: 14px;
        }
        
        .arrow-right {
          float: right;
          color: #999;
        }
        
        .sub-category-dropdown {
          position: absolute;
          top: 0;
          left: 220px;
          width: 400px;
          min-height: 100%;
          background: #fff;
          border: 1px solid #e5e5e5;
          border-left: none;
          padding: 15px;
          display: none;
          
          .sub-category-list {
            display: flex;
            flex-wrap: wrap;
            
            .sub-category-item {
              width: 100px;
              padding: 8px 10px;
              color: #666;
              font-size: 13px;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              
              &:hover {
                color: #8B4513;
              }
            }
          }
        }
        
        &:hover .sub-category-dropdown {
          display: block;
        }
      }
      
      .loading {
        padding: 20px;
        text-align: center;
        color: #999;
      }
    }
  }
  
  .main-nav {
    display: flex;
    align-items: center;
    margin-left: 20px;
    
    .nav-item {
      display: inline-flex;
      align-items: center;
      height: 50px;
      padding: 0 25px;
      color: #fff;
      font-size: 14px;
      transition: background 0.3s;
      
      &:hover,
      &.active {
        background: #6B3410;
      }
    }
  }
}
</style>

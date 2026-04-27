<template>
  <div class="cart-page">
    <div class="container">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item>
          <router-link to="/">首页</router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item>我的购物车</el-breadcrumb-item>
      </el-breadcrumb>
      
      <!-- 购物车内容 -->
      <div class="cart-content" v-loading="loading">
        <!-- 购物车为空 -->
        <div class="empty-cart" v-if="cartStore.cartItems.length === 0">
          <el-icon class="empty-icon"><ShoppingCart /></el-icon>
          <p class="empty-text">购物车还是空的</p>
          <el-button type="primary" size="large" @click="router.push('/products')">
            去逛逛
          </el-button>
        </div>
        
        <!-- 购物车有商品 -->
        <template v-else>
          <div class="cart-header">
            <div class="select-all">
              <el-checkbox 
                v-model="isAllSelected" 
                @change="handleSelectAll"
              >
                全选
              </el-checkbox>
            </div>
            <div class="header-labels">
              <span class="label-info">商品信息</span>
              <span class="label-price">单价</span>
              <span class="label-quantity">数量</span>
              <span class="label-subtotal">小计</span>
              <span class="label-action">操作</span>
            </div>
          </div>
          
          <div class="cart-list">
            <div 
              v-for="item in cartStore.cartItems" 
              :key="item.id" 
              class="cart-item"
            >
              <div class="item-select">
                <el-checkbox 
                  :model-value="cartStore.selectedIds.includes(item.id)"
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
                <div class="item-options" v-if="item.selectedGrind || item.selectedRoast">
                  <span v-if="item.selectedGrind" class="option-tag">
                    研磨度: {{ getGrindLabel(item.selectedGrind) }}
                  </span>
                  <span v-if="item.selectedRoast" class="option-tag">
                    烘焙度: {{ getRoastLabel(item.selectedRoast) }}
                  </span>
                </div>
              </div>
              
              <div class="item-price">
                <span class="price">¥{{ item.product?.price || 0 }}</span>
                <span class="price-adjust" v-if="item.priceAdjustment > 0">
                  (+¥{{ item.priceAdjustment }})
                </span>
              </div>
              
              <div class="item-quantity">
                <el-input-number
                  v-model="item.quantity"
                  :min="1"
                  :max="item.product?.stock || 100"
                  @change="(val) => handleQuantityChange(item, val)"
                />
              </div>
              
              <div class="item-subtotal">
                <span class="subtotal">¥{{ getItemSubtotal(item) }}</span>
              </div>
              
              <div class="item-action">
                <el-button type="text" class="action-btn" @click="handleRemoveItem(item)">
                  删除
                </el-button>
                <el-button type="text" class="action-btn" @click="handleMoveToFavorite(item)">
                  移入收藏
                </el-button>
              </div>
            </div>
          </div>
          
          <!-- 结算栏 -->
          <div class="cart-footer">
            <div class="footer-left">
              <el-button type="text" class="clear-btn" @click="handleClearSelected">
                删除选中
              </el-button>
              <el-button type="text" class="continue-btn" @click="router.push('/products')">
                继续购物
              </el-button>
            </div>
            
            <div class="footer-right">
              <div class="summary-row">
                <span class="summary-label">已选商品：</span>
                <span class="summary-value highlight">{{ cartStore.selectedCount }}件</span>
              </div>
              <div class="summary-row total-row">
                <span class="summary-label">合计：</span>
                <span class="summary-value total-price">
                  <span class="currency">¥</span>
                  <span class="amount">{{ cartStore.selectedTotalAmount.toFixed(2) }}</span>
                </span>
              </div>
              <el-button 
                type="primary" 
                size="large" 
                class="checkout-btn"
                :disabled="cartStore.selectedCount === 0"
                @click="handleCheckout"
              >
                去结算
              </el-button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore, useUserStore } from '@/stores/user'
import * as favoriteApi from '@/api/favorites'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const cartStore = useCartStore()
const userStore = useUserStore()

const loading = ref(false)

// 是否全选
const isAllSelected = computed({
  get: () => cartStore.cartItems.length > 0 && cartStore.selectedIds.length === cartStore.cartItems.length,
  set: (val) => {
    if (val) {
      cartStore.selectAll()
    } else {
      cartStore.deselectAll()
    }
  }
})

// 获取研磨度标签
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

// 获取烘焙度标签
const getRoastLabel = (value) => {
  const labels = {
    light: '浅度烘焙',
    medium: '中度烘焙',
    medium_dark: '中深烘焙',
    dark: '深度烘焙'
  }
  return labels[value] || value
}

// 计算商品小计
const getItemSubtotal = (item) => {
  const productPrice = item.product?.price || 0
  const priceAdjustment = item.priceAdjustment || 0
  const quantity = item.quantity || 1
  return ((productPrice + priceAdjustment) * quantity).toFixed(2)
}

// 全选切换
const handleSelectAll = (val) => {
  if (val) {
    cartStore.selectAll()
  } else {
    cartStore.deselectAll()
  }
}

// 单个商品选择
const handleItemSelect = (id, selected) => {
  cartStore.toggleSelection(id)
}

// 数量变化
const handleQuantityChange = async (item, quantity) => {
  try {
    await cartStore.updateCartItem(item.id, quantity)
  } catch (error) {
    console.error('更新数量失败:', error)
    const message = error.response?.data?.message || '更新失败'
    ElMessage.error(message)
  }
}

// 删除商品
const handleRemoveItem = async (item) => {
  try {
    await ElMessageBox.confirm('确定要删除该商品吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await cartStore.removeCartItem(item.id)
    ElMessage.success('已删除')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除商品失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 移入收藏
const handleMoveToFavorite = async (item) => {
  try {
    await favoriteApi.addFavorite({ productId: item.productId })
    ElMessage.success('已移入收藏夹')
  } catch (error) {
    console.error('移入收藏失败:', error)
    const message = error.response?.data?.message || '操作失败'
    ElMessage.error(message)
  }
}

// 清除选中商品
const handleClearSelected = async () => {
  if (cartStore.selectedIds.length === 0) {
    ElMessage.warning('请先选择要删除的商品')
    return
  }
  
  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${cartStore.selectedCount} 件商品吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    // 逐个删除
    for (const id of [...cartStore.selectedIds]) {
      await cartStore.removeCartItem(id)
    }
    
    ElMessage.success('已删除')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除商品失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 去结算
const handleCheckout = () => {
  if (cartStore.selectedCount === 0) {
    ElMessage.warning('请选择要结算的商品')
    return
  }
  
  // 检查库存
  for (const item of cartStore.selectedItems) {
    if (item.product?.stock === 0) {
      ElMessage.warning(`商品"${item.product?.name}"已缺货，请先删除`)
      return
    }
    if (item.product?.stock < item.quantity) {
      ElMessage.warning(`商品"${item.product?.name}"库存不足，请调整数量`)
      return
    }
  }
  
  router.push('/checkout')
}

// 获取购物车列表
const fetchCart = async () => {
  loading.value = true
  try {
    await cartStore.fetchCart()
  } catch (error) {
    console.error('获取购物车失败:', error)
    ElMessage.error('获取购物车失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (userStore.isLoggedIn) {
    fetchCart()
  }
})
</script>

<style scoped lang="scss">
.cart-page {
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

.cart-content {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
}

// 空购物车
.empty-cart {
  text-align: center;
  padding: 80px 20px;
  
  .empty-icon {
    font-size: 120px;
    color: #ddd;
    margin-bottom: 20px;
  }
  
  .empty-text {
    font-size: 16px;
    color: #999;
    margin-bottom: 30px;
  }
}

// 购物车头部
.cart-header {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background: #f5f5f5;
  border-radius: 4px;
  margin-bottom: 15px;
  
  .select-all {
    width: 50px;
  }
  
  .header-labels {
    flex: 1;
    display: flex;
    text-align: center;
    font-size: 14px;
    color: #666;
    
    .label-info {
      flex: 3;
      text-align: left;
      padding-left: 20px;
    }
    
    .label-price,
    .label-quantity,
    .label-subtotal,
    .label-action {
      flex: 1;
    }
  }
}

// 购物车列表
.cart-list {
  .cart-item {
    display: flex;
    align-items: center;
    padding: 20px;
    border: 1px solid #e5e5e5;
    border-radius: 4px;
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
      width: 100px;
      height: 100px;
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
      flex: 3;
      padding-right: 20px;
      
      .item-name {
        font-size: 14px;
        color: #333;
        line-height: 1.4;
        margin-bottom: 10px;
        display: block;
        
        &:hover {
          color: #8B4513;
        }
      }
      
      .item-options {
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
    }
    
    .item-price {
      flex: 1;
      text-align: center;
      
      .price {
        font-size: 16px;
        font-weight: bold;
        color: #333;
      }
      
      .price-adjust {
        font-size: 12px;
        color: #f56c6c;
      }
    }
    
    .item-quantity {
      flex: 1;
      text-align: center;
    }
    
    .item-subtotal {
      flex: 1;
      text-align: center;
      
      .subtotal {
        font-size: 18px;
        font-weight: bold;
        color: #f56c6c;
      }
    }
    
    .item-action {
      flex: 1;
      text-align: center;
      
      .action-btn {
        display: block;
        color: #666;
        margin-bottom: 8px;
        
        &:hover {
          color: #8B4513;
        }
        
        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }
}

// 结算栏
.cart-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: #f5f5f5;
  border-radius: 4px;
  margin-top: 20px;
  
  .footer-left {
    .clear-btn,
    .continue-btn {
      color: #666;
      
      &:hover {
        color: #8B4513;
      }
    }
    
    .clear-btn {
      color: #f56c6c;
      
      &:hover {
        color: #e64340;
      }
    }
  }
  
  .footer-right {
    display: flex;
    align-items: center;
    
    .summary-row {
      display: flex;
      align-items: baseline;
      margin-right: 30px;
      
      .summary-label {
        font-size: 14px;
        color: #666;
      }
      
      .summary-value {
        font-size: 14px;
        color: #333;
        
        &.highlight {
          font-size: 16px;
          font-weight: bold;
          color: #8B4513;
        }
      }
      
      &.total-row {
        .summary-label {
          font-size: 16px;
        }
        
        .total-price {
          .currency {
            font-size: 14px;
            color: #f56c6c;
          }
          
          .amount {
            font-size: 24px;
            font-weight: bold;
            color: #f56c6c;
          }
        }
      }
    }
    
    .checkout-btn {
      width: 150px;
      height: 50px;
      font-size: 18px;
      background: #8B4513;
      border: none;
      
      &:hover {
        background: #6B3410;
      }
      
      &:disabled {
        background: #ccc;
        cursor: not-allowed;
      }
    }
  }
}
</style>

<template>
  <div class="checkout-page">
    <div class="container">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item>
          <router-link to="/">首页</router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item>
          <router-link to="/cart">我的购物车</router-link>
        </el-breadcrumb-item>
        <el-breadcrumb-item>确认订单</el-breadcrumb-item>
      </el-breadcrumb>
      
      <div class="checkout-content" v-loading="loading">
        <!-- 收货地址 -->
        <div class="section">
          <div class="section-header">
            <el-icon><Location /></el-icon>
            <span>收货地址</span>
          </div>
          <div class="section-body">
            <el-form :model="orderForm" :rules="orderRules" ref="orderFormRef" label-position="top">
              <el-row :gutter="20">
                <el-col :span="12">
                  <el-form-item label="收货人姓名" prop="contactName">
                    <el-input v-model="orderForm.contactName" placeholder="请输入收货人姓名" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="联系电话" prop="contactPhone">
                    <el-input v-model="orderForm.contactPhone" placeholder="请输入联系电话" />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-form-item label="收货地址" prop="shippingAddress">
                <el-input
                  v-model="orderForm.shippingAddress"
                  type="textarea"
                  :rows="3"
                  placeholder="请输入详细收货地址"
                />
              </el-form-item>
            </el-form>
          </div>
        </div>
        
        <!-- 商品清单 -->
        <div class="section">
          <div class="section-header">
            <el-icon><ShoppingCart /></el-icon>
            <span>商品清单</span>
            <span class="item-count">共 {{ cartStore.selectedCount }} 件商品</span>
          </div>
          <div class="section-body">
            <div class="product-list">
              <div class="product-header">
                <span class="header-info">商品信息</span>
                <span class="header-price">单价</span>
                <span class="header-quantity">数量</span>
                <span class="header-subtotal">小计</span>
              </div>
              
              <div 
                v-for="item in cartStore.selectedItems" 
                :key="item.id" 
                class="product-item"
              >
                <div class="product-info">
                  <div class="product-image">
                    <img :src="item.product?.image || '/images/default-product.jpg'" :alt="item.product?.name" />
                  </div>
                  <div class="product-detail">
                    <h3 class="product-name">{{ item.product?.name }}</h3>
                    <div class="product-options" v-if="item.selectedGrind || item.selectedRoast">
                      <span v-if="item.selectedGrind" class="option-tag">
                        研磨度: {{ getGrindLabel(item.selectedGrind) }}
                      </span>
                      <span v-if="item.selectedRoast" class="option-tag">
                        烘焙度: {{ getRoastLabel(item.selectedRoast) }}
                      </span>
                    </div>
                  </div>
                </div>
                <div class="product-price">
                  ¥{{ item.product?.price || 0 }}
                  <span v-if="item.priceAdjustment > 0" class="price-adjust">
                    (+¥{{ item.priceAdjustment }})
                  </span>
                </div>
                <div class="product-quantity">{{ item.quantity }}</div>
                <div class="product-subtotal">
                  <span class="subtotal-price">¥{{ getItemSubtotal(item) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 订单备注 -->
        <div class="section">
          <div class="section-header">
            <el-icon><Edit /></el-icon>
            <span>订单备注</span>
            <span class="optional">（选填）</span>
          </div>
          <div class="section-body">
            <el-input
              v-model="orderForm.remark"
              type="textarea"
              :rows="2"
              placeholder="选填，请输入订单备注信息，如：发票信息、特殊要求等"
              maxlength="200"
              show-word-limit
            />
          </div>
        </div>
        
        <!-- 结算栏 -->
        <div class="summary-section">
          <div class="summary-content">
            <div class="summary-row">
              <span class="summary-label">商品总价：</span>
              <span class="summary-value">¥{{ cartStore.selectedTotalAmount.toFixed(2) }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">运费：</span>
              <span class="summary-value free">免运费</span>
            </div>
            <div class="summary-row discount-row" v-if="discountAmount > 0">
              <span class="summary-label">优惠：</span>
              <span class="summary-value discount">-¥{{ discountAmount.toFixed(2) }}</span>
            </div>
            <div class="summary-row total-row">
              <span class="summary-label">应付金额：</span>
              <span class="summary-value total-price">
                <span class="currency">¥</span>
                <span class="amount">{{ totalAmount.toFixed(2) }}</span>
              </span>
            </div>
          </div>
          
          <div class="submit-section">
            <el-button 
              type="primary" 
              size="large" 
              class="submit-btn"
              :loading="submitting"
              @click="handleSubmit"
            >
              提交订单
            </el-button>
            <el-button size="large" class="back-btn" @click="router.push('/cart')">
              返回购物车
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore, useUserStore } from '@/stores/user'
import * as orderApi from '@/api/orders'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const cartStore = useCartStore()
const userStore = useUserStore()

const loading = ref(false)
const submitting = ref(false)
const orderFormRef = ref(null)
const discountAmount = ref(0)

const orderForm = reactive({
  contactName: '',
  contactPhone: '',
  shippingAddress: '',
  remark: ''
})

const orderRules = {
  contactName: [
    { required: true, message: '请输入收货人姓名', trigger: 'blur' }
  ],
  contactPhone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  shippingAddress: [
    { required: true, message: '请输入收货地址', trigger: 'blur' },
    { min: 10, message: '收货地址不能少于10个字符', trigger: 'blur' }
  ]
}

// 总金额
const totalAmount = computed(() => {
  return cartStore.selectedTotalAmount - discountAmount.value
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

// 提交订单
const handleSubmit = async () => {
  if (!orderFormRef.value) return
  
  await orderFormRef.value.validate(async (valid) => {
    if (valid) {
      // 检查购物车是否为空
      if (cartStore.selectedIds.length === 0) {
        ElMessage.warning('请选择要结算的商品')
        return
      }
      
      try {
        await ElMessageBox.confirm(
          `确认提交订单？应付金额：¥${totalAmount.value.toFixed(2)}`,
          '确认订单',
          {
            confirmButtonText: '确认支付',
            cancelButtonText: '再想想',
            type: 'info'
          }
        )
        
        submitting.value = true
        
        // 创建订单
        const response = await orderApi.createOrder({
          ...orderForm,
          cartItemIds: cartStore.selectedIds
        })
        
        // 刷新购物车
        await cartStore.fetchCart()
        
        ElMessage.success('订单创建成功')
        
        // 跳转到订单详情或订单列表
        if (response.data.order?.id) {
          router.push(`/orders/${response.data.order.id}`)
        } else {
          router.push('/orders')
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('创建订单失败:', error)
          const message = error.response?.data?.message || '创建订单失败'
          ElMessage.error(message)
        }
      } finally {
        submitting.value = false
      }
    }
  })
}

onMounted(() => {
  // 检查购物车是否为空
  if (cartStore.selectedIds.length === 0) {
    ElMessage.warning('请先选择要结算的商品')
    router.push('/cart')
  }
})
</script>

<style scoped lang="scss">
.checkout-page {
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

.checkout-content {
  max-width: 900px;
  margin: 0 auto;
}

// 区块
.section {
  background: #fff;
  border-radius: 8px;
  margin-bottom: 20px;
  
  .section-header {
    display: flex;
    align-items: center;
    padding: 15px 20px;
    border-bottom: 1px solid #e5e5e5;
    font-size: 16px;
    font-weight: bold;
    color: #333;
    
    .el-icon {
      margin-right: 10px;
      color: #8B4513;
    }
    
    .item-count {
      margin-left: auto;
      font-size: 14px;
      font-weight: normal;
      color: #666;
    }
    
    .optional {
      margin-left: 10px;
      font-size: 14px;
      font-weight: normal;
      color: #999;
    }
  }
  
  .section-body {
    padding: 20px;
  }
}

// 商品清单
.product-list {
  .product-header {
    display: flex;
    padding: 10px 0;
    border-bottom: 1px solid #e5e5e5;
    font-size: 14px;
    color: #666;
    text-align: center;
    
    .header-info {
      flex: 3;
      text-align: left;
    }
    
    .header-price,
    .header-quantity,
    .header-subtotal {
      flex: 1;
    }
  }
  
  .product-item {
    display: flex;
    align-items: center;
    padding: 15px 0;
    border-bottom: 1px dashed #e5e5e5;
    
    &:last-child {
      border-bottom: none;
    }
    
    .product-info {
      flex: 3;
      display: flex;
      align-items: center;
      
      .product-image {
        width: 80px;
        height: 80px;
        margin-right: 15px;
        
        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 4px;
        }
      }
      
      .product-detail {
        .product-name {
          font-size: 14px;
          color: #333;
          margin-bottom: 8px;
          line-height: 1.4;
        }
        
        .product-options {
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
    }
    
    .product-price,
    .product-quantity,
    .product-subtotal {
      flex: 1;
      text-align: center;
      font-size: 14px;
      color: #333;
      
      .price-adjust {
        font-size: 12px;
        color: #f56c6c;
      }
    }
    
    .product-subtotal {
      .subtotal-price {
        font-size: 16px;
        font-weight: bold;
        color: #f56c6c;
      }
    }
  }
}

// 结算栏
.summary-section {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  
  .summary-content {
    .summary-row {
      display: flex;
      justify-content: flex-end;
      align-items: baseline;
      margin-bottom: 15px;
      font-size: 14px;
      
      .summary-label {
        color: #666;
        margin-right: 20px;
      }
      
      .summary-value {
        color: #333;
        
        &.free {
          color: #67c23a;
        }
        
        &.discount {
          color: #f56c6c;
        }
      }
      
      &.total-row {
        margin-bottom: 0;
        
        .summary-label {
          font-size: 16px;
          color: #333;
        }
        
        .total-price {
          .currency {
            font-size: 14px;
            color: #f56c6c;
          }
          
          .amount {
            font-size: 28px;
            font-weight: bold;
            color: #f56c6c;
          }
        }
      }
    }
  }
  
  .submit-section {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    margin-left: 40px;
    
    .submit-btn {
      width: 180px;
      height: 50px;
      font-size: 18px;
      background: #8B4513;
      border: none;
      margin-bottom: 15px;
      
      &:hover {
        background: #6B3410;
      }
    }
    
    .back-btn {
      color: #666;
      border-color: #ddd;
    }
  }
}
</style>

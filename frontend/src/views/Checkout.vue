<template>
  <div class="checkout-page">
    <div class="container">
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
        
        <div class="section">
          <div class="section-header">
            <el-icon><Ticket /></el-icon>
            <span>优惠券</span>
            <span class="optional" v-if="availableCoupons.length > 0">
              可用 {{ availableCoupons.length }} 张
            </span>
          </div>
          <div class="section-body">
            <div v-if="availableCoupons.length > 0" class="coupon-list">
              <el-radio-group v-model="selectedCouponId" size="large">
                <el-radio :value="null" class="coupon-item no-coupon">
                  <div class="coupon-content">
                    <span class="no-coupon-text">不使用优惠券</span>
                  </div>
                </el-radio>
                <el-radio 
                  v-for="uc in availableCoupons" 
                  :key="uc.id" 
                  :value="uc.id"
                  class="coupon-item"
                  :class="{ 'disabled': uc.isExpired && uc.coupon.minAmount > cartStore.selectedTotalAmount }"
                >
                  <div class="coupon-card" :class="{ 'not-applicable': uc.coupon.minAmount > cartStore.selectedTotalAmount }">
                    <div class="coupon-left">
                      <span class="coupon-type">{{ getCouponTypeLabel(uc.coupon.type) }}</span>
                      <span class="coupon-value">
                        <template v-if="uc.coupon.type === 'fixed'">
                          <span class="currency">¥</span>
                          <span class="value">{{ uc.coupon.value }}</span>
                        </template>
                        <template v-else-if="uc.coupon.type === 'percent'">
                          <span class="value">{{ (uc.coupon.value * 10).toFixed(0) }}</span>
                          <span class="currency">折</span>
                        </template>
                        <template v-else>
                          <span class="value">{{ uc.coupon.value }}</span>
                          <span class="currency">折</span>
                        </template>
                      </span>
                      <span class="coupon-condition" v-if="uc.coupon.minAmount > 0">
                        满{{ uc.coupon.minAmount }}可用
                      </span>
                      <span class="coupon-condition" v-else>
                        无门槛
                      </span>
                    </div>
                    <div class="coupon-right">
                      <span class="coupon-name">{{ uc.coupon.name }}</span>
                      <span class="coupon-time">
                        有效期至: {{ formatDate(uc.coupon.endTime) }}
                      </span>
                      <span class="coupon-discount" v-if="uc.discountAmount">
                        可省 ¥{{ uc.discountAmount }}
                      </span>
                      <span class="coupon-warning" v-if="uc.coupon.minAmount > cartStore.selectedTotalAmount">
                        还差 ¥{{ (uc.coupon.minAmount - cartStore.selectedTotalAmount).toFixed(2) }} 可用
                      </span>
                    </div>
                  </div>
                </el-radio>
              </el-radio-group>
            </div>
            <div v-else class="empty-coupons">
              <el-empty description="暂无可用优惠券">
                <el-button type="primary" size="small" @click="showCouponClaim = true">
                  领取优惠券
                </el-button>
              </el-empty>
            </div>
          </div>
        </div>
        
        <div class="section">
          <div class="section-header">
            <el-icon><Coin /></el-icon>
            <span>积分抵扣</span>
            <span class="optional">可用积分: {{ userPointsInfo.availablePoints || 0 }}</span>
          </div>
          <div class="section-body">
            <div class="points-section">
              <div class="points-info">
                <el-checkbox v-model="usePoints" :disabled="userPointsInfo.availablePoints <= 0">
                  <span class="points-label">使用积分抵扣</span>
                </el-checkbox>
                <span class="points-balance">
                  可用: <strong>{{ userPointsInfo.availablePoints || 0 }}</strong> 积分
                  <span class="points-rate">({{ pointsSpendRule }}积分=¥1)</span>
                </span>
              </div>
              <div v-if="usePoints && userPointsInfo.availablePoints > 0" class="points-input">
                <div class="input-wrapper">
                  <el-input-number
                    v-model="pointsToUse"
                    :min="0"
                    :max="Math.max(0, userPointsInfo.availablePoints)"
                    :step="pointsSpendRule"
                    size="large"
                    controls-position="right"
                  />
                  <span class="points-unit">积分</span>
                </div>
                <div class="points-action">
                  <el-button type="primary" link size="small" @click="pointsToUse = userPointsInfo.availablePoints">
                    全部使用
                  </el-button>
                </div>
                <div class="points-discount">
                  可抵扣: <strong class="discount-amount">¥{{ pointsDiscountAmount.toFixed(2) }}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="section">
          <div class="section-header">
            <el-icon><Wallet /></el-icon>
            <span>支付方式</span>
          </div>
          <div class="section-body">
            <el-radio-group v-model="orderForm.paymentMethod" class="payment-methods">
              <el-radio-button value="wechat">
                <span class="payment-icon">
                  <el-icon><ChatDotRound /></el-icon>
                </span>
                <span class="payment-text">微信支付</span>
              </el-radio-button>
              <el-radio-button value="alipay">
                <span class="payment-icon">
                  <el-icon><Brush /></el-icon>
                </span>
                <span class="payment-text">支付宝</span>
              </el-radio-button>
            </el-radio-group>
          </div>
        </div>
        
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
              placeholder="选填，请输入订单备注信息"
              maxlength="200"
              show-word-limit
            />
          </div>
        </div>
        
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
            <div class="summary-row discount-row" v-if="couponDiscountAmount > 0">
              <span class="summary-label">优惠券优惠：</span>
              <span class="summary-value discount">-¥{{ couponDiscountAmount.toFixed(2) }}</span>
            </div>
            <div class="summary-row discount-row" v-if="pointsDiscountAmount > 0">
              <span class="summary-label">积分抵扣：</span>
              <span class="summary-value discount">-¥{{ pointsDiscountAmount.toFixed(2) }}</span>
              <span class="points-info">({{ pointsToUse }}积分)</span>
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

    <el-dialog
      v-model="paymentDialogVisible"
      title="微信支付"
      width="500px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
    >
      <div class="payment-dialog-content">
        <div class="payment-info">
          <div class="payment-amount">
            <span class="label">支付金额</span>
            <span class="amount">
              <span class="currency">¥</span>
              <span class="value">{{ totalAmount.toFixed(2) }}</span>
            </span>
          </div>
          <div class="payment-order">
            <span class="label">订单号：</span>
            <span class="value">{{ paymentData?.orderNo }}</span>
          </div>
        </div>

        <div class="qrcode-section">
          <div v-if="paymentData?.qrCode" class="qrcode-wrapper">
            <div class="qrcode-info">
              <p>请使用微信扫描二维码支付</p>
              <p class="timer">二维码有效期：<span class="countdown">{{ countdown }}s</span></p>
            </div>
            <div class="qrcode-box">
              <div class="qrcode-placeholder">
                <div class="mock-qrcode">
                  <div class="qrcode-text">
                    <el-icon><ChatDotRound /></el-icon>
                  </div>
                  <div class="qrcode-hint">模拟支付二维码</div>
                  <div class="qrcode-url" v-if="paymentData?.qrCodeUrl">
                    {{ paymentData.qrCodeUrl }}
                  </div>
                </div>
              </div>
            </div>
            <div class="payment-actions">
              <el-button type="success" :loading="paying" @click="handleSimulatePay">
                <el-icon><Check /></el-icon>
                模拟支付成功
              </el-button>
              <el-button @click="handleCancelPayment">取消支付</el-button>
            </div>
          </div>
          <div v-else class="qrcode-loading">
            <el-icon class="loading-icon"><Loading /></el-icon>
            <p>正在生成支付二维码...</p>
          </div>
        </div>

        <div class="payment-status" v-if="paymentStatus !== 'pending'">
          <div v-if="paymentStatus === 'success'" class="status-success">
            <el-icon><CircleCheck /></el-icon>
            <span>支付成功！</span>
          </div>
          <div v-else-if="paymentStatus === 'failed'" class="status-failed">
            <el-icon><CircleClose /></el-icon>
            <span>支付失败</span>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="handleCancelPayment" v-if="paymentStatus === 'pending'">
          取消支付
        </el-button>
        <el-button type="primary" @click="handlePaymentSuccess" v-if="paymentStatus === 'success'">
          查看订单
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showCouponClaim"
      title="领取优惠券"
      width="400px"
    >
      <div class="claim-coupon-form">
        <el-form label-position="top">
          <el-form-item label="输入优惠券码">
            <el-input
              v-model="claimCode"
              placeholder="请输入优惠券码"
              maxlength="50"
              clearable
            >
              <template #append>
                <el-button 
                  type="primary" 
                  @click="handleClaimCoupon"
                  :loading="claiming"
                >
                  领取
                </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-form>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore, useUserStore } from '@/stores/user'
import * as orderApi from '@/api/orders'
import * as paymentApi from '@/api/payments'
import * as couponApi from '@/api/coupons'
import * as pointsApi from '@/api/points'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const cartStore = useCartStore()
const userStore = useUserStore()

const loading = ref(false)
const submitting = ref(false)
const paying = ref(false)
const orderFormRef = ref(null)
const paymentDialogVisible = ref(false)
const paymentData = ref(null)
const paymentStatus = ref('pending')
const countdown = ref(300)
let countdownTimer = null
let pollTimer = null

const selectedCouponId = ref(null)
const availableCoupons = ref([])
const usePoints = ref(false)
const pointsToUse = ref(0)
const userPointsInfo = ref({
  totalPoints: 0,
  availablePoints: 0,
  usedPoints: 0,
  frozenPoints: 0
})
const pointsSpendRule = ref(100)
const pointsDiscountAmount = ref(0)
const calculatingPoints = ref(false)

const showCouponClaim = ref(false)
const claimCode = ref('')
const claiming = ref(false)

const orderForm = reactive({
  contactName: '',
  contactPhone: '',
  shippingAddress: '',
  remark: '',
  paymentMethod: 'wechat'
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

const couponDiscountAmount = computed(() => {
  if (!selectedCouponId.value) return 0
  const coupon = availableCoupons.value.find(uc => uc.id === selectedCouponId.value)
  if (!coupon) return 0
  return coupon.discountAmount || Coupon.calculateDiscount(coupon.coupon, cartStore.selectedTotalAmount)
})

const totalAmount = computed(() => {
  let total = cartStore.selectedTotalAmount - couponDiscountAmount.value - pointsDiscountAmount.value
  return Math.max(0, total)
})

const calculatePointsDiscountFromAPI = async () => {
  if (!usePoints.value || pointsToUse.value <= 0) {
    pointsDiscountAmount.value = 0
    return
  }

  calculatingPoints.value = true
  try {
    const response = await pointsApi.calculatePointsDiscount(pointsToUse.value)
    pointsDiscountAmount.value = response.data.discount || 0
  } catch (error) {
    console.error('计算积分抵扣失败:', error)
    pointsDiscountAmount.value = pointsToUse.value / pointsSpendRule.value
  } finally {
    calculatingPoints.value = false
  }
}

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

const getRoastLabel = (value) => {
  const labels = {
    light: '浅度烘焙',
    medium: '中度烘焙',
    medium_dark: '中深烘焙',
    dark: '深度烘焙'
  }
  return labels[value] || value
}

const getCouponTypeLabel = (type) => {
  const labels = {
    fixed: '满减券',
    discount: '折扣券',
    percent: '折扣券'
  }
  return labels[type] || type
}

const getItemSubtotal = (item) => {
  const productPrice = item.product?.price || 0
  const priceAdjustment = item.priceAdjustment || 0
  const quantity = item.quantity || 1
  return ((productPrice + priceAdjustment) * quantity).toFixed(2)
}

const formatDate = (date) => {
  if (!date) return '长期有效'
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN')
}

const fetchAvailableCoupons = async () => {
  try {
    const response = await couponApi.getAvailableCoupons(cartStore.selectedTotalAmount)
    availableCoupons.value = response.data.coupons || []
  } catch (error) {
    console.error('获取可用优惠券失败:', error)
  }
}

const fetchUserPoints = async () => {
  try {
    const response = await pointsApi.getMyPoints()
    userPointsInfo.value = response.data.pointsInfo || {
      totalPoints: 0,
      availablePoints: 0,
      usedPoints: 0,
      frozenPoints: 0
    }
  } catch (error) {
    console.error('获取用户积分失败:', error)
  }
}

const handleClaimCoupon = async () => {
  if (!claimCode.value.trim()) {
    ElMessage.warning('请输入优惠券码')
    return
  }
  
  claiming.value = true
  try {
    await couponApi.claimCouponByCode(claimCode.value.trim())
    ElMessage.success('领取成功')
    claimCode.value = ''
    showCouponClaim.value = false
    await fetchAvailableCoupons()
  } catch (error) {
    console.error('领取优惠券失败:', error)
    const message = error.response?.data?.message || '领取失败'
    ElMessage.error(message)
  } finally {
    claiming.value = false
  }
}

const startCountdown = () => {
  countdown.value = 300
  if (countdownTimer) clearInterval(countdownTimer)
  
  countdownTimer = setInterval(() => {
    if (countdown.value > 0) {
      countdown.value--
    } else {
      clearInterval(countdownTimer)
      paymentStatus.value = 'failed'
      ElMessage.warning('支付超时')
    }
  }, 1000)
}

const startPolling = () => {
  if (pollTimer) clearInterval(pollTimer)
  
  pollTimer = setInterval(async () => {
    if (!paymentData.value?.paymentNo) return
    
    try {
      const response = await paymentApi.getPaymentStatus(paymentData.value.paymentNo)
      const status = response.data.payment?.status
      
      if (status === 'success') {
        clearInterval(pollTimer)
        paymentStatus.value = 'success'
        ElMessage.success('支付成功')
      } else if (status === 'failed') {
        clearInterval(pollTimer)
        paymentStatus.value = 'failed'
        ElMessage.error('支付失败')
      }
    } catch (error) {
      console.error('轮询支付状态失败:', error)
    }
  }, 3000)
}

const createPayment = async (orderId) => {
  try {
    const response = await paymentApi.createPayment({
      orderId,
      paymentMethod: orderForm.paymentMethod
    })
    
    paymentData.value = response.data.payment
    paymentStatus.value = 'pending'
    
    startCountdown()
    startPolling()
  } catch (error) {
    console.error('创建支付失败:', error)
    ElMessage.error('创建支付失败')
    paymentDialogVisible.value = false
  }
}

const handleSubmit = async () => {
  if (!orderFormRef.value) return
  
  await orderFormRef.value.validate(async (valid) => {
    if (valid) {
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
        
        const orderData = {
          ...orderForm,
          cartItemIds: cartStore.selectedIds
        }
        
        if (selectedCouponId.value) {
          orderData.userCouponId = selectedCouponId.value
        }
        
        if (usePoints.value && pointsToUse.value > 0) {
          orderData.pointsToUse = pointsToUse.value
        }
        
        const response = await orderApi.createOrder(orderData)
        
        const orderId = response.data.order?.id
        const orderNo = response.data.order?.orderNo
        
        paymentData.value = {
          orderNo,
          qrCode: 'mock_qr_code',
          qrCodeUrl: `/api/v1/payments/qrcode/MOCK_${orderNo}`
        }
        
        paymentDialogVisible.value = true
        paymentStatus.value = 'pending'
        startCountdown()
        
        await cartStore.fetchCart()
        
        ElMessage.success('订单创建成功')
        
        if (orderId) {
          await createPayment(orderId)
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

const handleSimulatePay = async () => {
  if (!paymentData.value?.paymentNo) {
    ElMessage.warning('支付单号不存在')
    return
  }

  paying.value = true
  try {
    await paymentApi.payOrder(paymentData.value.paymentNo)
    
    clearInterval(countdownTimer)
    clearInterval(pollTimer)
    
    paymentStatus.value = 'success'
    ElMessage.success('支付成功')
  } catch (error) {
    console.error('模拟支付失败:', error)
    ElMessage.error('支付失败')
  } finally {
    paying.value = false
  }
}

const handleCancelPayment = () => {
  try {
    ElMessageBox.confirm(
      '确定要取消支付吗？订单将保留，您可以在订单列表中继续支付。',
      '取消支付',
      {
        confirmButtonText: '确定取消',
        cancelButtonText: '继续支付',
        type: 'warning'
      }
    ).then(() => {
      clearInterval(countdownTimer)
      clearInterval(pollTimer)
      paymentDialogVisible.value = false
      router.push('/orders')
    }).catch(() => {
    })
  } catch (error) {
    if (error === 'cancel') return
    console.error('取消支付失败:', error)
  }
}

const handlePaymentSuccess = () => {
  paymentDialogVisible.value = false
  if (paymentData.value?.orderNo) {
    router.push('/orders')
  } else {
    router.push('/')
  }
}

watch([usePoints, pointsToUse], () => {
  calculatePointsDiscountFromAPI()
}, { immediate: false })

onMounted(() => {
  if (cartStore.selectedIds.length === 0) {
    ElMessage.warning('请先选择要结算的商品')
    router.push('/cart')
  }
  
  if (userStore.isLoggedIn) {
    fetchAvailableCoupons()
    fetchUserPoints()
  }
})

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer)
  if (pollTimer) clearInterval(pollTimer)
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

.coupon-list {
  .el-radio-group {
    width: 100%;
  }
  
  .coupon-item {
    display: block;
    margin-bottom: 15px;
    
    :deep(.el-radio__inner) {
      display: none;
    }
    
    .coupon-card {
      display: flex;
      padding: 15px;
      border: 2px solid #e5e5e5;
      border-radius: 8px;
      transition: all 0.3s;
      position: relative;
      
      &:hover {
        border-color: #409eff;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
      }
      
      &.not-applicable {
        opacity: 0.7;
      }
      
      .coupon-left {
        flex-shrink: 0;
        width: 140px;
        padding-right: 15px;
        border-right: 2px dashed #e5e5e5;
        text-align: center;
        display: flex;
        flex-direction: column;
        justify-content: center;
        
        .coupon-type {
          font-size: 12px;
          color: #f56c6c;
          background: rgba(245, 108, 108, 0.1);
          padding: 2px 8px;
          border-radius: 4px;
          display: inline-block;
          margin-bottom: 8px;
        }
        
        .coupon-value {
          display: block;
          margin-bottom: 8px;
          
          .currency {
            font-size: 14px;
            color: #f56c6c;
          }
          
          .value {
            font-size: 28px;
            font-weight: bold;
            color: #f56c6c;
          }
        }
        
        .coupon-condition {
          font-size: 12px;
          color: #999;
        }
      }
      
      .coupon-right {
        flex: 1;
        padding-left: 15px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        
        .coupon-name {
          font-size: 14px;
          font-weight: bold;
          color: #333;
          margin-bottom: 8px;
        }
        
        .coupon-time {
          font-size: 12px;
          color: #999;
          margin-bottom: 8px;
        }
        
        .coupon-discount {
          font-size: 13px;
          color: #f56c6c;
          font-weight: bold;
        }
        
        .coupon-warning {
          font-size: 12px;
          color: #e6a23c;
        }
      }
    }
    
    &.no-coupon {
      .coupon-content {
        padding: 15px;
        border: 2px solid #e5e5e5;
        border-radius: 8px;
        text-align: center;
        color: #666;
      }
    }
    
    &.is-checked {
      .coupon-card {
        border-color: #409eff;
        background: rgba(64, 158, 255, 0.05);
        
        &::after {
          content: '✓';
          position: absolute;
          top: -2px;
          right: -2px;
          width: 30px;
          height: 30px;
          background: #409eff;
          color: #fff;
          border-radius: 0 8px 0 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: bold;
        }
      }
    }
  }
}

.empty-coupons {
  text-align: center;
  padding: 20px;
}

.points-section {
  .points-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 15px;
    
    .points-label {
      font-size: 14px;
      color: #333;
    }
    
    .points-balance {
      font-size: 14px;
      color: #666;
      
      strong {
        color: #f56c6c;
        font-size: 18px;
      }
      
      .points-rate {
        color: #999;
        margin-left: 10px;
        font-size: 12px;
      }
    }
  }
  
  .points-input {
    padding: 15px;
    background: #f9f9f9;
    border-radius: 8px;
    
    .input-wrapper {
      display: flex;
      align-items: center;
      
      .points-unit {
        margin-left: 10px;
        color: #666;
      }
      
      :deep(.el-input-number) {
        width: 200px;
      }
    }
    
    .points-action {
      margin-left: 15px;
    }
    
    .points-discount {
      margin-top: 10px;
      font-size: 14px;
      color: #666;
      
      .discount-amount {
        color: #f56c6c;
        font-size: 16px;
        font-weight: bold;
      }
    }
  }
}

.payment-methods {
  :deep(.el-radio-button__inner) {
    padding: 15px 30px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-radius: 8px;
    margin-right: 15px;
    border: 2px solid #e5e5e5;
    
    .payment-icon {
      font-size: 20px;
      color: #666;
    }
    
    .payment-text {
      font-size: 14px;
    }
  }
  
  :deep(.el-radio-button.is-active .el-radio-button__inner) {
    background: #fff;
    border-color: #07c160;
    color: #333;
    box-shadow: 0 0 0 2px rgba(7, 193, 96, 0.2);
    
    .payment-icon {
      color: #07c160;
    }
  }
}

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
      
      .points-info {
        color: #999;
        font-size: 12px;
        margin-left: 5px;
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

.payment-dialog-content {
  text-align: center;
  
  .payment-info {
    margin-bottom: 20px;
    padding: 20px;
    background: #f9f9f9;
    border-radius: 8px;
    
    .payment-amount {
      margin-bottom: 10px;
      
      .label {
        font-size: 14px;
        color: #666;
        margin-right: 10px;
      }
      
      .amount {
        .currency {
          font-size: 16px;
          color: #f56c6c;
        }
        
        .value {
          font-size: 32px;
          font-weight: bold;
          color: #f56c6c;
        }
      }
    }
    
    .payment-order {
      font-size: 13px;
      color: #999;
      
      .label {
        margin-right: 5px;
      }
    }
  }
  
  .qrcode-section {
    .qrcode-loading {
      padding: 40px;
      
      .loading-icon {
        font-size: 40px;
        color: #409eff;
        animation: rotate 1s linear infinite;
      }
      
      p {
        margin-top: 15px;
        color: #666;
      }
    }
    
    .qrcode-wrapper {
      .qrcode-info {
        margin-bottom: 15px;
        
        p {
          margin: 5px 0;
          color: #666;
          
          &.timer {
            .countdown {
              color: #f56c6c;
              font-weight: bold;
            }
          }
        }
      }
      
      .qrcode-box {
        display: flex;
        justify-content: center;
        margin-bottom: 20px;
        
        .qrcode-placeholder {
          .mock-qrcode {
            width: 200px;
            height: 200px;
            border: 1px solid #e5e5e5;
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #fafafa;
            
            .qrcode-text {
              font-size: 48px;
              color: #07c160;
              margin-bottom: 10px;
            }
            
            .qrcode-hint {
              font-size: 12px;
              color: #999;
              margin-bottom: 10px;
            }
            
            .qrcode-url {
              font-size: 10px;
              color: #ccc;
              word-break: break-all;
              padding: 0 10px;
            }
          }
        }
      }
      
      .payment-actions {
        display: flex;
        justify-content: center;
        gap: 15px;
      }
    }
  }
  
  .payment-status {
    padding: 20px;
    
    .status-success,
    .status-failed {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-size: 18px;
      
      .el-icon {
        font-size: 24px;
      }
    }
    
    .status-success {
      color: #67c23a;
    }
    
    .status-failed {
      color: #f56c6c;
    }
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>

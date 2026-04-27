import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '@/api/auth'
import * as cartApi from '@/api/cart'

export const useUserStore = defineStore('user', () => {
  // 状态
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))
  const token = ref(localStorage.getItem('token') || null)

  // 计算属性
  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isMember = computed(() => user.value?.role === 'member' || user.value?.role === 'admin')

  // 方法
  async function login(loginData) {
    try {
      const response = await authApi.login(loginData)
      const { user: userData, token: authToken } = response.data
      
      user.value = userData
      token.value = authToken
      
      localStorage.setItem('user', JSON.stringify(userData))
      localStorage.setItem('token', authToken)
      
      return response
    } catch (error) {
      throw error
    }
  }

  async function register(registerData) {
    try {
      const response = await authApi.register(registerData)
      const { user: userData, token: authToken } = response.data
      
      user.value = userData
      token.value = authToken
      
      localStorage.setItem('user', JSON.stringify(userData))
      localStorage.setItem('token', authToken)
      
      return response
    } catch (error) {
      throw error
    }
  }

  async function fetchCurrentUser() {
    try {
      const response = await authApi.getCurrentUser()
      const { user: userData } = response.data
      
      user.value = userData
      localStorage.setItem('user', JSON.stringify(userData))
      
      return response
    } catch (error) {
      // 如果获取用户信息失败，清除登录状态
      logout()
      throw error
    }
  }

  async function updateProfile(data) {
    try {
      const response = await authApi.updateProfile(data)
      const { user: userData } = response.data
      
      user.value = userData
      localStorage.setItem('user', JSON.stringify(userData))
      
      return response
    } catch (error) {
      throw error
    }
  }

  function logout() {
    user.value = null
    token.value = null
    localStorage.removeItem('user')
    localStorage.removeItem('token')
  }

  return {
    // 状态
    user,
    token,
    // 计算属性
    isLoggedIn,
    isAdmin,
    isMember,
    // 方法
    login,
    register,
    fetchCurrentUser,
    updateProfile,
    logout
  }
})

export const useCartStore = defineStore('cart', () => {
  // 状态
  const cartItems = ref([])
  const totalAmount = ref(0)
  const itemCount = ref(0)
  const selectedIds = ref([])

  // 计算属性
  const selectedItems = computed(() => {
    return cartItems.value.filter(item => selectedIds.value.includes(item.id))
  })

  const selectedTotalAmount = computed(() => {
    return selectedItems.value.reduce((total, item) => {
      const productPrice = item.product?.price || 0
      const priceAdjustment = item.priceAdjustment || 0
      return total + (productPrice + priceAdjustment) * item.quantity
    }, 0)
  })

  const selectedCount = computed(() => selectedItems.value.length)

  // 方法
  async function fetchCart() {
    try {
      const response = await cartApi.getCart()
      cartItems.value = response.data.cartItems || []
      totalAmount.value = response.data.totalAmount || 0
      itemCount.value = response.data.itemCount || 0
      
      // 默认选中所有商品
      selectedIds.value = cartItems.value.map(item => item.id)
      
      return response
    } catch (error) {
      throw error
    }
  }

  async function addToCart(productId, quantity = 1, options = {}) {
    try {
      const response = await cartApi.addToCart({
        productId,
        quantity,
        selectedGrind: options.selectedGrind,
        selectedRoast: options.selectedRoast
      })
      
      await fetchCart()
      return response
    } catch (error) {
      throw error
    }
  }

  async function updateCartItem(id, quantity) {
    try {
      const response = await cartApi.updateCartItem(id, { quantity })
      
      await fetchCart()
      return response
    } catch (error) {
      throw error
    }
  }

  async function removeCartItem(id) {
    try {
      const response = await cartApi.removeCartItem(id)
      
      // 从选中列表中移除
      selectedIds.value = selectedIds.value.filter(itemId => itemId !== id)
      
      await fetchCart()
      return response
    } catch (error) {
      throw error
    }
  }

  async function clearCart() {
    try {
      const response = await cartApi.clearCart()
      
      cartItems.value = []
      totalAmount.value = 0
      itemCount.value = 0
      selectedIds.value = []
      
      return response
    } catch (error) {
      throw error
    }
  }

  async function fetchCartCount() {
    try {
      const response = await cartApi.getCartCount()
      itemCount.value = response.data.count || 0
      return response
    } catch (error) {
      throw error
    }
  }

  function toggleSelection(id) {
    const index = selectedIds.value.indexOf(id)
    if (index > -1) {
      selectedIds.value.splice(index, 1)
    } else {
      selectedIds.value.push(id)
    }
  }

  function selectAll() {
    selectedIds.value = cartItems.value.map(item => item.id)
  }

  function deselectAll() {
    selectedIds.value = []
  }

  return {
    // 状态
    cartItems,
    totalAmount,
    itemCount,
    selectedIds,
    // 计算属性
    selectedItems,
    selectedTotalAmount,
    selectedCount,
    // 方法
    fetchCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
    fetchCartCount,
    toggleSelection,
    selectAll,
    deselectAll
  }
})

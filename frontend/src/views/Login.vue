<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-header">
        <el-icon class="logo-icon"><Coffee /></el-icon>
        <h1>咖啡销售系统</h1>
        <p>欢迎回来，请登录您的账号</p>
      </div>
      
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名或邮箱"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        
        <el-form-item>
          <el-checkbox v-model="rememberMe">记住我</el-checkbox>
          <span class="forgot-password">忘记密码？</span>
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="login-btn"
            @click="handleLogin"
          >
            登录
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="login-footer">
        <p>还没有账号？<router-link to="/register">立即注册</router-link></p>
        <div class="divider">
          <span>其他登录方式</span>
        </div>
        <div class="social-login">
          <el-button circle><el-icon><ChatDotRound /></el-icon></el-button>
          <el-button circle><el-icon><Phone /></el-icon></el-button>
        </div>
      </div>
    </div>
    
    <div class="login-banner">
      <div class="banner-content">
        <el-icon class="banner-icon"><Coffee /></el-icon>
        <h2>品味生活，从一杯好咖啡开始</h2>
        <p>精选全球优质咖啡豆，为您带来纯正的咖啡体验</p>
        <router-link to="/" class="banner-link">
          <el-button type="primary" size="large">
            去逛逛
            <el-icon><ArrowRight /></el-icon>
          </el-button>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loginFormRef = ref(null)
const loading = ref(false)
const rememberMe = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = {
  username: [
    { required: true, message: '请输入用户名或邮箱', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6个字符', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await userStore.login(loginForm)
        ElMessage.success('登录成功')
        
        // 跳转到redirect指定的页面或首页
        const redirect = route.query.redirect || '/'
        router.push(redirect)
      } catch (error) {
        console.error('登录失败:', error)
        const message = error.response?.data?.message || '登录失败'
        ElMessage.error(message)
      } finally {
        loading.value = false
      }
    }
  })
}

onMounted(() => {
  // 如果已登录，跳转到首页
  if (userStore.isLoggedIn) {
    router.push('/')
  }
})
</script>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  display: flex;
  background: linear-gradient(135deg, #8B4513 0%, #D2691E 100%);
}

.login-container {
  width: 480px;
  background: #fff;
  padding: 60px 50px;
  display: flex;
  flex-direction: column;
  
  .login-header {
    text-align: center;
    margin-bottom: 40px;
    
    .logo-icon {
      font-size: 48px;
      color: #8B4513;
    }
    
    h1 {
      font-size: 28px;
      color: #333;
      margin: 10px 0;
    }
    
    p {
      font-size: 14px;
      color: #999;
    }
  }
  
  .login-form {
    .login-btn {
      width: 100%;
      background: #8B4513;
      border: none;
      
      &:hover {
        background: #6B3410;
      }
    }
    
    .forgot-password {
      float: right;
      color: #8B4513;
      cursor: pointer;
      
      &:hover {
        text-decoration: underline;
      }
    }
  }
  
  .login-footer {
    text-align: center;
    margin-top: 20px;
    
    p {
      font-size: 14px;
      color: #666;
      
      a {
        color: #8B4513;
        font-weight: bold;
        
        &:hover {
          text-decoration: underline;
        }
      }
    }
    
    .divider {
      margin: 30px 0;
      position: relative;
      
      &::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 0;
        right: 0;
        height: 1px;
        background: #e5e5e5;
      }
      
      span {
        background: #fff;
        padding: 0 15px;
        font-size: 12px;
        color: #999;
        position: relative;
        z-index: 1;
      }
    }
    
    .social-login {
      .el-button {
        margin: 0 10px;
      }
    }
  }
}

.login-banner {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  
  .banner-content {
    text-align: center;
    color: #fff;
    
    .banner-icon {
      font-size: 120px;
      opacity: 0.8;
      margin-bottom: 30px;
    }
    
    h2 {
      font-size: 36px;
      margin-bottom: 20px;
    }
    
    p {
      font-size: 16px;
      opacity: 0.9;
      margin-bottom: 40px;
    }
    
    .banner-link .el-button {
      background: transparent;
      border-color: #fff;
      color: #fff;
      
      &:hover {
        background: #fff;
        color: #8B4513;
      }
    }
  }
}
</style>

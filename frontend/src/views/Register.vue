<template>
  <div class="register-page">
    <div class="register-container">
      <div class="register-header">
        <el-icon class="logo-icon"><Coffee /></el-icon>
        <h1>用户注册</h1>
        <p>创建账号，享受会员专属优惠</p>
      </div>
      
      <el-form
        ref="registerFormRef"
        :model="registerForm"
        :rules="registerRules"
        class="register-form"
      >
        <el-form-item prop="username">
          <el-input
            v-model="registerForm.username"
            placeholder="请输入用户名"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="email">
          <el-input
            v-model="registerForm.email"
            placeholder="请输入邮箱"
            prefix-icon="Message"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="registerForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
          />
        </el-form-item>
        
        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            placeholder="请再次输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
          />
        </el-form-item>
        
        <el-form-item prop="agreement">
          <el-checkbox v-model="registerForm.agreement">
            我已阅读并同意
            <a href="javascript:;" class="agreement-link">《用户协议》</a>
            和
            <a href="javascript:;" class="agreement-link">《隐私政策》</a>
          </el-checkbox>
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="register-btn"
            @click="handleRegister"
          >
            注册
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="register-footer">
        <p>已有账号？<router-link to="/login">立即登录</router-link></p>
      </div>
    </div>
    
    <div class="register-banner">
      <div class="banner-content">
        <el-icon class="banner-icon"><Star /></el-icon>
        <h2>加入我们，品味生活</h2>
        <ul>
          <li><el-icon><Check /></el-icon> 会员专享折扣</li>
          <li><el-icon><Check /></el-icon> 积分兑换好礼</li>
          <li><el-icon><Check /></el-icon> 生日专属优惠</li>
          <li><el-icon><Check /></el-icon> 新品优先体验</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

const registerFormRef = ref(null)
const loading = ref(false)

const registerForm = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  agreement: false
})

// 自定义验证规则
const validateConfirmPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== registerForm.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const validateAgreement = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请阅读并同意用户协议'))
  } else {
    callback()
  }
}

const registerRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 50, message: '用户名长度必须在3-50个字符之间', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ],
  agreement: [
    { validator: validateAgreement, trigger: 'change' }
  ]
}

const handleRegister = async () => {
  if (!registerFormRef.value) return
  
  await registerFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await userStore.register({
          username: registerForm.username,
          email: registerForm.email,
          password: registerForm.password
        })
        ElMessage.success('注册成功')
        router.push('/')
      } catch (error) {
        console.error('注册失败:', error)
        const message = error.response?.data?.message || '注册失败'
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
.register-page {
  min-height: 100vh;
  display: flex;
  background: linear-gradient(135deg, #8B4513 0%, #D2691E 100%);
}

.register-container {
  width: 480px;
  background: #fff;
  padding: 50px;
  display: flex;
  flex-direction: column;
  
  .register-header {
    text-align: center;
    margin-bottom: 30px;
    
    .logo-icon {
      font-size: 48px;
      color: #8B4513;
    }
    
    h1 {
      font-size: 24px;
      color: #333;
      margin: 10px 0;
    }
    
    p {
      font-size: 14px;
      color: #999;
    }
  }
  
  .register-form {
    .register-btn {
      width: 100%;
      background: #8B4513;
      border: none;
      
      &:hover {
        background: #6B3410;
      }
    }
    
    .agreement-link {
      color: #8B4513;
      
      &:hover {
        text-decoration: underline;
      }
    }
  }
  
  .register-footer {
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
  }
}

.register-banner {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  
  .banner-content {
    color: #fff;
    
    .banner-icon {
      font-size: 100px;
      opacity: 0.8;
      margin-bottom: 30px;
    }
    
    h2 {
      font-size: 32px;
      margin-bottom: 30px;
    }
    
    ul {
      li {
        display: flex;
        align-items: center;
        font-size: 16px;
        margin-bottom: 15px;
        opacity: 0.9;
        
        .el-icon {
          margin-right: 10px;
          color: #ffd700;
        }
      }
    }
  }
}
</style>

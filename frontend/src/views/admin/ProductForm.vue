<template>
  <div class="product-form-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>{{ isEdit ? '编辑商品' : '添加商品' }}</span>
          <el-button @click="router.back()">
            <el-icon><ArrowLeft /></el-icon>
            返回
          </el-button>
        </div>
      </template>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="120px"
        class="product-form"
      >
        <el-row :gutter="20">
          <el-col :span="16">
            <el-form-item label="商品名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入商品名称" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="商品分类" prop="categoryId">
              <el-select v-model="form.categoryId" placeholder="请选择分类" style="width: 100%">
                <el-option
                  v-for="category in categories"
                  :key="category.id"
                  :label="category.name"
                  :value="category.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="商品描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入商品描述"
          />
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="商品价格" prop="price">
              <el-input-number
                v-model="form.price"
                :min="0"
                :precision="2"
                :step="1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="原价">
              <el-input-number
                v-model="form.originalPrice"
                :min="0"
                :precision="2"
                :step="1"
                :disabled="false"
                placeholder="选填"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="库存数量" prop="stock">
              <el-input-number
                v-model="form.stock"
                :min="0"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="商品图片">
          <div class="upload-section">
            <el-upload
              class="image-uploader"
              :action="uploadAction"
              :headers="uploadHeaders"
              :on-success="handleUploadSuccess"
              :on-error="handleUploadError"
              :before-upload="beforeUpload"
              :show-file-list="false"
              accept="image/*"
              :limit="1"
            >
              <div v-if="form.image" class="image-preview-wrapper">
                <el-image
                  :src="form.image"
                  :preview-src-list="[form.image]"
                  fit="cover"
                  class="preview-image"
                />
                <div class="image-actions">
                  <el-button type="primary" link size="small" @click.stop="handleRemoveImage">
                    <el-icon><Delete /></el-icon>
                    更换
                  </el-button>
                </div>
              </div>
              <div v-else class="upload-placeholder">
                <el-icon class="upload-icon"><Plus /></el-icon>
                <span class="upload-text">上传图片</span>
                <span class="upload-hint">点击或拖拽上传</span>
              </div>
            </el-upload>
            
            <el-input 
              v-model="form.image" 
              placeholder="或输入图片URL" 
              class="image-url-input"
              @change="handleImageUrlChange"
            />
          </div>
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="商品状态">
              <el-radio-group v-model="form.status">
                <el-radio :value="1">上架</el-radio>
                <el-radio :value="0">下架</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="是否推荐">
              <el-radio-group v-model="form.isFeatured">
                <el-radio :value="1">是</el-radio>
                <el-radio :value="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="submitting">
            <el-icon><Check /></el-icon>
            保存
          </el-button>
          <el-button @click="router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as adminApi from '@/api/admin'
import * as uploadApi from '@/api/upload'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()

const formRef = ref(null)
const submitting = ref(false)
const categories = ref([])

const uploadAction = '/api/v1/upload/image'
const uploadHeaders = computed(() => ({
  'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
}))

const isEdit = computed(() => !!route.params.id)

const form = reactive({
  name: '',
  description: '',
  price: 0,
  originalPrice: null,
  categoryId: null,
  image: '',
  stock: 0,
  status: 1,
  isFeatured: 0
})

const rules = {
  name: [
    { required: true, message: '请输入商品名称', trigger: 'blur' }
  ],
  price: [
    { required: true, message: '请输入商品价格', trigger: 'blur' }
  ],
  categoryId: [
    { required: true, message: '请选择商品分类', trigger: 'change' }
  ],
  stock: [
    { required: true, message: '请输入库存数量', trigger: 'blur' }
  ]
}

const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    return false
  }
  const isLt5M = file.size / 1024 / 1024 < 5
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过5MB')
    return false
  }
  return true
}

const handleUploadSuccess = (response, file, fileList) => {
  if (response && response.file && response.file.url) {
    form.image = response.file.url
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error('上传失败')
  }
}

const handleUploadError = (error, file, fileList) => {
  console.error('上传失败:', error)
  ElMessage.error('图片上传失败')
}

const handleRemoveImage = () => {
  form.image = ''
}

const handleImageUrlChange = () => {
}

const fetchCategories = async () => {
  try {
    const response = await adminApi.getAdminCategories()
    categories.value = response.data.categories || []
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

const fetchProductDetail = async (id) => {
  try {
    const response = await adminApi.getAdminProducts({ page: 1, limit: 100 })
    const products = response.data.products || []
    const product = products.find(p => p.id === parseInt(id))
    
    if (product) {
      form.name = product.name
      form.description = product.description || ''
      form.price = product.price
      form.originalPrice = product.originalPrice
      form.categoryId = product.categoryId
      form.image = product.image || ''
      form.stock = product.stock
      form.status = product.status
      form.isFeatured = product.isFeatured
    }
  } catch (error) {
    console.error('获取商品详情失败:', error)
    ElMessage.error('获取商品详情失败')
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        const submitData = {
          ...form,
          originalPrice: form.originalPrice || null
        }

        if (isEdit.value) {
          await adminApi.updateProduct(route.params.id, submitData)
          ElMessage.success('更新成功')
        } else {
          await adminApi.createProduct(submitData)
          ElMessage.success('创建成功')
        }

        router.push('/admin/products')
      } catch (error) {
        console.error('保存失败:', error)
        const message = error.response?.data?.message || '保存失败'
        ElMessage.error(message)
      } finally {
        submitting.value = false
      }
    }
  })
}

onMounted(() => {
  fetchCategories()
  
  if (route.params.id) {
    fetchProductDetail(route.params.id)
  }
})
</script>

<style scoped lang="scss">
.product-form-page {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .product-form {
    max-width: 800px;
  }

  .upload-section {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .image-uploader {
    width: 200px;
    height: 200px;

    :deep(.el-upload) {
      width: 100%;
      height: 100%;
    }
  }

  .image-preview-wrapper {
    position: relative;
    width: 200px;
    height: 200px;
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
    overflow: hidden;

    .preview-image {
      width: 100%;
      height: 100%;
    }

    .image-actions {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      background: rgba(0, 0, 0, 0.6);
      padding: 8px;
      display: flex;
      justify-content: center;

      .el-button {
        color: #fff;
      }
    }
  }

  .upload-placeholder {
    width: 200px;
    height: 200px;
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: border-color 0.3s;

    &:hover {
      border-color: #409eff;
    }

    .upload-icon {
      font-size: 28px;
      color: #8c939d;
      margin-bottom: 8px;
    }

    .upload-text {
      font-size: 14px;
      color: #606266;
      margin-bottom: 4px;
    }

    .upload-hint {
      font-size: 12px;
      color: #909399;
    }
  }

  .image-url-input {
    max-width: 400px;
  }
}
</style>

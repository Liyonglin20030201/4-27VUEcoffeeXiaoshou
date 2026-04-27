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
            <div class="images-grid">
              <draggable
                v-model="imageList"
                animation="200"
                handle=".image-handle"
                ghost-class="ghost"
                @end="handleSortEnd"
              >
                <div
                  v-for="(image, index) in imageList"
                  :key="image.url"
                  class="image-item"
                >
                  <div class="image-wrapper">
                    <el-image
                      :src="image.url"
                      :preview-src-list="imageList.map(i => i.url)"
                      fit="cover"
                      class="preview-image"
                    />
                    <div class="image-actions">
                      <el-tooltip content="拖动排序" placement="top">
                        <el-button type="primary" link size="small" class="image-handle">
                          <el-icon><Rank /></el-icon>
                        </el-button>
                      </el-tooltip>
                      <el-tooltip content="删除图片" placement="top">
                        <el-button type="danger" link size="small" @click.stop="handleRemoveImage(index)">
                          <el-icon><Delete /></el-icon>
                        </el-button>
                      </el-tooltip>
                    </div>
                    <span class="image-index">{{ index + 1 }}</span>
                  </div>
                </div>
              </draggable>
              
              <el-upload
                v-if="imageList.length < 5"
                class="image-uploader"
                :action="uploadAction"
                :headers="uploadHeaders"
                :on-success="handleUploadSuccess"
                :on-error="handleUploadError"
                :before-upload="beforeUpload"
                :show-file-list="false"
                accept="image/*"
                :multiple="true"
                :limit="5 - imageList.length"
              >
                <div class="upload-placeholder">
                  <el-icon class="upload-icon"><Plus /></el-icon>
                  <span class="upload-text">上传图片</span>
                  <span class="upload-hint">最多5张，可拖拽排序</span>
                </div>
              </el-upload>
            </div>
            
            <div class="upload-info">
              <span class="image-count">已上传 {{ imageList.length }}/5 张图片</span>
              <el-input 
                v-model="manualImageUrl" 
                placeholder="或输入图片URL按回车添加" 
                class="image-url-input"
                @keyup.enter="handleAddImageUrl"
              >
                <template #append>
                  <el-button @click="handleAddImageUrl">添加</el-button>
                </template>
              </el-input>
            </div>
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
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import draggable from 'vuedraggable'
import * as adminApi from '@/api/admin'
import * as uploadApi from '@/api/upload'

const route = useRoute()
const router = useRouter()

const formRef = ref(null)
const submitting = ref(false)
const categories = ref([])
const manualImageUrl = ref('')

const imageList = ref([])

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
  images: '',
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

watch(imageList, (newList) => {
  if (newList.length > 0) {
    form.image = newList[0].url
  } else {
    form.image = ''
  }
  form.images = JSON.stringify(newList.map(img => img.url))
}, { deep: true })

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
  if (imageList.value.length >= 5) {
    ElMessage.error('最多只能上传5张图片')
    return false
  }
  return true
}

const handleUploadSuccess = (response, file, fileList) => {
  if (response && response.file && response.file.url) {
    if (imageList.value.length < 5) {
      imageList.value.push({
        url: response.file.url,
        name: response.file.originalName || file.name
      })
      ElMessage.success('图片上传成功')
    }
  } else {
    ElMessage.error('上传失败')
  }
}

const handleUploadError = (error, file, fileList) => {
  console.error('上传失败:', error)
  ElMessage.error('图片上传失败')
}

const handleRemoveImage = (index) => {
  ElMessage({
    message: '确定要删除这张图片吗？',
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  }).then(async () => {
    const image = imageList.value[index]
    try {
      if (image.url.startsWith('/uploads/')) {
        await uploadApi.deleteImage(image.url)
      }
    } catch (error) {
      console.error('删除服务器图片失败:', error)
    }
    imageList.value.splice(index, 1)
    ElMessage.success('已删除')
  }).catch(() => {})
}

const handleAddImageUrl = () => {
  const url = manualImageUrl.value.trim()
  if (!url) {
    ElMessage.warning('请输入图片URL')
    return
  }
  
  if (imageList.value.length >= 5) {
    ElMessage.error('最多只能添加5张图片')
    return
  }
  
  if (imageList.value.some(img => img.url === url)) {
    ElMessage.warning('该图片已添加')
    return
  }
  
  imageList.value.push({
    url,
    name: `图片${imageList.value.length + 1}`
  })
  manualImageUrl.value = ''
  ElMessage.success('图片添加成功')
}

const handleSortEnd = (event) => {
  const { oldIndex, newIndex } = event
  if (oldIndex !== newIndex) {
    ElMessage.success('排序已更新')
  }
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
      form.images = product.images || ''
      form.stock = product.stock
      form.status = product.status
      form.isFeatured = product.isFeatured
      
      if (product.images) {
        try {
          const images = JSON.parse(product.images)
          imageList.value = images.map((url, index) => ({
            url,
            name: `图片${index + 1}`
          }))
        } catch {
          if (product.image) {
            imageList.value = [{
              url: product.image,
              name: '主图'
            }]
          }
        }
      } else if (product.image) {
        imageList.value = [{
          url: product.image,
          name: '主图'
        }]
      }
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

  .images-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 15px;
  }

  .image-item {
    position: relative;
    width: 120px;
    height: 120px;

    &:hover .image-actions {
      opacity: 1;
    }

    &:hover .image-index {
      opacity: 0;
    }
  }

  .image-wrapper {
    position: relative;
    width: 100%;
    height: 100%;
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
    overflow: hidden;
    background: #fafafa;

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
      padding: 5px;
      display: flex;
      justify-content: space-around;
      opacity: 0;
      transition: opacity 0.3s;

      .el-button {
        padding: 0 5px;
        color: #fff;
        
        &:hover {
          color: #409eff;
        }
        
        &.el-button--danger:hover {
          color: #f56c6c;
        }
      }

      .image-handle {
        cursor: move;
      }
    }

    .image-index {
      position: absolute;
      top: 5px;
      left: 5px;
      width: 20px;
      height: 20px;
      background: rgba(0, 0, 0, 0.5);
      color: #fff;
      border-radius: 50%;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: opacity 0.3s;
    }
  }

  .ghost {
    opacity: 0.5;
    background: #c8ebfb;
    border: 1px dashed #409eff;
  }

  .image-uploader {
    width: 120px;
    height: 120px;

    :deep(.el-upload) {
      width: 100%;
      height: 100%;
    }
  }

  .upload-placeholder {
    width: 100%;
    height: 100%;
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.3s;
    background: #fafafa;

    &:hover {
      border-color: #409eff;
      background: #f0f7ff;
    }

    .upload-icon {
      font-size: 24px;
      color: #8c939d;
      margin-bottom: 4px;
    }

    .upload-text {
      font-size: 13px;
      color: #606266;
      margin-bottom: 2px;
    }

    .upload-hint {
      font-size: 11px;
      color: #909399;
    }
  }

  .upload-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;

    .image-count {
      font-size: 13px;
      color: #909399;
      flex-shrink: 0;
    }

    .image-url-input {
      flex: 1;
      max-width: 400px;
    }
  }
}
</style>

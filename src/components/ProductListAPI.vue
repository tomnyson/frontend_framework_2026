<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import apiService, { getApiErrorMessage } from '../api/api.js'
import { useCartStore } from '../store/store.js'
import { useAuthStore } from '../store/auth.js'
import ProductCard from './ProductCard.vue'
import ProductForm from './ProductForm.vue'

const SKELETON_COUNT = 8
const TOAST_MS = 2800

const cartStore = useCartStore()
const authStore = useAuthStore()

const products = ref([])
const isLoading = ref(false)
const loadError = ref(null)

const isFormOpen = ref(false)
const editingProduct = ref(null) // null = thêm mới
const isSaving = ref(false)
const formRef = ref(null)

const addingId = ref(null)
const toast = ref(null) // { text, type }
let toastTimer = null

const showToast = (text, type = 'info') => {
  clearTimeout(toastTimer)
  toast.value = { text, type }
  toastTimer = setTimeout(() => (toast.value = null), TOAST_MS)
}
onBeforeUnmount(() => clearTimeout(toastTimer))

const fetchProducts = async () => {
  isLoading.value = true
  loadError.value = null
  try {
    const response = await apiService.get('products?_sort=-gia')
    products.value = Array.isArray(response.data) ? response.data : []
  } catch (error) {
    loadError.value = 'Không tải được danh sách sản phẩm. Kiểm tra server rồi thử lại.'
    console.error('Error fetching products:', error)
  } finally {
    isLoading.value = false
  }
}
onMounted(fetchProducts)

const openForm = async (product = null) => {
  editingProduct.value = product
  isFormOpen.value = true
  await nextTick()
  formRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
const closeForm = () => {
  isFormOpen.value = false
  editingProduct.value = null
}

// Thêm mới -> POST (server tự sinh id). Sửa -> PATCH để giữ các field khác (vd so_luong)
const saveProduct = async (payload) => {
  isSaving.value = true
  const editing = editingProduct.value
  try {
    if (editing) {
      await apiService.patch(`products/${editing.id}`, payload)
    } else {
      await apiService.post('products', payload)
    }
    showToast(editing ? `Đã lưu "${payload.ten}".` : `Đã thêm "${payload.ten}".`)
    closeForm()
    await fetchProducts()
  } catch (error) {
    showToast(getApiErrorMessage(error, 'Không lưu được sản phẩm. Thử lại sau.'), 'error')
    console.error('Error saving product:', error)
  } finally {
    isSaving.value = false
  }
}

const deleteProduct = async (id) => {
  try {
    await apiService.delete(`products/${id}`)
    products.value = products.value.filter((product) => product.id !== id)
    showToast('Đã xóa sản phẩm.')
  } catch (error) {
    showToast(getApiErrorMessage(error, 'Không xóa được sản phẩm. Thử lại sau.'), 'error')
    console.error('Error deleting product:', error)
  }
}

const addToCart = async (product) => {
  addingId.value = product.id
  const ok = await cartStore.addToCart(product)
  addingId.value = null
  showToast(ok ? `Đã thêm "${product.ten}" vào giỏ.` : 'Không thêm được vào giỏ. Thử lại sau.', ok ? 'info' : 'error')
}
</script>

<template>
  <section id="san-pham" class="catalog">
    <header class="catalog__head">
      <div>
        <h2 class="section-title">Sản phẩm</h2>
        <p v-if="!isLoading && !loadError" class="muted mb-0 num">{{ products.length }} sản phẩm, xếp theo giá giảm dần</p>
      </div>
      <button v-if="authStore.isAdmin && !isFormOpen" type="button" class="tn-btn tn-btn--outline" @click="openForm()">Thêm sản phẩm</button>
    </header>

    <div v-if="authStore.isAdmin && isFormOpen" ref="formRef" class="catalog__form">
      <ProductForm :initial="editingProduct" :is-saving="isSaving" @submit="saveProduct" @cancel="closeForm" />
    </div>

    <div v-if="loadError" class="alert-inline" role="alert">
      <span>{{ loadError }}</span>
      <button type="button" class="tn-btn tn-btn--outline" @click="fetchProducts">Thử lại</button>
    </div>

    <div v-else-if="isLoading && products.length === 0" class="catalog__grid" aria-busy="true" aria-label="Đang tải sản phẩm">
      <div v-for="n in SKELETON_COUNT" :key="n">
        <div class="skeleton catalog__skel-img"></div>
        <div class="skeleton catalog__skel-line"></div>
        <div class="skeleton catalog__skel-line catalog__skel-line--short"></div>
      </div>
    </div>

    <div v-else-if="products.length === 0" class="catalog__empty">
      <p class="mb-3">Chưa có sản phẩm nào.</p>
      <button v-if="authStore.isAdmin" type="button" class="tn-btn tn-btn--ink" @click="openForm()">Thêm sản phẩm đầu tiên</button>
    </div>

    <div v-else class="catalog__grid">
      <ProductCard
        v-for="product in products"
        :key="product.id"
        :product="product"
        :is-adding="addingId === product.id"
        :can-manage="authStore.isAdmin"
        @add="addToCart"
        @edit="openForm"
        @remove="deleteProduct"
      />
    </div>

    <Transition name="toast">
      <div v-if="toast" class="toast-note" :class="{ 'toast-note--error': toast.type === 'error' }" role="status">
        {{ toast.text }}
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.catalog { scroll-margin-top: 96px; }
.catalog__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 28px;
  padding-top: 32px;
  border-top: 1px solid var(--line);
}
.catalog__form { margin-bottom: 40px; scroll-margin-top: 96px; }

.catalog__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 40px 24px;
}
.catalog__skel-img { aspect-ratio: 4 / 5; border-radius: var(--r-lg); }
.catalog__skel-line { height: 14px; margin-top: 14px; }
.catalog__skel-line--short { width: 40%; }

.catalog__empty {
  padding: 56px 24px;
  border: 1px dashed var(--line);
  border-radius: var(--r-lg);
  text-align: center;
  color: var(--ink-2);
}

@media (max-width: 575.98px) {
  .catalog__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px 14px; }
}
</style>

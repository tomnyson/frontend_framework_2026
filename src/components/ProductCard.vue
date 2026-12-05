<script setup>
import { computed, ref } from 'vue'
import { formatVnd, fallbackImage } from '../utils/format.js'

const LOW_STOCK_LIMIT = 20

const props = defineProps({
  product: { type: Object, required: true },
  isAdding: { type: Boolean, default: false },
  canManage: { type: Boolean, default: false } // chỉ admin được sửa / xóa
})
const emit = defineEmits(['add', 'edit', 'remove'])

const isConfirmingDelete = ref(false)
const stock = computed(() => Number(props.product.ton_kho) || 0)
const isSoldOut = computed(() => stock.value <= 0)
const isLowStock = computed(() => stock.value > 0 && stock.value < LOW_STOCK_LIMIT)
const detailLink = computed(() => `/product/${props.product.id}`)

const onImageError = (event) => {
  event.target.src = fallbackImage(props.product.id)
}
const confirmDelete = () => {
  isConfirmingDelete.value = false
  emit('remove', props.product.id)
}
</script>

<template>
  <article class="p-card">
    <router-link :to="detailLink" class="p-card__media">
      <img :src="product.hinh_anh || fallbackImage(product.id)" :alt="product.ten" loading="lazy" @error="onImageError" />
      <span v-if="isSoldOut" class="p-card__flag p-card__flag--out">Hết hàng</span>
      <span v-else-if="isLowStock" class="p-card__flag">Chỉ còn <span class="num">{{ stock }}</span></span>
    </router-link>

    <div class="p-card__body">
      <router-link :to="detailLink" class="p-card__name">{{ product.ten }}</router-link>
      <p class="p-card__desc">{{ product.mo_ta }}</p>
      <p class="p-card__price num">{{ formatVnd(product.gia) }}</p>

      <button
        type="button"
        class="tn-btn tn-btn--ink p-card__cta"
        :disabled="isAdding || isSoldOut"
        @click="emit('add', product)"
      >
        {{ isSoldOut ? 'Tạm hết hàng' : isAdding ? 'Đang thêm…' : 'Thêm vào giỏ' }}
      </button>

      <div v-if="canManage" class="p-card__admin">
        <template v-if="!isConfirmingDelete">
          <button type="button" class="tn-link" @click="emit('edit', product)">Sửa</button>
          <button type="button" class="tn-link tn-link--danger" @click="isConfirmingDelete = true">Xóa</button>
        </template>
        <template v-else>
          <span class="p-card__confirm">Xóa sản phẩm này?</span>
          <button type="button" class="tn-link tn-link--danger" @click="confirmDelete">Xóa</button>
          <button type="button" class="tn-link" @click="isConfirmingDelete = false">Hủy</button>
        </template>
      </div>
    </div>
  </article>
</template>

<style scoped>
.p-card { display: flex; flex-direction: column; height: 100%; }

.p-card__media {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  border-radius: var(--r-lg);
  background: var(--surface-2);
}
.p-card__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 500ms var(--ease);
}
.p-card:hover .p-card__media img { transform: scale(1.04); }

.p-card__flag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: var(--r-sm);
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-size: 0.78rem;
  font-weight: 600;
}
.p-card__flag--out { background: var(--ink); color: var(--surface); }

.p-card__body { display: flex; flex-direction: column; flex: 1; padding: 16px 4px 0; }
.p-card__name {
  color: var(--ink);
  font-weight: 600;
  line-height: 1.35;
  text-decoration: none;
}
.p-card__name:hover { color: var(--accent-ink); }
.p-card__desc {
  display: -webkit-box;
  margin: 6px 0 10px;
  overflow: hidden;
  color: var(--ink-3);
  font-size: 0.88rem;
  line-height: 1.5;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.p-card__price { margin: auto 0 14px; font-size: 1.1rem; font-weight: 700; letter-spacing: -0.01em; }
.p-card__cta { width: 100%; }

.p-card__admin {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 28px;
  margin-top: 10px;
  font-size: 0.85rem;
}
.p-card__confirm { color: var(--danger); font-weight: 500; }
</style>

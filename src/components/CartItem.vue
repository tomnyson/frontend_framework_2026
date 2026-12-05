<script setup>
import { computed } from 'vue'
import { formatVnd, fallbackImage } from '../utils/format.js'

const props = defineProps({
  item: { type: Object, required: true },
  isBusy: { type: Boolean, default: false }
})
const emit = defineEmits(['change-quantity', 'remove'])

const imageSrc = computed(() => props.item.image || fallbackImage(props.item.productId))
const lineTotal = computed(() => props.item.price * props.item.quantity)

const onImageError = (event) => {
  event.target.src = fallbackImage(props.item.productId)
}
</script>

<template>
  <li class="c-item" :class="{ 'c-item--busy': isBusy }">
    <router-link :to="`/product/${item.productId}`" class="c-item__media">
      <img :src="imageSrc" :alt="item.name" loading="lazy" @error="onImageError" />
    </router-link>

    <div class="c-item__info">
      <router-link :to="`/product/${item.productId}`" class="c-item__name">{{ item.name }}</router-link>
      <p class="c-item__unit num">{{ formatVnd(item.price) }} / sản phẩm</p>
      <button type="button" class="tn-link tn-link--danger" :disabled="isBusy" @click="emit('remove')">Xóa khỏi giỏ</button>
    </div>

    <div class="stepper" role="group" :aria-label="`Số lượng ${item.name}`">
      <button
        type="button"
        aria-label="Giảm số lượng"
        :disabled="isBusy || item.quantity <= 1"
        @click="emit('change-quantity', item.quantity - 1)"
      >−</button>
      <output class="num" aria-live="polite">{{ item.quantity }}</output>
      <button
        type="button"
        aria-label="Tăng số lượng"
        :disabled="isBusy"
        @click="emit('change-quantity', item.quantity + 1)"
      >+</button>
    </div>

    <p class="c-item__total num">{{ formatVnd(lineTotal) }}</p>
  </li>
</template>

<style scoped>
.c-item {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 20px;
  padding: 20px 0;
  border-bottom: 1px solid var(--line);
  transition: opacity 200ms var(--ease);
}
.c-item--busy { opacity: 0.55; }

.c-item__media {
  display: block;
  overflow: hidden;
  aspect-ratio: 1;
  border-radius: var(--r-md);
  background: var(--surface-2);
}
.c-item__media img { width: 100%; height: 100%; object-fit: cover; }

.c-item__info { display: grid; justify-items: start; gap: 4px; }
.c-item__name { color: var(--ink); font-weight: 600; line-height: 1.35; text-decoration: none; }
.c-item__name:hover { color: var(--accent-ink); }
.c-item__unit { margin: 0 0 4px; color: var(--ink-3); font-size: 0.88rem; }

.stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
}
.stepper button {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--ink);
  font-size: 1.1rem;
  line-height: 1;
  transition: background-color 200ms var(--ease);
}
.stepper button:hover:not(:disabled) { background: var(--surface-2); }
.stepper button:active:not(:disabled) { transform: scale(0.94); }
.stepper button:disabled { color: var(--ink-3); opacity: 0.5; cursor: not-allowed; }
.stepper output { min-width: 28px; text-align: center; font-weight: 600; }

.c-item__total { min-width: 120px; margin: 0; text-align: right; font-weight: 700; }

@media (max-width: 575.98px) {
  .c-item {
    grid-template-columns: 72px minmax(0, 1fr);
    grid-template-areas: "media info" "media actions";
    gap: 12px 16px;
  }
  .c-item__media { grid-area: media; align-self: start; }
  .c-item__info { grid-area: info; }
  .stepper { grid-area: actions; justify-self: start; }
  .c-item__total { grid-area: actions; justify-self: end; min-width: 0; }
}
</style>

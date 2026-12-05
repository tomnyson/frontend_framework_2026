<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useCartStore, FREE_SHIPPING_THRESHOLD } from '@/store/store.js'
import { formatVnd } from '@/utils/format.js'
import CartItem from '@/components/CartItem.vue'

const SKELETON_ROWS = 3

const cartStore = useCartStore()
const {
  items,
  isLoading,
  error,
  totalQuantity,
  totalPrice,
  isFreeShipping,
  shippingFee,
  grandTotal,
  amountToFreeShipping
} = storeToRefs(cartStore)

const busyId = ref(null)
const freeShipProgress = computed(() => Math.min(100, (totalPrice.value / FREE_SHIPPING_THRESHOLD) * 100))

// Mỗi lần vào trang giỏ hàng, lấy dữ liệu mới nhất từ server
onMounted(() => {
  cartStore.fetchCart()
})

const withBusy = async (id, action) => {
  busyId.value = id
  await action()
  busyId.value = null
}
const changeQuantity = (item, quantity) => withBusy(item.id, () => cartStore.updateQuantity(item.id, quantity))
const removeItem = (item) => withBusy(item.id, () => cartStore.removeFromCart(item.id))
</script>

<template>
  <section class="cart">
    <header class="cart__head">
      <router-link to="/" class="tn-link">Tiếp tục mua sắm</router-link>
      <h1 class="page-title">Giỏ hàng</h1>
      <p v-if="items.length" class="muted mb-0 num">{{ totalQuantity }} sản phẩm</p>
    </header>

    <div v-if="error" class="alert-inline mb-4" role="alert">
      <span>{{ error }}</span>
      <button type="button" class="tn-btn tn-btn--outline" @click="cartStore.fetchCart()">Tải lại</button>
    </div>

    <!-- Đang tải lần đầu -->
    <div v-if="isLoading && items.length === 0" class="cart__skeleton" aria-busy="true" aria-label="Đang tải giỏ hàng">
      <div v-for="n in SKELETON_ROWS" :key="n" class="cart__skel-row">
        <div class="skeleton cart__skel-img"></div>
        <div class="cart__skel-text">
          <div class="skeleton cart__skel-line"></div>
          <div class="skeleton cart__skel-line cart__skel-line--short"></div>
        </div>
      </div>
    </div>

    <!-- Giỏ trống -->
    <div v-else-if="items.length === 0 && !error" class="cart__empty">
      <h2 class="section-title">Giỏ hàng đang trống</h2>
      <p class="muted">
        Chọn vài món ở trang chủ. Đơn từ <span class="num">{{ formatVnd(FREE_SHIPPING_THRESHOLD) }}</span> được miễn phí giao hàng.
      </p>
      <router-link to="/" class="tn-btn tn-btn--ink">Xem sản phẩm</router-link>
    </div>

    <!-- Có sản phẩm -->
    <div v-else-if="items.length > 0" class="cart__layout">
      <ul class="cart__list">
        <CartItem
          v-for="item in items"
          :key="item.id"
          :item="item"
          :is-busy="busyId === item.id"
          @change-quantity="(qty) => changeQuantity(item, qty)"
          @remove="removeItem(item)"
        />
      </ul>

      <aside class="summary" aria-label="Tóm tắt đơn hàng">
        <h2 class="summary__title">Tóm tắt đơn hàng</h2>

        <div class="ship-meter">
          <p v-if="isFreeShipping" class="ship-meter__text ship-meter__text--ok">Đơn hàng được miễn phí giao hàng.</p>
          <p v-else class="ship-meter__text">
            Mua thêm <strong class="num">{{ formatVnd(amountToFreeShipping) }}</strong> để được miễn phí giao hàng.
          </p>
          <div class="ship-meter__track" role="progressbar" :aria-valuenow="Math.round(freeShipProgress)" aria-valuemin="0" aria-valuemax="100">
            <div class="ship-meter__bar" :style="{ transform: `scaleX(${freeShipProgress / 100})` }"></div>
          </div>
        </div>

        <dl class="summary__rows">
          <div><dt>Tạm tính</dt><dd class="num">{{ formatVnd(totalPrice) }}</dd></div>
          <div>
            <dt>Phí giao hàng</dt>
            <dd class="num">{{ shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee) }}</dd>
          </div>
          <div class="summary__total"><dt>Tổng cộng</dt><dd class="num">{{ formatVnd(grandTotal) }}</dd></div>
        </dl>

        <router-link to="/checkout" class="tn-btn tn-btn--accent w-100">Thanh toán chuyển khoản</router-link>
        <p class="summary__note">Quét mã QR, hệ thống tự xác nhận qua SePay. Số tiền cuối cùng do máy chủ tính.</p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.cart__head { display: grid; justify-items: start; gap: 12px; margin-bottom: 32px; }

.cart__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  align-items: start;
  gap: 48px;
}
.cart__list { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }

.summary {
  position: sticky;
  top: 96px;
  padding: 28px;
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: var(--shadow-md);
}
.summary__title { margin: 0 0 20px; font-size: 1.1rem; font-weight: 700; letter-spacing: -0.02em; }

.ship-meter { margin-bottom: 20px; padding: 14px 16px; border-radius: var(--r-md); background: var(--paper); }
.ship-meter__text { margin: 0 0 10px; color: var(--ink-2); font-size: 0.88rem; }
.ship-meter__text--ok { color: var(--ok); font-weight: 500; }
.ship-meter__track { height: 6px; overflow: hidden; border-radius: 999px; background: var(--line); }
.ship-meter__bar {
  height: 100%;
  background: var(--accent);
  transform-origin: left;
  transition: transform 400ms var(--ease);
}

.summary__rows { margin: 0 0 24px; }
.summary__rows > div { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; padding: 8px 0; }
.summary__rows dt { color: var(--ink-2); font-weight: 400; }
.summary__rows dd { margin: 0; font-weight: 500; }
.summary__total { margin-top: 8px; padding-top: 16px !important; border-top: 1px solid var(--line); }
.summary__total dt { color: var(--ink); font-weight: 600; }
.summary__total dd { font-size: 1.35rem; font-weight: 700; letter-spacing: -0.02em; }
.summary__note { margin: 10px 0 0; color: var(--ink-3); font-size: 0.8rem; text-align: center; }

.cart__empty {
  display: grid;
  justify-items: start;
  gap: 8px;
  max-width: 520px;
  padding: 40px 0 64px;
}
.cart__empty .tn-btn { margin-top: 12px; }

.cart__skel-row { display: flex; gap: 20px; padding: 20px 0; border-bottom: 1px solid var(--line); }
.cart__skel-img { width: 96px; height: 96px; border-radius: var(--r-md); flex-shrink: 0; }
.cart__skel-text { flex: 1; }
.cart__skel-line { height: 14px; margin-top: 12px; max-width: 320px; }
.cart__skel-line--short { max-width: 140px; }

@media (max-width: 991.98px) {
  .cart__layout { grid-template-columns: 1fr; gap: 32px; }
  .summary { position: static; }
}
@media (max-width: 575.98px) {
  .summary { padding: 20px; }
}
</style>

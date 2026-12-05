<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import apiService, { getApiErrorMessage } from '../api/api.js'
import { useCartStore } from '../store/store.js'
import { formatVnd } from '../utils/format.js'
import PaymentPanel from '../components/PaymentPanel.vue'

const POLL_MS = 3000
const MAX_POLL_MS = 30 * 60 * 1000 // ngừng hỏi sau 30 phút
const WAITING = new Set(['pending', 'underpaid'])
const SUCCESS = new Set(['paid', 'paid_late', 'paid_oversold'])

const route = useRoute()
const router = useRouter()
const cartStore = useCartStore()

const order = ref(null)
const payment = ref(null)
const isCreating = ref(false)
const errorMessage = ref('')
const isEmptyCart = ref(false)
let pollTimer = null
let pollStartedAt = 0

const status = computed(() => order.value?.status)
const isWaiting = computed(() => WAITING.has(status.value))
const isSuccess = computed(() => SUCCESS.has(status.value))

const stopPolling = () => {
  clearTimeout(pollTimer)
  pollTimer = null
}

const applyOrderResponse = (data) => {
  order.value = data.order
  payment.value = data.payment
}

const refreshOrder = async () => {
  try {
    const response = await apiService.get(`/api/orders/${order.value.id}`)
    applyOrderResponse(response.data.data)
  } catch (error) {
    console.error('Error polling order:', error) // lỗi mạng tạm thời: thử lại ở lượt sau
  }
  if (WAITING.has(order.value.status) && Date.now() - pollStartedAt < MAX_POLL_MS) {
    pollTimer = setTimeout(refreshOrder, POLL_MS)
  } else {
    stopPolling()
    if (SUCCESS.has(order.value.status)) await cartStore.clearCart()
  }
}

const startPolling = () => {
  stopPolling()
  pollStartedAt = Date.now()
  pollTimer = setTimeout(refreshOrder, POLL_MS)
}

// Tải lại trang (?order=id) thì xem tiếp đơn cũ, không tạo đơn trùng
const loadExistingOrder = async (orderId) => {
  const response = await apiService.get(`/api/orders/${orderId}`)
  applyOrderResponse(response.data.data)
}

const createOrder = async () => {
  if (!cartStore.isLoaded) await cartStore.fetchCart()
  if (cartStore.items.length === 0) {
    isEmptyCart.value = true
    return
  }
  const items = cartStore.items.map((item) => ({ productId: item.productId, quantity: item.quantity }))
  const response = await apiService.post('/api/orders', { items })
  applyOrderResponse(response.data.data)
  router.replace({ query: { order: order.value.id } })
}

const start = async (forceNew = false) => {
  stopPolling()
  errorMessage.value = ''
  isEmptyCart.value = false
  isCreating.value = true
  try {
    const existingId = !forceNew && typeof route.query.order === 'string' ? route.query.order : null
    if (existingId) await loadExistingOrder(existingId)
    else await createOrder()
    if (order.value && WAITING.has(order.value.status)) startPolling()
  } catch (error) {
    order.value = null
    errorMessage.value = getApiErrorMessage(error, 'Không tạo được đơn hàng. Thử lại sau.')
  } finally {
    isCreating.value = false
  }
}

onMounted(() => start())
onBeforeUnmount(stopPolling)
</script>

<template>
  <section class="checkout">
    <header class="checkout__head">
      <router-link to="/cart" class="tn-link">Quay lại giỏ hàng</router-link>
      <h1 class="page-title">Thanh toán</h1>
      <p v-if="order" class="muted mb-0">
        Đơn <strong class="num">{{ order.code }}</strong> · Tổng <strong class="num">{{ formatVnd(order.amount) }}</strong>
      </p>
    </header>

    <div v-if="isCreating" class="checkout__state" aria-busy="true">
      <div class="skeleton checkout__skel-qr"></div>
      <p class="muted">Đang tạo đơn hàng…</p>
    </div>

    <div v-else-if="isEmptyCart" class="checkout__state">
      <h2 class="section-title">Giỏ hàng đang trống</h2>
      <router-link to="/" class="tn-btn tn-btn--ink">Xem sản phẩm</router-link>
    </div>

    <div v-else-if="errorMessage" class="checkout__state">
      <p class="alert-inline w-100" role="alert">{{ errorMessage }}</p>
      <div class="d-flex gap-3 align-items-center">
        <button type="button" class="tn-btn tn-btn--ink" @click="start(true)">Thử lại</button>
        <router-link to="/cart" class="tn-link">Sửa giỏ hàng</router-link>
      </div>
    </div>

    <template v-else-if="order">
      <div v-if="isSuccess" class="checkout__done" role="status">
        <p class="eyebrow">Đã nhận thanh toán</p>
        <h2 class="section-title">Cảm ơn bạn. Đơn {{ order.code }} đã được thanh toán.</h2>
        <p v-if="status === 'paid_late'" class="muted">
          Tiền về sau khi đơn hết hạn giữ hàng. Cửa hàng sẽ liên hệ để xác nhận lại đơn.
        </p>
        <p v-else-if="status === 'paid_oversold'" class="muted">
          Một số sản phẩm vừa hết hàng trước khi tiền về. Cửa hàng sẽ liên hệ để giao bù hoặc hoàn tiền.
        </p>
        <p class="muted num">Đã nhận {{ formatVnd(order.paidAmount) }}.</p>
        <router-link to="/" class="tn-btn tn-btn--ink">Tiếp tục mua sắm</router-link>
      </div>

      <div v-else-if="status === 'expired'" class="checkout__state">
        <h2 class="section-title">Đơn đã hết thời gian giữ hàng</h2>
        <p class="muted">Chưa nhận được tiền cho đơn {{ order.code }}. Nếu bạn đã chuyển khoản, đừng tạo đơn mới mà hãy liên hệ cửa hàng.</p>
        <button type="button" class="tn-btn tn-btn--ink" @click="start(true)">Tạo đơn mới</button>
      </div>

      <template v-else-if="isWaiting && payment">
        <p v-if="status === 'underpaid'" class="checkout__warn" role="status">
          Đã nhận <span class="num">{{ formatVnd(order.paidAmount) }}</span>, còn thiếu
          <span class="num">{{ formatVnd(order.amount - order.paidAmount) }}</span>. Chuyển thêm phần còn thiếu với cùng nội dung.
        </p>
        <div class="checkout__layout">
          <PaymentPanel :payment="payment" :order="order" />
          <aside class="checkout__summary" aria-label="Chi tiết đơn hàng">
            <h2 class="checkout__summary-title">Chi tiết đơn</h2>
            <ul class="checkout__items">
              <li v-for="item in order.items" :key="item.productId">
                <span>{{ item.name }} <span class="muted num">× {{ item.quantity }}</span></span>
                <span class="num">{{ formatVnd(item.price * item.quantity) }}</span>
              </li>
            </ul>
            <dl class="checkout__totals">
              <div><dt>Tạm tính</dt><dd class="num">{{ formatVnd(order.subtotal) }}</dd></div>
              <div><dt>Phí giao hàng</dt><dd class="num">{{ order.shippingFee === 0 ? 'Miễn phí' : formatVnd(order.shippingFee) }}</dd></div>
              <div class="checkout__total"><dt>Tổng cộng</dt><dd class="num">{{ formatVnd(order.amount) }}</dd></div>
            </dl>
            <p class="checkout__waiting"><span class="checkout__dot" aria-hidden="true"></span>Đang chờ ngân hàng xác nhận…</p>
          </aside>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
.checkout__head { display: grid; justify-items: start; gap: 12px; margin-bottom: 32px; }

.checkout__state { display: grid; justify-items: start; gap: 16px; max-width: 560px; padding: 24px 0 56px; }
.checkout__skel-qr { width: 260px; height: 260px; border-radius: var(--r-lg); }

.checkout__warn {
  margin-bottom: 24px;
  padding: 14px 18px;
  border-radius: var(--r-md);
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-weight: 500;
}

.checkout__layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 40px; align-items: start; }
.checkout__summary { padding: 24px; border-radius: var(--r-lg); background: var(--surface); box-shadow: var(--shadow-md); }
.checkout__summary-title { margin: 0 0 16px; font-size: 1.05rem; font-weight: 700; }
.checkout__items { margin: 0 0 12px; padding: 0; list-style: none; }
.checkout__items li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; font-size: 0.92rem; }
.checkout__totals { margin: 0; border-top: 1px solid var(--line); }
.checkout__totals > div { display: flex; justify-content: space-between; align-items: baseline; padding: 8px 0; }
.checkout__totals dt { color: var(--ink-2); font-weight: 400; }
.checkout__totals dd { margin: 0; font-weight: 500; }
.checkout__total dt { color: var(--ink); font-weight: 600; }
.checkout__total dd { font-size: 1.25rem; font-weight: 700; }

.checkout__waiting { display: flex; align-items: center; gap: 10px; margin: 16px 0 0; color: var(--ink-2); font-size: 0.88rem; }
.checkout__dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); animation: pulse 1.2s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: 0.25; } }

.checkout__done {
  display: grid;
  justify-items: start;
  gap: 12px;
  max-width: 600px;
  padding: 32px;
  border-radius: var(--r-lg);
  background: var(--ok-soft);
}
.checkout__done .eyebrow { color: var(--ok); margin: 0; }

@media (max-width: 991.98px) {
  .checkout__layout { grid-template-columns: 1fr; }
}
</style>

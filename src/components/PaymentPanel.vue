<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatVnd } from '../utils/format.js'

const COPY_FEEDBACK_MS = 1800

const props = defineProps({
  payment: { type: Object, required: true }, // { qrUrl, bankName, bankAccount, accountHolder, transferContent, amount }
  order: { type: Object, required: true }
})

const now = ref(Date.now())
const copied = ref('')
let tickTimer = null
let copyTimer = null

onMounted(() => {
  tickTimer = setInterval(() => (now.value = Date.now()), 1000)
})
onBeforeUnmount(() => {
  clearInterval(tickTimer)
  clearTimeout(copyTimer)
})

const remainingMs = computed(() => Math.max(0, new Date(props.order.expiresAt).getTime() - now.value))
const countdown = computed(() => {
  const totalSeconds = Math.floor(remainingMs.value / 1000)
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
})
const amountDue = computed(() => Math.max(0, props.order.amount - (props.order.paidAmount || 0)))

const copy = async (key, text) => {
  try {
    await navigator.clipboard.writeText(String(text))
    copied.value = key
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copied.value = ''), COPY_FEEDBACK_MS)
  } catch (error) {
    console.error('Copy failed:', error)
    copied.value = ''
  }
}
</script>

<template>
  <div class="pay">
    <figure class="pay__qr">
      <img :src="payment.qrUrl" :alt="`Mã QR chuyển khoản ${formatVnd(order.amount)} với nội dung ${payment.transferContent}`" />
      <figcaption>Mở app ngân hàng, quét mã để chuyển khoản</figcaption>
    </figure>

    <div class="pay__info">
      <p class="pay__timer">
        Đơn giữ trong <strong class="num">{{ countdown }}</strong>
      </p>

      <dl class="pay__rows">
        <div>
          <dt>Ngân hàng</dt>
          <dd>{{ payment.bankName }}</dd>
        </div>
        <div>
          <dt>Số tài khoản</dt>
          <dd>
            <span class="num">{{ payment.bankAccount }}</span>
            <button type="button" class="tn-link" @click="copy('account', payment.bankAccount)">
              {{ copied === 'account' ? 'Đã chép' : 'Chép' }}
            </button>
          </dd>
        </div>
        <div v-if="payment.accountHolder">
          <dt>Chủ tài khoản</dt>
          <dd>{{ payment.accountHolder }}</dd>
        </div>
        <div>
          <dt>Số tiền</dt>
          <dd>
            <strong class="num">{{ formatVnd(amountDue) }}</strong>
            <button type="button" class="tn-link" @click="copy('amount', amountDue)">
              {{ copied === 'amount' ? 'Đã chép' : 'Chép' }}
            </button>
          </dd>
        </div>
        <div class="pay__content">
          <dt>Nội dung</dt>
          <dd>
            <code>{{ payment.transferContent }}</code>
            <button type="button" class="tn-link" @click="copy('content', payment.transferContent)">
              {{ copied === 'content' ? 'Đã chép' : 'Chép' }}
            </button>
          </dd>
        </div>
      </dl>

      <p class="pay__note">
        Giữ đúng nội dung <code>{{ payment.transferContent }}</code> để hệ thống tự xác nhận. Trang sẽ tự cập nhật khi nhận được tiền.
      </p>
    </div>
  </div>
</template>

<style scoped>
.pay { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 32px; align-items: start; }

.pay__qr { margin: 0; padding: 16px; border-radius: var(--r-lg); background: #fff; box-shadow: var(--shadow-md); text-align: center; }
.pay__qr img { width: 100%; height: auto; aspect-ratio: 1; object-fit: contain; }
.pay__qr figcaption { margin-top: 8px; color: var(--ink-3); font-size: 0.82rem; }

.pay__timer { margin: 0 0 16px; color: var(--ink-2); }
.pay__timer strong { color: var(--accent-ink); font-size: 1.1rem; }

.pay__rows { margin: 0; }
.pay__rows > div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.pay__rows dt { color: var(--ink-2); font-weight: 400; }
.pay__rows dd { display: flex; align-items: baseline; gap: 12px; margin: 0; font-weight: 500; text-align: right; }
.pay__content code,
.pay__note code {
  padding: 2px 8px;
  border-radius: var(--r-sm);
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.pay__note { margin: 16px 0 0; color: var(--ink-3); font-size: 0.85rem; line-height: 1.6; }

@media (max-width: 767.98px) {
  .pay { grid-template-columns: 1fr; }
  .pay__qr { max-width: 300px; justify-self: center; width: 100%; }
}
</style>

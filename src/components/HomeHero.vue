<script setup>
import { FREE_SHIPPING_THRESHOLD } from '../store/store.js'
import { formatVnd } from '../utils/format.js'

const freeShipLabel = formatVnd(FREE_SHIPPING_THRESHOLD)

const scrollToProducts = () => {
  document.getElementById('san-pham')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <section class="hero">
    <div class="hero__copy">
      <p class="eyebrow">Đồ dùng hằng ngày, chọn lọc kỹ</p>
      <h1 class="hero__title">Đồ tốt dùng lâu,<br />giá ghi rõ ràng.</h1>
      <p class="hero__lead">
        Điện thoại, phụ kiện và vật dụng cho mỗi ngày. Đơn từ
        <strong class="num">{{ freeShipLabel }}</strong> được miễn phí giao hàng.
      </p>
      <div class="hero__actions">
        <button type="button" class="tn-btn tn-btn--ink" @click="scrollToProducts">Xem sản phẩm</button>
        <router-link to="/cart" class="tn-link">Mở giỏ hàng</router-link>
      </div>
    </div>

    <div class="hero__media" aria-hidden="true">
      <img class="hero__img hero__img--back" src="https://picsum.photos/id/180/560/680" alt="" />
      <img class="hero__img hero__img--front" src="https://picsum.photos/id/0/400/480" alt="" />
      <div class="hero__note">
        <span>Miễn phí giao hàng</span>
        <strong class="num">từ {{ freeShipLabel }}</strong>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  align-items: center;
  gap: 48px;
  padding: 24px 0 72px;
}
.hero__title {
  margin: 0 0 20px;
  font-size: clamp(2.4rem, 6vw, 4.2rem);
  font-weight: 700;
  letter-spacing: -0.045em;
  line-height: 1;
}
.hero__lead {
  max-width: 44ch;
  margin-bottom: 32px;
  color: var(--ink-2);
  font-size: 1.08rem;
  line-height: 1.65;
}
.hero__actions { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }

.hero__media { position: relative; min-height: 420px; }
.hero__img {
  position: absolute;
  object-fit: cover;
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-md);
}
.hero__img--back { top: 0; right: 0; width: 72%; aspect-ratio: 4 / 5; }
.hero__img--front {
  left: 0;
  bottom: -24px;
  width: 46%;
  aspect-ratio: 5 / 6;
  border: 6px solid var(--paper);
}
.hero__note {
  position: absolute;
  right: 6%;
  bottom: 8%;
  display: grid;
  padding: 12px 16px;
  border-radius: var(--r-md);
  background: var(--surface);
  box-shadow: var(--shadow-md);
  font-size: 0.85rem;
  color: var(--ink-2);
}
.hero__note strong { color: var(--ink); font-size: 1rem; }

@media (max-width: 767.98px) {
  .hero { grid-template-columns: 1fr; gap: 32px; padding-bottom: 48px; }
  .hero__media { min-height: 0; aspect-ratio: 1 / 0.9; }
}
</style>

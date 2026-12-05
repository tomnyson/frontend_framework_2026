<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../store/auth.js'
import { getApiErrorMessage } from '../api/api.js'

const auth = useAuthStore()
const router = useRouter()
const loadError = ref('')

onMounted(async () => {
  try {
    await auth.fetchMe()
  } catch (error) {
    loadError.value = getApiErrorMessage(error, 'Không tải được thông tin tài khoản.')
  }
})

const logout = () => {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <section class="profile">
    <h1 class="page-title">Tài khoản</h1>
    <p v-if="loadError" class="alert-inline mt-3" role="alert">{{ loadError }}</p>

    <div v-if="auth.user" class="profile__card">
      <img v-if="auth.user.picture" :src="auth.user.picture" :alt="auth.displayName" class="profile__avatar" referrerpolicy="no-referrer" />
      <dl class="profile__rows">
        <div><dt>Tên</dt><dd>{{ auth.user.name || 'Chưa đặt tên' }}</dd></div>
        <div><dt>Email</dt><dd>{{ auth.user.email }}</dd></div>
        <div><dt>Vai trò</dt><dd>{{ auth.isAdmin ? 'Quản trị viên' : 'Khách hàng' }}</dd></div>
      </dl>
      <button type="button" class="tn-btn tn-btn--outline" @click="logout">Đăng xuất</button>
    </div>
  </section>
</template>

<style scoped>
.profile { max-width: 560px; }
.profile__card {
  display: grid;
  justify-items: start;
  gap: 20px;
  margin-top: 28px;
  padding: 28px;
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: var(--shadow-md);
}
.profile__avatar { width: 64px; height: 64px; border-radius: var(--r-md); object-fit: cover; }
.profile__rows { width: 100%; margin: 0; }
.profile__rows > div { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.profile__rows dt { color: var(--ink-2); font-weight: 400; }
.profile__rows dd { margin: 0; font-weight: 500; text-align: right; word-break: break-all; }
</style>

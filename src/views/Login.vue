<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../store/auth.js'
import { getApiErrorMessage } from '../api/api.js'
import { renderGoogleButton } from '../utils/googleIdentity.js'
import { safeRedirect } from '../router.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ email: '', password: '' })
const fieldErrors = reactive({ email: '', password: '' })
const formError = ref('')
const isSubmitting = ref(false)

const googleButtonRef = ref(null)
const googleError = ref('')
const isGoogleBusy = ref(false)

const goNext = () => router.replace(safeRedirect(route.query.redirect))

const validate = () => {
  fieldErrors.email = EMAIL_RE.test(form.email.trim()) ? '' : 'Nhập email hợp lệ.'
  fieldErrors.password = form.password.length >= MIN_PASSWORD_LENGTH ? '' : `Mật khẩu có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`
  return !fieldErrors.email && !fieldErrors.password
}

const submitPassword = async () => {
  formError.value = ''
  if (!validate()) return
  isSubmitting.value = true
  try {
    await auth.login(form.email.trim().toLowerCase(), form.password)
    goNext()
  } catch (error) {
    formError.value = getApiErrorMessage(error, 'Đăng nhập thất bại.')
  } finally {
    isSubmitting.value = false
  }
}

const handleGoogleCredential = async (credential) => {
  googleError.value = ''
  isGoogleBusy.value = true
  try {
    await auth.loginWithGoogle(credential)
    goNext()
  } catch (error) {
    googleError.value = getApiErrorMessage(error, 'Đăng nhập Google thất bại.')
  } finally {
    isGoogleBusy.value = false
  }
}

onMounted(async () => {
  if (!GOOGLE_CLIENT_ID || !googleButtonRef.value) return
  try {
    const width = Math.min(360, googleButtonRef.value.clientWidth || 320)
    await renderGoogleButton(googleButtonRef.value, { clientId: GOOGLE_CLIENT_ID, onCredential: handleGoogleCredential, width })
  } catch (error) {
    googleError.value = 'Không tải được nút Google. Kiểm tra kết nối mạng rồi tải lại trang.'
    console.error('Google Sign-In load failed:', error)
  }
})
</script>

<template>
  <section class="auth">
    <div class="auth__card">
      <p class="eyebrow">Tài khoản Tiệm Nhỏ</p>
      <h1 class="page-title">Đăng nhập</h1>
      <p v-if="route.query.redirect" class="auth__hint">Đăng nhập để tiếp tục thanh toán.</p>

      <div v-if="GOOGLE_CLIENT_ID" class="auth__google">
        <div ref="googleButtonRef" class="auth__google-btn" :aria-busy="isGoogleBusy"></div>
        <p v-if="isGoogleBusy" class="muted small mb-0">Đang xác thực với Google…</p>
        <p v-if="googleError" class="auth__error" role="alert">{{ googleError }}</p>
      </div>

      <div v-if="GOOGLE_CLIENT_ID" class="auth__divider"><span>hoặc dùng email</span></div>

      <form class="auth__form" novalidate @submit.prevent="submitPassword">
        <label class="field">
          <span>Email</span>
          <input v-model="form.email" type="email" autocomplete="email" class="form-control" :class="{ 'is-invalid': fieldErrors.email }" />
          <small v-if="fieldErrors.email" class="auth__error">{{ fieldErrors.email }}</small>
        </label>
        <label class="field">
          <span>Mật khẩu</span>
          <input
            v-model="form.password"
            type="password"
            autocomplete="current-password"
            class="form-control"
            :class="{ 'is-invalid': fieldErrors.password }"
          />
          <small v-if="fieldErrors.password" class="auth__error">{{ fieldErrors.password }}</small>
        </label>

        <p v-if="formError" class="auth__error auth__error--block" role="alert">{{ formError }}</p>

        <button type="submit" class="tn-btn tn-btn--ink w-100" :disabled="isSubmitting">
          {{ isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập' }}
        </button>
        <p class="muted small mb-0">Tài khoản tạo bằng Google không có mật khẩu, hãy dùng nút Google.</p>
      </form>
    </div>
  </section>
</template>

<style scoped>
.auth { display: grid; place-items: start center; padding: 24px 0 64px; }
.auth__card {
  width: 100%;
  max-width: 420px;
  padding: 36px 32px;
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: var(--shadow-md);
}
.auth__hint { margin: 10px 0 0; color: var(--accent-ink); font-weight: 500; }

.auth__google { display: grid; justify-items: center; gap: 10px; margin-top: 28px; }
.auth__google-btn { width: 100%; min-height: 44px; display: flex; justify-content: center; }

.auth__divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 24px 0 8px;
  color: var(--ink-3);
  font-size: 0.85rem;
}
.auth__divider::before,
.auth__divider::after { content: ""; flex: 1; height: 1px; background: var(--line); }

.auth__form { display: grid; gap: 16px; margin-top: 20px; }
.field { display: grid; gap: 6px; }
.field > span { color: var(--ink-2); font-size: 0.85rem; font-weight: 500; }
.field .form-control { border-color: var(--line); border-radius: var(--r-sm); background: var(--paper); }
.field .form-control:focus { border-color: var(--ink-3); box-shadow: 0 0 0 3px var(--accent-soft); background: var(--surface); }

.auth__error { margin: 0; color: var(--danger); font-size: 0.85rem; }
.auth__error--block { padding: 10px 14px; border-radius: var(--r-sm); background: var(--danger-soft); }

@media (max-width: 575.98px) {
  .auth__card { padding: 28px 20px; }
}
</style>

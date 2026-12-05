import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import './assets/theme.css'
import router from './router.js'
import { configureAuth } from './api/api.js'
import { useAuthStore } from './store/auth.js'
const app = createApp(App)

const pinia = createPinia()
app.use(pinia) // Đăng ký Pinia (store giỏ hàng, đăng nhập)

// Gắn token vào mọi request; token hết hạn (401) -> đăng xuất và về trang đăng nhập
const authStore = useAuthStore(pinia)
configureAuth({
  getToken: () => authStore.token,
  onUnauthorized: () => {
    authStore.logout()
    const current = router.currentRoute.value
    if (current.meta.requiresAuth) router.push({ path: '/login', query: { redirect: current.fullPath } })
  }
})

app.use(router) // Đăng ký router
app.mount('#app')

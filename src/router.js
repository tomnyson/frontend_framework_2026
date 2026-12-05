import { createRouter, createWebHistory } from 'vue-router'
import Home from './views/Home.vue'
import Collection from './views/Collection.vue'
import ProductDetail from './views/ProductDetail.vue'
import { useAuthStore } from './store/auth.js'

// Định nghĩa các routes
const routes = [
  { path: '/', component: Home },
  { path: '/collection', component: Collection },
  { path: '/product/:id', component: ProductDetail },
  { path: '/login', component: () => import('./views/Login.vue'), meta: { guestOnly: true } },
  { path: '/cart', component: () => import('./views/Cart.vue') },
  { path: '/checkout', component: () => import('./views/Checkout.vue'), meta: { requiresAuth: true } },
  { path: '/profile', component: () => import('./views/Profile.vue'), meta: { requiresAuth: true } },
]

// Khởi tạo router
const router = createRouter({
  history: createWebHistory(), // Sử dụng HTML5 history mode (không có dấu # trên URL)
  routes,
})

/** Chỉ cho phép redirect nội bộ: bắt đầu bằng "/", không phải "//evil.com" hay "/\\evil.com", không ký tự điều khiển. */
export function safeRedirect(value) {
  const isInternal =
    typeof value === 'string' && /^\/(?![\/\\])/.test(value) && !/[\\\u0000-\u001f]/.test(value)
  return isInternal ? value : '/'
}

router.beforeEach((to) => {
  const auth = useAuthStore()

  // Đã đăng nhập thì không vào lại trang login
  if (to.meta.guestOnly && auth.isLoggedIn) return safeRedirect(to.query.redirect)

  // Chưa đăng nhập -> về login, nhớ trang đang muốn vào
  if (to.meta.requiresAuth && !auth.isLoggedIn) return { path: '/login', query: { redirect: to.fullPath } }

  // Không đủ quyền
  if (to.meta.roles && !to.meta.roles.includes(auth.user?.role)) return '/'
})

export default router

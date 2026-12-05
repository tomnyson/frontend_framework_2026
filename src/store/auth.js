import { defineStore } from 'pinia'
import apiService from '../api/api.js'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'

// localStorage có thể bị chặn (chế độ riêng tư) -> không để app crash
function readStorage(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // bỏ qua: phiên chỉ sống trong RAM
  }
}
function readStoredUser() {
  try {
    return JSON.parse(readStorage(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: readStorage(TOKEN_KEY),
    user: readStoredUser()
  }),

  getters: {
    isLoggedIn: (state) => Boolean(state.token),
    isAdmin: (state) => state.user?.role === 'admin',
    displayName: (state) => state.user?.name || state.user?.email || ''
  },

  actions: {
    setSession({ token, user }) {
      this.token = token
      this.user = user
      writeStorage(TOKEN_KEY, token)
      writeStorage(USER_KEY, JSON.stringify(user))
    },

    // Đăng nhập email + mật khẩu. Ném lỗi axios để UI hiển thị thông báo.
    async login(email, password) {
      const response = await apiService.post('/auth/login', { email, password })
      this.setSession(response.data.data)
    },

    // credential = ID token Google trả về từ nút "Sign in with Google"; server xác thực lại
    async loginWithGoogle(credential) {
      const response = await apiService.post('/auth/google', { credential })
      this.setSession(response.data.data)
    },

    async fetchMe() {
      if (!this.token) return
      const response = await apiService.get('/auth/me')
      this.user = response.data.data.user
      writeStorage(USER_KEY, JSON.stringify(this.user))
    },

    logout() {
      this.token = null
      this.user = null
      writeStorage(TOKEN_KEY, null)
      writeStorage(USER_KEY, null)
      window.google?.accounts?.id?.disableAutoSelect()
    }
  }
})

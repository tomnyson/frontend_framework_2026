import { defineStore } from 'pinia'
import apiService from '../api/api.js'

// Collection "carts" trên server Express (server/resources.js), baseURL lấy từ VITE_API_BASE_URL
const CART_ENDPOINT = 'carts'
// PHẢI khớp server/shop/pricing.js. Cart chỉ hiển thị ước tính; số tiền thanh toán luôn lấy từ server.
export const FREE_SHIPPING_THRESHOLD = 500000 // đơn từ 500.000đ được miễn phí giao hàng
export const SHIPPING_FEE = 30000

export const useCartStore = defineStore('cart', {
    state: () => ({
        items: [],
        isLoading: false, // báo cho UI biết đang gọi API
        isLoaded: false, // đã lấy giỏ hàng từ server ít nhất 1 lần chưa
        error: null
    }),

    getters: {
        totalQuantity: (state) => state.items.reduce((total, item) => total + item.quantity, 0),
        totalPrice: (state) => state.items.reduce((total, item) => total + item.price * item.quantity, 0),
        isFreeShipping() {
            return this.totalPrice >= FREE_SHIPPING_THRESHOLD
        },
        shippingFee() {
            return this.items.length === 0 || this.isFreeShipping ? 0 : SHIPPING_FEE
        },
        grandTotal() {
            return this.totalPrice + this.shippingFee
        },
        amountToFreeShipping() {
            return Math.max(0, FREE_SHIPPING_THRESHOLD - this.totalPrice)
        }
    },

    actions: {
        // 1. LẤY DỮ LIỆU TỪ SERVER
        async fetchCart() {
            this.isLoading = true
            this.error = null
            try {
                const response = await apiService.get(CART_ENDPOINT)
                this.items = Array.isArray(response.data) ? response.data : []
                this.isLoaded = true
            } catch (err) {
                this.error = 'Lỗi tải giỏ hàng!'
                console.error('Lỗi tải giỏ hàng:', err)
            } finally {
                this.isLoading = false
            }
        },

        // 2. THÊM VÀO GIỎ (product lấy từ API /products: id, ten, gia, hinh_anh)
        async addToCart(product) {
            // Chưa tải giỏ hàng -> tải trước để không POST trùng sản phẩm đã có
            if (!this.isLoaded) await this.fetchCart()
            if (!this.isLoaded) return false

            const existingItem = this.items.find((item) => item.productId === product.id)
            if (existingItem) {
                return this.updateQuantity(existingItem.id, existingItem.quantity + 1)
            }

            const newItem = {
                productId: product.id,
                name: product.ten,
                price: Number(product.gia) || 0,
                image: product.hinh_anh,
                quantity: 1
            }

            this.error = null
            try {
                const response = await apiService.post(CART_ENDPOINT, newItem)
                this.items = [...this.items, response.data]
                return true
            } catch (err) {
                this.error = 'Lỗi thêm sản phẩm vào giỏ!'
                console.error('Lỗi thêm sản phẩm:', err)
                return false
            }
        },

        // 3. CẬP NHẬT SỐ LƯỢNG (Tăng/Giảm)
        async updateQuantity(cartItemId, newQuantity) {
            if (newQuantity < 1) return false

            this.error = null
            try {
                // PATCH: chỉ đổi quantity, giữ nguyên name/price (PUT sẽ ghi đè cả item)
                const response = await apiService.update(`${CART_ENDPOINT}/${cartItemId}`, {
                    quantity: newQuantity
                })
                this.items = this.items.map((item) => (item.id === cartItemId ? response.data : item))
                return true
            } catch (err) {
                this.error = 'Lỗi cập nhật số lượng!'
                console.error('Lỗi cập nhật số lượng:', err)
                return false
            }
        },

        // 5. XÓA HẾT GIỎ (sau khi thanh toán thành công). Giỏ đang dùng chung cho mọi người.
        async clearCart() {
            this.error = null
            const results = await Promise.allSettled(
                this.items.map((item) => apiService.delete(`${CART_ENDPOINT}/${item.id}`))
            )
            const failedIds = this.items
                .filter((_, index) => results[index].status === 'rejected')
                .map((item) => item.id)
            this.items = this.items.filter((item) => failedIds.includes(item.id))
            if (failedIds.length > 0) {
                this.error = 'Không xóa được một số sản phẩm trong giỏ.'
                console.error('Lỗi xóa giỏ hàng:', results.filter((r) => r.status === 'rejected'))
                return false
            }
            return true
        },

        // 4. XÓA SẢN PHẨM
        async removeFromCart(cartItemId) {
            this.error = null
            try {
                await apiService.delete(`${CART_ENDPOINT}/${cartItemId}`)
                this.items = this.items.filter((item) => item.id !== cartItemId)
                return true
            } catch (err) {
                this.error = 'Lỗi xóa sản phẩm!'
                console.error('Lỗi xóa sản phẩm:', err)
                return false
            }
        }
    }
})

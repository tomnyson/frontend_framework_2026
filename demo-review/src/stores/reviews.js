import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3005'
export const useReviewStore = defineStore('reviews', {
  state: () => ({
    reviews: [],
    isLoading: false,
    error: null
  }),
  getters: {
    getReviews: (state) => state.reviews,
    totalReviews: (state) => state.reviews.length,
    averageRating: (state) => {
      if (state.reviews.length === 0) return 0
      const totalRating = state.reviews.reduce((total, review) => total + review.rating, 0)
      return totalRating / state.reviews.length
    }
  },
  actions: {
    async fetchReviews() {
      try {
        this.loading = true
        const response = await axios.get(`${API_BASE_URL}/api/reviews`)
        this.reviews = response.data
      } catch (error) {

      }

    },
    async addReview(review) {
    },
    async deleteReview(reviewId) {

    },
  }
})

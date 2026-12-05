<script setup>
import { storeToRefs } from 'pinia'
import { useReviewStore } from '@/store/reviews.js'
const { getReviews } = storeToRefs(useReviewStore())
</script>

<template>
    <!-- ==================== CONTAINER CHÍNH (FORM + DANH SÁCH) ==================== -->
    <main class="w-full max-w-2xl mx-auto space-y-6">
        
        <!-- PHẦN 1: THẺ FORM ĐÁNH GIÁ SẢN PHẨM -->
        <section class="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/40 p-6 sm:p-8 transition-all">
            <!-- Thông tin sản phẩm gọn gàng -->
            <div class="flex items-center gap-3.5 pb-5 border-b border-slate-100">
                <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=200&q=80" 
                     alt="Tai nghe không dây Aura ANC Pro"
                     onerror="this.src='https://placehold.co/120x120/f1f5f9/0f172a?text=AURA'"
                     class="w-14 h-14 rounded-2xl object-cover bg-slate-100 shrink-0 border border-slate-200/60">
                <div>
                    <span class="text-xs font-semibold uppercase tracking-wider text-blue-600">Đánh giá sản phẩm</span>
                    <h1 class="text-base sm:text-lg font-bold text-slate-900 leading-snug mt-0.5">
                        Tai nghe không dây Aura ANC Pro
                    </h1>
                </div>
            </div>

            <!-- Thông báo lỗi Validation (ẩn mặc định) -->
            <div id="error-banner" class="hidden mt-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-center gap-2.5">
                <i data-lucide="alert-circle" class="w-4 h-4 shrink-0 text-rose-600"></i>
                <span id="error-message">Vui lòng điền đầy đủ thông tin bắt buộc.</span>
            </div>

            <!-- Thông báo gửi thành công nhỏ gọn (ẩn mặc định) -->
            <div id="success-banner" class="hidden mt-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center justify-between gap-2.5 animate-fade-in-down">
                <div class="flex items-center gap-2.5">
                    <i data-lucide="check-circle-2" class="w-4 h-4 shrink-0 text-emerald-600"></i>
                    <span>Cảm ơn bạn! Đánh giá đã được thêm vào danh sách bên dưới.</span>
                </div>
                <button type="button" id="close-success-btn" class="text-emerald-600 hover:text-emerald-800 p-1 rounded-lg">
                    <i data-lucide="x" class="w-4 h-4"></i>
                </button>
            </div>

            <!-- Form nhập liệu -->
            <form id="review-form" class="mt-6 space-y-5" novalidate>
                
                <!-- Hệ thống chọn 1-5 sao tương tác -->
                <div class="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 text-center">
                    <label class="block text-xs font-medium text-slate-500 mb-2">
                        Mức độ hài lòng của bạn <span class="text-rose-500">*</span>
                    </label>
                    <div id="star-container" class="flex items-center justify-center gap-1.5 sm:gap-2" role="radiogroup" aria-label="Đánh giá sao">
                        <button type="button" data-value="1" class="star-btn p-1.5 rounded-xl text-slate-300 hover:scale-110 transition-all focus:outline-none" aria-label="1 sao">
                            <svg class="w-8 h-8 sm:w-9 sm:h-9 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" data-value="2" class="star-btn p-1.5 rounded-xl text-slate-300 hover:scale-110 transition-all focus:outline-none" aria-label="2 sao">
                            <svg class="w-8 h-8 sm:w-9 sm:h-9 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" data-value="3" class="star-btn p-1.5 rounded-xl text-slate-300 hover:scale-110 transition-all focus:outline-none" aria-label="3 sao">
                            <svg class="w-8 h-8 sm:w-9 sm:h-9 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" data-value="4" class="star-btn p-1.5 rounded-xl text-slate-300 hover:scale-110 transition-all focus:outline-none" aria-label="4 sao">
                            <svg class="w-8 h-8 sm:w-9 sm:h-9 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" data-value="5" class="star-btn p-1.5 rounded-xl text-slate-300 hover:scale-110 transition-all focus:outline-none" aria-label="5 sao">
                            <svg class="w-8 h-8 sm:w-9 sm:h-9 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                    </div>
                    <p id="rating-label" class="mt-2 text-xs font-semibold text-slate-400 h-4 transition-colors">
                        Chạm vào ngôi sao để chọn mức đánh giá
                    </p>
                </div>

                <!-- Chọn nhanh thẻ ưu điểm -->
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-2">
                        Điểm bạn thích nhất (tùy chọn)
                    </label>
                    <div id="tag-container" class="flex flex-wrap gap-2">
                        <button type="button" data-tag="Chất âm hay" class="tag-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 border border-transparent hover:bg-slate-200/70 transition-all">
                            Chất âm hay
                        </button>
                        <button type="button" data-tag="Pin trâu" class="tag-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 border border-transparent hover:bg-slate-200/70 transition-all">
                            Pin trâu
                        </button>
                        <button type="button" data-tag="Đeo êm tai" class="tag-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 border border-transparent hover:bg-slate-200/70 transition-all">
                            Đeo êm tai
                        </button>
                        <button type="button" data-tag="Chống ồn tốt" class="tag-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 border border-transparent hover:bg-slate-200/70 transition-all">
                            Chống ồn tốt
                        </button>
                        <button type="button" data-tag="Giao hàng nhanh" class="tag-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 border border-transparent hover:bg-slate-200/70 transition-all">
                            Giao hàng nhanh
                        </button>
                    </div>
                </div>

                <!-- Hàng 2 cột trên màn hình lớn: Họ tên & Tiêu đề ngắn -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label for="reviewer-name" class="block text-xs font-semibold text-slate-700 mb-1.5">
                            Họ và tên của bạn <span class="text-rose-500">*</span>
                        </label>
                        <input type="text" id="reviewer-name" placeholder="Ví dụ: Nguyễn Minh Quân" 
                               class="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all">
                    </div>

                    <div>
                        <label for="review-title" class="block text-xs font-semibold text-slate-700 mb-1.5">
                            Tiêu đề ngắn gọn <span class="text-slate-400 font-normal">(tùy chọn)</span>
                        </label>
                        <input type="text" id="review-title" placeholder="Tóm tắt trải nghiệm..." 
                               class="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all">
                    </div>
                </div>

                <!-- Nội dung nhận xét chi tiết -->
                <div>
                    <label for="review-content" class="block text-xs font-semibold text-slate-700 mb-1.5">
                        Nhận xét chi tiết <span class="text-rose-500">*</span>
                    </label>
                    <textarea id="review-content" rows="3" placeholder="Chia sẻ cảm nhận thực tế về chất lượng âm thanh, độ hoàn thiện hoặc thời lượng pin..." 
                              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all resize-none"></textarea>
                </div>

                <!-- Nút Gửi đánh giá -->
                <button type="submit" class="w-full py-3.5 px-6 rounded-2xl bg-slate-900 hover:bg-blue-600 text-white font-semibold text-sm shadow-lg shadow-slate-900/15 hover:shadow-blue-600/25 transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                    <span>Gửi đánh giá</span>
                    <i data-lucide="send" class="w-4 h-4"></i>
                </button>
            </form>
        </section>

        <!-- PHẦN 2: DANH SÁCH ĐÁNH GIÁ TỪ KHÁCH HÀNG -->
        <section id="reviews-section" class="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/40 p-6 sm:p-8">
            <!-- Header thống kê tổng quan -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                    <div class="flex items-center gap-2">
                        <h2 class="text-base sm:text-lg font-bold text-slate-900">Đánh giá từ khách hàng</h2>
                        <span id="total-reviews-badge" class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">3</span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">Phản hồi thực tế từ người dùng đã trải nghiệm sản phẩm</p>
                </div>

                <!-- Điểm trung bình -->
                <div class="flex items-center gap-3 bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-100 self-start sm:self-auto">
                    <span id="average-rating-score" class="text-2xl font-bold text-slate-900 leading-none">4.7</span>
                    <div>
                        <div id="average-rating-stars" class="flex items-center gap-0.5 text-amber-400">
                            <!-- Sao trung bình render bằng JS -->
                        </div>
                        <span id="average-rating-count" class="text-[11px] font-medium text-slate-500 block mt-0.5">Dựa trên 3 đánh giá</span>
                    </div>
                </div>
            </div>

            <!-- Thanh lọc nhanh theo số sao & Nút đặt lại mẫu -->
            <div class="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-slate-100">
                <div id="filter-container" class="flex flex-wrap items-center gap-1.5">
                    <button type="button" data-filter="all" class="filter-btn px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white transition-all">
                        Tất cả
                    </button>
                    <button type="button" data-filter="5" class="filter-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200/70 transition-all">
                        5 sao
                    </button>
                    <button type="button" data-filter="4" class="filter-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200/70 transition-all">
                        4 sao
                    </button>
                    <button type="button" data-filter="3" class="filter-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200/70 transition-all">
                        3 sao
                    </button>
                    <button type="button" data-filter="low" class="filter-btn px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200/70 transition-all">
                        1–2 sao
                    </button>
                </div>

                <button type="button" id="reset-demo-btn" title="Khôi phục danh sách đánh giá mẫu ban đầu" class="text-xs font-medium text-slate-400 hover:text-slate-700 flex items-center gap-1 transition-colors">
                    <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                    <span>Đặt lại mẫu</span>
                </button>
            </div>

            <!-- Danh sách các thẻ đánh giá -->
            <div id="reviews-list" class="mt-5 space-y-4">
                <!-- Các đánh giá sẽ được render động tại đây -->
            </div>
        </section>

    </main>
</template>

<style scoped></style>

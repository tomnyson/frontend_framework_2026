const vndFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

/**
 * Định dạng số thành tiền VNĐ, ví dụ 12500000 -> "12.500.000 ₫"
 * @param {number|string} value
 * @returns {string}
 */
export function formatVnd(value) {
    return vndFormatter.format(Number(value) || 0)
}

/**
 * Ảnh dự phòng khi sản phẩm không có hình
 * @param {string} seed
 * @returns {string}
 */
export function fallbackImage(seed) {
    return `https://picsum.photos/seed/${encodeURIComponent(seed || 'tiem-nho')}/400/400`
}

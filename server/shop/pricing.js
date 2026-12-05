/**
 * Quy tắc tính tiền — NGUỒN DUY NHẤT phía server.
 * Frontend (src/store/store.js) chỉ hiển thị ước tính; số tiền thanh toán luôn lấy từ server.
 */
export const FREE_SHIPPING_THRESHOLD = 500000; // đơn từ 500.000đ miễn phí giao hàng
export const SHIPPING_FEE = 30000;

/**
 * @param {number} subtotal tổng tiền hàng (VND, số nguyên)
 * @returns {{ subtotal: number, shippingFee: number, amount: number }}
 */
export function computeTotals(subtotal) {
    if (!Number.isInteger(subtotal) || subtotal < 0) {
        throw new RangeError("subtotal phải là số nguyên >= 0");
    }
    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    return { subtotal, shippingFee, amount: subtotal + shippingFee };
}

import { db } from "../db.js";
import { ORDER_CODE_LENGTH, ORDER_STATUS, isExpired, isSettled } from "../orders/orderService.js";

export const SEPAY_RESULT = Object.freeze({
    DUPLICATE: "duplicate",
    IGNORED: "ignored",
    UNMATCHED: "unmatched",
    WRONG_ACCOUNT: "wrong_account",
    APPLIED: "applied",
});

/** Payload SePay tối thiểu cần có. https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook */
export function isValidSepayPayload(tx) {
    return (
        tx !== null &&
        typeof tx === "object" &&
        Number.isInteger(tx.id) &&
        typeof tx.transferType === "string" &&
        Number.isInteger(tx.transferAmount) &&
        tx.transferAmount >= 0 &&
        typeof tx.content === "string"
    );
}

/**
 * Lấy mã đơn: ưu tiên field code (khi đã cấu hình "Payment code structure"), nếu không thì dò trong nội dung CK.
 * Nội dung có thể chứa chuỗi trông giống mã (mã tham chiếu ngân hàng) -> ưu tiên mã thuộc đơn có thật.
 * @param {(code: string) => boolean} isKnownCode
 */
export function extractOrderCode(tx, prefix, isKnownCode = () => true) {
    const source = `${prefix}[A-Z0-9]{${ORDER_CODE_LENGTH}}`;
    const fromCode = typeof tx.code === "string" ? tx.code.trim().toUpperCase() : "";
    if (new RegExp(`^${source}$`).test(fromCode)) return fromCode;
    const haystack = `${tx.content} ${tx.description || ""}`.toUpperCase();
    const candidates = [...haystack.matchAll(new RegExp(source, "g"))].map((m) => m[0]);
    return candidates.find(isKnownCode) ?? candidates[0] ?? null;
}

function decrementStock(products, items) {
    return products.map((product) => {
        const line = items.find((i) => i.productId === product.id);
        if (!line) return product;
        return { ...product, ton_kho: Math.max(0, (Number(product.ton_kho) || 0) - line.quantity) };
    });
}

/** Tồn kho chỉ bị trừ khi đơn được thanh toán, nên phải kiểm tra lại lúc này. */
function hasStockFor(products, items) {
    return items.every((line) => {
        const product = products.find((p) => p.id === line.productId);
        return product && (Number(product.ton_kho) || 0) >= line.quantity;
    });
}

function settleOrder(order, amount, now, products) {
    const paidAmount = (order.paidAmount || 0) + amount;
    if (isSettled(order)) return { ...order, paidAmount }; // trả dư sau khi đã đủ: chỉ ghi nhận
    if (paidAmount < order.amount) return { ...order, paidAmount, status: ORDER_STATUS.UNDERPAID };
    const paidAt = now.toISOString();
    if (!hasStockFor(products, order.items)) return { ...order, paidAmount, status: ORDER_STATUS.PAID_OVERSOLD, paidAt };
    const status = isExpired(order, now) ? ORDER_STATUS.PAID_LATE : ORDER_STATUS.PAID;
    return { ...order, paidAmount, status, paidAt };
}

/**
 * Xử lý 1 giao dịch từ webhook SePay. Idempotent theo tx.id (SePay gửi lại cùng id khi retry).
 * @returns {Promise<string>} một giá trị trong SEPAY_RESULT
 */
export async function applySepayTransaction(tx, { prefix, bankAccount, now }) {
    const txId = String(tx.id);
    const payments = db.data.payments || [];
    if (payments.some((p) => p.id === txId)) return SEPAY_RESULT.DUPLICATE;

    const orders = db.data.orders || [];
    const isIncoming = tx.transferType === "in";
    const accountNumber = String(tx.accountNumber ?? "");
    // Chỉ tính tiền vào đúng tài khoản cửa hàng (1 API key SePay có thể gắn nhiều tài khoản)
    const isOurAccount = accountNumber === bankAccount;
    const code = isIncoming ? extractOrderCode(tx, prefix, (c) => orders.some((o) => o.code === c)) : null;
    const order = isIncoming && isOurAccount && code ? orders.find((o) => o.code === code) : null;

    const record = {
        id: txId,
        orderId: order?.id ?? null,
        code,
        transferType: tx.transferType,
        accountNumber,
        amount: tx.transferAmount,
        content: tx.content.slice(0, 500),
        gateway: typeof tx.gateway === "string" ? tx.gateway : null,
        referenceCode: typeof tx.referenceCode === "string" ? tx.referenceCode : null,
        transactionDate: typeof tx.transactionDate === "string" ? tx.transactionDate : null,
        receivedAt: now.toISOString(),
    };

    let next = { ...db.data, payments: [...payments, record] };
    if (order) {
        const updated = settleOrder(order, tx.transferAmount, now, next.products || []);
        // paid_oversold không trừ kho (kho đã hết), chỉ paid / paid_late mới trừ
        const justSettled =
            !isSettled(order) && (updated.status === ORDER_STATUS.PAID || updated.status === ORDER_STATUS.PAID_LATE);
        next = {
            ...next,
            orders: orders.map((o) => (o.id === order.id ? updated : o)),
            products: justSettled ? decrementStock(next.products || [], order.items) : next.products,
        };
    }
    db.data = next;
    await db.write();

    if (!isIncoming) return SEPAY_RESULT.IGNORED;
    if (!isOurAccount) return SEPAY_RESULT.WRONG_ACCOUNT;
    return order ? SEPAY_RESULT.APPLIED : SEPAY_RESULT.UNMATCHED;
}

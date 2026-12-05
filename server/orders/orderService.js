import { randomInt, randomUUID } from "node:crypto";
import { db } from "../db.js";
import { computeTotals } from "../shop/pricing.js";

// Bỏ ký tự dễ nhầm (0/O, 1/I) vì khách gõ tay nội dung chuyển khoản
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ORDER_CODE_LENGTH = 8;
const MAX_LINES = 50;
const MAX_QUANTITY = 999;

export const ORDER_STATUS = Object.freeze({
    PENDING: "pending",
    UNDERPAID: "underpaid",
    PAID: "paid",
    PAID_LATE: "paid_late", // tiền về sau khi đơn hết hạn -> cần người kiểm tra
    PAID_OVERSOLD: "paid_oversold", // đã trả đủ nhưng kho không còn đủ hàng -> hoàn tiền / liên hệ khách
    EXPIRED: "expired", // chỉ tính lúc đọc, không lưu
});
const SETTLED = new Set([ORDER_STATUS.PAID, ORDER_STATUS.PAID_LATE, ORDER_STATUS.PAID_OVERSOLD]);

export class OrderValidationError extends Error {}

const getOrders = () => db.data.orders || [];

/** Gộp dòng trùng sản phẩm + kiểm tra kiểu dữ liệu. Trả về Map productId -> quantity. */
function normalizeItems(rawItems) {
    if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > MAX_LINES) {
        throw new OrderValidationError(`Giỏ hàng phải có 1-${MAX_LINES} sản phẩm`);
    }
    return rawItems.reduce((acc, item) => {
        const productId = item?.productId;
        const quantity = item?.quantity;
        if (typeof productId !== "string" || !productId || productId.length > 64) {
            throw new OrderValidationError("Mã sản phẩm không hợp lệ");
        }
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
            throw new OrderValidationError(`Số lượng phải là số nguyên 1-${MAX_QUANTITY}`);
        }
        return new Map(acc).set(productId, (acc.get(productId) || 0) + quantity);
    }, new Map());
}

/** Dựng dòng đơn từ GIÁ TRÊN SERVER, không tin giá client gửi. */
function priceItems(quantities, products) {
    return [...quantities].map(([productId, quantity]) => {
        const product = products.find((p) => p.id === productId);
        if (!product) throw new OrderValidationError(`Sản phẩm ${productId} không tồn tại`);
        const price = Math.round(Number(product.gia));
        if (!Number.isInteger(price) || price < 0) throw new OrderValidationError(`Giá sản phẩm ${productId} không hợp lệ`);
        if (quantity > (Number(product.ton_kho) || 0)) {
            throw new OrderValidationError(`"${product.ten}" chỉ còn ${Number(product.ton_kho) || 0} sản phẩm`);
        }
        return { productId, name: product.ten, price, quantity };
    });
}

function generateUniqueCode(prefix, existingCodes) {
    for (let attempt = 0; attempt < 10; attempt += 1) {
        const suffix = Array.from({ length: ORDER_CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
        const code = prefix + suffix;
        if (!existingCodes.has(code)) return code;
    }
    throw new Error("Không tạo được mã đơn duy nhất");
}

/**
 * @param {{ userId: string, rawItems: unknown, config: object, now: Date }} input
 */
export async function createOrder({ userId, rawItems, config, now }) {
    const items = priceItems(normalizeItems(rawItems), db.data.products || []);
    const totals = computeTotals(items.reduce((sum, i) => sum + i.price * i.quantity, 0));
    const orders = getOrders();

    const order = {
        id: randomUUID(),
        code: generateUniqueCode(config.orderCodePrefix, new Set(orders.map((o) => o.code))),
        userId,
        items,
        ...totals,
        paidAmount: 0,
        status: ORDER_STATUS.PENDING,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + config.orderTtlMinutes * 60 * 1000).toISOString(),
        paidAt: null,
    };
    db.data = { ...db.data, orders: [...orders, order] };
    await db.write();
    return order;
}

export function isExpired(order, now) {
    return now.getTime() > new Date(order.expiresAt).getTime();
}

/** pending + quá hạn -> expired (tính khi đọc, không cần cron). */
export function withEffectiveStatus(order, now) {
    return order.status === ORDER_STATUS.PENDING && isExpired(order, now) ? { ...order, status: ORDER_STATUS.EXPIRED } : order;
}

export function isSettled(order) {
    return SETTLED.has(order.status);
}

export function findOrderForUser(orderId, userId) {
    return getOrders().find((o) => o.id === orderId && o.userId === userId) || null;
}

export function toPublicOrder({ userId, ...order }) {
    return order;
}

/** Thông tin chuyển khoản + link ảnh VietQR (https://developer.sepay.vn/en/tien-ich-khac/tao-qr-code). */
export function buildPaymentInfo(order, sepay) {
    const params = new URLSearchParams({
        acc: sepay.bankAccount,
        bank: sepay.bankName,
        amount: String(order.amount),
        des: order.code,
        template: "compact",
    });
    return {
        qrUrl: `https://vietqr.app/img?${params}`,
        bankName: sepay.bankName,
        bankAccount: sepay.bankAccount,
        accountHolder: sepay.accountHolder || null,
        transferContent: order.code,
        amount: order.amount,
    };
}

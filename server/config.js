const DEFAULT_PORT = 3005;
const DEFAULT_CORS_ORIGIN = "http://localhost:5173";
const DEFAULT_ORDER_TTL_MINUTES = 15;
const MAX_ORDER_TTL_MINUTES = 24 * 60;
const MIN_WEBHOOK_KEY_LENGTH = 16;

/**
 * Đọc + kiểm tra cấu hình từ biến môi trường. Ném lỗi rõ ràng nếu giá trị sai.
 * Google / SePay là tuỳ chọn: thiếu thì tính năng đó tự tắt (route trả 503).
 * @param {Record<string, string | undefined>} env
 */
export function loadConfig(env = process.env) {
    const str = (key) => (typeof env[key] === "string" ? env[key].trim() : "");

    const orderCodePrefix = (str("ORDER_CODE_PREFIX") || "DH").toUpperCase();
    if (!/^[A-Z]{2,5}$/.test(orderCodePrefix)) {
        throw new Error("ORDER_CODE_PREFIX chỉ gồm 2-5 chữ cái (A-Z)");
    }

    const orderTtlMinutes = Number(str("ORDER_TTL_MINUTES") || DEFAULT_ORDER_TTL_MINUTES);
    if (!Number.isInteger(orderTtlMinutes) || orderTtlMinutes < 1 || orderTtlMinutes > MAX_ORDER_TTL_MINUTES) {
        throw new Error(`ORDER_TTL_MINUTES phải là số nguyên 1-${MAX_ORDER_TTL_MINUTES}`);
    }

    const webhookApiKey = str("SEPAY_WEBHOOK_API_KEY");
    if (webhookApiKey && webhookApiKey.length < MIN_WEBHOOK_KEY_LENGTH) {
        throw new Error(`SEPAY_WEBHOOK_API_KEY phải dài ít nhất ${MIN_WEBHOOK_KEY_LENGTH} ký tự`);
    }
    const bankAccount = str("SEPAY_BANK_ACCOUNT");
    const bankName = str("SEPAY_BANK_NAME");

    // Số proxy đứng trước server (nginx, PaaS...). 0 = chạy trực tiếp. Sai giá trị -> rate limit gộp mọi IP làm một.
    const trustProxy = Number(str("TRUST_PROXY") || 0);
    if (!Number.isInteger(trustProxy) || trustProxy < 0) throw new Error("TRUST_PROXY phải là số nguyên >= 0");

    return Object.freeze({
        port: Number(str("PORT")) || DEFAULT_PORT,
        trustProxy,
        corsOrigins: (str("CORS_ORIGIN") || DEFAULT_CORS_ORIGIN)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        googleClientId: str("GOOGLE_CLIENT_ID") || null,
        sepay: Object.freeze({
            enabled: Boolean(webhookApiKey && bankAccount && bankName),
            webhookApiKey,
            bankAccount,
            bankName,
            accountHolder: str("SEPAY_ACCOUNT_HOLDER"),
        }),
        orderCodePrefix,
        orderTtlMinutes,
    });
}

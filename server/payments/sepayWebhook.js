import { Router } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { SEPAY_RESULT, applySepayTransaction, isValidSepayPayload } from "./paymentService.js";

const sha256 = (value) => createHash("sha256").update(value).digest();

/** SePay gửi header "Authorization: Apikey <key>". So sánh hằng thời gian. */
export function hasValidApiKey(header, expectedKey) {
    if (typeof header !== "string" || !expectedKey) return false;
    const [scheme, ...rest] = header.trim().split(/\s+/);
    if (scheme?.toLowerCase() !== "apikey" || rest.length !== 1) return false;
    return timingSafeEqual(sha256(rest[0]), sha256(expectedKey));
}

const webhookLimiter = rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: "draft-8", legacyHeaders: false });

/**
 * POST /webhooks/sepay — SePay gọi khi có biến động số dư.
 * Luôn trả 200 {"success": true} khi đã xử lý (kể cả trùng / không khớp đơn), nếu không SePay sẽ gửi lại.
 */
export function createSepayWebhookRouter({ config, clock }) {
    const router = Router();

    // Kiểm tra key trước limiter: request rác không làm SePay thật bị 429
    const authenticate = (req, res, next) => {
        if (!config.sepay.enabled) {
            return res.status(503).json({ success: false, error: "SePay chưa được cấu hình" });
        }
        if (!hasValidApiKey(req.headers.authorization, config.sepay.webhookApiKey)) {
            return res.status(401).json({ success: false, error: "Sai API key" });
        }
        return next();
    };

    router.post("/", authenticate, webhookLimiter, async (req, res, next) => {
        if (!isValidSepayPayload(req.body)) {
            return res.status(400).json({ success: false, error: "Payload không hợp lệ" });
        }
        try {
            const result = await applySepayTransaction(req.body, {
                prefix: config.orderCodePrefix,
                bankAccount: config.sepay.bankAccount,
                now: clock(),
            });
            if (result === SEPAY_RESULT.UNMATCHED) {
                console.warn(`[sepay] giao dịch ${req.body.id} không khớp đơn nào, cần đối soát tay`);
            }
            if (result === SEPAY_RESULT.WRONG_ACCOUNT) {
                console.warn(
                    `[sepay] giao dịch ${req.body.id} vào tài khoản ${req.body.accountNumber}, khác SEPAY_BANK_ACCOUNT -> bỏ qua. ` +
                        "Kiểm tra cấu hình (tài khoản ảo VA / tài khoản giả lập ở chế độ test).",
                );
            }
            return res.status(200).json({ success: true });
        } catch (err) {
            return next(err); // 500 -> SePay tự gửi lại
        }
    });

    return router;
}

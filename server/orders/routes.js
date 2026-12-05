import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth } from "../auth/middleware.js";
import {
    OrderValidationError,
    buildPaymentInfo,
    createOrder,
    findOrderForUser,
    toPublicOrder,
    withEffectiveStatus,
} from "./orderService.js";

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data, error: null });
const fail = (res, status, error) => res.status(status).json({ success: false, data: null, error });

const createOrderLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, data: null, error: "Tạo đơn quá nhiều lần, thử lại sau ít phút" },
});

/**
 * POST /api/orders        { items: [{ productId, quantity }] } -> { order, payment }
 * GET  /api/orders/:id    -> { order, payment } (chỉ chủ đơn; trang thanh toán gọi lặp để chờ webhook)
 */
export function createOrdersRouter({ config, clock }) {
    const router = Router();
    router.use(requireAuth);

    router.post("/", createOrderLimiter, async (req, res, next) => {
        if (!config.sepay.enabled) return fail(res, 503, "Thanh toán chưa được cấu hình");
        try {
            const order = await createOrder({ userId: req.user.sub, rawItems: req.body?.items, config, now: clock() });
            return ok(res, { order: toPublicOrder(order), payment: buildPaymentInfo(order, config.sepay) }, 201);
        } catch (err) {
            if (err instanceof OrderValidationError) return fail(res, 400, err.message);
            return next(err);
        }
    });

    router.get("/:id", (req, res) => {
        const order = findOrderForUser(req.params.id, req.user.sub);
        if (!order) return fail(res, 404, "Không tìm thấy đơn hàng");
        return ok(res, {
            order: toPublicOrder(withEffectiveStatus(order, clock())),
            payment: config.sepay.enabled ? buildPaymentInfo(order, config.sepay) : null,
        });
    });

    return router;
}

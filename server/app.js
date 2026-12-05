import express from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { createAuthRouter } from "./auth/routes.js";
import { createGoogleVerifier } from "./auth/google.js";
import { requireAuth, requireRole } from "./auth/middleware.js";
import { resourceRouter } from "./resources.js";
import { createOrdersRouter } from "./orders/routes.js";
import { createSepayWebhookRouter } from "./payments/sepayWebhook.js";

const authLimiter = () =>
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 30,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        skip: (req) => req.method === "GET", // /auth/me được gọi thường xuyên
        message: { success: false, data: null, error: "Thử đăng nhập quá nhiều lần, đợi 15 phút" },
    });

/**
 * Tạo Express app (không listen) để dùng chung cho server thật và test.
 * @param {{ config: ReturnType<import("./config.js").loadConfig>,
 *           googleVerifier?: (idToken: string) => Promise<object>,
 *           clock?: () => Date }} options
 */
export function createApp({ config, googleVerifier, clock = () => new Date() } = {}) {
    if (!config) throw new TypeError("createApp cần config (xem server/config.js)");

    const verifier = config.googleClientId ? googleVerifier ?? createGoogleVerifier(config.googleClientId) : null;

    const app = express();
    app.disable("x-powered-by");
    if (config.trustProxy > 0) app.set("trust proxy", config.trustProxy);
    app.use(cors({ origin: config.corsOrigins }));
    app.use(express.json({ limit: "100kb" }));

    app.use("/auth", authLimiter(), createAuthRouter({ googleVerifier: verifier }));

    // Ví dụ route cần đăng nhập
    app.get("/api/profile", requireAuth, (req, res) => {
        res.json({ success: true, data: { user: req.user }, error: null });
    });

    // Ví dụ route chỉ admin
    app.get("/api/admin", requireAuth, requireRole("admin"), (_req, res) => {
        res.json({ success: true, data: { message: "Xin chào admin" }, error: null });
    });

    app.use("/api/orders", createOrdersRouter({ config, clock }));
    app.use("/webhooks/sepay", createSepayWebhookRouter({ config, clock }));

    // Dữ liệu cũ trong db.json (/products, /carts) — mount SAU cùng
    app.use("/", resourceRouter);

    app.use((_req, res) => {
        res.status(404).json({ success: false, data: null, error: "Không tìm thấy route" });
    });

    app.use((err, _req, res, _next) => {
        if (err?.type === "entity.parse.failed") {
            return res.status(400).json({ success: false, data: null, error: "JSON không hợp lệ" });
        }
        console.error("[server]", err);
        return res.status(500).json({ success: false, data: null, error: "Lỗi server" });
    });

    return app;
}

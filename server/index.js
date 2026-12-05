import { loadConfig } from "./config.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error("Thiếu JWT_SECRET (>= 32 ký tự). Tạo file server/.env theo server/.env.example");
    process.exit(1);
}

let config;
try {
    config = loadConfig();
} catch (err) {
    console.error(`Cấu hình sai: ${err.message}`);
    process.exit(1);
}

// Import sau khi kiểm tra env: db.js đọc db.json ngay lúc import
const { createApp } = await import("./app.js");
const app = createApp({ config });

if (!config.googleClientId) console.warn("GOOGLE_CLIENT_ID chưa cấu hình -> tắt đăng nhập Google");
if (!config.sepay.enabled) {
    console.warn("SEPAY_WEBHOOK_API_KEY / SEPAY_BANK_ACCOUNT / SEPAY_BANK_NAME chưa đủ -> tắt thanh toán SePay");
}

// 3005 = VITE_API_BASE_URL của frontend
app.listen(config.port, () => {
    console.log(`Server chạy tại http://localhost:${config.port}`);
});

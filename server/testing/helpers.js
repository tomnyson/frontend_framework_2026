import { mkdtempSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const TEST_JWT_SECRET = "test-secret-test-secret-test-secret-1234";

export const TEST_ENV = Object.freeze({
    JWT_SECRET: TEST_JWT_SECRET,
    GOOGLE_CLIENT_ID: "test-client.apps.googleusercontent.com",
    SEPAY_WEBHOOK_API_KEY: "test-sepay-key-0123456789",
    SEPAY_BANK_ACCOUNT: "0123456789",
    SEPAY_BANK_NAME: "MBBank",
    ORDER_CODE_PREFIX: "DH",
    ORDER_TTL_MINUTES: "15",
});

/** Ghi db.json tạm và trỏ DB_PATH vào đó. PHẢI gọi trước khi import server/db.js. */
export function prepareTestDb(data) {
    const file = join(mkdtempSync(join(tmpdir(), "shop-test-")), "db.json");
    writeFileSync(file, JSON.stringify(data));
    process.env.DB_PATH = file;
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    return file;
}

/** Chạy app trên cổng ngẫu nhiên, trả về hàm request gọn cho test. */
export async function startApp(app) {
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    async function request(method, path, { body, token, headers = {} } = {}) {
        const res = await fetch(baseUrl + path, {
            method,
            headers: {
                ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...headers,
            },
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const text = await res.text();
        let json = null;
        try {
            json = text ? JSON.parse(text) : null;
        } catch {
            json = text;
        }
        return { status: res.status, body: json };
    }

    const close = () => new Promise((resolve) => server.close(resolve));
    return { baseUrl, request, close };
}

/** Đồng hồ giả để test hết hạn đơn hàng. */
export function createFakeClock(start = "2026-12-01T10:00:00.000Z") {
    let current = new Date(start).getTime();
    return {
        now: () => new Date(current),
        advanceMinutes: (minutes) => {
            current += minutes * 60 * 1000;
        },
    };
}

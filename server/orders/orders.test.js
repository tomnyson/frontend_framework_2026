import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { prepareTestDb, startApp, TEST_ENV } from "../testing/helpers.js";

prepareTestDb({
    users: [
        { id: "admin-1", email: "admin@example.com", role: "admin" },
        { id: "user-1", email: "u1@example.com", role: "user" },
        { id: "user-2", email: "u2@example.com", role: "user" },
    ],
    products: [
        { id: "P1", ten: "Tai nghe", gia: 200000, ton_kho: 5, so_luong: 1 },
        { id: "P2", ten: "Balo", gia: 450000, ton_kho: 1 },
    ],
    carts: [],
});

const { createApp } = await import("../app.js");
const { loadConfig } = await import("../config.js");
const { createToken } = await import("../auth/jwt.js");

const tokenOf = (sub, role = "user") => createToken({ sub, role });
const USER1 = tokenOf("user-1");
const USER2 = tokenOf("user-2");
const ADMIN = tokenOf("admin-1", "admin");

let api;
before(async () => {
    api = await startApp(createApp({ config: loadConfig(TEST_ENV) }));
});
after(() => api.close());

test("POST /api/orders: chưa đăng nhập -> 401", async () => {
    const res = await api.request("POST", "/api/orders", { body: { items: [{ productId: "P1", quantity: 1 }] } });
    assert.equal(res.status, 401);
});

test("POST /api/orders: tính tiền theo giá server, bỏ qua price client gửi, cộng phí ship", async () => {
    const res = await api.request("POST", "/api/orders", {
        token: USER1,
        body: { items: [{ productId: "P1", quantity: 2, price: 1 }] },
    });

    assert.equal(res.status, 201);
    const order = res.body.data.order;
    assert.equal(order.subtotal, 400000);
    assert.equal(order.shippingFee, 30000);
    assert.equal(order.amount, 430000);
    assert.equal(order.status, "pending");
    assert.match(order.code, /^DH[A-Z0-9]{8}$/);
    assert.deepEqual(order.items, [{ productId: "P1", name: "Tai nghe", price: 200000, quantity: 2 }]);
    assert.equal("userId" in order, false);

    const qr = new URL(res.body.data.payment.qrUrl);
    assert.equal(qr.origin + qr.pathname, "https://vietqr.app/img");
    assert.equal(qr.searchParams.get("acc"), TEST_ENV.SEPAY_BANK_ACCOUNT);
    assert.equal(qr.searchParams.get("bank"), TEST_ENV.SEPAY_BANK_NAME);
    assert.equal(qr.searchParams.get("amount"), "430000");
    assert.equal(qr.searchParams.get("des"), order.code);
});

test("POST /api/orders: từ 500.000đ được miễn phí ship, gộp dòng trùng sản phẩm", async () => {
    const res = await api.request("POST", "/api/orders", {
        token: USER1,
        body: { items: [{ productId: "P1", quantity: 1 }, { productId: "P2", quantity: 1 }, { productId: "P1", quantity: 1 }] },
    });
    assert.equal(res.status, 201);
    const order = res.body.data.order;
    assert.equal(order.subtotal, 850000);
    assert.equal(order.shippingFee, 0);
    assert.equal(order.amount, 850000);
    assert.equal(order.items.find((i) => i.productId === "P1").quantity, 2);
});

test("POST /api/orders: dữ liệu sai -> 400", async () => {
    const cases = [
        { items: [] },
        { items: "abc" },
        { items: [{ productId: "P1", quantity: 0 }] },
        { items: [{ productId: "P1", quantity: 1.5 }] },
        { items: [{ productId: "NOPE", quantity: 1 }] },
        { items: [{ productId: "P2", quantity: 2 }] }, // vượt tồn kho
    ];
    for (const body of cases) {
        const res = await api.request("POST", "/api/orders", { token: USER1, body });
        assert.equal(res.status, 400, JSON.stringify(body));
        assert.equal(res.body.success, false);
    }
});

test("GET /api/orders/:id: chủ đơn xem được, người khác nhận 404", async () => {
    const created = await api.request("POST", "/api/orders", { token: USER1, body: { items: [{ productId: "P1", quantity: 1 }] } });
    const id = created.body.data.order.id;

    const own = await api.request("GET", `/api/orders/${id}`, { token: USER1 });
    assert.equal(own.status, 200);
    assert.equal(own.body.data.order.id, id);

    const other = await api.request("GET", `/api/orders/${id}`, { token: USER2 });
    assert.equal(other.status, 404);

    const anon = await api.request("GET", `/api/orders/${id}`);
    assert.equal(anon.status, 401);
});

test("orders/payments không bị lộ qua REST công khai", async () => {
    assert.equal((await api.request("GET", "/orders")).status, 404);
    assert.equal((await api.request("GET", "/payments")).status, 404);
});

test("products: đọc công khai, ghi chỉ admin", async () => {
    assert.equal((await api.request("GET", "/products")).status, 200);
    assert.equal((await api.request("PATCH", "/products/P1", { body: { gia: 1 } })).status, 401);
    assert.equal((await api.request("PATCH", "/products/P1", { token: USER1, body: { gia: 1 } })).status, 403);
    assert.equal((await api.request("POST", "/products", { token: USER1, body: { ten: "x" } })).status, 403);
    assert.equal((await api.request("DELETE", "/products/P1", { token: USER1 })).status, 403);

    const ok = await api.request("PATCH", "/products/P1", { token: ADMIN, body: { mo_ta: "mới" } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.gia, 200000);
    assert.equal(ok.body.so_luong, 1, "PATCH giữ nguyên field khác");
});

test("carts: vẫn ghi công khai (giỏ hàng chung)", async () => {
    const res = await api.request("POST", "/carts", { body: { productId: "P1", quantity: 1 } });
    assert.equal(res.status, 201);
});

test("POST /api/orders: 503 khi chưa cấu hình SePay", async () => {
    const noSepay = await startApp(createApp({ config: loadConfig({ ...TEST_ENV, SEPAY_BANK_ACCOUNT: "" }) }));
    const res = await noSepay.request("POST", "/api/orders", { token: USER1, body: { items: [{ productId: "P1", quantity: 1 }] } });
    await noSepay.close();
    assert.equal(res.status, 503);
});

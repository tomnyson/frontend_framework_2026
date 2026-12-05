import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { prepareTestDb, startApp, createFakeClock, TEST_ENV } from "../testing/helpers.js";

prepareTestDb({
    users: [{ id: "user-1", email: "u1@example.com", role: "user" }],
    products: [
        { id: "P1", ten: "Tai nghe", gia: 200000, ton_kho: 50 },
        { id: "P9", ten: "Hàng hiếm", gia: 600000, ton_kho: 1 },
    ],
    carts: [],
});

const { createApp } = await import("../app.js");
const { loadConfig } = await import("../config.js");
const { createToken } = await import("../auth/jwt.js");
const { db } = await import("../db.js");

const USER1 = createToken({ sub: "user-1", role: "user" });
const AUTH = { Authorization: `Apikey ${TEST_ENV.SEPAY_WEBHOOK_API_KEY}` };
const clock = createFakeClock();

let api;
let nextTxId = 1000;
before(async () => {
    api = await startApp(createApp({ config: loadConfig(TEST_ENV), clock: clock.now }));
});
after(() => api.close());

const stockOf = (id) => db.data.products.find((p) => p.id === id).ton_kho;

async function createOrder(quantity = 2) {
    const res = await api.request("POST", "/api/orders", { token: USER1, body: { items: [{ productId: "P1", quantity }] } });
    assert.equal(res.status, 201);
    return res.body.data.order; // amount = 200000*qty + ship (qty=2 -> 430000)
}
const getOrder = async (id) => (await api.request("GET", `/api/orders/${id}`, { token: USER1 })).body.data.order;

function webhook(payload, headers = AUTH) {
    const body = {
        id: nextTxId++,
        gateway: "MBBank",
        transactionDate: "2026-12-01 17:00:00",
        accountNumber: TEST_ENV.SEPAY_BANK_ACCOUNT,
        subAccount: "",
        code: null,
        content: "",
        transferType: "in",
        description: "",
        transferAmount: 0,
        accumulated: 0,
        referenceCode: "SB123",
        ...payload,
    };
    return api.request("POST", "/webhooks/sepay", { body, headers });
}


test("webhook: sai hoặc thiếu API key -> 401", async () => {
    assert.equal((await webhook({}, {})).status, 401);
    assert.equal((await webhook({}, { Authorization: "Apikey wrong" })).status, 401);
    assert.equal((await webhook({}, { Authorization: `Bearer ${TEST_ENV.SEPAY_WEBHOOK_API_KEY}` })).status, 401);
});

test("webhook: payload sai định dạng -> 400", async () => {
    const res = await api.request("POST", "/webhooks/sepay", { body: { content: "x" }, headers: AUTH });
    assert.equal(res.status, 400);
});

test("webhook: chuyển đủ tiền (mã trong content, code=null) -> paid, trừ tồn kho", async () => {
    const order = await createOrder(2);
    const stockBefore = stockOf("P1");

    const res = await webhook({ content: `MBVCB.123 ${order.code.toLowerCase()} thanh toan`, transferAmount: order.amount });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { success: true });

    const updated = await getOrder(order.id);
    assert.equal(updated.status, "paid");
    assert.equal(updated.paidAmount, order.amount);
    assert.ok(updated.paidAt);
    assert.equal(stockOf("P1"), stockBefore - 2);
});

test("webhook: cùng transaction id gửi lại -> bỏ qua, không cộng tiền / trừ kho lần 2", async () => {
    const order = await createOrder(1);
    const payload = { id: 777001, code: order.code, content: order.code, transferAmount: order.amount };

    await webhook(payload);
    const stockAfterFirst = stockOf("P1");
    const retry = await webhook(payload);

    assert.equal(retry.status, 200);
    assert.equal((await getOrder(order.id)).paidAmount, order.amount);
    assert.equal(stockOf("P1"), stockAfterFirst);
});

test("webhook: giao dịch tiền ra -> 200 nhưng không đổi đơn", async () => {
    const order = await createOrder(1);
    const res = await webhook({ code: order.code, content: order.code, transferType: "out", transferAmount: order.amount });
    assert.equal(res.status, 200);
    assert.equal((await getOrder(order.id)).status, "pending");
});

test("webhook: mã không khớp đơn nào -> 200, vẫn lưu giao dịch để đối soát", async () => {
    const res = await webhook({ id: 888001, content: "chuyen tien an trua", transferAmount: 50000 });
    assert.equal(res.status, 200);
    const saved = db.data.payments.find((p) => p.id === "888001");
    assert.equal(saved.orderId, null);
});

test("webhook: trả thiếu -> underpaid, trả thêm đủ -> paid", async () => {
    const order = await createOrder(1);
    await webhook({ code: order.code, content: order.code, transferAmount: 100000 });

    let updated = await getOrder(order.id);
    assert.equal(updated.status, "underpaid");
    assert.equal(updated.paidAmount, 100000);

    await webhook({ code: order.code, content: order.code, transferAmount: order.amount - 100000 });
    updated = await getOrder(order.id);
    assert.equal(updated.status, "paid");
    assert.equal(updated.paidAmount, order.amount);
});

test("đơn quá hạn: GET trả expired; tiền đến muộn -> paid_late", async () => {
    const order = await createOrder(1);
    clock.advanceMinutes(16);

    assert.equal((await getOrder(order.id)).status, "expired");

    await webhook({ code: order.code, content: order.code, transferAmount: order.amount });
    assert.equal((await getOrder(order.id)).status, "paid_late");
});

test("webhook: 503 khi chưa cấu hình SePay", async () => {
    const noSepay = await startApp(createApp({ config: loadConfig({ ...TEST_ENV, SEPAY_WEBHOOK_API_KEY: "" }) }));
    const res = await noSepay.request("POST", "/webhooks/sepay", { body: { id: 1 }, headers: AUTH });
    await noSepay.close();
    assert.equal(res.status, 503);
});

test("webhook: tiền vào tài khoản khác (accountNumber không khớp) -> không đổi đơn", async () => {
    const order = await createOrder(1);
    const res = await webhook({ id: 555001, code: order.code, content: order.code, transferAmount: order.amount, accountNumber: "9999999999" });
    assert.equal(res.status, 200);
    assert.equal((await getOrder(order.id)).status, "pending");
    // vẫn lưu mã đơn để đối soát tay (vd QR dùng VA nhưng webhook báo tài khoản chính)
    const saved = db.data.payments.find((p) => p.id === "555001");
    assert.equal(saved.code, order.code);
    assert.equal(saved.orderId, null);
    assert.equal(saved.accountNumber, "9999999999");
});

test("webhook: nội dung có chuỗi giống mã trước mã thật -> vẫn khớp đúng đơn", async () => {
    const order = await createOrder(1);
    const res = await webhook({ content: `FT DHZZZZZZZZ REF ${order.code} chuyen tien`, transferAmount: order.amount });
    assert.equal(res.status, 200);
    assert.equal((await getOrder(order.id)).status, "paid");
});

test("webhook: 2 đơn cùng giữ món cuối, cả 2 trả tiền -> đơn sau paid_oversold, kho không âm", async () => {
    const create = () => api.request("POST", "/api/orders", { token: USER1, body: { items: [{ productId: "P9", quantity: 1 }] } });
    const first = (await create()).body.data.order;
    const second = (await create()).body.data.order;

    await webhook({ code: first.code, content: first.code, transferAmount: first.amount });
    await webhook({ code: second.code, content: second.code, transferAmount: second.amount });

    assert.equal((await getOrder(first.id)).status, "paid");
    assert.equal((await getOrder(second.id)).status, "paid_oversold");
    assert.equal(stockOf("P9"), 0);
});

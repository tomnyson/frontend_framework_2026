import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { prepareTestDb, startApp, TEST_ENV } from "../testing/helpers.js";

const EXISTING_PASSWORD = "matkhau123";

prepareTestDb({
    users: [
        {
            id: "u-pass",
            email: "an@example.com",
            name: "An",
            role: "user",
            passwordHash: bcrypt.hashSync(EXISTING_PASSWORD, 4),
        },
    ],
    products: [],
    carts: [],
});

const { createApp } = await import("../app.js");
const { loadConfig } = await import("../config.js");
const { verifyToken } = await import("./jwt.js");
const { createGoogleVerifier } = await import("./google.js");
const { db } = await import("../db.js");

// Verifier giả: credential là JSON của payload, "bad" = token sai chữ ký / sai aud
async function fakeVerifier(credential) {
    if (credential === "bad") throw new Error("Wrong recipient, payload audience != requiredAudience");
    return JSON.parse(credential);
}
const googleCredential = (payload) => JSON.stringify({ email_verified: true, ...payload });

let api;
before(async () => {
    api = await startApp(createApp({ config: loadConfig(TEST_ENV), googleVerifier: fakeVerifier }));
});
after(() => api.close());

test("createGoogleVerifier: luôn truyền audience = GOOGLE_CLIENT_ID", async () => {
    let received;
    const fakeClient = {
        verifyIdToken: async (options) => {
            received = options;
            return { getPayload: () => ({ sub: "g1" }) };
        },
    };
    const verify = createGoogleVerifier("my-client-id", fakeClient);
    assert.deepEqual(await verify("id-token"), { sub: "g1" });
    assert.deepEqual(received, { idToken: "id-token", audience: "my-client-id" });
});

test("POST /auth/google: 503 khi chưa cấu hình GOOGLE_CLIENT_ID", async () => {
    const noGoogle = await startApp(
        createApp({ config: loadConfig({ ...TEST_ENV, GOOGLE_CLIENT_ID: "" }), googleVerifier: fakeVerifier }),
    );
    const res = await noGoogle.request("POST", "/auth/google", { body: { credential: "x" } });
    await noGoogle.close();
    assert.equal(res.status, 503);
});

test("POST /auth/google: thiếu credential -> 400", async () => {
    const res = await api.request("POST", "/auth/google", { body: {} });
    assert.equal(res.status, 400);
});

test("POST /auth/google: token sai (chữ ký / audience) -> 401", async () => {
    const res = await api.request("POST", "/auth/google", { body: { credential: "bad" } });
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
});

test("POST /auth/google: email chưa xác minh -> 401", async () => {
    const credential = googleCredential({ sub: "g-unverified", email: "x@example.com", email_verified: false });
    const res = await api.request("POST", "/auth/google", { body: { credential } });
    assert.equal(res.status, 401);
});

test("POST /auth/google: user mới -> tạo user, trả JWT, không lộ field nội bộ", async () => {
    const credential = googleCredential({ sub: "g-new", email: "Binh@Example.com", name: "Bình", picture: "https://x/p.png" });
    const res = await api.request("POST", "/auth/google", { body: { credential } });

    assert.equal(res.status, 200);
    const { user, token } = res.body.data;
    assert.equal(user.email, "binh@example.com");
    assert.equal(user.name, "Bình");
    assert.equal(user.role, "user");
    assert.equal("passwordHash" in user, false);
    assert.equal("googleSub" in user, false);
    assert.equal(verifyToken(token).payload.sub, user.id);

    const again = await api.request("POST", "/auth/google", { body: { credential } });
    assert.equal(again.body.data.user.id, user.id, "đăng nhập lại cùng sub -> cùng user");
});

test("POST /auth/google: email trùng tài khoản mật khẩu -> liên kết, XOÁ mật khẩu cũ (chặn chiếm tài khoản)", async () => {
    const credential = googleCredential({ sub: "g-an", email: "an@example.com", name: "An Google" });
    const res = await api.request("POST", "/auth/google", { body: { credential } });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.id, "u-pass");
    assert.equal(db.data.users.find((u) => u.id === "u-pass").googleSub, "g-an");

    // Ai đó có thể đã đăng ký trước bằng email này (register không xác minh email) -> mật khẩu cũ phải mất hiệu lực
    const login = await api.request("POST", "/auth/login", { body: { email: "an@example.com", password: EXISTING_PASSWORD } });
    assert.equal(login.status, 401);
});

test("POST /auth/login: user chỉ có Google (không passwordHash) -> 401, không phải 500", async () => {
    const credential = googleCredential({ sub: "g-only", email: "only@example.com" });
    await api.request("POST", "/auth/google", { body: { credential } });

    const res = await api.request("POST", "/auth/login", { body: { email: "only@example.com", password: "whatever1" } });
    assert.equal(res.status, 401);
});

test("POST /auth/register: gửi đồng thời cùng email -> chỉ tạo 1 user", async () => {
    const body = { email: "race@example.com", password: "matkhau123" };
    const results = await Promise.all([1, 2, 3].map(() => api.request("POST", "/auth/register", { body })));
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
    assert.equal(db.data.users.filter((u) => u.email === "race@example.com").length, 1);
});

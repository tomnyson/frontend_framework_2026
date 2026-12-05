import { randomUUID } from "node:crypto";
import { db } from "../db.js";

const getUsers = () => db.data.users || [];

export class AccountConflictError extends Error {}

export async function findUserByEmail(email) {
    return getUsers().find((u) => u.email === email) || null;
}

export async function findUserById(id) {
    return getUsers().find((u) => u.id === id) || null;
}

async function saveUsers(users) {
    db.data = { ...db.data, users };
    await db.write();
}

export async function createUser({ email, name, passwordHash, role = "user" }) {
    if (getUsers().some((u) => u.email === email)) throw new AccountConflictError("Email đã được đăng ký");
    const user = { id: randomUUID(), email, name, passwordHash, role, createdAt: new Date().toISOString() };
    await saveUsers([...getUsers(), user]);
    return user;
}

/**
 * Đăng nhập Google: tìm theo googleSub (định danh cố định của Google, KHÔNG dùng email làm khoá).
 * - Đã có googleSub -> trả user đó.
 * - Email trùng tài khoản mật khẩu -> liên kết (route đã đảm bảo email_verified = true).
 * - Chưa có -> tạo user mới không có mật khẩu.
 */
export async function upsertGoogleUser({ googleSub, email, name, picture }) {
    const users = getUsers();
    const bySub = users.find((u) => u.googleSub === googleSub);
    if (bySub) return bySub;

    const byEmail = users.find((u) => u.email === email);
    if (byEmail) {
        if (byEmail.googleSub) throw new AccountConflictError("Email đã liên kết với tài khoản Google khác");
        // /auth/register không xác minh email -> mật khẩu cũ có thể do người khác đặt trước (chiếm tài khoản).
        // Google vừa chứng minh chủ email, nên huỷ mật khẩu cũ; chủ thật dùng Google để đăng nhập.
        const linked = { ...byEmail, googleSub, passwordHash: null, picture: byEmail.picture || picture || null };
        await saveUsers(users.map((u) => (u.id === linked.id ? linked : u)));
        return linked;
    }

    const user = {
        id: randomUUID(),
        email,
        name: (name || "").trim() || email.split("@")[0],
        role: "user",
        googleSub,
        picture: picture || null,
        passwordHash: null,
        createdAt: new Date().toISOString(),
    };
    await saveUsers([...users, user]);
    return user;
}

/** Bỏ field nội bộ trước khi trả về client. */
export function toPublicUser({ passwordHash, googleSub, ...rest }) {
    return rest;
}

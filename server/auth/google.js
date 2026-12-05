import { OAuth2Client } from "google-auth-library";

/**
 * Tạo hàm xác thực ID token (credential) từ nút "Sign in with Google".
 * BẮT BUỘC truyền audience = Client ID của app, nếu không token cấp cho app khác cũng lọt qua.
 * @param {string} clientId
 * @param {{ verifyIdToken: Function }} [client] cho phép inject khi test
 * @returns {(idToken: string) => Promise<object>} payload: sub, email, email_verified, name, picture
 */
export function createGoogleVerifier(clientId, client = new OAuth2Client(clientId)) {
    if (!clientId) throw new TypeError("Thiếu Google Client ID");
    return async function verifyGoogleIdToken(idToken) {
        const ticket = await client.verifyIdToken({ idToken, audience: clientId });
        return ticket.getPayload();
    };
}

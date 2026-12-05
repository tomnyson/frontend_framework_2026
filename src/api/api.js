import axios from "axios";

const apiService = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000", // Use the environment variable or fallback to localhost
    timeout: 10000, // Set a timeout for requests (in milliseconds)
    headers: {
        "Content-Type": "application/json",
    },
});

// Auth store đăng ký 2 hàm này trong main.js (tránh import vòng api.js <-> store)
let authHandlers = { getToken: () => null, onUnauthorized: () => {} };

export function configureAuth(handlers) {
    authHandlers = { ...authHandlers, ...handlers };
}

// Tự gắn "Authorization: Bearer <token>" khi đã đăng nhập
apiService.interceptors.request.use((config) => {
    const token = authHandlers.getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Token hết hạn / không hợp lệ -> đăng xuất
apiService.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && authHandlers.getToken()) authHandlers.onUnauthorized();
        return Promise.reject(error);
    },
);

/** Lấy thông báo lỗi thân thiện từ response { success, data, error } của server. */
export function getApiErrorMessage(error, fallback = "Có lỗi xảy ra. Thử lại sau.") {
    if (!error.response) return "Không kết nối được server. Kiểm tra server đã chạy chưa.";
    const message = error.response.data?.error;
    return typeof message === "string" && message ? message : fallback;
}

export default apiService;

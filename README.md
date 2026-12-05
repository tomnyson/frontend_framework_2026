# .

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```
# frontend_framework_2026

## Đăng nhập Google và thanh toán SePay

Server: `npm run server` (cổng 3005). Frontend: `npm run dev` (cố định cổng 5180, xem `vite.config.js`).
Thiếu cấu hình nào thì tính năng đó tự tắt, server vẫn chạy.

### Đăng nhập Google
1. Google Cloud Console > APIs & Services > Credentials > Create OAuth client ID > Web application.
2. Authorized JavaScript origins: `http://localhost:5180` và `http://localhost`.
3. Dán Client ID vào `GOOGLE_CLIENT_ID` (server/.env) và `VITE_GOOGLE_CLIENT_ID` (.env), rồi khởi động lại server và Vite.

### Thanh toán SePay (QR chuyển khoản + webhook)
1. Liên kết tài khoản ngân hàng với SePay. Điền `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_NAME` (tên theo https://vietqr.app/banks.json), `SEPAY_ACCOUNT_HOLDER`.
2. SePay > Công ty > Cấu hình chung > Cấu trúc mã thanh toán: tiền tố `DH` (khớp `ORDER_CODE_PREFIX`).
3. Webhook cần URL công khai. Khi chạy local, mở tunnel tới cổng 3005, ví dụ `cloudflared tunnel --url http://localhost:3005`.
   Qua tunnel thì đặt `TRUST_PROXY=1` trong server/.env (nếu không, giới hạn tần suất gộp mọi IP làm một và log `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`).
4. SePay > Webhooks > Thêm webhook: URL `https://<tunnel>/webhooks/sepay`, xác thực "API Key", dán key vào `SEPAY_WEBHOOK_API_KEY` (>= 16 ký tự).
5. Thử bằng chế độ test của SePay (giả lập giao dịch) với nội dung chứa mã đơn, ví dụ `DHABC23XYZ`.
   `SEPAY_BANK_ACCOUNT` phải trùng `accountNumber` trong webhook (kể cả tài khoản giả lập ở chế độ test), nếu không giao dịch
   bị bỏ qua và server log `[sepay] ... khác SEPAY_BANK_ACCOUNT`.

Trạng thái đơn: `pending` > `underpaid` (trả thiếu) > `paid`. Cần kiểm tra tay: `paid_late` (tiền về sau khi hết hạn),
`paid_oversold` (trả đủ nhưng kho đã hết). Chỉ tiền vào đúng `SEPAY_BANK_ACCOUNT` mới được tính.
Đăng nhập Google với email trùng tài khoản đăng ký bằng mật khẩu: tài khoản được liên kết và mật khẩu cũ bị huỷ
(vì đăng ký bằng email không xác minh chủ email). Sau proxy (nginx, PaaS) đặt `TRUST_PROXY` = số proxy.
Giao dịch không khớp mã đơn được lưu trong `payments` với `orderId: null` để đối soát.

### Tài khoản admin
Thêm / sửa / xóa sản phẩm cần role `admin`. Tạo tài khoản mẫu khi server đang tắt: `npm run seed:users`
(admin@example.com / admin123, user@example.com / user123; đổi qua `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD`).

### Test
`npm run test:server`: test server (Google login, đơn hàng, webhook SePay, quyền ghi sản phẩm).

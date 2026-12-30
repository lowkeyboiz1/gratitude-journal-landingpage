# Grati Memo · Năm cảm xúc

Trang dùng Next.js 16, React 19, TypeScript, Tailwind CSS 4 và Bun. Mã giao diện nằm trong `app/LandingPage.tsx`, nội dung và ảnh mẫu được khai báo trong `app/content.ts`.

## Chạy riêng

Từ thư mục `landingpage` chạy các lệnh sau.

```sh
bun install --frozen-lockfile
bun run dev
```

Mở http://localhost:3010. Nút viết và các liên kết pháp lý mặc định dẫn về https://gratimemo.app. Đặt `NEXT_PUBLIC_APP_URL=http://localhost:3000` trong `.env.local` trước khi chạy hoặc build để trỏ sang FE local.

## Tích hợp FE

Chạy FE như thường lệ rồi mở `/landingpage`. Route này dùng cùng component và trỏ về ứng dụng tại `/`. Trang chỉ giữ cảm xúc trong bộ nhớ của lần xem hiện tại. Các ảnh màn hình sử dụng dữ liệu mẫu.

## Kiểm tra và build độc lập

```sh
bun run build
bun run typecheck
bun run lint
bun run start
```
# gratitude-journal-landingpage

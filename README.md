# VietQR Studio

Tạo mã VietQR theo phong cách riêng, tự kiểm tra quét ngay trên trình duyệt: <https://vietqr-studio.vercel.app>

![9 kiểu mã, ảnh do app tự vẽ; quét ra địa chỉ trang web](assets/styles.png)

- 9 kiểu: tim, chuyển màu, lá, ảnh chấm, vẽ tay, logo giữa, sao, khung tròn, hoa.
- Đổi màu từng phần, nền trong suốt, logo riêng, in tên và số tài khoản dưới mã.
- Ghép mã lên ảnh: kéo, phóng to, xoay bằng chuột, cảm ứng hoặc bàn phím.
- Mỗi thay đổi được quét lại qua 6 điều kiện (gốc, thu nhỏ, mờ, xoay, nén, thiếu sáng) và so khớp nội dung.
- Lưu ảnh PNG hoặc SVG. Trên điện thoại, nút **Lưu ảnh** mở bảng chia sẻ để lưu vào thư viện ảnh.
- Đọc ảnh có sẵn để biết mã chuyển tiền cho tài khoản nào.

Số tài khoản và ảnh chỉ được xử lý trên máy người dùng. Dấu tick xanh nghĩa là máy đọc được đúng nội dung, không đảm bảo mọi app ngân hàng; hãy quét thử trước khi gửi.

## Chạy trên máy

Cần Node.js 22 trở lên và pnpm.

```bash
pnpm install
pnpm dev
pnpm lint && pnpm typecheck && pnpm test
```

## API danh sách ngân hàng

`GET /api/banks` trả về các ngân hàng hỗ trợ chuyển khoản VietQR, cho phép gọi từ mọi tên miền:

```json
{
  "source": "cache",
  "updatedAt": "2027-01-01T13:00:00.000Z",
  "total": 50,
  "banks": [{ "code": "VCB", "bin": "970436", "shortName": "Vietcombank", "name": "..." }]
}
```

- `data/banks.json` là bản chụp một lần từ `api.vietqr.io`, dùng khi cache trống (`source: "snapshot"`).
- Vercel Cron gọi `/api/cron/refresh-banks` lúc 03:00 thứ Hai hằng tuần (giờ Việt Nam) để làm mới cache. Dữ liệu lỗi bị bỏ qua, danh sách cũ được giữ nguyên.
- Cron cần biến môi trường `CRON_SECRET`.

## Nguồn tham khảo

- Ý tưởng 9 kiểu mã: [@iam.tay.le trên Threads](https://www.threads.com/@iam.tay.le). Phần vẽ mã trong repo này được viết lại từ đầu.
- Danh sách ngân hàng: [VietQR.io](https://vietqr.io).

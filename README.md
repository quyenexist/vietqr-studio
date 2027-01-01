# VietQR Studio

Tạo mã VietQR theo phong cách riêng, tự kiểm tra quét ngay trên trình duyệt: <https://vietqr-studio.vercel.app>

![24 kiểu mã, ảnh do app tự vẽ; quét ra địa chỉ trang web](assets/styles.png)

- 24 kiểu thuộc ba nhóm: hình khối, dễ thương, nghệ thuật (có kiểu lồng ảnh của bạn vào mã).
- Giao diện tiếng Việt và tiếng Anh.
- Trình chỉnh kiểu Paint: bấm vào mã để chọn cả lớp hoặc một phần, khoanh vùng, tô bằng cọ, tẩy, phóng to, hoàn tác.
- Tự đổi màu theo nền: mỗi phần của mã lấy màu đậm, tương phản với ảnh ngay phía sau.
- Nền trong suốt, logo giữa mã cho mọi kiểu trừ ảnh chấm, in tên và số tài khoản dưới mã.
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
  "banks": [{ "code": "VCB", "bin": "970436", "shortName": "Vietcombank", "name": "...", "logo": "https://cdn.vietqr.io/..." }]
}
```

- `data/banks.json` và `public/banks/` là danh sách và logo chụp một lần từ `api.vietqr.io`, dùng khi cache trống (`source: "snapshot"`).
- Vercel Cron gọi `/api/cron/refresh-banks` lúc 03:00 thứ Hai hằng tuần (giờ Việt Nam) để làm mới cache. Dữ liệu lỗi bị bỏ qua, danh sách cũ được giữ nguyên.
- Cron cần biến môi trường `CRON_SECRET`.
- `pnpm update:banks` chụp lại danh sách và logo trong repo khi cần.

## Nguồn tham khảo

- Ý tưởng các kiểu mã ban đầu: [@iam.tay.le trên Threads](https://www.threads.com/@iam.tay.le). Phần vẽ mã trong repo này được viết lại từ đầu.
- Danh sách và logo ngân hàng: [VietQR.io](https://vietqr.io).

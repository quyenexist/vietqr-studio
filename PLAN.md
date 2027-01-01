# Plan: web tạo VietQR phong cách dot matrix

**Kết luận: khả thi, chạy hoàn toàn trên trình duyệt, không cần backend.** Số tài khoản và ảnh upload không rời máy người dùng.

## Bằng chứng đã thử
- Dựng payload VietQR mẫu (121 ký tự, có số tiền và nội dung), vẽ 11 biến thể, quét bằng `zxing-wasm` và `jsQR` qua 6 điều kiện: gốc, thu nhỏ, mờ, xoay, JPEG nén, thiếu sáng.
- `zxing-wasm` đọc đủ 6/6 với tim, sao, chấm tròn, khung tròn, logo 22% và 35%. Chấm quá nhỏ trượt khi xoay; ảnh lồng trong QR (halftone) trượt khi mờ; logo 50% trượt hết.
- 9 mẫu bạn gửi: `zxing-wasm` đọc được 9/9, `jsQR` 8/9.
- `jsQR` trượt cả 11 biến thể ở ảnh gốc 900px, nên chỉ dùng làm tín hiệu phụ.
- Chưa thử: app ngân hàng thật, style doodle và các style nối nét tự vẽ.

## Rủi ro chính
- Logo/ảnh che mất một phần ô, nên QR cần thêm ô dự phòng; càng nhiều ô thì mỗi ô càng nhỏ, khó quét hơn khi in bé.
  - Chỉ ngân hàng + STK (khoảng 91 ký tự): 41 ô mỗi cạnh khi không có logo (mức M), 53 ô ở mức dự phòng cao nhất (H).
  - Thêm số tiền + nội dung (121 ký tự): 45 ô và 61 ô.
  - App tự chọn: không logo dùng M, có logo/ảnh dùng Q hoặc H.
- Nền trong suốt: quét được hay không tùy nền đặt bên dưới. Chấm đậm đặt lên nền tối sẽ không đọc được.
- Tick xanh nghĩa là "máy đọc được, đúng nội dung", không đảm bảo mọi app ngân hàng. Cần quét tay vài app trước khi phát hành.
- App không xác minh tên chủ tài khoản; người dùng phải tự kiểm tra tên hiện ra khi quét.

## Công nghệ
- Project mới `personal/vietqr-studio`: Next.js + TypeScript + Tailwind 4, xuất tĩnh. Cùng stack với blog nên dùng lại được theme.
- `uqr` tạo ma trận QR, `zxing-wasm` quét trong Web Worker. Tự viết renderer SVG và payload (TLV + CRC16).
- Danh sách ngân hàng: chụp từ `api.vietqr.io` (gọi được) thành JSON trong repo, chỉ giữ ngân hàng hỗ trợ chuyển khoản.

## Giao diện
- Màu blog: giấy `#f8f9e7`, lưới `#eaf1e7`, mực `#2c3e50`, xanh `#0004a6`, lề hồng `#dca0a0`, cam highlight `#fb923c`. Lưới 28px đổi từ kẻ ô sang chấm.
- Tiêu đề, icon, loading và dấu tick vẽ bằng dot matrix; quét đạt thì bắn pháo hoa chấm. Tôn trọng `prefers-reduced-motion`.
- **Responsive**, thiết kế từ mobile trước:
  - Điện thoại (từ 360px): một cột. Mã QR và trạng thái quét ghim phía trên; phần chỉnh bên dưới chia tab Thông tin, Kiểu, Màu, Ảnh. Nút tải ghim ở đáy.
  - Máy tính bảng (từ 768px): hai cột, form bên trái, mã QR bên phải.
  - Máy tính (từ 1024px): hai cột rộng hơn, hiện đủ các phần chỉnh, không cần tab.
  - Ghép ảnh trên điện thoại: một ngón để kéo, hai ngón để phóng to và xoay; có thanh trượt thay thế.
  - Nút bấm tối thiểu 44px, ô nhập chữ 16px để iPhone không tự phóng to, không cuộn ngang.
  - Kích thước file tải về không phụ thuộc màn hình.

## Tính năng
- **Form:** ngân hàng, số tài khoản, số tiền và nội dung (không bắt buộc, nội dung tự bỏ dấu).
- **9 style:** tim, gradient nối nét, lá, ảnh halftone, doodle, logo giữa, sao, khung tròn, hoa.
- **Màu từng phần:** nền, chấm (đơn sắc/gradient), viền mắt, lõi mắt, mắt phụ, khung trang trí. Có bảng màu sẵn, nút đặt lại và cảnh báo tương phản thấp.
- **Hiển thị tên (tùy chọn, mặc định tắt):** người dùng tự nhập tên chủ tài khoản, in dưới mã QR; bật/tắt riêng tên, STK, ngân hàng, số tiền. Chỉ là chữ trên ảnh, không nằm trong dữ liệu QR.
- **Nền trong suốt:** chọn ở phần màu nền, xem trước trên nền ca-rô; xuất PNG/SVG có alpha. Có tùy chọn lót nền mờ sau mã khi ghép lên ảnh.
- **Ghép ảnh:** upload ảnh, kéo thả, đổi cỡ, xoay mã QR; chỉnh được bằng bàn phím và cảm ứng. Xuất PNG; riêng mã QR có thêm SVG.
- **Kiểm tra quét:** tự chạy lại mỗi khi đổi logo, màu, style, vị trí hoặc nội dung; trong lúc chờ thì tắt tick cũ. Chạy trên đúng ảnh sẽ xuất, so khớp nguyên payload, qua 6 điều kiện trên. Xanh: đạt hết. Vàng: chỉ đạt một phần. Đỏ: không đọc được hoặc sai nội dung. Vàng/đỏ kèm gợi ý sửa. QR nền trong suốt tải riêng được thử trên nền trắng và ghi rõ "quét được trên nền sáng"; khi đã ghép ảnh thì thử trên chính ảnh đó.
- **Mã lỗi khi không quét được:** câu chính nói chuyện gì xảy ra và cần làm gì, không dùng từ kỹ thuật; mã lỗi in nhỏ bên dưới để báo hỗ trợ.
  - Chắc chắn, lấy từ kết quả quét: `QR_NOT_FOUND` (không thấy mã), `QR_DAMAGED` (thấy mã nhưng hỏng quá mức khôi phục), `QR_MISMATCH` (đọc được nhưng khác nội dung gốc), `NOT_VIETQR`, `CRC_INVALID`.
  - Suy đoán nguyên nhân, ghi "có thể do": `LOGO_TOO_BIG`, `LOW_CONTRAST`, `DOT_TOO_SMALL`, `QR_CROPPED`, `BUSY_BACKGROUND`. App bỏ từng yếu tố (logo, màu, ảnh nền) rồi quét lại; bỏ cái nào mà đọc được thì báo cái đó.
  - Câu hiển thị:
    - `QR_NOT_FOUND`: "Không tìm thấy mã QR trong ảnh. Hãy chọn ảnh rõ hơn, thấy đủ cả mã."
    - `QR_DAMAGED`: "Mã QR này chưa quét được. Đừng gửi cho người khác, hãy chỉnh lại trước."
    - `QR_MISMATCH`: "Thông tin trong mã không khớp với thông tin bạn nhập. Đừng dùng mã này, hãy tạo lại."
    - `NOT_VIETQR`: "Đây không phải mã QR chuyển khoản ngân hàng."
    - `CRC_INVALID`: "Mã chuyển khoản này bị lỗi. Đừng chuyển tiền, hãy xin người nhận mã mới."
    - `LOGO_TOO_BIG`: "Có thể logo đang che mất mã. Hãy thu nhỏ logo."
    - `LOW_CONTRAST`: "Có thể màu mã quá giống màu nền. Hãy chọn màu mã đậm hơn hoặc nền sáng hơn."
    - `DOT_TOO_SMALL`: "Có thể các chấm quá nhỏ. Hãy tăng cỡ chấm."
    - `QR_CROPPED`: "Có thể mã bị cắt mất một phần. Hãy kéo mã vào trọn trong ảnh."
    - `BUSY_BACKGROUND`: "Có thể ảnh nền quá rối. Hãy bật nền lót sau mã hoặc đổi ảnh."
- **Kiểm tra ảnh có sẵn:** upload ảnh bất kỳ, báo có VietQR hợp lệ không và hiện ngân hàng, số tài khoản, số tiền.

## Thứ tự làm
1. Payload, danh sách ngân hàng, unit test (CRC, TLV, tiếng Việt).
2. Renderer, tùy chỉnh màu, 8 style đầu; test quét tự động từng style.
3. Bộ kiểm tra quét và tick xanh.
4. Ghép ảnh kéo thả và xuất file.
5. Hoàn thiện giao diện dot matrix; chụp màn hình kiểm chứng ở 360, 390, 768, 1024, 1440px. Bố cục responsive làm từ bước 2, không để dồn đến đây.
6. Doodle làm cuối vì khó nhất: nét vẽ phải né tâm các ô. Không đạt quét thì báo bạn, không tự bỏ.
7. Bạn quét thử bằng app ngân hàng thật.

## Đã chốt
- Tên project: `vietqr-studio`.
- Mã vàng cho tải kèm cảnh báo; mã đỏ chặn tải.

## Trạng thái bàn giao
- Plan đã được duyệt. Chưa viết code app; bắt đầu từ bước 1.
- `docs/style-reference.png`: 9 style mẫu người dùng gửi.
- `docs/spike/`: script thử nghiệm, chỉ để tham khảo. Cần cài `uqr zxing-wasm jsqr @resvg/resvg-js`; mượn `sharp` từ `../blog`; đường dẫn ảnh mẫu trong script là file tạm, đổi sang `docs/style-reference.png`. `err.mjs` cần PNG do `spike.mjs` tạo ra.
- Theme gốc: `../blog/styles/globals.css`.

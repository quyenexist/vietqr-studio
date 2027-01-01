import type { ErrorCode } from "./scan-types";

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  QR_NOT_FOUND: "Không tìm thấy mã QR trong ảnh. Hãy chọn ảnh rõ hơn, thấy đủ cả mã.",
  QR_DAMAGED: "Mã QR này chưa quét được. Đừng gửi cho người khác, hãy chỉnh lại trước.",
  QR_MISMATCH: "Thông tin trong mã không khớp với thông tin bạn nhập. Đừng dùng mã này, hãy tạo lại.",
  NOT_VIETQR: "Đây không phải mã QR chuyển khoản ngân hàng.",
  CRC_INVALID: "Mã chuyển khoản này bị lỗi. Đừng chuyển tiền, hãy xin người nhận mã mới.",
  LOGO_TOO_BIG: "Có thể logo đang che mất mã. Hãy thu nhỏ logo.",
  LOW_CONTRAST: "Có thể màu mã quá giống màu nền. Hãy chọn màu mã đậm hơn hoặc nền sáng hơn.",
  DOT_TOO_SMALL: "Có thể các chấm quá nhỏ. Hãy tăng cỡ chấm.",
  QR_CROPPED: "Có thể mã bị cắt mất một phần. Hãy kéo mã vào trọn trong ảnh.",
  BUSY_BACKGROUND: "Có thể ảnh nền quá rối. Hãy bật nền lót sau mã hoặc đổi ảnh.",
};

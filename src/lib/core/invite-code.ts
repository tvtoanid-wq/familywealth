/** Mã mời 6 ký tự — bảng chữ bỏ ký tự dễ nhầm 0/O, 1/I/L (khớp hàm create_invite trong DB). */
export const INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const INVITE_LENGTH = 6;

/** Chuẩn hóa chuỗi người dùng gõ: viết hoa, bỏ khoảng trắng/gạch nối. */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[\s\-_.]/g, "");
}

export function isValidInviteCode(input: string): boolean {
  const code = normalizeInviteCode(input);
  return code.length === INVITE_LENGTH && [...code].every((ch) => INVITE_ALPHABET.includes(ch));
}

/** Kết quả RPC join_family → câu thông báo tiếng Việt. */
export function joinResultMessage(result: string): string {
  switch (result) {
    case "OK":
      return "Đã tham gia gia đình.";
    case "INVALID":
      return "Mã mời không đúng, đã hết hạn hoặc đã bị thu hồi.";
    case "LOCKED":
      return "Nhập sai quá 5 lần. Vui lòng thử lại sau 15 phút.";
    case "ALREADY_IN_FAMILY":
      return "Bạn đang ở trong một gia đình khác.";
    case "NOT_AUTHENTICATED":
      return "Phiên đăng nhập đã hết, vui lòng đăng nhập lại.";
    default:
      return "Có lỗi xảy ra, vui lòng thử lại.";
  }
}

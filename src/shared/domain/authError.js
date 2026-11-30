/**
 * Chuẩn hóa thông báo lỗi từ Supabase Auth sang tiếng Việt thân thiện cho khách.
 * Giữ nguyên thông báo gốc đối với các mã khác chưa cần viết lại nếu caller dựa vào text chi tiết.
 */
const BANNED_USER_MSG = 'Số điện thoại này hiện đang tạm khóa trên hệ thống. Vui lòng dùng số điện thoại khác hoặc liên hệ hỗ trợ Mova Fresh.';

export function localizeAuthError(err, fallback = 'Không thể xác thực tài khoản lúc này.') {
  const code = String((err && typeof err === 'object' ? err.code : '') || '').toLowerCase();
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : String((err && err.message) || '');
  const trimmed = raw.trim();
  const combined = `${code} ${trimmed}`.toLowerCase();

  if (code === 'user_banned' || /\buser\s+is\s+banned\b|user_banned/i.test(combined)) {
    return BANNED_USER_MSG;
  }
  if (/over_sms_send_rate_limit|over_request_rate_limit|too many requests|rate limit/i.test(combined)) {
    return 'Bạn vừa yêu cầu mã quá nhanh. Vui lòng đợi ít phút rồi thử lại.';
  }
  if (/invalid phone|unable to validate phone|phone.*invalid/i.test(combined)) {
    return 'Số điện thoại không hợp lệ. Vui lòng kiểm tra lại.';
  }
  return trimmed || fallback;
}

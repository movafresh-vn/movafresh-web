import { t } from '../i18n';

/**
 * Chuẩn hóa thông báo lỗi từ Supabase Auth theo ngôn ngữ hiện tại.
 * Giữ nguyên thông báo gốc đối với các mã khác chưa cần viết lại nếu caller dựa vào text chi tiết.
 */
export function localizeAuthError(err, fallback) {
  const fb = fallback || t('errors.auth.fallback');
  const code = String((err && typeof err === 'object' ? err.code : '') || '').toLowerCase();
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : String((err && err.message) || '');
  const trimmed = raw.trim();
  const combined = `${code} ${trimmed}`.toLowerCase();

  if (code === 'user_banned' || /\buser\s+is\s+banned\b|user_banned/i.test(combined)) {
    return t('errors.auth.banned');
  }
  if (/over_sms_send_rate_limit|over_request_rate_limit|too many requests|rate limit/i.test(combined)) {
    return t('errors.auth.rateLimit');
  }
  if (/invalid phone|unable to validate phone|phone.*invalid/i.test(combined)) {
    return t('errors.auth.invalidPhone');
  }
  return trimmed || fb;
}

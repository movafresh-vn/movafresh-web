import { locale, t } from '../i18n';

// Lỗi nghiệp vụ ở phễu thanh toán → thông báo thân thiện theo ngôn ngữ và cách phục hồi.
// Mã lấy từ docs/api-contract.json của backend.

/** Khóa lưu trạng thái phễu /plans (cùng khóa với usePlanFlowStore). */
export const PLAN_FLOW_KEY = 'mova_plans_flow_v2';

export const PAYMENT_TOKEN_REQUIRED = 'PAYMENT_TOKEN_REQUIRED';

const KNOWN_CODES = new Set([
  'PAYMENT_TOKEN_REQUIRED',
  'PHONE_NOT_VERIFIED',
  'MENU_LOCKED',
  'TOPUP_AMOUNT_NOT_ALLOWED'
]);

const EXTRA_CONTRACT_CODES = new Set([
  'CYCLE_FULL',
  'BATCH_LOCKED',
  'OUT_OF_ZONE',
  'DISH_NOT_ELIGIBLE'
]);

/** Thông báo cho một mã lỗi; mã lạ thì dùng `fallback` (thông báo máy chủ trả). */
export function checkoutErrorMessage(code, fallback = '') {
  if (code && KNOWN_CODES.has(code)) {
    return t(`errors.checkout.${code}`);
  }
  if (code && EXTRA_CONTRACT_CODES.has(code) && (locale.value === 'en' || !fallback)) {
    return t(`errors.checkout.${code}`);
  }
  return fallback || t('errors.checkout.fallback');
}

/**
 * Phục hồi khi máy chủ báo PAYMENT_TOKEN_REQUIRED (chọn "Thẻ / Đối tác" mà chưa liên kết token): đưa lựa chọn về Fresh Credit để
 * danh sách phương thức vẫn hiện và tính được giá. Sửa trực tiếp object `checkout` (state của store) và trả về nó.
 */
export function recoverFromTokenRequired(checkout) {
  checkout.method = 'fresh_credit';
  checkout.packId = 'exact';
  return checkout;
}

/**
 * Xóa lựa chọn phương thức đã lưu trong bộ nhớ phễu (mova_plans_flow_v2) để tải lại trang không kẹt ở "Thẻ / Đối tác".
 * `storage` được truyền từ store (nơi được phép truy cập kho cục bộ); lỗi chế độ riêng tư bị bỏ qua. Trả true nếu có sửa.
 */
export function clearPersistedPaymentChoice(storage = null) {
  if (!storage) return false;
  try {
    const raw = storage.getItem(PLAN_FLOW_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || !saved.checkout) return false;
    saved.checkout.method = 'fresh_credit';
    saved.checkout.packId = 'exact';
    storage.setItem(PLAN_FLOW_KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

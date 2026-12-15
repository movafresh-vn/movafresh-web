// Nhãn tiếng Việt cho mã lý do / trạng thái trừ tiền và trạng thái đơn.
// Nguyên tắc: mã kỹ thuật (snake_case, UPPER_SNAKE, UUID) KHÔNG bao giờ hiện
// nguyên văn cho vận hành hay khách — mã lạ thì hiện câu chung dễ hiểu.

export const CHARGE_REASON_LABEL = {
  not_yet_charged: 'Chưa tới mốc trừ tiền',
  awaiting_charge: 'Chưa tới mốc trừ tiền',
  charge_scheduled: 'Chưa tới mốc trừ tiền',
  scheduled: 'Chưa tới mốc trừ tiền',
  insufficient_credit: 'Số dư Fresh Credit chưa đủ',
  insufficient_balance: 'Số dư Fresh Credit chưa đủ',
  insufficient_funds: 'Số dư Fresh Credit chưa đủ',
  insufficient: 'Số dư Fresh Credit chưa đủ',
  not_enough_credit: 'Số dư Fresh Credit chưa đủ',
  bank_transfer_pending: 'Đang chờ chuyển khoản về',
  awaiting_bank_transfer: 'Đang chờ chuyển khoản về',
  awaiting_payment: 'Đang chờ thanh toán về',
  payment_pending: 'Đang chờ thanh toán về',
  pending_payment: 'Đang chờ thanh toán về',
  bank_transfer_failed: 'Chuyển khoản chưa thành công',
  transfer_failed: 'Chuyển khoản chưa thành công',
  charge_failed: 'Chưa trừ được tiền',
  payment_failed: 'Chưa trừ được tiền',
  debit_failed: 'Chưa trừ được tiền',
  failed: 'Chưa trừ được tiền',
  no_active_token: 'Chưa có thẻ hoặc phương thức thanh toán đang hoạt động',
  no_token: 'Chưa có thẻ hoặc phương thức thanh toán đang hoạt động',
  card_declined: 'Thẻ bị ngân hàng từ chối',
  payment_declined: 'Thẻ bị ngân hàng từ chối',
  declined: 'Thẻ bị ngân hàng từ chối',
  card_expired: 'Thẻ đã hết hạn',
  token_expired: 'Thẻ đã hết hạn',
  amount_mismatch: 'Số tiền chuyển chưa khớp với số cần trả',
  wrong_amount: 'Số tiền chuyển chưa khớp với số cần trả',
  batch_locked_unpaid: 'Lô đã chốt mà đơn chưa trả tiền',
  locked_unpaid: 'Lô đã chốt mà đơn chưa trả tiền',
  unpaid: 'Đơn chưa trả tiền',
  already_charged: 'Đơn đã được trừ tiền rồi',
  already_paid: 'Đơn đã được trừ tiền rồi',
  charged: 'Đã chốt trừ tiền',
  paid: 'Đã chốt trừ tiền',
  captured: 'Đã chốt trừ tiền',
  week_hold_capture: 'Đã chốt trừ tiền',
  released: 'Đã giải tỏa tiền giữ',
  hold_released: 'Đã giải tỏa tiền giữ',
  week_hold_release: 'Đã giải tỏa tiền giữ',
  batch_prepping: 'Lô đã bắt đầu sơ chế, không nhận thêm đơn được nữa',
  prepping: 'Lô đã bắt đầu sơ chế, không nhận thêm đơn được nữa',
  batch_closed: 'Lô đã kết thúc, không nhận thêm đơn vào lô này được nữa',
  batch_delivered: 'Lô đã giao hết, không nhận thêm đơn vào lô này được nữa',
  batch_finished: 'Lô đã kết thúc, không nhận thêm đơn vào lô này được nữa',
  week_not_found: 'Không tìm thấy đơn này trong lô',
  order_not_found: 'Không tìm thấy đơn này trong lô',
  forbidden: 'Tài khoản này không có quyền thao tác này',
  held: 'Đơn đang được giữ lại',
  on_hold: 'Đơn đang được giữ lại'
};

const CODE_LIKE = /^[A-Za-z][A-Za-z0-9]*(_[A-Za-z0-9]+)+$/;
const UUID_LIKE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isCodeLike = (v) => typeof v === 'string' && (CODE_LIKE.test(v.trim()) || /^[A-Z][A-Z0-9]{2,}$/.test(v.trim()));
export const isUuidLike = (v) => typeof v === 'string' && UUID_LIKE.test(v.trim());

/** Mã lý do đầu tiên nhận diện được trong chuỗi ghép kiểu "bank_transfer_pending (charge_failed)". */
export function reasonCodeOf(value) {
  if (!value) return null;
  if (typeof value === 'object') {
    return reasonCodeOf(value.reason || value.code || value.charge_reason || value.held_reason || value.error_code || null);
  }
  const tokens = String(value).toLowerCase().split(/[^a-z0-9_]+/).filter(Boolean);
  return tokens.find((tk) => CHARGE_REASON_LABEL[tk]) || null;
}

/**
 * Lý do trừ tiền -> tiếng Việt. Chuỗi đã là câu tiếng Việt (có khoảng trắng,
 * không phải mã) thì giữ nguyên sau khi làm sạch mã lồng bên trong.
 */
export function chargeReasonLabel(reason, fallback = 'Chưa rõ lý do — kiểm tra lại với điều phối') {
  if (reason == null || reason === '') return fallback;
  if (typeof reason === 'object') return chargeReasonLabel(reasonCodeOf(reason) || reason.message, fallback);
  const raw = String(reason).trim();
  const code = reasonCodeOf(raw);
  if (code && (isCodeLike(raw) || /^[\w\s()/-]+$/.test(raw))) return CHARGE_REASON_LABEL[code];
  if (isCodeLike(raw) || isUuidLike(raw)) return fallback;
  return sanitizeTechText(raw) || fallback;
}

/** Thay mọi mã kỹ thuật / UUID lồng trong câu của máy chủ bằng nhãn tiếng Việt. */
export function sanitizeTechText(text) {
  if (text == null) return '';
  let out = String(text);
  out = out.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, 'một tài khoản vận hành');
  out = out.replace(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g, (m) => CHARGE_REASON_LABEL[m] || 'một lý do kỹ thuật');
  out = out.replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g, (m) => CHARGE_REASON_LABEL[m.toLowerCase()] || 'một mã kỹ thuật');
  out = out.replace(/\s*\((?:một lý do kỹ thuật|một mã kỹ thuật)\)/g, '');
  out = out.replace(/\s{2,}/g, ' ').trim();
  return out;
}

export const WEEK_STATUS_LABEL = {
  editable: 'Còn đổi món được',
  scheduled: 'Chưa tới mốc trừ tiền',
  awaiting_charge: 'Chưa tới mốc trừ tiền',
  not_yet_charged: 'Chưa tới mốc trừ tiền',
  charged: 'Đã chốt trừ tiền',
  paid: 'Đã chốt trừ tiền',
  captured: 'Đã chốt trừ tiền',
  released: 'Đã giải tỏa tiền giữ',
  charge_failed: 'Chưa trừ được tiền',
  held: 'Đang giữ lại, chưa vào lô',
  locked: 'Đã chốt sổ',
  in_production: 'Đang sơ chế',
  prepping: 'Đang sơ chế',
  shipping: 'Đang giao',
  delivering: 'Đang giao',
  delivered: 'Đã giao',
  completed: 'Đã giao',
  failed: 'Không giao được',
  postponed: 'Đã tạm hoãn theo yêu cầu của khách',
  cancelled: 'Đã hủy',
  draft: 'Chưa chốt sổ',
  in_transit: 'Đang trên xe lạnh',
  cross_dock: 'Đã về kho phụ'
};

/** Trạng thái tuần/đơn -> tiếng Việt; mã lạ -> câu chung, không hiện mã thô. */
export function weekStatusLabel(status, fallback = 'Đang xử lý') {
  if (!status) return fallback;
  const key = String(status).trim().toLowerCase();
  return WEEK_STATUS_LABEL[key] || CHARGE_REASON_LABEL[key] || fallback;
}

/** Đơn chưa tới mốc trừ tiền (chưa phải "tạm hoãn"). */
export function isAwaitingCharge(week) {
  if (!week) return false;
  const reason = reasonCodeOf(week.chargeReason || week.charge_reason || week.held_reason || week.reason);
  if (['not_yet_charged', 'awaiting_charge', 'charge_scheduled', 'scheduled'].includes(reason)) return true;
  const status = String(week.status || '').toLowerCase();
  return ['scheduled', 'awaiting_charge', 'not_yet_charged'].includes(status) && !reason;
}

const CHARGED_STATUSES = ['charged', 'paid', 'locked', 'in_production', 'prepping', 'shipping', 'delivering', 'delivered', 'completed'];
const CHARGED_ORDER_STATES = ['LOCKED', 'PREPPING', 'IN_TRANSIT', 'CROSS_DOCK', 'DELIVERING', 'COMPLETED'];

/**
 * Hiển thị tiền của một tuần, không mâu thuẫn:
 * - Đã trừ thật (có charged_at, hoặc trạng thái đã trừ/đã khóa/đã giao) thì
 *   hiện "Đã trừ tiền lúc <charged_at>"; mốc trừ dự kiến ở tương lai không
 *   bao giờ thành dòng "Tạm giữ" nữa, và thiếu charged_at thì không bịa giờ.
 * - Chỉ "tạm giữ" khi máy chủ báo held/paid-dự-kiến mà tuần chưa vào trạng
 *   thái đã trừ và mốc trừ còn ở tương lai.
 * Trả { kind, atIso, reasonLabel } để giao diện gắn nhãn i18n.
 */
export function chargeDisplay(week, now = new Date()) {
  const w = week || {};
  const c = w.charge || {};
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  const chargedAt = w.charged_at || w.chargedAt || c.charged_at || c.chargedAt || null;
  const status = String(w.status || '').toLowerCase();
  const orderState = String(w.order_state || w.orderState || '').toUpperCase();
  const state = String(c.state || '').toLowerCase();
  const atIso = c.at || w.charge_at || null;
  const atMs = atIso ? Date.parse(atIso) : NaN;
  const atPast = Number.isFinite(atMs) && Number.isFinite(nowMs) && atMs <= nowMs;

  if (chargedAt || CHARGED_STATUSES.includes(status) || CHARGED_ORDER_STATES.includes(orderState)
    || ['captured', 'charged', 'completed'].includes(state)) {
    return { kind: 'charged', atIso: chargedAt || (atPast ? atIso : null), reasonLabel: null };
  }
  if (state === 'prepaid') return { kind: 'prepaid', atIso: chargedAt || atIso, reasonLabel: null };
  if (state === 'failed' || status === 'charge_failed') {
    return { kind: 'failed', atIso: null, reasonLabel: chargeReasonLabel(c.reason || w.held_reason || w.charge_reason) };
  }
  if ((state === 'held' || state === 'paid') && Number.isFinite(atMs) && atMs > nowMs) {
    return { kind: 'held', atIso, reasonLabel: null };
  }
  if (state === 'paid' || state === 'held') return { kind: 'charged', atIso: atPast ? atIso : null, reasonLabel: null };
  if (state === 'scheduled' || atIso) return { kind: 'scheduled', atIso, reasonLabel: null };
  return null;
}

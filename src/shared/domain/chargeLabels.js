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

// ---- Nhãn chốt tiền / chốt sổ / phí giao: một thuật ngữ, một nghĩa ----
// "Chốt trừ tiền" = tiền đã trừ thật (capture). "Chốt sổ" = khóa lô giao để
// sản xuất. "Chốt lô" là cách nói tắt gây nhầm hai mốc trên nên luôn đổi
// thành "chốt sổ (khóa lô giao)". Nhãn máy chủ trả nguyên văn vẫn qua đây.
export function normalizePaymentLockLabel(label, fallback = '') {
  const raw = String(label ?? '').trim();
  if (!raw) return fallback;
  const low = raw.toLowerCase();
  if (/chưa.*(trừ|thanh toán)|chờ.*(trừ|thanh toán)|awaiting|pending/.test(low)) return 'Chưa chốt trừ tiền — đang chờ trừ/thanh toán';
  if (/đã.*(chốt trừ|trừ tiền|thanh toán)|charged|paid|captured/.test(low) && !/chưa/.test(low)) {
    return /chốt sổ|khóa lô|khoá lô|chốt lô/.test(low)
      ? 'Đã chốt trừ tiền · đã chốt sổ (khóa lô giao)'
      : 'Đã chốt trừ tiền (tiền đã trừ thật; chốt sổ sản xuất là mốc riêng)';
  }
  if (/chốt lô|khóa lô|khoá lô|chốt sổ|locked/.test(low)) return 'Đã chốt sổ (khóa lô giao để sản xuất)';
  return sanitizeTechText(raw) || fallback;
}

/** Nhãn trạng thái tuần/đơn máy chủ trả: chuẩn hoá thuật ngữ chốt, giữ câu lạ đã làm sạch. */
export function normalizeStatusLabel(label, status = '') {
  const byStatus = weekStatusLabel(status, '');
  const raw = String(label ?? '').trim();
  if (!raw) return byStatus || 'Đang xử lý';
  if (/chốt lô|khóa lô|khoá lô/i.test(raw)) return 'Đã chốt sổ (khóa lô giao)';
  if (/^đã chốt tiền$/i.test(raw) || /^chốt tiền$/i.test(raw)) return 'Đã chốt trừ tiền';
  return sanitizeTechText(raw) || byStatus || 'Đang xử lý';
}

// Vùng phí giao theo khoảng cách từ điểm lấy hàng: 1 ≤3km, 2 3–7km,
// 3 7–12km, 4 >12km. Backend có thể trả số vùng, chuỗi "3-7km" hoặc
// khoảng cách km; thiếu cả ba thì nói rõ chưa rõ vùng, không đoán.
export const DELIVERY_FEE_ZONES = [
  { zone: 1, range: '≤3 km', fee_vnd: 15000 },
  { zone: 2, range: '3–7 km', fee_vnd: 25000 },
  { zone: 3, range: '7–12 km', fee_vnd: 35000 },
  { zone: 4, range: '>12 km', fee_vnd: 50000 }
];

export function deliveryFeeZoneInfo(zone, distanceKm = null) {
  const km = distanceKm == null || distanceKm === '' ? null : Number(distanceKm);
  if (Number.isFinite(km) && km >= 0) {
    const hit = km <= 3 ? DELIVERY_FEE_ZONES[0] : km <= 7 ? DELIVERY_FEE_ZONES[1] : km <= 12 ? DELIVERY_FEE_ZONES[2] : DELIVERY_FEE_ZONES[3];
    return { ...hit, distance_km: km, source: 'distance' };
  }
  if (zone == null || zone === '') return null;
  const s = String(zone).trim();
  const byNumber = DELIVERY_FEE_ZONES.find((z) => String(z.zone) === s.replace(/^vùng\s*/i, ''));
  if (byNumber) return { ...byNumber, distance_km: null, source: 'zone' };
  const range = s.replace(/\s+/g, '').replace('-', '–');
  const byRange = DELIVERY_FEE_ZONES.find((z) => z.range.replace(/\s+/g, '') === range || z.range.replace(/\s+/g, '').replace('km', '') === range.replace('km', ''));
  if (byRange) return { ...byRange, distance_km: null, source: 'zone' };
  return { zone: null, range: s, fee_vnd: null, distance_km: null, source: 'raw' };
}

/** "vùng 3 (7–12 km từ điểm lấy hàng)" / "chưa rõ vùng phí (máy chủ chưa trả vùng/khoảng cách)". */
export function deliveryFeeZoneText(zone, distanceKm = null) {
  const info = deliveryFeeZoneInfo(zone, distanceKm);
  if (!info) return 'chưa rõ vùng phí — máy chủ chưa trả vùng/khoảng cách';
  const dist = info.distance_km != null ? `, khoảng cách ${String(info.distance_km).replace('.', ',')} km` : '';
  return info.zone
    ? `vùng ${info.zone} (${info.range} từ điểm lấy hàng${dist})`
    : `vùng ${info.range} từ điểm lấy hàng${dist}`;
}

/**
 * Giải thích nút mua gói bổ sung: số trên nút là giá GÓI trả trước cố định,
 * không phải số tiền còn thiếu của tuần. Trả các số để giao diện nói rõ
 * thiếu bao nhiêu, gói cộng bao nhiêu credit, mua xong còn thiếu/dư bao nhiêu.
 */
export function topupExplain(alert) {
  const a = alert || {};
  const pack = a.suggested_topup || a.suggested_pack || null;
  const need = Number(a.amount_vnd ?? a.need_vnd ?? NaN);
  const balance = Number(a.balance_vnd ?? NaN);
  const shortfallRaw = Number(a.shortfall_vnd ?? NaN);
  const shortfall = Number.isFinite(shortfallRaw) ? shortfallRaw
    : Number.isFinite(need) && Number.isFinite(balance) ? Math.max(0, need - balance) : null;
  if (!pack) return { pack: null, need_vnd: Number.isFinite(need) ? need : null, balance_vnd: Number.isFinite(balance) ? balance : null, shortfall_vnd: shortfall, credit_received_vnd: null, remaining_shortfall_vnd: shortfall, surplus_vnd: null };
  const credit = Number(pack.credit_received_vnd ?? pack.value_vnd ?? NaN);
  const creditVnd = Number.isFinite(credit) ? credit : null;
  const remaining = shortfall != null && creditVnd != null ? Math.max(0, shortfall - creditVnd) : null;
  const surplus = shortfall != null && creditVnd != null ? Math.max(0, creditVnd - shortfall) : null;
  return {
    pack,
    need_vnd: Number.isFinite(need) ? need : null,
    balance_vnd: Number.isFinite(balance) ? balance : null,
    shortfall_vnd: shortfall,
    pay_vnd: Number(pack.pay_vnd ?? pack.price_vnd ?? NaN) || null,
    credit_received_vnd: creditVnd,
    bonus_vnd: creditVnd != null && Number(pack.pay_vnd) ? creditVnd - Number(pack.pay_vnd) : (pack.bonus_vnd ?? null),
    remaining_shortfall_vnd: remaining,
    surplus_vnd: surplus,
    covers_shortfall: remaining === 0
  };
}

/**
 * Phí giao theo vùng chỉ có 4 mức 15/25/35/50k. Số lớn hơn (vd 150k của
 * khuyến mãi Lan) không thể là phí giao một tuần: trả câu cảnh báo để
 * giao diện không gắn nhãn "phí giao" cho nguồn khuyến mãi/thanh toán.
 */
export function deliveryFeeAnomalyText(feeVnd, zone = null, distanceKm = null) {
  const fee = feeVnd == null || feeVnd === '' ? null : Number(feeVnd);
  if (fee == null || !Number.isFinite(fee)) return '';
  const info = deliveryFeeZoneInfo(zone, distanceKm);
  if (info?.fee_vnd != null && fee !== info.fee_vnd) {
    return `Phí máy chủ trả ${fee.toLocaleString('vi-VN')}đ không khớp mức vùng ${info.zone} (${info.fee_vnd.toLocaleString('vi-VN')}đ) — cần kiểm tra lại, không tự coi phần chênh là phí giao.`;
  }
  if (!DELIVERY_FEE_ZONES.some((z) => z.fee_vnd === fee) && fee !== 0) {
    return `Số ${fee.toLocaleString('vi-VN')}đ không thuộc 4 mức phí giao theo vùng (15/25/35/50k) — đây có thể là nguồn khuyến mãi/thanh toán bị gắn nhầm nhãn phí giao, cần máy chủ kiểm tra lại.`;
  }
  return '';
}

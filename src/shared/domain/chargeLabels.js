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

const paymentStateOf = (ctx = {}) => String(
  ctx.payment_state || ctx.paymentState || ctx.charge_state || ''
).trim().toLowerCase();
const heldReasonOfCtx = (ctx = {}) => reasonCodeOf(ctx.held_reason || ctx.charge_reason || ctx.charge?.reason) || '';

/**
 * Bằng chứng đã trừ tiền thật thắng nhãn/trường cũ (held_reason,
 * payment_state chờ trừ, pending count của snapshot cũ): charged_at,
 * thanh toán trực tiếp, payment_state đã trừ, hoặc order_state đã vào
 * LOCKED trở đi. Ngoại lệ: batch_locked_unpaid nói rõ lô chốt mà đơn
 * chưa trả thì order_state LOCKED một mình không thành đã trừ.
 */
export function isChargedEvidence(ctx = {}) {
  const state = paymentStateOf(ctx);
  const held = heldReasonOfCtx(ctx);
  const externalPaid = Number(ctx.external_paid_vnd ?? ctx.direct_paid_vnd ?? ctx.card_paid_vnd ?? ctx.bank_paid_vnd ?? 0) > 0;
  if (ctx.charged_at || ctx.chargedAt || ctx.charge?.charged_at || externalPaid) return true;
  if (['charged', 'paid', 'captured', 'completed', 'prepaid'].includes(state)) return true;
  // order_state/status đã khóa chỉ là bằng chứng đã trừ khi không có bằng
  // chứng chưa trả tường minh đi kèm; có cả hai mà thiếu charged_at/
  // payment_state đã trừ thì backend phải trả thêm trường đó để phân biệt
  // snapshot cũ với đơn khóa lô chưa trả thật.
  const explicitUnpaid = ['batch_locked_unpaid', 'insufficient_credit', 'insufficient_balance',
    'not_yet_charged', 'awaiting_charge', 'charge_scheduled', 'bank_transfer_pending'].includes(held)
    || ['pending', 'awaiting_charge', 'not_yet_charged', 'insufficient_credit', 'insufficient_balance',
      'unpaid', 'held', 'batch_locked_unpaid'].includes(state)
    || Number(ctx.amount_needed_vnd ?? ctx.shortfall_vnd ?? 0) > 0;
  if (explicitUnpaid) return false;
  const status = String(ctx.status || '').toLowerCase();
  const orderState = String(ctx.order_state || ctx.orderState || '').toUpperCase();
  return CHARGED_STATUSES.includes(status) || CHARGED_ORDER_STATES.includes(orderState);
}

/** Bằng chứng đã chốt sổ (khóa lô) — tách khỏi mốc chốt trừ tiền. */
export function isLockedEvidence(ctx = {}) {
  if (ctx.locked_at || ctx.batch_locked_at || ctx.lock_at) return true;
  const status = String(ctx.status || ctx.batch_status || '').toLowerCase();
  const orderState = String(ctx.order_state || ctx.orderState || '').toUpperCase();
  return ['locked', 'in_production', 'prepping', 'shipping', 'delivering', 'delivered', 'completed'].includes(status)
    || CHARGED_ORDER_STATES.includes(orderState);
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

  const payState = paymentStateOf(w);
  const externalPaid = Number(w.external_paid_vnd ?? w.direct_paid_vnd ?? w.card_paid_vnd ?? w.bank_paid_vnd ?? 0) > 0;
  if (chargedAt || externalPaid || ['charged', 'paid', 'captured', 'completed'].includes(payState)
    || CHARGED_STATUSES.includes(status) || CHARGED_ORDER_STATES.includes(orderState)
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
export function normalizePaymentLockLabel(label, fallback = '', ctx = {}) {
  const raw = String(label ?? '').trim();
  const state = paymentStateOf(ctx);
  const held = heldReasonOfCtx(ctx);
  const amountNeeded = ctx.amount_needed_vnd ?? ctx.shortfall_vnd;
  // Bằng chứng đã trừ/đã khóa (charged_at, order_state LOCKED, thanh toán
  // trực tiếp) thắng held_reason/payment_state cũ của snapshot trước chốt
  // sổ: đơn đã trừ không còn hiện "chưa trừ/chờ trừ" nữa.
  if (isChargedEvidence(ctx)) {
    return isLockedEvidence(ctx) || /chốt sổ|khóa lô|khoá lô|chốt lô/i.test(raw)
      ? 'Đã chốt trừ tiền · đã chốt sổ (khóa lô giao)'
      : 'Đã chốt trừ tiền (tiền đã trừ thật; chốt sổ sản xuất là mốc riêng)';
  }
  if (isLockedEvidence(ctx) && held === 'batch_locked_unpaid') {
    return 'Đã chốt sổ (khóa lô giao) · chưa chốt trừ tiền';
  }
  // Trạng thái máy chủ là nguồn sự thật: nhãn chữ mâu thuẫn (vd đơn chờ trừ
  // mà nhãn ghi "đã chốt") không được thắng payment_state/held_reason.
  if (held === 'insufficient_credit' || state === 'insufficient_credit' || state === 'insufficient_balance') {
    return amountNeeded != null && Number.isFinite(Number(amountNeeded))
      ? `Số dư chưa đủ — chưa chốt trừ tiền, còn thiếu ${Number(amountNeeded).toLocaleString('vi-VN')}đ`
      : 'Số dư chưa đủ — chưa chốt trừ tiền (Fresh Credit)';
  }
  if (['awaiting_charge', 'not_yet_charged', 'pending', 'scheduled', 'unpaid', 'held'].includes(state)
    || ['not_yet_charged', 'awaiting_charge', 'charge_scheduled', 'bank_transfer_pending', 'batch_locked_unpaid'].includes(held)) {
    return held === 'bank_transfer_pending'
      ? 'Chưa chốt trừ tiền — đang chờ chuyển khoản về'
      : 'Chờ trừ tiền — chưa chốt trừ tiền, đang chờ tới mốc trừ/thanh toán';
  }
  if (['charged', 'paid', 'captured', 'completed'].includes(state) || ctx.charged_at) {
    return /chốt sổ|khóa lô|khoá lô|chốt lô/i.test(raw)
      ? 'Đã chốt trừ tiền · đã chốt sổ (khóa lô giao)'
      : 'Đã chốt trừ tiền (tiền đã trừ thật; chốt sổ sản xuất là mốc riêng)';
  }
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

/**
 * Nhãn trạng thái tuần/đơn: trạng thái + lý do giữ + khả năng đổi món thắng
 * nhãn chữ cũ của máy chủ khi chúng mâu thuẫn (Hà chờ trừ, Bảo thiếu số dư
 * không hiện "đã chốt"/"còn đổi món được" khi editable=false).
 */
export function normalizeStatusLabel(label, status = '', ctx = {}) {
  const byStatus = weekStatusLabel(status, '');
  const raw = String(label ?? '').trim();
  const state = paymentStateOf(ctx);
  const held = heldReasonOfCtx(ctx);
  if (isLockedEvidence({ ...ctx, status })) {
    return byStatus && !/đổi món|chờ|chưa/i.test(byStatus) ? byStatus : 'Đã chốt sổ';
  }
  if (isChargedEvidence({ ...ctx, status })) return 'Đã chốt trừ tiền';
  if (held === 'insufficient_credit' || state === 'insufficient_credit' || state === 'insufficient_balance') {
    return 'Chưa đủ số dư — chưa chốt trừ tiền';
  }
  if (['awaiting_charge', 'not_yet_charged', 'pending', 'scheduled', 'unpaid'].includes(state)
    || ['not_yet_charged', 'awaiting_charge', 'charge_scheduled'].includes(held)) {
    return 'Chờ trừ tiền — chưa chốt sổ';
  }
  if (ctx.editable === false && /đổi món|editable/i.test(raw) && !['locked', 'in_production', 'prepping', 'shipping', 'delivering', 'delivered', 'completed'].includes(String(status).toLowerCase())) {
    return byStatus && !/đổi món/i.test(byStatus) ? byStatus : 'Đang tạm khóa đổi món';
  }
  if (!raw) return byStatus || 'Đang xử lý';
  if (/chốt lô|khóa lô|khoá lô/i.test(raw)) return 'Đã chốt sổ (khóa lô giao)';
  if (/^đã chốt tiền$/i.test(raw) || /^chốt tiền$/i.test(raw)) return 'Đã chốt trừ tiền';
  return sanitizeTechText(raw) || byStatus || 'Đang xử lý';
}

/** Nguồn địa chỉ giao: chỉ nói khi máy chủ trả; thiếu thì nói rõ chưa rõ nguồn. */
export function deliveryAddressSourceText(source) {
  const raw = String(source ?? '').trim();
  if (!raw) return 'Máy chủ chưa trả nguồn địa chỉ (địa chỉ đơn hay hồ sơ) — cần kiểm tra nếu địa chỉ chưa đúng.';
  const key = raw.toLowerCase();
  const labels = {
    order: 'Địa chỉ chụp tại thời điểm đặt đơn',
    order_snapshot: 'Địa chỉ chụp tại thời điểm đặt đơn',
    subscription: 'Địa chỉ của gói đăng ký',
    profile: 'Địa chỉ trong hồ sơ khách',
    customer_profile: 'Địa chỉ trong hồ sơ khách',
    checkout: 'Địa chỉ nhập khi thanh toán',
    manual: 'Địa chỉ vận hành nhập tay',
    dev_seed: 'Địa chỉ dữ liệu mẫu DEV'
  };
  return labels[key] || sanitizeTechText(raw);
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

const zoneByDistance = (km) => (km <= 3 ? DELIVERY_FEE_ZONES[0] : km <= 7 ? DELIVERY_FEE_ZONES[1] : km <= 12 ? DELIVERY_FEE_ZONES[2] : DELIVERY_FEE_ZONES[3]);

export function deliveryFeeZoneInfo(zone, distanceKm = null, feeVnd = null) {
  const km = distanceKm == null || distanceKm === '' ? null : Number(distanceKm);
  const distanceKmValid = Number.isFinite(km) && km >= 0 ? km : null;
  const distanceZone = distanceKmValid != null ? zoneByDistance(distanceKmValid) : null;
  if (zone != null && zone !== '') {
    const s = String(zone).trim();
    const byNumber = DELIVERY_FEE_ZONES.find((z) => String(z.zone) === s.replace(/^vùng\s*/i, '').replace(/^zone\s*/i, ''));
    if (byNumber) {
      return {
        ...byNumber, distance_km: distanceKmValid, source: 'zone',
        distance_zone: distanceZone?.zone ?? null,
        distance_mismatch: Boolean(distanceZone && distanceZone.zone !== byNumber.zone)
      };
    }
    const range = s.replace(/\s+/g, '').replace('-', '–');
    const byRange = DELIVERY_FEE_ZONES.find((z) => z.range.replace(/\s+/g, '') === range || z.range.replace(/\s+/g, '').replace('km', '') === range.replace('km', ''));
    if (byRange) {
      return {
        ...byRange, distance_km: distanceKmValid, source: 'zone',
        distance_zone: distanceZone?.zone ?? null,
        distance_mismatch: Boolean(distanceZone && distanceZone.zone !== byRange.zone)
      };
    }
    return { zone: null, range: s, fee_vnd: null, distance_km: distanceKmValid, source: 'raw', distance_zone: distanceZone?.zone ?? null, distance_mismatch: false };
  }
  if (distanceZone) return { ...distanceZone, distance_km: distanceKmValid, source: 'distance', distance_zone: distanceZone.zone, distance_mismatch: false };
  const fee = feeVnd == null || feeVnd === '' ? null : Number(feeVnd);
  const byFee = DELIVERY_FEE_ZONES.find((z) => z.fee_vnd === fee);
  if (byFee) return { ...byFee, distance_km: null, source: 'fee', distance_zone: null, distance_mismatch: false };
  return null;
}

/**
 * Câu phí đầy đủ, không bị cắt trong cột nhãn: vùng máy chủ trả được ưu
 * tiên; chỉ có mức phí thì nói rõ vùng suy từ phí, máy chủ chưa trả
 * vùng/khoảng cách (Hà 50.000đ không còn "chưa rõ vùng" trống nghĩa).
 */
export function deliveryFeeZoneText(zone, distanceKm = null, feeVnd = null) {
  const info = deliveryFeeZoneInfo(zone, distanceKm, feeVnd);
  if (!info) return 'chưa rõ vùng phí — máy chủ chưa trả vùng, khoảng cách hoặc mức phí thuộc bảng vùng';
  const dist = info.distance_km != null ? `, khoảng cách máy chủ trả ${String(info.distance_km).replace('.', ',')} km` : '';
  const mismatch = info.distance_mismatch ? `; khoảng cách này thuộc vùng ${info.distance_zone}, chưa khớp vùng máy chủ trả` : '';
  if (!info.zone) return `vùng ${info.range} từ điểm lấy hàng${dist}${mismatch}`;
  if (info.source === 'fee') {
    return `vùng ${info.zone} (${info.range} từ điểm lấy hàng) suy từ mức phí ${info.fee_vnd.toLocaleString('vi-VN')}đ; máy chủ chưa trả vùng/khoảng cách`;
  }
  return `vùng ${info.zone} (${info.range} từ điểm lấy hàng${dist})${mismatch}`;
}

/**
 * Giải thích nút mua gói bổ sung: số trên nút là giá GÓI trả trước cố định,
 * không phải số tiền còn thiếu của tuần. Trả các số để giao diện nói rõ
 * thiếu bao nhiêu, gói cộng bao nhiêu credit, mua xong còn thiếu/dư bao nhiêu.
 */
export function topupExplain(alert) {
  const a = alert || {};
  const pack = a.suggested_topup || a.suggested_pack || a.suggestedTopup || a.pack || null;
  const num = (...values) => {
    for (const v of values) if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v);
    return null;
  };
  const need = num(a.amount_vnd, a.need_vnd, a.payable_vnd, a.week_amount_vnd, a.required_vnd);
  const balance = num(a.balance_vnd, a.current_balance_vnd, a.available_vnd, a.credit_balance_vnd);
  const shortfallRaw = num(a.shortfall_vnd, a.amount_needed_vnd, a.missing_vnd, a.need_more_vnd);
  const computed = need != null && balance != null ? Math.max(0, need - balance) : null;
  // Bảo: tuần 498.000đ, số dư 111.000đ thì thiếu đúng 387.000đ. Nếu máy
  // chủ trả shortfall lệch phép trừ nhìn thấy được, dùng phép trừ và gắn cờ.
  const shortfall = computed != null ? computed : shortfallRaw;
  const shortfallMismatch = computed != null && shortfallRaw != null && computed !== shortfallRaw;
  const base = {
    need_vnd: need,
    balance_vnd: balance,
    shortfall_vnd: shortfall,
    server_shortfall_vnd: shortfallRaw,
    shortfall_mismatch: shortfallMismatch
  };
  if (!pack) return { ...base, pack: null, pay_vnd: null, credit_received_vnd: null, bonus_vnd: null, remaining_shortfall_vnd: shortfall, surplus_vnd: null, covers_shortfall: false };
  const payVnd = num(pack.pay_vnd, pack.price_vnd, pack.amount_vnd);
  const creditVnd = num(pack.credit_received_vnd, pack.value_vnd, pack.credit_vnd, pack.received_vnd);
  const remaining = shortfall != null && creditVnd != null ? Math.max(0, shortfall - creditVnd) : null;
  const surplus = shortfall != null && creditVnd != null ? Math.max(0, creditVnd - shortfall) : null;
  return {
    ...base,
    pack,
    pay_vnd: payVnd,
    credit_received_vnd: creditVnd,
    bonus_vnd: num(pack.bonus_vnd, pack.discount_vnd) ?? (creditVnd != null && payVnd != null ? creditVnd - payVnd : null),
    remaining_shortfall_vnd: remaining,
    surplus_vnd: surplus,
    covers_shortfall: remaining === 0
  };
}

// ---- Phí giao: khách chỉ thấy phí + nhãn khoảng cách ngắn; admin thấy cơ sở ----
// Bảng vùng giữ nguyên 15/25/35/50k tới hết vùng 4 phẳng; xa hơn thì tăng
// theo km hiệu chuẩn báo giá Lalamove 19,9 km = 66.100đ, tức 3.320đ/km,
// làm tròn tới 100đ gần nhất. 50.000đ phẳng tới ~15,1 km (50.000/3.320),
// trên đó phí theo km thắng. Backend là nguồn sự thật cho phí khách trả:
// web chỉ render phí máy chủ trả, hàm hiệu chuẩn dùng cho cơ sở admin và
// cảnh báo lệch, không tự ghi đè phí khách.
export const DELIVERY_FEE_CALIBRATION = {
  rate_vnd_per_km: 3320,
  reference_km: 19.9,
  reference_fee_vnd: 66100,
  rounding_vnd: 100
};

export function calibratedDeliveryFeeVnd(distanceKm) {
  const km = distanceKm == null || distanceKm === '' ? null : Number(distanceKm);
  if (km == null || !Number.isFinite(km) || km < 0) return null;
  const zoneFee = zoneByDistance(km).fee_vnd;
  if (km <= 12) return zoneFee;
  const perKm = Math.round((km * DELIVERY_FEE_CALIBRATION.rate_vnd_per_km) / DELIVERY_FEE_CALIBRATION.rounding_vnd)
    * DELIVERY_FEE_CALIBRATION.rounding_vnd;
  return Math.max(zoneFee, perKm);
}

const feeNum = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const kmText = (km) => `${String(Math.round(km * 10) / 10).replace('.', ',')} km`;

/** Địa chỉ chưa đo khoảng cách/tọa độ hoặc máy chủ đánh dấu chưa xác nhận. */
export function deliveryAddressNeedsConfirm(ctx = {}) {
  if (ctx.address_confirmed === false || ctx.delivery_address_confirmed === false) return true;
  const source = String(ctx.distance_source || ctx.delivery_distance_source || ctx.fee_basis || '').toLowerCase();
  if (['unknown', 'default', 'unmeasured', 'not_measured', 'missing'].includes(source)) return true;
  // Không khoảng cách/không vùng mà phí là mức phẳng cao nhất 50k thì
  // đó là mặc định chưa đo; phí vùng thấp hơn vẫn render như máy chủ trả.
  const fee = feeNum(ctx.delivery_fee_vnd ?? ctx.fee_vnd);
  return feeNum(ctx.delivery_distance_km ?? ctx.distance_km) == null
    && (ctx.delivery_fee_zone ?? ctx.fee_zone ?? ctx.zone) == null
    && (fee == null || fee >= 50000);
}

/**
 * Nhãn phí cho khách: chỉ phí + khoảng cách ngắn, không giải thích kỹ,
 * không lặp câu. Chưa đo địa chỉ thì nói cần xác nhận, không mặc định 50k.
 * ctx: {delivery_fee_vnd, delivery_fee_zone, delivery_distance_km,
 *       distance_source ('measured'|'estimated'|...), address_confirmed}
 */
export function deliveryFeeCustomerText(ctx = {}) {
  const fee = feeNum(ctx.delivery_fee_vnd ?? ctx.fee_vnd);
  const km = feeNum(ctx.delivery_distance_km ?? ctx.distance_km);
  const estimated = /estimat|ước|approx/.test(String(ctx.distance_source || ctx.delivery_distance_source || '').toLowerCase());
  if (fee == null || deliveryAddressNeedsConfirm(ctx)) {
    return 'Cần xác nhận địa chỉ để tính phí giao';
  }
  const feeText = `${fee.toLocaleString('vi-VN')}đ`;
  if (km != null) return `${feeText} · ${estimated ? 'ước tính ' : ''}${kmText(km)}`;
  const info = deliveryFeeZoneInfo(ctx.delivery_fee_zone ?? ctx.fee_zone ?? ctx.zone, null, fee);
  if (info?.zone) return `${feeText} · ${info.range}`;
  return feeText;
}

/** Cơ sở tính phí cho admin: vùng, khoảng cách + nguồn, công thức, lệch. */
export function deliveryFeeAdminText(ctx = {}) {
  const fee = feeNum(ctx.delivery_fee_vnd ?? ctx.fee_vnd);
  const km = feeNum(ctx.delivery_distance_km ?? ctx.distance_km);
  const source = String(ctx.distance_source || ctx.delivery_distance_source || '').trim();
  const sourceText = source
    ? (/estimat|ước|approx/i.test(source) ? 'ước tính' : /measur|route|carrier|thật/i.test(source) ? 'đo thật/tuyến hãng' : source)
    : 'máy chủ chưa trả nguồn khoảng cách';
  if (km == null) {
    return `Chưa đo khoảng cách/tọa độ (${sourceText}) — cần xác nhận địa chỉ, không mặc định 50.000đ`
      + (fee != null ? `; phí máy chủ đang trả ${fee.toLocaleString('vi-VN')}đ chưa có cơ sở khoảng cách` : '; máy chủ chưa trả phí');
  }
  const zone = zoneByDistance(km);
  const calibrated = calibratedDeliveryFeeVnd(km);
  const basis = km <= 12
    ? `vùng ${zone.zone} (${zone.range}) = ${zone.fee_vnd.toLocaleString('vi-VN')}đ`
    : `vùng 4 (>12 km): 50.000đ phẳng tới ~15,1 km, xa hơn 3.320đ/km làm tròn 100đ `
      + `(hiệu chuẩn Lalamove 19,9 km = 66.100đ) → ${calibrated.toLocaleString('vi-VN')}đ`;
  const mismatch = fee != null && fee !== calibrated
    ? `; phí máy chủ trả ${fee.toLocaleString('vi-VN')}đ lệch phí hiệu chuẩn ${calibrated.toLocaleString('vi-VN')}đ — backend cần tính lại theo khoảng cách`
    : fee == null ? '; máy chủ chưa trả phí' : '';
  return `Khoảng cách ${kmText(km)} (${sourceText}) · ${basis}${mismatch}`;
}

/** Ghép câu ghi chú một lần: bỏ câu trùng, chấm câu đúng, không dính câu. */
export function joinSentences(...parts) {
  const seen = new Set();
  const out = [];
  for (const part of parts) {
    for (const sentence of String(part ?? '').split(/(?<=[.!?])\s+/)) {
      const text = sentence.trim().replace(/\s+/g, ' ');
      if (!text) continue;
      const key = text.toLowerCase().replace(/[.!?]+$/, '');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(/[.!?]$/.test(text) ? text : `${text}.`);
    }
  }
  return out.join(' ');
}

/**
 * Cảnh báo phí cho admin. Phí >50k hợp lệ khi khoảng cách xa và khớp
 * hiệu chuẩn theo km (19,9 km = 66.100đ); phí phẳng 50k ở khoảng cách
 * xa là chưa tính lại. Số lạ không thuộc bảng/hiệu chuẩn thì cảnh báo.
 */
export function deliveryFeeAnomalyText(feeVnd, zone = null, distanceKm = null) {
  const fee = feeNum(feeVnd);
  if (fee == null) return '';
  const km = feeNum(distanceKm);
  const info = deliveryFeeZoneInfo(zone, distanceKm, fee);
  if (info?.distance_mismatch) {
    return `Vùng phí máy chủ trả là vùng ${info.zone}, nhưng khoảng cách ${kmText(info.distance_km)} thuộc vùng ${info.distance_zone} — cần máy chủ kiểm tra lại vùng/khoảng cách, giao diện không tự đổi vùng.`;
  }
  if (km != null) {
    const calibrated = calibratedDeliveryFeeVnd(km);
    if (fee !== calibrated) {
      return `Phí máy chủ trả ${fee.toLocaleString('vi-VN')}đ chưa khớp cơ sở khoảng cách ${kmText(km)} (phí hiệu chuẩn ${calibrated.toLocaleString('vi-VN')}đ) — backend cần tính lại, giao diện không tự đổi phí khách.`;
    }
    return '';
  }
  if (info?.source !== 'fee' && info?.fee_vnd != null && fee !== info.fee_vnd && !(info.zone === 4 && fee > info.fee_vnd)) {
    return `Phí máy chủ trả ${fee.toLocaleString('vi-VN')}đ không khớp mức vùng ${info.zone} (${info.fee_vnd.toLocaleString('vi-VN')}đ) — cần kiểm tra lại, không tự coi phần chênh là phí giao.`;
  }
  if (!DELIVERY_FEE_ZONES.some((z) => z.fee_vnd === fee) && fee !== 0 && info?.zone !== 4) {
    return `Số ${fee.toLocaleString('vi-VN')}đ không thuộc 4 mức phí giao theo vùng (15/25/35/50k) — đây có thể là nguồn khuyến mãi/thanh toán bị gắn nhầm nhãn phí giao, cần máy chủ kiểm tra lại.`;
  }
  return '';
}

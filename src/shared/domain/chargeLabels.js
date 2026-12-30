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


/** Wording khách: chỉ "nhà máy" (không "nhà máy đối tác KCN Hiệp Phước"
 * — tên nội bộ Admin vẫn giữ ở màn vận hành), và "sơ chế xử lí" thay
 * "đang chuẩn bị giao". Áp cho nhãn máy chủ trả về phía khách/tracking. */
export function cleanCustomerFactoryText(text) {
  if (text == null) return text;
  return String(text)
    .replace(/Nhà máy đối tác KCN Hiệp Phước/g, 'Nhà máy')
    .replace(/nhà máy đối tác KCN Hiệp Phước/g, 'nhà máy')
    .replace(/Nhà máy đối tác/g, 'Nhà máy')
    .replace(/nhà máy đối tác/g, 'nhà máy')
    .replace(/\s*[—–-]\s*KCN Hiệp Phước/g, '')
    .replace(/KCN Hiệp Phước,?\s*/g, '')
    .replace(/^,\s*/, '')
    .replace(/đang chuẩn bị giao/gi, 'sơ chế xử lí')
    .replace(/Sơ chế tại nhà máy/g, 'Sơ chế xử lí tại nhà máy')
    .replace(/sơ chế tại nhà máy/g, 'sơ chế xử lí tại nhà máy')
    .replace(/Đang sơ chế(?!\s*xử lí)/g, 'Sơ chế xử lí tại nhà máy')
    .replace(/đang sơ chế(?!\s*xử lí)/g, 'sơ chế xử lí tại nhà máy')
    .replace(/Kho phụ TP\.HCM/g, 'Điểm tập kết/Kho trung chuyển TP.HCM')
    .replace(/kho phụ TP\.HCM/g, 'điểm tập kết/kho trung chuyển TP.HCM')
    .replace(/Kho phụ/g, 'Điểm tập kết')
    .replace(/kho phụ/g, 'điểm tập kết')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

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

/** Câu chi tiết luôn cân bằng ngoặc (Windows: thiếu đóng ngoặc ở tracking).
 * Đóng ngoặc TRƯỚC dấu chấm hết câu / trước câu tiếp theo, không dồn hết
 * về cuối chuỗi ("(…150.000đ. Chốt sổ…" -> "(…150.000đ). Chốt sổ…");
 * ngoặc đóng thừa bị bỏ. Số tiền "387.000đ" không bị coi là hết câu. */
export function balancedParens(text) {
  const src = String(text ?? '').trim();
  let out = '';
  let depth = 0;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '(') { depth += 1; out += ch; continue; }
    if (ch === ')') {
      if (depth === 0) continue;
      depth -= 1; out += ch; continue;
    }
    if (depth > 0 && (ch === '.' || ch === '!' || ch === '?')) {
      const prev = src[i - 1] || '';
      const rest = src.slice(i + 1);
      const sentenceEnd = !/\d/.test(prev) && (rest.trim() === '' || /^\s+[A-ZÀ-ỸĐ]/.test(rest));
      if (sentenceEnd) { out += ')'.repeat(depth); depth = 0; }
    }
    out += ch;
  }
  if (depth > 0) {
    const trailing = out.match(/([.!?;:,]+)$/);
    if (trailing) out = out.slice(0, -trailing[1].length) + ')'.repeat(depth) + trailing[1];
    else out += ')'.repeat(depth);
  }
  return out.replace(/\s+\)/g, ')').trim();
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
  return balancedParens(out);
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
  locked: 'Lô giao đã chốt — sơ chế xử lí',
  in_production: 'Sơ chế xử lí tại nhà máy',
  prepping: 'Sơ chế xử lí tại nhà máy',
  shipping: 'Đang giao',
  delivering: 'Đang giao',
  delivered: 'Đã giao',
  completed: 'Đã giao',
  failed: 'Không giao được',
  postponed: 'Đã tạm hoãn theo yêu cầu của khách',
  cancelled: 'Đã hủy',
  draft: 'Chưa chốt sổ',
  in_transit: 'Vận chuyển từ nhà máy',
  cross_dock: 'Đã về điểm tập kết'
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
    || Number(ctx.amount_needed_vnd ?? ctx.shortfall_vnd ?? 0) > 0
    || ctx.payment_shortfall?.needs_topup === true
    || Number(ctx.payment_shortfall?.shortfall_vnd ?? ctx.payment_shortfall?.shortfall_total_vnd ?? 0) > 0;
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
      ? 'Đã thanh toán — lô giao đã chốt, sơ chế xử lí'
      : 'Đã chốt trừ tiền (tiền đã trừ thật; chốt sổ sản xuất là mốc riêng)';
  }
  if (isLockedEvidence(ctx) && held === 'batch_locked_unpaid') {
    return 'Lô giao đã chốt — sơ chế xử lí · chưa trừ được tiền';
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
      ? 'Đã thanh toán — lô giao đã chốt, sơ chế xử lí'
      : 'Đã chốt trừ tiền (tiền đã trừ thật; chốt sổ sản xuất là mốc riêng)';
  }
  if (!raw) return fallback;
  const low = raw.toLowerCase();
  if (/chưa.*(trừ|thanh toán)|chờ.*(trừ|thanh toán)|awaiting|pending/.test(low)) return 'Chưa chốt trừ tiền — đang chờ trừ/thanh toán';
  if (/đã.*(chốt trừ|trừ tiền|thanh toán)|charged|paid|captured/.test(low) && !/chưa/.test(low)) {
    return /chốt sổ|khóa lô|khoá lô|chốt lô/.test(low)
      ? 'Đã thanh toán — lô giao đã chốt, sơ chế xử lí'
      : 'Đã chốt trừ tiền (tiền đã trừ thật; chốt sổ sản xuất là mốc riêng)';
  }
  if (/chốt lô|khóa lô|khoá lô|chốt sổ|locked/.test(low)) return 'Lô giao đã chốt — sơ chế xử lí';
  return cleanCustomerFactoryText(sanitizeTechText(raw)) || fallback;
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
    return byStatus && !/đổi món|chờ|chưa/i.test(byStatus) ? byStatus : 'Lô giao đã chốt — sơ chế xử lí';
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
  if (/chốt lô|khóa lô|khoá lô/i.test(raw)) return 'Lô giao đã chốt — sơ chế xử lí';
  if (/^đã chốt tiền$/i.test(raw) || /^chốt tiền$/i.test(raw)) return 'Đã chốt trừ tiền';
  return cleanCustomerFactoryText(sanitizeTechText(raw)) || byStatus || 'Đang xử lý';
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
  // Một nguồn sự thật: normalizePaymentShortfall (cumulative thắng số tuần
  // lẻ). Trước đây hàm này tự trừ amount tuần - số dư nên Bảo tracking/
  // Dashboard ra thiếu 0/lặp số dù backend đã trả shortfall_total 387.000đ.
  const a = normalizePaymentShortfall(alert) || {};
  const pack = a.suggested_pack || null;
  const shortfall = a.shortfall_vnd ?? null;
  const base = {
    need_vnd: a.total_unpaid_vnd ?? a.amount_vnd ?? null,
    balance_vnd: a.balance_total_vnd ?? a.balance_vnd ?? null,
    shortfall_vnd: shortfall,
    server_shortfall_vnd: a.server_shortfall_vnd ?? null,
    shortfall_mismatch: a.shortfall_mismatch || false,
    scope: a.scope || null,
    unpaid_week_count: a.unpaid_week_count ?? null,
    total_unpaid_vnd: a.total_unpaid_vnd ?? null,
    shortfall_total_vnd: a.shortfall_total_vnd ?? shortfall,
    first_shortfall_week_index: a.first_shortfall_week_index ?? null,
    label_vi: a.label_vi || null
  };
  if (!pack) return { ...base, pack: null, pay_vnd: null, credit_received_vnd: null, bonus_vnd: null, remaining_shortfall_vnd: shortfall, surplus_vnd: null, covers_shortfall: false };
  const remaining = shortfall != null && pack.credit_received_vnd != null ? Math.max(0, shortfall - pack.credit_received_vnd) : null;
  const surplus = shortfall != null && pack.credit_received_vnd != null ? Math.max(0, pack.credit_received_vnd - shortfall) : null;
  return {
    ...base,
    pack,
    pay_vnd: pack.pay_vnd,
    credit_received_vnd: pack.credit_received_vnd,
    bonus_vnd: pack.bonus_vnd,
    remaining_shortfall_vnd: remaining,
    surplus_vnd: surplus,
    covers_shortfall: remaining === 0
  };
}

// ---- Phí giao: khách chỉ thấy "Phí giao: Xđ"; admin thấy cơ sở ----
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

const feeNum = (v) => {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const n = typeof v === 'string' ? Number(v.trim().replace(/\s*km$/i, '').replace(',', '.')) : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Thời điểm đo -> giờ VN có ghi rõ múi giờ. ISO có offset/Z thì quy đổi;
 * chuỗi không múi giờ giữ nguyên giờ máy chủ ghi và nói rõ điều đó, không
 * cắt chuỗi ISO thô (lệch 7 tiếng khi backend trả UTC). */
export function formatMeasuredAtVi(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/);
  if (!m) return balancedParens(raw);
  const [, y, mo, d, h, mi, sec = '00', , offset] = m;
  if (!offset) return `${d}/${mo}/${y} ${h}:${mi} (giờ VN; máy chủ không ghi múi giờ)`;
  const t = Date.parse(raw);
  if (!Number.isFinite(t)) return `${d}/${mo}/${y} ${h}:${mi} (giờ VN)`;
  const vn = new Date(t + 7 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())} (giờ VN)`;
}

/** Object khoảng cách lồng nhau backend có thể trả: delivery_fee/distance/fee. */
export function nestedDistanceOf(ctx = {}) {
  const nested = [ctx.delivery_fee, ctx.distance, ctx.fee, ctx.delivery].find((x) => x && typeof x === 'object') || {};
  const km = feeNum(ctx.delivery_fee_distance_km ?? ctx.delivery_distance_km ?? ctx.distance_km
    ?? nested.distance_km ?? nested.km ?? nested.delivery_fee_distance_km
    ?? ((feeNum(ctx.delivery_fee_distance_m ?? ctx.distance_m ?? nested.distance_m ?? nested.m) != null)
      ? feeNum(ctx.delivery_fee_distance_m ?? ctx.distance_m ?? nested.distance_m ?? nested.m) / 1000 : null));
  return {
    km,
    source: String(ctx.delivery_fee_distance_source || ctx.distance_source || ctx.delivery_distance_source
      || nested.source || nested.distance_source || '').trim(),
    sourceLabel: String(ctx.delivery_fee_distance_source_label_vi || ctx.distance_source_label_vi
      || nested.source_label_vi || nested.label_vi || '').trim(),
    measuredAt: ctx.delivery_fee_distance_measured_at || ctx.distance_measured_at || ctx.measured_at
      || nested.measured_at || nested.distance_measured_at || null
  };
}
const kmText = (km) => `${String(Math.round(km * 10) / 10).replace('.', ',')} km`;

/** Địa chỉ chưa đo khoảng cách/tọa độ hoặc máy chủ đánh dấu chưa xác nhận. */
export function deliveryAddressNeedsConfirm(ctx = {}) {
  if (ctx.address_confirmed === false || ctx.delivery_address_confirmed === false) return true;
  const source = String(ctx.delivery_fee_distance_source || ctx.distance_source || ctx.delivery_distance_source || ctx.fee_basis || '').toLowerCase();
  if (['unknown', 'default', 'unmeasured', 'not_measured', 'missing'].includes(source)) return true;
  // Không khoảng cách/không vùng mà phí là mức phẳng cao nhất 50k thì
  // đó là mặc định chưa đo; phí vùng thấp hơn vẫn render như máy chủ trả.
  const fee = feeNum(ctx.delivery_fee_vnd ?? ctx.fee_vnd);
  return feeNum(ctx.delivery_fee_distance_km ?? ctx.delivery_distance_km ?? ctx.distance_km ?? ctx.delivery_fee_distance_m) == null
    && (ctx.delivery_fee_zone ?? ctx.fee_zone ?? ctx.zone) == null
    && (fee == null || fee >= 50000);
}

/**
 * Nhãn phí cho khách: CHỈ "Phí giao: Xđ" từ delivery_fee_vnd máy chủ trả.
 * Không km, không vùng, không giải thích, không cảnh báo lệch — các cơ sở
 * đó chỉ admin thấy (deliveryFeeAdminText/deliveryFeeAnomalyText).
 * Phí lịch sử (Hà 50.000đ) vẫn hiện dù không có vùng/khoảng cách.
 * fee null/không phải số -> "—", không bịa phí.
 * Nhận object {delivery_fee_vnd} hoặc chính số phí.
 */
export function deliveryFeeCustomerText(ctx = {}) {
  const fee = feeNum(typeof ctx === 'number' || typeof ctx === 'string' ? ctx : ctx?.delivery_fee_vnd);
  if (fee == null) return '—';
  return `Phí giao: ${fee.toLocaleString('vi-VN')}đ`;
}

/** Số phí thuần cho admin ("50.000đ" / "—"), cơ sở tính đi kèm riêng. */
export function deliveryFeeAmountText(ctx = {}) {
  const fee = feeNum(typeof ctx === 'number' || typeof ctx === 'string' ? ctx : ctx?.delivery_fee_vnd ?? ctx?.fee_vnd);
  return fee == null ? '—' : `${fee.toLocaleString('vi-VN')}đ`;
}

/** Cơ sở tính phí cho admin: phí máy chủ đã lưu/chốt là cơ sở chính.
 * Khoảng cách đo sau (vd báo giá hãng 19,9 km) chỉ để đối chiếu: khi lệch
 * phí đã chốt 35.000đ thì KHÔNG trình bày vùng 4/phí hiệu chuẩn 66.100đ
 * như cơ sở tính của đơn, và không tự tính lại phí khách. Chỉ khi phí
 * khớp hiệu chuẩn (hoặc máy chủ chưa trả phí) mới nêu công thức vùng. */
export function deliveryFeeAdminText(ctx = {}) {
  const nested = [ctx.delivery_fee, ctx.fee].find((x) => x && typeof x === 'object') || {};
  const fee = feeNum(ctx.delivery_fee_vnd ?? ctx.fee_vnd ?? nested.fee_vnd ?? nested.amount_vnd);
  const { km, source, sourceLabel, measuredAt } = nestedDistanceOf(ctx);
  const sourceText = balancedParens(sourceLabel || (source
    ? (source === 'carrier_quote' ? 'khoảng cách từ báo giá hãng vận chuyển'
      : source === 'straight_line_estimate' ? 'ước tính chim bay từ tọa độ (chưa phải khoảng cách đường)'
      : source === 'road_distance' ? 'khoảng cách đường bộ đã đo'
      : source === 'manual_ops' ? 'khoảng cách điều phối nhập thủ công'
      : /estimat|approx/i.test(source) ? 'ước tính'
      : /measur|route|carrier/i.test(source) ? 'đo thật/tuyến hãng' : source)
    : 'chưa có nguồn khoảng cách đã đo'));
  const measuredText = measuredAt ? ` · đo/ghi lúc ${formatMeasuredAtVi(measuredAt)}` : '';
  const historical = /historical/.test(String(ctx.delivery_fee_basis || ctx.delivery_fee_status || ctx.delivery_fee_source || nested.basis || ''));
  const storedZone = deliveryFeeZoneInfo(
    ctx.delivery_fee_zone ?? ctx.fee_zone ?? ctx.zone ?? nested.zone ?? null, null, fee);
  const storedBasis = fee == null ? ''
    : `${historical ? 'phí lịch sử đã chốt' : 'phí máy chủ đã lưu'} ${fee.toLocaleString('vi-VN')}đ`
      + (storedZone?.zone ? ` (vùng ${storedZone.zone}, ${storedZone.range} từ điểm lấy hàng)` : '')
      + ' giữ nguyên, không tính lại theo khoảng cách';
  if (km == null) {
    return balancedParens(`Chưa đo khoảng cách (${sourceText}) — chưa có báo giá hãng/tọa độ đủ để đo, không bịa km`
      + (fee != null ? `; ${storedBasis}` : '; máy chủ chưa trả phí'));
  }
  const calibrated = calibratedDeliveryFeeVnd(km);
  if (fee != null && fee !== calibrated) {
    return balancedParens(`${storedBasis.charAt(0).toUpperCase()}${storedBasis.slice(1)}. `
      + `Khoảng cách đo đối chiếu ${kmText(km)} (${sourceText}${measuredText}) không khớp vùng phí đã chốt`
      + ' — backend kiểm tra lại địa chỉ/nguồn khoảng cách, giao diện không đổi phí khách');
  }
  const zone = zoneByDistance(km);
  const basis = km <= 12
    ? `vùng ${zone.zone} (${zone.range}) = ${zone.fee_vnd.toLocaleString('vi-VN')}đ`
    : `vùng 4 (>12 km): 50.000đ phẳng tới ~15,1 km, xa hơn 3.320đ/km làm tròn 100đ `
      + `(hiệu chuẩn Lalamove 19,9 km = 66.100đ) → ${calibrated.toLocaleString('vi-VN')}đ`;
  return balancedParens(`Khoảng cách ${kmText(km)} (${sourceText}${measuredText}) · ${basis}`
    + (fee == null ? '; máy chủ chưa trả phí' : ''));
}

/** Ghép câu ghi chú một lần: bỏ câu trùng, chấm câu đúng, không dính câu. */
export function joinSentences(...parts) {
  const seen = new Set();
  const out = [];
  for (const part of parts) {
    for (const sentence of String(part ?? '').split(/(?<=[.!?])\s+/)) {
      const text = balancedParens(sentence.trim().replace(/\s+/g, ' '));
      if (!text) continue;
      const key = text.toLowerCase().replace(/[.!?]+$/, '');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(/[.!?]$/.test(text) ? text : `${text}.`);
    }
  }
  return balancedParens(out.join(' '));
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
      return `Phí máy chủ đã lưu ${fee.toLocaleString('vi-VN')}đ giữ nguyên; khoảng cách đo đối chiếu ${kmText(km)} không khớp vùng phí đã chốt — backend kiểm tra lại địa chỉ/nguồn khoảng cách, giao diện không tự đổi phí khách.`;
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

// ---- Contract backend: clock / payment_shortfall / milestones ----
// Backend đang triển khai song song các object này ở overview/weeks/tracking:
//   clock {business_at, real_at, clock_source, dev/is_dev, label_vi}
//   payment_shortfall {needs_topup, amount_vnd, balance_vnd, shortfall_vnd,
//     action, action_label_vi, suggested_pack, charge, cutoff, past_cutoff}
//   phase_label_vi, milestones [{key/type, label_vi, at_business, at_real,
//     temporal_state, payment_explanation_vi, components[]}]
// Web render đúng wording backend; thiếu field thì suy fallback MỘT chỗ ở đây
// (derivePaymentShortfall), các màn không tự suy riêng nữa.

const numOrNull = (...values) => {
  for (const v of values) if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
};
const textOrNull = (v) => {
  const s = v == null ? '' : String(v).trim();
  return s ? sanitizeTechText(s) : null;
};
const isoOrNull = (v) => {
  if (!v) return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString();
  const s = String(v).trim();
  return s && Number.isFinite(Date.parse(s)) ? s : null;
};

/** Chuẩn hoá clock backend; nhận cả object clock lẫn payload chứa now/business_now. */
export function normalizeClock(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw.clock && typeof raw.clock === 'object' ? raw.clock : raw;
  const businessAt = isoOrNull(c.business_at || c.business_now || c.server_now || c.now);
  const realAt = isoOrNull(c.real_at || c.real_now || c.wall_at || c.wall_now);
  const source = c.clock_source || c.source || null;
  const labelVi = textOrNull(c.label_vi || c.label);
  const devFlag = c.is_dev ?? c.dev ?? c.dev_clock ?? c.is_dev_clock;
  const isDev = devFlag === true
    || /dev|simulat|giả lập|gia lap/i.test(`${source || ''} ${labelVi || ''}`);
  if (!businessAt && !realAt && !source && !labelVi && devFlag == null) return null;
  return {
    business_at: businessAt,
    real_at: realAt,
    clock_source: source ? String(source) : null,
    is_dev: isDev,
    dev: isDev,
    label_vi: labelVi
  };
}

export const isDevClock = (clock) => Boolean(clock && (clock.is_dev || clock.dev
  || /dev|simulat|giả lập/i.test(`${clock.clock_source || ''} ${clock.label_vi || ''}`)));

/**
 * Banner đồng hồ DEV: giờ nghiệp vụ + giờ thật tách rõ. Không phải dev thì
 * null (khách thường không thấy banner). format(iso) -> chữ giờ dễ đọc.
 */
export function clockBannerText(clock, format = (iso) => iso) {
  const c = normalizeClock(clock);
  if (!c || !isDevClock(c)) return null;
  const fmtAt = (iso) => (iso ? format(iso) : '—');
  const head = c.label_vi && !/giờ nghiệp vụ/i.test(c.label_vi) ? `${c.label_vi} · ` : '';
  return `${head}Giờ nghiệp vụ: ${fmtAt(c.business_at)} · Giờ thật: ${fmtAt(c.real_at)}`;
}

function normalizePack(pack) {
  if (!pack || typeof pack !== 'object') return null;
  const pay = numOrNull(pack.pay_vnd, pack.price_vnd, pack.amount_vnd);
  const credit = numOrNull(pack.credit_received_vnd, pack.value_vnd, pack.credit_vnd, pack.received_vnd);
  return {
    pack_id: pack.pack_id || pack.id || null,
    ...(pack.label ? { label: pack.label } : {}),
    pay_vnd: pay,
    credit_received_vnd: credit,
    bonus_vnd: numOrNull(pack.bonus_vnd, pack.discount_vnd) ?? (credit != null && pay != null ? credit - pay : null)
  };
}

function normalizeMoment(value, fallbackAt, fallbackLabel) {
  if (value && typeof value === 'object') {
    return {
      ...value,
      at: isoOrNull(value.at || value.charge_at || value.cutoff_at || value.deadline_at || fallbackAt),
      label_vi: textOrNull(value.label_vi || value.label || fallbackLabel)
    };
  }
  const at = isoOrNull(value || fallbackAt);
  const label = textOrNull(fallbackLabel);
  return at || label ? { at, label_vi: label } : null;
}

/**
 * Chuẩn hoá payment_shortfall backend (hoặc alert cũ cùng hình dạng).
 * week_index giữ nguyên số backend (đánh từ 1); adapter đổi sang view index.
 * amount/balance nhìn thấy được thì shortfall = amount - balance (Bảo
 * 498.000 - 111.000 = 387.000), không tin shortfall lệch phép trừ.
 */
export function normalizePaymentShortfall(raw, { now = null, source = 'backend' } = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw.payment_shortfall && typeof raw.payment_shortfall === 'object' ? raw.payment_shortfall : raw;
  const totalUnpaid = numOrNull(a.total_unpaid_vnd);
  const balanceTotal = numOrNull(a.balance_total_vnd);
  const shortfallTotal = numOrNull(a.shortfall_total_vnd);
  const weekAmount = numOrNull(a.amount_vnd, a.need_vnd, a.payable_vnd, a.week_amount_vnd, a.required_vnd);
  const weekBalance = numOrNull(a.balance_vnd, a.current_balance_vnd, a.available_vnd, a.credit_balance_vnd);
  const serverShortfall = numOrNull(a.shortfall_vnd, a.amount_needed_vnd, a.missing_vnd, a.need_more_vnd);
  // Cumulative là nguồn sự thật khi có: Bảo amount tuần 513.000đ, số dư
  // 1.152.000đ (đủ tuần này) nhưng 3 tuần còn lại thiếu 387.000đ. Vòng
  // trước lấy amount tuần - số dư = 0 nên tracking mất cảnh báo, còn thẻ
  // tuần lại ghép "Không cần bổ sung — còn thiếu 387.000đ".
  const amount = totalUnpaid ?? (balanceTotal != null && shortfallTotal != null
    ? balanceTotal + shortfallTotal : weekAmount);
  const balance = balanceTotal ?? weekBalance;
  const computed = amount != null && balance != null ? Math.max(0, amount - balance) : null;
  // Contract tích lũy là nguồn sự thật: shortfall_total_vnd có mặt thì dùng
  // đúng nó, KHÔNG max() với trường cũ (Hà trả trực tiếp: một trường cũ
  // 289.000đ từng thắng nhãn "số dư đủ" và sinh cảnh báo oan + nút mua).
  const shortfall = shortfallTotal ?? computed ?? serverShortfall;
  const candidates = [shortfallTotal, computed, serverShortfall].filter((v) => v != null);
  const shortfallMismatch = candidates.some((v) => v !== shortfall);
  const pack = normalizePack(a.suggested_pack || a.suggested_topup || a.suggestedTopup || a.pack);
  const charge = normalizeMoment(a.charge, a.charge_at, a.charge_label_vi || a.charge_label);
  const cutoff = normalizeMoment(a.cutoff, a.cutoff_at || a.deadline_at, a.cutoff_label_vi || a.cutoff_label);
  const nowMs = now ? Date.parse(now instanceof Date ? now.toISOString() : now) : NaN;
  const cutoffMs = cutoff?.at ? Date.parse(cutoff.at) : NaN;
  const pastCutoff = typeof a.past_cutoff === 'boolean' ? a.past_cutoff
    : Number.isFinite(nowMs) && Number.isFinite(cutoffMs) ? cutoffMs <= nowMs : false;
  // Thiếu tiền thật (>0) thắng needs_topup=false của riêng tuần hiện tại;
  // thiếu 0 thì không cảnh báo dù nhãn cũ nói cần bổ sung (Lan/Hà).
  const needsTopup = shortfall != null ? shortfall > 0 : a.needs_topup === true;
  const rawLabel = textOrNull(a.label_vi || a.remaining_label_vi);
  const labelVi = rawLabel && needsTopup && a.action !== 'contact_support'
    && /không cần bổ sung|chưa cần bổ sung|đã đủ|đủ rồi|số dư[^.]*đủ|đủ cho/i.test(rawLabel) ? null : rawLabel;
  const paymentMethod = a.payment_method || null;
  const backendAction = ['buy_pack', 'contact_support', 'none'].includes(a.action) ? a.action : null;
  const action = !needsTopup ? 'none'
    : backendAction && backendAction !== 'none' ? backendAction
    : paymentMethod && paymentMethod !== 'fresh_credit' ? 'contact_support' : 'buy_pack';
  return {
    needs_topup: needsTopup,
    scope: a.scope || (shortfallTotal != null || numOrNull(a.unpaid_week_count) > 1 ? 'remaining_weeks' : 'week'),
    unpaid_week_count: numOrNull(a.unpaid_week_count),
    total_unpaid_vnd: totalUnpaid ?? amount,
    shortfall_total_vnd: shortfallTotal ?? shortfall,
    balance_total_vnd: balanceTotal ?? balance,
    first_shortfall_week_index: a.first_shortfall_week_index ?? null,
    label_vi: labelVi,
    week_index: a.week_index ?? a.first_shortfall_week_index ?? null,
    order_code: a.order_code || null,
    amount_vnd: amount,
    balance_vnd: balance,
    shortfall_vnd: shortfall,
    server_shortfall_vnd: serverShortfall ?? shortfallTotal,
    shortfall_mismatch: shortfallMismatch,
    action,
    payment_method: paymentMethod,
    // Nhãn nút MỘT wording duy nhất mọi màn; số còn thiếu do
    // topupButtonLabelVi gắn đúng một lần, không ghép nhãn backend nữa.
    action_label_vi: action === 'buy_pack' ? 'Mua thêm Gói Fresh Credit' : null,
    suggested_pack: pack,
    suggested_topup: pack,
    charge,
    charge_at: charge?.at || null,
    charge_label: charge?.label_vi || null,
    cutoff,
    cutoff_at: cutoff?.at || null,
    cutoff_label: cutoff?.label_vi || null,
    past_cutoff: pastCutoff,
    source
  };
}

/** Nhãn nút mua thêm dùng chung Dashboard/thẻ tuần/Fresh Credit/tracking:
 * đúng một lần "còn thiếu X", không kèm giá gói (giá gói giải thích riêng
 * ở dòng dưới nút), không bao giờ "Không cần bổ sung — còn thiếu". */
export function topupButtonLabelVi(shortfall, fmtFn = (n) => `${Math.round(n).toLocaleString('vi-VN')}đ`) {
  const a = normalizePaymentShortfall(shortfall);
  if (!a || !a.needs_topup) return 'Mua thêm Gói Fresh Credit';
  return a.shortfall_vnd != null
    ? `Mua thêm Gói Fresh Credit — còn thiếu ${fmtFn(a.shortfall_vnd)}`
    : 'Mua thêm Gói Fresh Credit';
}

/**
 * Fallback DUY NHẤT khi backend chưa trả payment_shortfall: suy từ số dư
 * Fresh Credit + tuần chưa trừ đầu tiên còn thiếu. Tuần đã trừ/đã trả đủ/
 * đã hủy/tạm hoãn không sinh cảnh báo; trả một phần thì chỉ tính phần còn lại.
 * weeks: [{week_index, amount_vnd/payable_vnd, balance_vnd?, charged_at,
 *   payment_state, held_reason, external_paid_vnd, captured_*_vnd, status,
 *   charge_at, deadline_at/cutoff_at, suggested_pack}]
 */
export function derivePaymentShortfall({ balanceVnd = null, credit = null, weeks = [], now = null } = {}) {
  const creditBalance = numOrNull(balanceVnd, credit?.total_vnd,
    credit && (credit.real_vnd != null || credit.promo_vnd != null)
      ? Number(credit.real_vnd || 0) + Number(credit.promo_vnd || 0) : null);
  if (creditBalance == null) return null;
  const rows = (Array.isArray(weeks) ? weeks : [])
    .filter((w) => w && typeof w === 'object')
    .slice()
    .sort((x, y) => (Number(x.week_index ?? 999) - Number(y.week_index ?? 999))
      || String(x.charge_at || x.deadline_at || '').localeCompare(String(y.charge_at || y.deadline_at || '')));
  const unpaid = [];
  for (const w of rows) {
    const status = String(w.status || '').toLowerCase();
    if (['cancelled', 'canceled', 'postponed', 'delivered', 'completed'].includes(status)) continue;
    if (w.charged_at || w.charge?.charged_at) continue;
    const payState = String(w.payment_state || w.payment_status || '').toLowerCase();
    if (['charged', 'paid', 'captured', 'prepaid', 'delivered'].includes(payState)) continue;
    const payable = numOrNull(w.payable_vnd, w.amount_vnd, w.week_amount_vnd);
    if (payable == null || payable <= 0) continue;
    const paid = (numOrNull(w.external_paid_vnd, w.direct_paid_vnd, w.card_paid_vnd, w.bank_paid_vnd) || 0)
      + (numOrNull(w.captured_real_vnd) || 0) + (numOrNull(w.captured_promo_vnd) || 0)
      + (numOrNull(w.paid_vnd) || 0);
    const held = (numOrNull(w.held_real_vnd) || 0) + (numOrNull(w.held_promo_vnd) || 0)
      + (String(w.charge?.state || '').toLowerCase() === 'held' ? payable : 0);
    if (['held', 'captured', 'direct_paid'].includes(String(w.hold_state || '').toLowerCase()) && held <= 0 && paid <= 0) continue;
    const remaining = payable - paid - held;
    if (remaining <= 0) continue;
    unpaid.push({ w, remaining });
  }
  if (!unpaid.length) return null;
  // Cộng dồn tuần còn lại, trừ dần số dư: Bảo 1.152.000đ đủ từng tuần
  // 513.000đ nhưng 3 tuần cần 1.539.000đ, thiếu 387.000đ ở tuần thứ ba.
  // Fallback cũ xét từng tuần với nguyên số dư nên không bao giờ cảnh báo.
  const total = unpaid.reduce((t, x) => t + x.remaining, 0);
  const shortfall = Math.max(0, total - creditBalance);
  if (shortfall <= 0) return null;
  let remainingBalance = creditBalance;
  let focus = unpaid[unpaid.length - 1];
  for (const x of unpaid) {
    if (x.remaining > remainingBalance) { focus = x; break; }
    remainingBalance -= x.remaining;
  }
  const w = focus.w;
  const fmtVnd = (n) => `${Math.round(n).toLocaleString('vi-VN')}đ`;
  return normalizePaymentShortfall({
    needs_topup: true,
    scope: 'remaining_weeks',
    unpaid_week_count: unpaid.length,
    total_unpaid_vnd: total,
    shortfall_total_vnd: shortfall,
    balance_total_vnd: creditBalance,
    first_shortfall_week_index: w.week_index ?? null,
    label_vi: `${unpaid.length} tuần còn lại cần ${fmtVnd(total)}; số dư Fresh Credit hiện có ${fmtVnd(creditBalance)}; còn thiếu ${fmtVnd(shortfall)}.`,
    week_index: w.week_index ?? null,
    order_code: w.order_code || null,
    amount_vnd: total,
    balance_vnd: creditBalance,
    shortfall_vnd: shortfall,
    action: 'buy_pack',
    action_label_vi: 'Mua thêm Gói Fresh Credit',
    suggested_pack: w.suggested_pack || w.suggested_topup || null,
    charge_at: w.charge_at || w.charge?.at || null,
    charge_label_vi: w.charge_label_vi || w.charge_label || null,
    cutoff_at: w.cutoff_at || w.deadline_at || null,
    past_cutoff: typeof w.past_cutoff === 'boolean' ? w.past_cutoff : undefined
  }, { now, source: 'derived' });
}

/** Câu cảnh báo thiếu tiền thân thiện dùng chung Dashboard/Credit/WeekCard/tracking. */
export function shortfallLabelVi(shortfall, fmtFn = (n) => `${Math.round(n).toLocaleString('vi-VN')}đ`) {
  const a = normalizePaymentShortfall(shortfall);
  if (!a || !a.needs_topup) return '';
  if (a.action === 'contact_support') {
    return a.label_vi && !/(hãy|vui lòng|cần) mua thêm(?!.*không)/i.test(a.label_vi.replace(/không cần mua thêm[^.;]*/gi, ''))
      ? balancedParens(a.label_vi)
      : `Còn thiếu ${fmtFn(a.shortfall_vnd)}; liên hệ MOVA Fresh để hoàn tất thanh toán.`;
  }
  // Câu chuẩn dựng từ số liệu (không tin label_vi có thể bị cắt cụt ở
  // "(tuần 4 là" như Windows): luôn đủ câu + tuần đầu tiên chưa đủ.
  const count0 = a.unpaid_week_count;
  const total0 = a.total_unpaid_vnd ?? a.amount_vnd;
  const balance0 = a.balance_total_vnd ?? a.balance_vnd;
  if (count0 != null && total0 != null && balance0 != null && a.shortfall_vnd != null) {
    const focus = a.first_shortfall_week_index ?? a.week_index;
    return `${count0} tuần còn lại cần ${fmtFn(total0)}; số dư Fresh Credit hiện có ${fmtFn(balance0)}; còn thiếu ${fmtFn(a.shortfall_vnd)}.${focus != null ? ` Tuần ${focus} là tuần đầu tiên chưa đủ số dư.` : ''}`;
  }
  if (a.label_vi) return balancedParens(a.label_vi);
  const count = a.unpaid_week_count;
  const total = a.total_unpaid_vnd ?? a.amount_vnd;
  const balance = a.balance_total_vnd ?? a.balance_vnd;
  if (count != null && total != null && balance != null) {
    return `${count} tuần còn lại cần ${fmtFn(total)}; số dư Fresh Credit hiện có ${fmtFn(balance)}; còn thiếu ${fmtFn(a.shortfall_vnd)}.`;
  }
  if (total != null && balance != null) {
    const scopeText = a.scope === 'remaining_weeks' ? 'Các tuần còn lại' : 'Tuần này';
    return `${scopeText} cần ${fmtFn(total)}; số dư Fresh Credit hiện có ${fmtFn(balance)}; còn thiếu ${fmtFn(a.shortfall_vnd)}.`;
  }
  return `Còn thiếu ${fmtFn(a.shortfall_vnd)} Fresh Credit.`;
}

// ---- Milestones: một chuỗi backend, dedupe semantic, không tự thêm kho ----

const SEMANTIC_BY_TYPE = {
  payment: 'payment', paid: 'payment', charged: 'charged',
  order_locked: 'locked', factory_batch_locked: 'locked', batch_locked: 'locked',
  prepping: 'prepping', in_transit: 'in_transit',
  warehouse_or_collection: 'warehouse', collection_arrived: 'warehouse',
  last_mile: 'delivering', delivering: 'delivering',
  completed: 'completed', delivered: 'completed',
  factory_ready: 'factory_ready', carrier_booked: 'carrier_booked',
  locked: 'locked', batch_locked: 'locked', batch_lock: 'locked', order_locked: 'locked',
  charged: 'charged', payment_charged: 'charged', charge_captured: 'charged', captured: 'charged', paid: 'charged',
  charge_scheduled: 'charge_scheduled', awaiting_charge: 'charge_scheduled', not_yet_charged: 'charge_scheduled',
  cutoff: 'cutoff', cutoff_reached: 'cutoff',
  prepping: 'prepping', production_started: 'prepping', production: 'prepping', prep: 'prepping', preparing: 'prepping',
  packed: 'packed', packing_done: 'packed', production_finished: 'packed',
  qc_temp_pass: 'qc', qc_temp_fail: 'qc', qc: 'qc',
  in_transit: 'in_transit', factory_departed: 'in_transit', departed: 'in_transit', shipping: 'in_transit',
  trunk_departed: 'in_transit', on_truck: 'in_transit',
  cross_dock: 'warehouse', crossdock: 'warehouse', collection_arrived: 'warehouse',
  hub_arrived: 'warehouse', warehouse_arrived: 'warehouse', collection_point_arrived: 'warehouse',
  carrier_handed_over: 'carrier_handed_over', handed_over: 'carrier_handed_over', handover: 'carrier_handed_over',
  factory_ready: 'factory_ready', ready_for_dispatch: 'factory_ready',
  carrier_booked: 'carrier_booked', auto_booked: 'carrier_booked', auto_dispatch_booked: 'carrier_booked',
  shipper_assigned: 'shipper_assigned', driver_assigned: 'shipper_assigned',
  delivering: 'delivering', out_for_delivery: 'delivering', delivery_started: 'delivering', route_dispatched: 'delivering',
  completed: 'completed', delivered: 'completed',
  failed: 'failed', delivery_failed: 'failed',
  return_received: 'return_received', redelivery_scheduled: 'redelivery_scheduled',
  redelivery_dispatched: 'delivering', cancelled: 'cancelled', canceled: 'cancelled'
};

const stripDiacritics = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

/** Khóa ngữ nghĩa của một mốc/sự kiện để dedupe state/event trùng nhau. */
export function milestoneSemanticKey(row = {}) {
  const type = String(row.key || row.type || row.event_type || row.code || row.state_key || '').trim().toLowerCase();
  if (SEMANTIC_BY_TYPE[type]) return SEMANTIC_BY_TYPE[type];
  const label = stripDiacritics(row.label_vi || row.label || '').toLowerCase();
  if (!label) return type || null;
  const hasLocked = /chot so|chot don|khoa lo/.test(label);
  const hasCharged = /chot tru|da tru tien|tru tien thanh cong/.test(label);
  if (hasLocked && hasCharged) return `locked+charged:${label}`;
  if (/ve kho|kho tp|kho phu|diem gom|diem tap ket|cross.?dock|chia don tai diem/.test(label)) return 'warehouse';
  if (hasCharged) return 'charged';
  if (hasLocked) return 'locked';
  if (/so che|dang chuan bi|san xuat/.test(label)) return 'prepping';
  if (/dong goi|dong hop|dong thung/.test(label)) return 'packed';
  if (/ban giao.*(carrier|hang|don vi van chuyen)|giao cho.*(carrier|hang)/.test(label)) return 'carrier_handed_over';
  if (/dang van chuyen|roi nha may|tren xe|dang tren duong|van chuyen/.test(label)) return 'in_transit';
  if (/dang giao|shipper dang|giao hang/.test(label) && !/da giao|giao thanh cong/.test(label)) return 'delivering';
  if (/da giao|giao thanh cong|khach da nhan|da nhan hang/.test(label)) return 'completed';
  if (/giao khong thanh cong|khong giao duoc/.test(label)) return 'failed';
  return type || `label:${label.replace(/\s+/g, ' ').trim()}`;
}

export const isWarehouseSemantic = (row) => milestoneSemanticKey(row) === 'warehouse';

/** Phương án A/B/C/D từ mọi tên field backend có thể dùng; lạ -> null. */
export function normalizeDispatchPlan(raw = {}) {
  const value = raw.plan ?? raw.dispatch_plan ?? raw.route_plan ?? raw.route_kind
    ?? raw.delivery_plan ?? raw.fulfillment_plan ?? raw.plan_kind ?? null;
  if (value == null || value === '') return null;
  const key = String(value).trim().toUpperCase().replace(/[\s-]+/g, '_');
  const map = {
    A: 'A', CONCENTRATED: 'A', BUILDING_POINT: 'A', DIRECT_TO_BUILDING: 'A', FACTORY_TO_BUILDING_POINT: 'A',
    B: 'B', DIRECT: 'B', DIRECT_ROUTE: 'B', DISPERSED: 'B', FACTORY_TO_CUSTOMER: 'B', DIRECT_TO_CUSTOMER: 'B',
    CARRIER: 'B', DIRECT_CARRIER: 'B', CARRIER_DIRECT: 'B', LAST_MILE_CARRIER: 'B', FACTORY_TO_CARRIER: 'B',
    C: 'C', HYBRID: 'C', COLLECTION_POINT: 'C', FACTORY_TO_COLLECTION_POINT: 'C',
    D: 'D', CROSS_DOCK: 'D', CROSSDOCK: 'D', FACTORY_TO_CROSSDOCK: 'D', FACTORY_TO_CROSS_DOCK: 'D'
  };
  return map[key] || null;
}

/**
 * Kho/điểm gom chỉ hiện khi phương án thực tế dùng kho (C/D) VÀ có sự kiện/
 * mốc/địa điểm tương ứng. A/B/direct/carrier thẳng: không kho, kể cả payload
 * còn mốc kho cũ sau khi admin đổi phương án. Chưa rõ phương án: chỉ tin
 * sự kiện/mốc kho tường minh của backend, không tin bước mẫu hay địa điểm lẻ.
 */
export function trackingUsesWarehouse({ plan = null, milestones = [], events = [] } = {}) {
  const warehouseEvent = [...milestones, ...events].some((row) => isWarehouseSemantic(row));
  if (plan === 'A' || plan === 'B') return false;
  // C/D + địa điểm lẻ chưa đủ: mốc kho chỉ hiện khi có sự kiện/mốc kho
  // tương ứng (địa điểm chỉ dùng cho hành trình, xem adapter tracking).
  if (plan === 'C' || plan === 'D') return warehouseEvent;
  return warehouseEvent;
}

function normalizeTemporalState(rawState, atBusiness, businessAt) {
  const s = String(rawState || '').trim().toLowerCase();
  // Mốc ở tương lai so với giờ nghiệp vụ (dev clock) luôn là Dự kiến,
  // kể cả state cũ ghi done/current.
  if (atBusiness && businessAt && Date.parse(atBusiness) > Date.parse(businessAt)) return 'scheduled';
  if (['scheduled', 'future', 'upcoming', 'pending', 'planned'].includes(s)) return 'scheduled';
  if (['current', 'in_progress', 'active', 'ongoing'].includes(s)) return 'current';
  if (['done', 'completed', 'complete', 'past', 'occurred', 'happened'].includes(s)) return 'occurred';
  if (atBusiness && businessAt) return 'occurred';
  return s || null;
}

/**
 * Chuẩn hoá + dedupe chuỗi milestones backend (một chuỗi duy nhất).
 * Trùng semantic (Đã chốt đơn / Đang sơ chế / Đang vận chuyển lặp ở
 * state+event) gộp thành một mốc, giữ bản giàu thông tin nhất.
 * Mốc kho bị loại khi usesWarehouse=false.
 */
export function normalizeMilestones(list, { businessAt = null, usesWarehouse = true } = {}) {
  const rows = (Array.isArray(list) ? list : [])
    .filter((m) => m && typeof m === 'object' && (m.label_vi || m.label || m.key || m.type || m.event_type))
    .map((m, index) => {
      const atBusiness = isoOrNull(m.at_business || m.business_at || m.at || m.occurred_at || m.scheduled_at || m.expected_at);
      const atReal = isoOrNull(m.at_real || m.real_at || m.recorded_at);
      const components = (Array.isArray(m.components) ? m.components : [])
        .filter((c) => c && typeof c === 'object')
        .map((c) => ({
          key: c.key || c.type || c.code || null,
          label_vi: textOrNull(cleanCustomerFactoryText(c.label_vi || c.label || '')),
          amount_vnd: numOrNull(c.amount_vnd, c.value_vnd),
          note_vi: textOrNull(cleanCustomerFactoryText(c.note_vi || c.note || ''))
        }));
      return {
        sequence: numOrNull(m.sequence),
        key: m.key || m.type || m.event_type || m.code || null,
        type: m.type || m.event_type || m.key || m.code || null,
        semantic: milestoneSemanticKey(m),
        label_vi: (() => {
          const rawLabel = textOrNull(m.label_vi || m.label);
          // Thứ tự/wording chuẩn phía khách: Đã thanh toán → Lô giao đã
          // chốt → Sơ chế xử lí tại nhà máy → Vận chuyển từ nhà máy →
          // Shipper giao chặng cuối → Giao tới bạn.
          const canonical = {
            locked: 'Lô giao đã chốt',
            prepping: 'Sơ chế xử lí tại nhà máy',
            in_transit: 'Vận chuyển từ nhà máy',
            delivering: 'Shipper giao chặng cuối',
            completed: 'Giao tới bạn'
          }[milestoneSemanticKey(m)];
          if (canonical) return canonical;
          if (!rawLabel) return rawLabel;
          if (/^dự kiến chốt sổ$/i.test(rawLabel)) return 'Dự kiến chốt lô giao';
          return cleanCustomerFactoryText(rawLabel);
        })(),
        at_business: atBusiness,
        at_real: atReal,
        at: atBusiness,
        temporal_state: normalizeTemporalState(m.temporal_state || m.state || m.status, atBusiness, businessAt),
        payment_explanation_vi: textOrNull(cleanCustomerFactoryText(
          m.payment_explanation_vi
          || (m.payment_explanation && typeof m.payment_explanation === 'object'
            ? m.payment_explanation.explanation_vi : m.payment_explanation)
          || m.explanation_vi
          || (milestoneSemanticKey(m) === 'charged' ? m.note_vi || m.note : null) || '')),
        components,
        location_name: textOrNull(cleanCustomerFactoryText(m.location_name || m.location?.name || '')),
        location_address: textOrNull(cleanCustomerFactoryText(m.location_address || m.address || m.location?.address || '')),
        note: (() => {
          const note = textOrNull(m.note_vi || m.note);
          const expl = m.payment_explanation_vi
            || (m.payment_explanation && typeof m.payment_explanation === 'object'
              ? m.payment_explanation.explanation_vi : null);
          return note && expl && note.includes(expl) ? null
            : note ? cleanCustomerFactoryText(sanitizeTechText(note)) : null;
        })(),
        _index: index
      };
    })
    .filter((m) => usesWarehouse || m.semantic !== 'warehouse');
  const bySemantic = new Map();
  for (const row of rows) {
    const key = row.semantic || `row:${row._index}`;
    const prev = bySemantic.get(key);
    if (!prev) { bySemantic.set(key, row); continue; }
    // Gộp trùng: giữ nhãn/giờ/giải thích của bản giàu hơn, không nhân đôi mốc.
    bySemantic.set(key, {
      ...prev,
      label_vi: prev.label_vi || row.label_vi,
      at_business: prev.at_business || row.at_business,
      at_real: prev.at_real || row.at_real,
      at: prev.at || row.at,
      temporal_state: prev.temporal_state === 'scheduled' && row.temporal_state === 'scheduled'
        ? 'scheduled'
        : prev.temporal_state === 'occurred' || row.temporal_state === 'occurred'
          ? 'occurred' : prev.temporal_state || row.temporal_state,
      payment_explanation_vi: prev.payment_explanation_vi || row.payment_explanation_vi,
      components: prev.components.length ? prev.components : row.components,
      location_name: prev.location_name || row.location_name,
      location_address: prev.location_address || row.location_address,
      note: prev.note || row.note
    });
  }
  // Thứ tự CHUẨN một chuỗi, không sort theo giờ: mốc dự kiến không có giờ
  // từng bị đưa lên trước Đã thanh toán/Lô giao đã chốt (ảnh Windows).
  const RANK = { payment: 0, charged: 0, locked: 1, prepping: 2, packed: 2.2, factory_ready: 2.5, in_transit: 3, warehouse: 4, carrier_handed_over: 4.5, carrier_booked: 4.6, delivering: 5, failed: 5.5, completed: 6 };
  const rankOf = (row) => (Number.isFinite(Number(row.sequence)) && row.sequence != null
    ? Number(row.sequence) : RANK[row.semantic] ?? 50);
  return [...bySemantic.values()]
    .sort((a, b) => rankOf(a) - rankOf(b) || a._index - b._index)
    .map(({ _index, ...row }) => row);
}

// ---- Tự động đặt hãng khi nhà máy sẵn sàng (factory_ready) ----
// Contract đề xuất với backend (Admin dispatch + customer tracking cùng
// fields): factory_ready_at, ready_for_dispatch, auto_dispatch_status,
// auto_dispatch{status,attempts,last_error,updated_at,next_retry_at,
// carrier_key,environment}, carrier_order_id, carrier_status,
// carrier_fee_vnd, tracking_url, shipper{name},
// shipper_location{lat,lng,updated_at,source}.
export const AUTO_DISPATCH_LABEL = {
  not_ready: 'Chưa xác nhận sẵn sàng giao',
  ready: 'Nhà máy đã sẵn sàng — đang chờ tự động đặt hãng',
  quoting: 'Đang tự động báo giá Lalamove',
  booking: 'Đang tự động đặt Lalamove',
  retrying: 'Đang thử đặt hãng lại tự động',
  booked: 'Đã tự động đặt hãng — đang chờ shipper',
  shipper_assigned: 'Shipper đã nhận đơn',
  picking_up: 'Shipper đang tới lấy hàng',
  picked_up: 'Shipper đã lấy hàng',
  delivering: 'Shipper đang giao hàng',
  delivered: 'Đã giao hàng',
  quote_failed: 'Báo giá tự động chưa thành công',
  book_failed: 'Đặt hãng tự động chưa thành công',
  failed: 'Đặt hãng tự động chưa thành công',
  fallback_manual: 'Đã chuyển dự phòng thủ công',
  cancelled: 'Đã hủy đặt hãng',
  canceled: 'Đã hủy đặt hãng'
};
const AUTO_STATUS_ALIASES = {
  pending: 'ready', queued: 'ready', factory_ready: 'ready', ready_for_dispatch: 'ready',
  quote_pending: 'quoting', quote: 'quoting', book_pending: 'booking', booking_pending: 'booking',
  assigned: 'shipper_assigned', driver_assigned: 'shipper_assigned',
  on_the_way_to_pickup: 'picking_up', pickup: 'picking_up',
  in_transit: 'delivering', out_for_delivery: 'delivering', completed: 'delivered',
  error: 'failed', manual_fallback: 'fallback_manual', fallback: 'fallback_manual'
};
export const AUTO_DISPATCH_ACTIVE = ['ready', 'quoting', 'booking', 'retrying', 'booked', 'shipper_assigned', 'picking_up', 'picked_up', 'delivering'];
export const AUTO_DISPATCH_FAILED = ['quote_failed', 'book_failed', 'failed'];

export function normalizeAutoDispatch(raw = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const ad = raw.auto_dispatch && typeof raw.auto_dispatch === 'object' ? raw.auto_dispatch : {};
  const carrier = raw.carrier && typeof raw.carrier === 'object' ? raw.carrier : {};
  const factoryReadyAt = isoOrNull(raw.factory_ready_at || ad.factory_ready_at || raw.ready_at);
  const rawStatus = String(raw.auto_dispatch_status || ad.status || ad.state || '').trim().toLowerCase();
  let status = AUTO_DISPATCH_LABEL[rawStatus] ? rawStatus : AUTO_STATUS_ALIASES[rawStatus] || null;
  if (!status && (factoryReadyAt || raw.ready_for_dispatch === true || ad.ready === true)) status = 'ready';
  const carrierOrderId = raw.carrier_order_id || ad.carrier_order_id || carrier.order_id || carrier.external_tracking_code || null;
  if (!status && carrierOrderId) status = 'booked';
  if (!status && !factoryReadyAt && !carrierOrderId) return null;
  const shipperLoc = [raw.shipper_location, ad.shipper_location, carrier.shipper_location]
    .find((x) => x && typeof x === 'object') || null;
  return {
    status: status || 'not_ready',
    label_vi: textOrNull(cleanCustomerFactoryText(raw.auto_dispatch_label_vi || ad.label_vi || '')) || AUTO_DISPATCH_LABEL[status || 'not_ready'],
    factory_ready_at: factoryReadyAt,
    ready_for_dispatch: Boolean(factoryReadyAt || raw.ready_for_dispatch || ad.ready),
    carrier_key: ad.carrier_key || raw.carrier_key || carrier.key || 'lalamove',
    carrier_name: textOrNull(carrier.name || raw.carrier_name) || 'Lalamove',
    carrier_order_id: carrierOrderId ? String(carrierOrderId) : null,
    carrier_status: raw.carrier_status || ad.carrier_status || carrier.status || carrier.last_status || null,
    carrier_status_label_vi: textOrNull(raw.carrier_status_label_vi || ad.carrier_status_label_vi || carrier.status_label_vi || carrier.last_status_label_vi),
    carrier_fee_vnd: numOrNull(raw.carrier_fee_vnd, ad.carrier_fee_vnd, carrier.fee_vnd, carrier.carrier_fee_vnd),
    tracking_url: raw.tracking_url || ad.tracking_url || carrier.tracking_url || null,
    attempts: numOrNull(ad.attempts, raw.auto_dispatch_attempts),
    last_error_label_vi: textOrNull(ad.last_error_label_vi || ad.diagnostic_label_vi || ad.diagnostic
      || ad.last_error || raw.auto_dispatch_last_error),
    last_error_code: textOrNull(ad.last_error_code || ad.error_code || raw.auto_dispatch_last_error_code),
    diagnostic_label_vi: textOrNull(ad.diagnostic_label_vi || ad.diagnostic || ad.hint_vi || ad.next_action_vi),
    next_retry_after_seconds: numOrNull(ad.next_retry_after_seconds, ad.retry_after_seconds),
    next_retry_at: isoOrNull(ad.next_retry_at || raw.auto_dispatch_next_retry_at),
    updated_at: isoOrNull(ad.updated_at || raw.auto_dispatch_updated_at),
    environment: ad.environment || raw.carrier_environment || carrier.environment || null,
    shipper_name: textOrNull(raw.shipper?.name || ad.shipper_name || carrier.shipper_name),
    shipper_location: shipperLoc
      ? {
          lat: numOrNull(shipperLoc.lat, shipperLoc.latitude),
          lng: numOrNull(shipperLoc.lng, shipperLoc.lon, shipperLoc.longitude),
          updated_at: isoOrNull(shipperLoc.updated_at || shipperLoc.recorded_at),
          source: shipperLoc.source || null
        }
      : null
  };
}

/** Nút Admin theo trạng thái tự động: xác nhận sẵn sàng / thử lại / dự phòng / hủy. */
export function autoDispatchActions(order = {}) {
  const ad = order.auto_dispatch && typeof order.auto_dispatch === 'object' && order.auto_dispatch.status
    ? order.auto_dispatch : normalizeAutoDispatch(order);
  const status = ad?.status || 'not_ready';
  const dispatchable = order.dispatchable !== false;
  return {
    status,
    can_confirm_ready: dispatchable && status === 'not_ready',
    can_retry: AUTO_DISPATCH_FAILED.includes(status),
    can_fallback: AUTO_DISPATCH_FAILED.includes(status) || status === 'retrying',
    can_cancel: ['ready', 'quoting', 'booking', 'retrying', 'booked', 'shipper_assigned'].includes(status)
  };
}

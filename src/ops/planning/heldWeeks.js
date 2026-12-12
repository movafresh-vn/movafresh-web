// Đơn tạm hoãn (charge_failed / chưa vào lô) trên màn Kế hoạch: chuẩn hoá payload
// máy chủ (field mới có thể chưa có ở backend cũ -> danh sách rỗng, ẩn khối) và
// dịch lý do tạm hoãn sang tiếng Việt dễ hiểu cho người vận hành.

export const CHARGE_REASON_LABEL = {
  not_yet_charged: 'Chưa tới mốc trừ tiền',
  insufficient_credit: 'Số dư Fresh Credit chưa đủ',
  no_active_token: 'Chưa có thẻ còn hiệu lực để trừ',
  batch_locked_unpaid: 'Lô đã chốt mà đơn chưa trả tiền'
};

export const chargeReasonLabel = (reason) => CHARGE_REASON_LABEL[reason] || (reason ? String(reason) : 'Chưa rõ lý do');

const pickList = (obj) => {
  if (!obj || typeof obj !== 'object') return [];
  for (const k of ['held_weeks', 'heldWeeks', 'unpaid_weeks_list', 'held', 'charge_failed_weeks']) {
    if (Array.isArray(obj[k])) return obj[k];
  }
  // Payload lồng nhau ({ batch: {...} } / { detail: {...} }) cũng đọc được.
  for (const k of ['batch', 'detail', 'data']) {
    const nested = pickList(obj[k]);
    if (nested.length) return nested;
  }
  return [];
};

const flatten = (sources) => sources.flatMap((src) => (src && typeof src === 'object' ? [src, src.batch, src.detail, src.data].filter(Boolean) : []));

/**
 * Danh sách tuần tạm hoãn từ một hoặc nhiều nguồn payload (overview.detail, batch...).
 * Chỉ giữ tuần có mã tuần (week_id/id) để bấm "Trừ tiền và nhận vào lô" được;
 * thiếu mã thì bỏ qua thay vì hiện nút không gọi được.
 */
export function normalizeHeldWeeks(...sources) {
  const seen = new Set();
  const out = [];
  for (const src of sources) {
    for (const w of pickList(src)) {
      if (!w || typeof w !== 'object') continue;
      const weekId = w.week_id ?? w.weekId ?? w.id ?? null;
      if (weekId == null || seen.has(String(weekId))) continue;
      seen.add(String(weekId));
      out.push({
        weekId,
        orderCode: w.order_code || w.orderCode || null,
        customerName: w.customer_name || w.customerName || null,
        status: w.status || 'charge_failed',
        chargeReason: w.charge_reason || w.chargeReason || w.held_reason || null,
        amountNeededVnd: w.amount_needed_vnd ?? w.amountNeededVnd ?? null,
        chargeAt: w.charge_at || w.chargeAt || null
      });
    }
  }
  return out;
}

/** Số tuần đã giao từ payload (delivered_weeks có thể là số hoặc danh sách); thiếu -> null. */
export function deliveredWeeksCount(...sources) {
  for (const src of flatten(sources)) {
    const v = src.delivered_weeks ?? src.deliveredWeeks;
    if (Array.isArray(v)) return v.length;
    if (v != null && Number.isFinite(Number(v))) return Number(v);
    if (src.counts && src.counts.delivered != null) return Number(src.counts.delivered);
  }
  return null;
}

/** Phase của lô từ payload: 'DELIVERED' khi máy chủ báo đã giao hết (field phase hoặc status). */
export function batchPhaseOf(...sources) {
  for (const src of flatten(sources)) {
    const p = src.phase || src.batch_phase || src.status;
    if (typeof p === 'string' && p) return p.toUpperCase();
  }
  return null;
}

/** Kết quả POST charge-and-accept thành câu cho người vận hành (giữ ý chính của máy chủ). */
export function chargeAcceptSummary(r, orderCode) {
  const who = orderCode ? `Đơn ${orderCode}: ` : '';
  if (!r) return `${who}không có phản hồi từ máy chủ.`;
  if (r.status === 'charged' || r.ok === true) return `${who}đã trừ tiền và nhận vào lô.${r.message ? ` ${r.message}` : ''}`;
  const reason = r.reason ? ` (${chargeReasonLabel(r.reason)})` : '';
  return `${who}chưa trừ được tiền${reason}.${r.message ? ` ${r.message}` : ''}`;
}

/** Lỗi charge-and-accept (409 khi lô đã PREPPING...) thành câu rõ ràng, giữ message máy chủ. */
export function chargeAcceptError(e) {
  if (e && e.status === 409) {
    return `Lô đã bắt đầu sơ chế nên không nhận thêm đơn được nữa.${e.message ? ` Máy chủ báo: ${e.message}` : ''}`;
  }
  return (e && e.message) || 'Không trừ tiền và nhận vào lô được.';
}

// Đơn giữ lại (chưa trừ được tiền / chưa vào lô) trên màn Kế hoạch: chuẩn hoá
// payload máy chủ và dịch mọi mã lý do sang tiếng Việt vận hành. Mã kỹ thuật
// (bank_transfer_pending, charge_failed...) không bao giờ hiện nguyên văn.
import {
  CHARGE_REASON_LABEL,
  chargeReasonLabel,
  isAwaitingCharge,
  reasonCodeOf,
  sanitizeTechText,
  weekStatusLabel
} from '../../shared/domain/chargeLabels';

export { CHARGE_REASON_LABEL, chargeReasonLabel, isAwaitingCharge, weekStatusLabel };

const pickList = (obj) => {
  if (!obj || typeof obj !== 'object') return [];
  for (const k of ['held_weeks', 'heldWeeks', 'unpaid_weeks_list', 'held', 'charge_failed_weeks', 'awaiting_charge_weeks']) {
    if (Array.isArray(obj[k])) return obj[k];
  }
  for (const k of ['batch', 'detail', 'data']) {
    const nested = pickList(obj[k]);
    if (nested.length) return nested;
  }
  return [];
};

const flatten = (sources) => sources.flatMap((src) => (src && typeof src === 'object' ? [src, src.batch, src.detail, src.data].filter(Boolean) : []));

/**
 * Danh sách tuần giữ lại từ một hoặc nhiều nguồn payload. Chỉ giữ tuần có mã
 * tuần để bấm "Trừ tiền và nhận vào lô" được. Mã đơn hiện đúng như máy chủ
 * trả (order_code); thiếu mã đơn thì orderCode = null, giao diện không lấy
 * UUID tuần thay mã đơn.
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
      const chargeReason = w.charge_reason || w.chargeReason || w.held_reason || w.reason || null;
      const row = {
        weekId,
        orderCode: w.order_code || w.orderCode || null,
        customerName: w.customer_name || w.customerName || null,
        status: w.status || 'charge_failed',
        chargeReason,
        amountNeededVnd: w.amount_needed_vnd ?? w.amountNeededVnd ?? null,
        chargeAt: w.charge_at || w.chargeAt || null,
        chargedAt: w.charged_at || w.chargedAt || null,
        nextAction: w.next_action || w.nextAction || w.resolution || w.disposition || null
      };
      row.awaitingCharge = isAwaitingCharge(row);
      row.reasonLabel = chargeReasonLabel(chargeReason);
      row.statusLabel = weekStatusLabel(row.status);
      out.push(row);
    }
  }
  return out;
}

/** Tách đơn chưa tới mốc trừ tiền khỏi đơn giữ lại thật (không gọi là tạm hoãn). */
export function splitHeldWeeks(weeks = []) {
  return {
    awaiting: weeks.filter((w) => w.awaitingCharge || isAwaitingCharge(w)),
    held: weeks.filter((w) => !(w.awaitingCharge || isAwaitingCharge(w)))
  };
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

const vnd = (n) => `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0))}đ`;

// Câu của máy chủ chỉ giữ khi đã làm sạch mã kỹ thuật và không trùng ý chính.
function cleanServerMessage(message, alreadySaid) {
  if (!message) return '';
  const clean = sanitizeTechText(message);
  if (!clean || clean.length < 4) return '';
  if (alreadySaid && clean.toLowerCase().includes(alreadySaid.toLowerCase())) return '';
  return ` ${clean.endsWith('.') ? clean : `${clean}.`}`;
}

/**
 * Kết quả POST charge-and-accept thành câu chữ rõ ràng, LUÔN có kết quả:
 * thành công hay thất bại + lý do tiếng Việt + số tiền cần nạp nếu có.
 * Nhận nhiều dạng payload (ok/status/charged/accepted/reason/code...).
 */
export function chargeAcceptSummary(r, orderCode) {
  const who = orderCode ? `Đơn ${orderCode}: ` : 'Đơn này: ';
  if (!r || typeof r !== 'object') return `${who}không có phản hồi từ máy chủ — chưa rõ đã trừ tiền hay chưa, kiểm tra lại trước khi bấm lại.`;
  const status = String(r.status || '').toLowerCase();
  const success = r.ok === true || r.charged === true || r.accepted === true
    || ['charged', 'accepted', 'paid', 'success', 'ok'].includes(status);
  const amount = r.charged_amount_vnd ?? r.amount_vnd ?? r.chargedAmountVnd ?? null;
  if (success) {
    const amountText = amount != null && Number(amount) > 0 ? ` Đã chốt trừ tiền ${vnd(amount)}.` : '';
    return `${who}thành công — đã chốt trừ tiền và nhận vào lô.${amountText}${cleanServerMessage(r.message, 'đã trừ tiền')}`;
  }
  const reason = r.reason || r.code || r.charge_reason || r.held_reason || r.error_code
    || (r.error && (r.error.reason || r.error.code)) || status || null;
  const reasonLabel = chargeReasonLabel(reason, 'máy chủ chưa nêu rõ lý do');
  const needed = r.amount_needed_vnd ?? r.amountNeededVnd ?? (r.error && r.error.amount_needed_vnd) ?? null;
  const neededText = needed != null && Number(needed) > 0 ? ` Cần nạp thêm ${vnd(needed)}.` : '';
  return `${who}thất bại — chưa trừ được tiền, đơn chưa vào lô. Lý do: ${reasonLabel}.${neededText}${cleanServerMessage(r.message || (r.error && r.error.message), reasonLabel)}`;
}

/** Lỗi charge-and-accept thành câu rõ ràng; không hiện mã thô của máy chủ. */
export function chargeAcceptError(e, orderCode) {
  const who = orderCode ? `Đơn ${orderCode}: ` : 'Đơn này: ';
  const details = (e && (e.details || e.error)) || {};
  const reason = details.reason || details.code || (e && e.code) || null;
  const code = reasonCodeOf(reason) || String(reason || '').toLowerCase();
  if (code.includes('prepping') || (e && e.status === 409 && /prep|sơ chế/i.test(String(e.message || '')))) {
    return `${who}thất bại — lô đã bắt đầu sơ chế nên không nhận thêm đơn vào lô này được nữa. Xử lý tiếp: chuyển sang tuần giao kế tiếp hoặc hoàn tiền theo chính sách.`;
  }
  if (['batch_delivered', 'batch_closed', 'batch_finished'].includes(code)) {
    return `${who}thất bại — ${chargeReasonLabel(code)}. Xử lý tiếp: chuyển sang tuần giao kế tiếp hoặc hoàn tiền theo chính sách.`;
  }
  if (e && e.status === 409) {
    return `${who}thất bại — lô không còn nhận thêm đơn ở trạng thái hiện tại. Lý do: ${chargeReasonLabel(reason, 'lô đã qua bước nhận đơn')}.`;
  }
  if (e && e.status === 404) return `${who}thất bại — không tìm thấy đơn này trong lô. Tải lại trang rồi kiểm tra mã đơn.`;
  if (e && (e.status === 401 || e.status === 403)) return `${who}thất bại — tài khoản này không có quyền trừ tiền nhận vào lô.`;
  if (e && (e.code === 'NETWORK_ERROR' || e.status === 0)) {
    return `${who}thất bại — không kết nối được máy chủ, chưa rõ đã trừ tiền hay chưa. Kiểm tra lại trạng thái đơn trước khi bấm lại.`;
  }
  const needed = details.amount_needed_vnd ?? (e && e.amount_needed_vnd) ?? null;
  const neededText = needed != null && Number(needed) > 0 ? ` Cần nạp thêm ${vnd(needed)}.` : '';
  const label = chargeReasonLabel(reason, '');
  const msg = cleanServerMessage(e && e.message, label);
  if (label && label !== 'Chưa rõ lý do — kiểm tra lại với điều phối') {
    return `${who}thất bại — chưa trừ được tiền, đơn chưa vào lô. Lý do: ${label}.${neededText}${msg}`;
  }
  return `${who}thất bại — không trừ tiền và nhận vào lô được.${neededText}${msg || ' Kiểm tra lại số dư của khách rồi thử lại.'}`;
}

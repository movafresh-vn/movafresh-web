// Điều phối chuyến hybrid A/B/C/D (bước tiếp sau màn Cấu hình hybrid):
// lớp chuẩn hoá phòng thủ cho hợp đồng API điều phối/chi phí/hãng.
// Tên trường backend có thể lệch nhẹ nên mỗi trường đọc nhiều alias;
// dữ liệu thiếu/không đúng dạng thì trả giá trị rỗng rõ ràng, không ném lỗi,
// và giá null luôn hiển thị "Chưa có báo giá", tuyệt đối không thành 0đ.
import { carrierBadge, normalizePickupPoint } from './hybridConfigUi.js';
import { autoDispatchActions, balancedParens, calibratedDeliveryFeeVnd, formatMeasuredAtVi, isChargedEvidence, isLockedEvidence, nestedDistanceOf, normalizeAutoDispatch, normalizePaymentLockLabel } from '../shared/domain/chargeLabels.js';
export { autoDispatchActions };

export const PLANS = ['A', 'B', 'C', 'D'];
export const PLAN_LABELS = {
  A: 'A · Giao thẳng từ nhà máy đối tác KCN Hiệp Phước tới điểm tòa/điểm nhận tập trung (không qua kho)',
  B: 'B · Tuyến trực tiếp phân tán/carrier từ nhà máy đối tác KCN Hiệp Phước, ≤ ngưỡng B→C (không qua kho/cross-dock/hub)',
  C: 'C · Hybrid qua điểm gom Quận 7, > ngưỡng B→C (chỉ là mốc trung gian khi có vận hành thật)',
  D: 'D · Kho trung chuyển/cross-dock (chỉ khi đủ ngưỡng ổn định và có quyết định)'
};
/** Khoảng cách từng đơn cho Admin: km + nguồn + thời điểm, không bịa. */
export function dispatchDistanceText(o = {}) {
  const { km, source, sourceLabel, measuredAt } = nestedDistanceOf(o);
  const sourceText = balancedParens(sourceLabel
    || (source === 'carrier_quote' ? 'khoảng cách từ báo giá hãng vận chuyển'
      : source === 'straight_line_estimate' ? 'ước tính chim bay từ tọa độ (chưa phải khoảng cách đường)'
      : source === 'road_distance' ? 'khoảng cách đường bộ đã đo'
      : source === 'manual_ops' ? 'khoảng cách điều phối nhập thủ công'
      : source || ''));
  if (km == null) return 'Chưa đo khoảng cách — chưa có báo giá hãng/tọa độ đủ để đo, không bịa km';
  const kmText = String(Math.round(Number(km) * 10) / 10).replace('.', ',');
  return `Khoảng cách: ${kmText} km${sourceText ? ` · nguồn: ${sourceText}` : ''}${measuredAt ? ` · đo/ghi lúc ${formatMeasuredAtVi(measuredAt)}` : ' · máy chủ chưa trả thời điểm đo'}`;
}
export const PLAN_SHORT = { A: 'A giao thẳng', B: 'B tuyến trực tiếp', C: 'C hybrid Quận 7', D: 'D cross-dock' };
export const DISPATCH_STATUS_LABELS = {
  forecast: 'Chưa chốt (dự kiến)',
  locked: 'Đã khoá phương án',
  override: 'Đã ghi đè tay'
};
// Phí giao khách trả theo khoảng cách (hiển thị riêng, không trừ vào chi phí/đơn).
export const DEFAULT_CUSTOMER_FEE_TIERS = [
  { label: '≤3km', fee_vnd: 15000 },
  { label: '3–7km', fee_vnd: 25000 },
  { label: '7–12km', fee_vnd: 35000 },
  { label: '>12km', fee_vnd: 50000 }
];
export const KNOWN_CARRIERS = [
  { key: 'ahamove', name: 'Ahamove' },
  { key: 'grabexpress', name: 'GrabExpress' },
  { key: 'lalamove', name: 'Lalamove' }
];

const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v);

/** Đọc trường đầu tiên có mặt trong danh sách alias. */
export function pick(obj, aliases) {
  if (!isObj(obj)) return undefined;
  for (const a of aliases) if (obj[a] !== undefined && obj[a] !== null) return obj[a];
  return undefined;
}

/** Số hoặc null: nhận số và chuỗi số, từ chối boolean/rỗng/NaN. */
export function numOrNull(v) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
const strOr = (v, fallback = '') => (v == null ? fallback : String(v).trim() || fallback);
const boolOrNull = (v) => (typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : null);

/** Mã phương án hợp lệ A/B/C/D (chấp nhận chữ thường), còn lại null. */
const PLAN_ALIASES = {
  A: 'A', CONCENTRATED: 'A', BUILDING_POINT: 'A', FACTORY_TO_BUILDING_POINT: 'A', DIRECT_TO_BUILDING: 'A',
  B: 'B', DIRECT: 'B', DIRECT_ROUTE: 'B', DISPERSED: 'B', FACTORY_TO_CUSTOMER: 'B', DIRECT_TO_CUSTOMER: 'B',
  C: 'C', HYBRID: 'C', COLLECTION_POINT: 'C', FACTORY_TO_COLLECTION_POINT: 'C',
  D: 'D', CROSS_DOCK: 'D', CROSSDOCK: 'D', FACTORY_TO_CROSSDOCK: 'D', FACTORY_TO_CROSS_DOCK: 'D'
};
export function planOrNull(v) {
  const key = strOr(v).toUpperCase().replace(/[\s-]+/g, '_');
  return PLAN_ALIASES[key] || null;
}

const STATUS_ALIASES = {
  forecast: 'forecast', proposed: 'forecast', draft: 'forecast', unlocked: 'forecast',
  pending: 'forecast', not_locked: 'forecast', open: 'forecast',
  locked: 'locked', confirmed: 'locked', final: 'locked', chốt: 'locked',
  override: 'override', overridden: 'override', manual: 'override', manual_override: 'override'
};
export function statusOrForecast(v) {
  return STATUS_ALIASES[strOr(v).toLowerCase()] || 'forecast';
}

/**
 * Nhãn nguồn giá: tham khảo / báo giá thật / chưa có báo giá.
 * Tổng null thì luôn là chưa có báo giá, kể cả khi backend gắn nhãn khác.
 */
export function priceLabelText(rawLabel, totalVnd) {
  if (totalVnd == null) return 'Chưa có báo giá';
  const s = strOr(rawLabel);
  const low = s.toLowerCase();
  if (!s) return 'Chưa rõ nguồn giá';
  if (['reference', 'estimated', 'estimate', 'public_reference', 'tham_khao', 'tham khảo'].includes(low) || low.includes('tham khảo')) return 'Giá tham khảo';
  if (['confirmed', 'real_quote', 'quote', 'quoted', 'bao_gia_that', 'báo giá thật'].includes(low) || low.includes('báo giá thật')) return 'Báo giá thật';
  if (['no_quote', 'none', 'missing', 'chua_co_bao_gia'].includes(low) || low.includes('chưa có báo giá')) return 'Chưa có báo giá';
  return s; // nhãn chữ tự do của backend (vd "Báo giá VISTA 24/12") giữ nguyên
}

/** Một ô chi phí/đơn của một phương án, tách 4 lớp. Nhận số, null hoặc object nhiều alias. */
export function normalizeCostCell(raw) {
  if (raw == null) return { total_vnd: null, trunk_vnd: null, collection_sorting_vnd: null, last_mile_vnd: null, gel_vnd: null, price_label: 'Chưa có báo giá' };
  if (typeof raw === 'number' || typeof raw === 'string') {
    const total = numOrNull(raw);
    return { total_vnd: total, trunk_vnd: null, collection_sorting_vnd: null, last_mile_vnd: null, gel_vnd: null, price_label: priceLabelText(null, total) };
  }
  if (!isObj(raw)) return normalizeCostCell(null);
  const total = numOrNull(pick(raw, ['total_vnd', 'total', 'per_order_vnd', 'cost_per_order_vnd', 'amount_vnd', 'total_per_order_vnd']));
  const collection = numOrNull(pick(raw, ['collection_sorting_vnd', 'collection_and_sorting_vnd', 'collection_vnd', 'sorting_vnd', 'hub_vnd', 'collection_point_vnd']));
  return {
    total_vnd: total,
    trunk_vnd: numOrNull(pick(raw, ['trunk_vnd', 'trunk', 'linehaul_vnd', 'line_haul_vnd', 'truck_vnd'])),
    collection_sorting_vnd: collection,
    last_mile_vnd: numOrNull(pick(raw, ['last_mile_vnd', 'last_mile', 'carrier_vnd', 'delivery_vnd'])),
    gel_vnd: numOrNull(pick(raw, ['gel_vnd', 'gel', 'gel_packaging_vnd', 'packaging_vnd'])),
    price_label: priceLabelText(pick(raw, ['price_label', 'price_status', 'source_label', 'source', 'label']), total)
  };
}

/** cost_per_order dạng {A:{...}} hoặc [{plan:'A',...}] -> đủ 4 phương án. */
export function normalizePlanCosts(raw) {
  const out = {};
  for (const p of PLANS) out[p] = normalizeCostCell(null);
  if (Array.isArray(raw)) {
    for (const row of raw) {
      const p = planOrNull(pick(row, ['plan', 'plan_code', 'code']));
      if (p) out[p] = normalizeCostCell(row);
    }
  } else if (isObj(raw)) {
    for (const p of PLANS) out[p] = normalizeCostCell(raw[p] ?? raw[p.toLowerCase()]);
  }
  return out;
}

/** Cảnh báo: chuỗi hoặc {message/text, code, level/severity}. */
export function normalizeWarnings(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((w) => {
    if (typeof w === 'string') return { message: balancedParens(w), code: '', level: 'warn' };
    if (!isObj(w)) return null;
    const message = balancedParens(strOr(pick(w, ['message', 'text', 'note', 'label'])));
    if (!message) return null;
    return { message, code: strOr(pick(w, ['code', 'kind', 'type'])), level: strOr(pick(w, ['level', 'severity']), 'warn') };
  }).filter(Boolean);
}

/** Cảnh báo đơn cứu (rescue) làm vượt ngưỡng sau chốt. */
export const isRescueWarning = (w) => /rescue|vượt ngưỡng|over[_ ]?threshold|late[_ ]?order/i.test(`${w?.code || ''} ${w?.message || ''}`);

function pctOrNull(raw, orderCount) {
  const direct = numOrNull(pick(raw, ['concentrated_pct', 'concentration_pct', 'concentrated_percent', 'concentrated_ratio', 'concentration_ratio']));
  if (direct != null) return direct > 0 && direct <= 1 ? Math.round(direct * 1000) / 10 : direct;
  const concentrated = numOrNull(pick(raw, ['concentrated_orders', 'concentrated_count', 'cluster_orders']));
  if (concentrated != null && orderCount > 0) return Math.round((concentrated / orderCount) * 1000) / 10;
  return null;
}

/** Bậc phí khách trả từ backend (mảng/object) hoặc mặc định 15/25/35/50k. */
export function normalizeCustomerFees(rawTiers) {
  if (Array.isArray(rawTiers) && rawTiers.length) {
    const tiers = rawTiers.map((t) => {
      if (typeof t === 'number' || typeof t === 'string') return { label: '', fee_vnd: numOrNull(t) };
      if (!isObj(t)) return null;
      return {
        label: strOr(pick(t, ['label', 'zone_label', 'distance_label', 'zone', 'name'])),
        fee_vnd: numOrNull(pick(t, ['fee_vnd', 'fee', 'amount_vnd', 'price_vnd', 'value_vnd']))
      };
    }).filter((t) => t && t.fee_vnd != null);
    if (tiers.length) return tiers;
  }
  if (isObj(rawTiers)) {
    const tiers = Object.entries(rawTiers)
      .map(([label, fee]) => ({ label, fee_vnd: numOrNull(isObj(fee) ? pick(fee, ['fee_vnd', 'fee', 'amount_vnd']) : fee) }))
      .filter((t) => t.fee_vnd != null);
    if (tiers.length) return tiers;
  }
  return DEFAULT_CUSTOMER_FEE_TIERS.map((t) => ({ ...t }));
}

const PAYMENT_LABELS = {
  charged: 'Đã chốt trừ tiền', paid: 'Đã chốt trừ tiền', captured: 'Đã chốt trừ tiền',
  pending: 'Chờ trừ tiền — chưa vào chuyến', awaiting_charge: 'Chờ trừ tiền — chưa vào chuyến',
  not_yet_charged: 'Chưa tới mốc trừ tiền', insufficient_credit: 'Số dư chưa đủ — chưa vào chuyến',
  held: 'Đang giữ lại — chưa vào chuyến', unpaid: 'Chưa trả tiền — chưa vào chuyến'
};

function normalizeDispatchOrder(o) {
  if (typeof o === 'string') return { order_code: o.trim(), payment_state: '', payment_label_vi: 'Chưa rõ trạng thái thanh toán (máy chủ chỉ trả mã đơn)', dispatchable: true, district: '', customer_name: '', phone_masked: '', delivery_fee_vnd: null, delivery_fee_zone: null, delivery_distance_km: null, distance_source: '', address_confirmed: null, delivery_address: '', delivery_address_source: '', delivery_window_label: '', plan: null, route_kind: '', amount_needed_vnd: null };
  if (!isObj(o)) return null;
  const paymentState = strOr(pick(o, ['payment_state', 'payment_status', 'charge_state'])).toLowerCase();
  const heldReason = strOr(pick(o, ['held_reason', 'charge_reason'])).toLowerCase();
  const dispatchableRaw = pick(o, ['dispatchable', 'is_dispatchable', 'in_trip', 'included']);
  const serverLabel = strOr(pick(o, ['payment_label_vi', 'payment_label', 'payment_status_label_vi']));
  const plan = planOrNull(pick(o, ['plan', 'dispatch_plan', 'route_plan', 'route_kind', 'delivery_plan', 'fulfillment_plan']));
  const ctx = {
    payment_state: paymentState,
    held_reason: heldReason,
    status: strOr(pick(o, ['status', 'week_status'])).toLowerCase(),
    order_state: strOr(pick(o, ['order_state', 'orderState'])).toUpperCase(),
    charged_at: pick(o, ['charged_at', 'chargedAt']) || o.charge?.charged_at || null,
    locked_at: pick(o, ['locked_at', 'batch_locked_at', 'lock_at']) || null,
    external_paid_vnd: numOrNull(pick(o, ['external_paid_vnd', 'direct_paid_vnd', 'card_paid_vnd', 'bank_paid_vnd'])),
    amount_needed_vnd: numOrNull(pick(o, ['amount_needed_vnd', 'shortfall_vnd', 'missing_vnd']))
  };
  // Bằng chứng đã trừ/đã khóa thắng held_reason/payment_state/dispatchable
  // của snapshot cũ: LOCKED 4 đơn đã trừ không còn cảnh báo chờ trừ.
  const charged = isChargedEvidence(ctx);
  const pending = !charged && (['pending', 'awaiting_charge', 'not_yet_charged', 'insufficient_credit', 'held', 'unpaid'].includes(paymentState)
    || heldReason.includes('insufficient') || heldReason.includes('not_yet') || heldReason.includes('awaiting')
    || dispatchableRaw === false);
  return {
    order_code: strOr(pick(o, ['order_code', 'orderCode', 'code', 'order_id', 'orderId', 'ref', 'order_ref'])),
    payment_state: paymentState,
    held_reason: heldReason,
    order_state: ctx.order_state,
    status: ctx.status,
    charged_at: ctx.charged_at,
    locked_at: ctx.locked_at,
    external_paid_vnd: ctx.external_paid_vnd,
    charged,
    locked: isLockedEvidence(ctx),
    payment_label_vi: normalizePaymentLockLabel(serverLabel, PAYMENT_LABELS[paymentState] || 'Chưa rõ trạng thái thanh toán', ctx),
    dispatchable: charged || !pending,
    district: strOr(pick(o, ['district', 'district_name', 'area', 'zone_name'])),
    customer_name: strOr(pick(o, ['customer_name', 'recipient_name', 'name'])),
    phone_masked: strOr(pick(o, ['phone_masked', 'phoneMasked', 'masked_phone'])),
    delivery_fee_vnd: numOrNull(pick(o, ['delivery_fee_vnd', 'delivery_fee', 'fee_vnd'])),
    delivery_fee_zone: pick(o, ['delivery_fee_zone', 'fee_zone', 'zone', 'delivery_zone']) ?? null,
    // Backend Admin trả delivery_fee_distance_* (có thể lồng trong
    // delivery_fee/distance); đọc mọi alias hiện có, không bịa km.
    ...(() => {
      const d = nestedDistanceOf(o);
      return {
        delivery_distance_km: d.km,
        delivery_fee_distance_km: d.km,
        delivery_fee_distance_m: d.km != null ? Math.round(d.km * 1000) : null,
        distance_source: d.source,
        delivery_fee_distance_source: d.source,
        distance_source_label_vi: d.sourceLabel,
        delivery_fee_distance_source_label_vi: d.sourceLabel,
        distance_measured_at: d.measuredAt || '',
        delivery_fee_distance_measured_at: d.measuredAt || ''
      };
    })(),
    delivery_fee_basis: strOr(pick(o, ['delivery_fee_basis', 'fee_basis'])),
    delivery_fee_status: strOr(pick(o, ['delivery_fee_status', 'fee_status'])),
    delivery_fee_source: strOr(pick(o, ['delivery_fee_source', 'fee_source'])),
    delivery_fee_zone_label_vi: strOr(pick(o, ['delivery_fee_zone_label_vi', 'fee_zone_label_vi'])),
    carrier_reference: strOr(pick(o, ['carrier_reference', 'carrier_quote_reference', 'quote_reference'])),
    address_confirmed: boolOrNull(pick(o, ['address_confirmed', 'delivery_address_confirmed'])),
    // Ghi chú phí backend không được mâu thuẫn cơ sở đã chốt: phí lịch sử
    // 35.000đ/vùng 3 mà ghi chú còn "vùng 4/66.100đ/hiệu chuẩn" (theo km đo
    // đối chiếu) thì bỏ đúng câu đó, giữ phần ghi chú còn lại.
    delivery_fee_note_vi: (() => {
      const note = balancedParens(strOr(pick(o, ['delivery_fee_note_vi', 'fee_note_vi', 'delivery_fee_note'])));
      const fee = numOrNull(pick(o, ['delivery_fee_vnd', 'delivery_fee', 'fee_vnd']));
      const { km } = nestedDistanceOf(o);
      if (!note || fee == null || km == null || fee === calibratedDeliveryFeeVnd(km)) return note;
      const calibratedText = `${calibratedDeliveryFeeVnd(km).toLocaleString('vi-VN')}đ`;
      return note.split(/(?<=[.!?])\s+/)
        .filter((sentence) => !/vùng\s*4|hiệu chuẩn/i.test(sentence) && !sentence.includes(calibratedText))
        .join(' ').trim();
    })(),
    delivery_address: balancedParens(strOr(pick(o, ['delivery_address', 'recipient_address', 'address', 'customer_address']))),
    delivery_address_source: strOr(pick(o, ['delivery_address_source', 'address_source', 'delivery_source', 'address_origin'])),
    delivery_window_label: balancedParens(strOr(pick(o, ['delivery_window_label', 'window_label', 'slot_label', 'delivery_slot_label']))
      || strOr(o.delivery_window?.label)),
    plan,
    route_kind: strOr(pick(o, ['route_kind', 'delivery_route_kind'])),
    amount_needed_vnd: charged ? null : ctx.amount_needed_vnd,
    // Tự động đặt hãng sau factory_ready: trạng thái/phí/mã hãng/link/shipper.
    auto_dispatch: normalizeAutoDispatch(o),
    factory_ready_at: normalizeAutoDispatch(o)?.factory_ready_at || null
  };
}

function normalizeGroup(raw, inherited = {}) {
  const r = isObj(raw) ? raw : {};
  const rawOrders = pick(r, ['orders', 'order_list', 'items', 'stops']);
  const orders = (Array.isArray(rawOrders) ? rawOrders : []).map(normalizeDispatchOrder).filter((o) => o && o.order_code);
  const rawCodes = pick(r, ['order_codes', 'orderCodes', 'codes', 'order_ids']);
  const orderCodes = Array.isArray(rawCodes) ? rawCodes.map(String).filter(Boolean) : orders.map((o) => o.order_code);
  const orderCount = numOrNull(pick(r, ['order_count', 'count', 'orderCount', 'total_orders', 'customers', 'boxes', 'total_boxes']))
    ?? numOrNull(r.orders) ?? Math.max(orderCodes.length, orders.length);
  const proposed = planOrNull(pick(r, ['proposed_plan', 'recommended_plan', 'suggested_plan', 'proposal', 'proposed_route_kind']));
  const plan = planOrNull(pick(r, ['plan', 'current_plan', 'selected_plan', 'chosen_plan', 'effective_plan', 'route_kind', 'dispatch_plan'])) || proposed;
  const windowKey = strOr(pick(r, ['window_key', 'window', 'slot_id', 'slot', 'window_id']), inherited.window_key || '');
  return {
    window_key: windowKey,
    window_label: strOr(pick(r, ['window_label', 'slot_label', 'window_name']), inherited.window_label || windowKey),
    group_key: strOr(pick(r, ['group_key', 'group', 'cluster_key', 'cluster_id', 'id', 'key'])),
    label: strOr(pick(r, ['label', 'name', 'group_label', 'cluster_label', 'point_label', 'address']), 'Nhóm đơn'),
    order_count: orderCount,
    // Đủ danh sách đơn thì số suy từ từng đơn thắng pending/dispatchable
    // count của snapshot cũ; thiếu đơn mới giữ số máy chủ đếm.
    dispatchable_order_count: orders.length >= orderCount && orders.length > 0
      ? orders.filter((o) => o.dispatchable).length
      : numOrNull(r.dispatchable_order_count) ?? orders.filter((o) => o.dispatchable).length,
    pending_order_count: orders.length >= orderCount && orders.length > 0
      ? orders.filter((o) => !o.dispatchable).length
      : numOrNull(r.pending_order_count) ?? orders.filter((o) => !o.dispatchable).length,
    server_pending_order_count: numOrNull(r.pending_order_count),
    pending_count_mismatch: orders.length >= orderCount && orders.length > 0
      && numOrNull(r.pending_order_count) != null
      && numOrNull(r.pending_order_count) !== orders.filter((o) => !o.dispatchable).length,
    order_codes: orderCodes,
    orders,
    // Số đơn máy chủ đếm nhưng chưa trả mã: giao diện phải nói rõ thiếu dữ
    // liệu thay vì im lặng (điều phối 04/01 hiện 2+2 mà không mã MV-...).
    missing_order_code_count: Math.max(0, orderCount - Math.max(orders.length, orderCodes.length)),
    capacity: numOrNull(pick(r, ['capacity', 'capacity_orders', 'max_orders', 'capacity_boxes'])),
    concentrated_pct: pctOrNull(r, orderCount),
    proposed_plan: proposed,
    plan,
    status: statusOrForecast(pick(r, ['status', 'state', 'decision_status']) ?? inherited.status),
    reason_line: balancedParens(strOr(pick(r, ['reason_line', 'reason', 'explanation', 'why', 'decision_reason']))),
    override_reason: balancedParens(strOr(pick(r, ['override_reason', 'manual_reason']))),
    cost_per_order: normalizePlanCosts(pick(r, ['cost_per_order', 'costs_per_order', 'plan_costs', 'costs', 'comparison'])),
    customer_fees: pick(r, ['customer_fee_tiers', 'customer_fees', 'fee_tiers', 'tiers']) !== undefined
      ? normalizeCustomerFees(pick(r, ['customer_fee_tiers', 'customer_fees', 'fee_tiers', 'tiers']))
      : (inherited.customer_fees || normalizeCustomerFees(null)),
    customer_fee_note: balancedParens(strOr(pick(r, ['customer_fee_note', 'fee_note']))),
    warnings: normalizeWarnings(pick(r, ['warnings', 'alerts'])).filter((w) => !(
      orders.length >= orderCount && orders.length > 0
      && orders.every((o) => o.dispatchable)
      && /chờ trừ|chưa trừ|pending.*charge|awaiting/i.test(w.message)
    ))
  };
}

function unwrap(raw) {
  if (isObj(raw)) {
    for (const k of ['data', 'result', 'payload']) if (isObj(raw[k]) || Array.isArray(raw[k])) return raw[k];
  }
  return raw;
}

/**
 * Chuẩn hoá GET /ops/logistics/dispatch.
 * Chấp nhận: {date, windows|groups:[nhóm phẳng]}, {windows:[{window_key, groups:[...]}]},
 * mảng thuần, hoặc bọc trong data/result. Không có dữ liệu -> groups rỗng.
 */
export function normalizeDispatchResponse(raw) {
  const root = unwrap(raw);
  const empty = { date: '', groups: [], windows: [], config: {}, pickup_point: null, customer_fees: normalizeCustomerFees(null), customer_fee_note: '', warnings: [] };
  if (root == null) return empty;
  const rows = Array.isArray(root) ? root : pick(root, ['groups', 'windows', 'slots', 'dispatch_groups', 'batches', 'trips', 'items', 'rows']);
  const rootFees = normalizeCustomerFees(isObj(root) ? pick(root, ['customer_fee_tiers', 'customer_fees', 'fee_tiers', 'tiers']) : null);
  const groups = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const nested = isObj(row) ? pick(row, ['groups', 'clusters', 'dispatch_groups']) : undefined;
    if (Array.isArray(nested)) {
      const inherited = {
        window_key: strOr(pick(row, ['window_key', 'window', 'slot_id', 'slot', 'window_id', 'key', 'id'])),
        window_label: strOr(pick(row, ['window_label', 'label', 'slot_label', 'name'])),
        status: pick(row, ['status', 'state'])
      };
      for (const g of nested) groups.push(normalizeGroup(g, { ...inherited, customer_fees: rootFees }));
    } else if (isObj(row)) {
      groups.push(normalizeGroup(row, { customer_fees: rootFees }));
    }
  }
  const cfgRaw = isObj(root) ? pick(root, ['config', 'config_snapshot', 'snapshot', 'settings']) : undefined;
  const cfg = isObj(cfgRaw) ? cfgRaw : {};
  return {
    date: isObj(root) ? strOr(pick(root, ['date', 'delivery_date', 'day'])) : '',
    groups,
    windows: summarizeWindows(groups),
    config: {
      cluster_min_orders: numOrNull(pick(cfg, ['cluster_min_orders', 'cluster_min'])),
      threshold_b_to_c_orders: numOrNull(pick(cfg, ['threshold_b_to_c_orders', 'threshold_b_c', 'b_to_c_threshold'])),
      threshold_c_to_d_orders: numOrNull(pick(cfg, ['threshold_c_to_d_orders', 'threshold_c_d', 'c_to_d_threshold'])),
      auto_switch_enabled: boolOrNull(pick(cfg, ['auto_switch_enabled', 'auto_switch'])),
      pickup_point: normalizePickupPoint(root)
    },
    pickup_point: normalizePickupPoint(root),
    customer_fees: rootFees,
    customer_fee_note: isObj(root) ? balancedParens(strOr(pick(root, ['customer_fee_note', 'fee_note']))) : '',
    warnings: normalizeWarnings(isObj(root) ? pick(root, ['warnings', 'alerts']) : null).filter((w) => !(
      groups.length > 0
      && groups.every((g) => g.orders.length >= g.order_count && g.pending_order_count === 0)
      && /chờ trừ|chưa trừ|pending.*charge|awaiting/i.test(w.message)
    ))
  };
}

/** Thanh chuyến: gộp nhóm theo khung giờ (số đơn, % tập trung bình quân theo đơn, chi phí/đơn hiện tại). */
export function summarizeWindows(groups) {
  const byWindow = new Map();
  for (const g of groups || []) {
    const key = g.window_key || g.window_label || '—';
    if (!byWindow.has(key)) byWindow.set(key, []);
    byWindow.get(key).push(g);
  }
  return [...byWindow.entries()].map(([key, gs]) => {
    const orders = gs.reduce((s, g) => s + (g.order_count || 0), 0);
    const pctRows = gs.filter((g) => g.concentrated_pct != null);
    const concentrated = pctRows.length
      ? Math.round((pctRows.reduce((s, g) => s + g.concentrated_pct * Math.max(g.order_count, 1), 0)
        / pctRows.reduce((s, g) => s + Math.max(g.order_count, 1), 0)) * 10) / 10
      : null;
    const costRows = gs.map((g) => ({ g, cell: g.plan ? g.cost_per_order[g.plan] : null }));
    const priced = costRows.filter((r) => r.cell && r.cell.total_vnd != null);
    const costPerOrder = priced.length
      ? Math.round(priced.reduce((s, r) => s + r.cell.total_vnd * Math.max(r.g.order_count, 1), 0)
        / priced.reduce((s, r) => s + Math.max(r.g.order_count, 1), 0))
      : null;
    return {
      window_key: key,
      window_label: gs[0].window_label || key,
      group_count: gs.length,
      order_count: orders,
      concentrated_pct: concentrated,
      proposed_plans: [...new Set(gs.map((g) => g.proposed_plan).filter(Boolean))],
      plans: [...new Set(gs.map((g) => g.plan).filter(Boolean))],
      cost_per_order_vnd: costPerOrder,
      cost_partial: priced.length > 0 && priced.length < costRows.length,
      status: gs.every((g) => g.status === 'locked') ? 'locked' : gs.some((g) => g.status === 'override') ? 'override' : 'forecast',
      warnings: gs.flatMap((g) => g.warnings)
    };
  });
}

/** Phương án rẻ nhất trong các phương án ĐÃ có giá (null khi chưa phương án nào có báo giá). */
export function cheapestPricedPlan(group) {
  let best = null;
  for (const p of PLANS) {
    const total = group?.cost_per_order?.[p]?.total_vnd;
    if (total != null && (best == null || total < group.cost_per_order[best].total_vnd)) best = p;
  }
  return best;
}

/** "32.226đ/đơn (Giá tham khảo)" hoặc "Chưa có báo giá" — không bao giờ 0đ cho null. */
export function costCellText(cell, fmt) {
  if (!cell || cell.total_vnd == null) return 'Chưa có báo giá';
  return `${fmt(cell.total_vnd)}/đơn (${cell.price_label})`;
}
export const layerText = (v, fmt) => (v == null ? 'Chưa có báo giá' : fmt(v));
export const pctText = (v) => (v == null ? '—' : `${String(Math.round(v * 10) / 10).replace('.', ',')}%`);

/** Kiểm tra form ghi đè: bắt buộc phương án khác hiện tại + lý do. */
export function validateOverride({ plan, reason, currentPlan } = {}) {
  const errors = {};
  if (!planOrNull(plan)) errors.plan = 'Chọn phương án ghi đè (A/B/C/D).';
  else if (currentPlan && planOrNull(plan) === currentPlan) errors.plan = 'Phương án ghi đè phải khác phương án hiện tại.';
  if (!strOr(reason)) errors.reason = 'Bắt buộc nhập lý do ghi đè.';
  return errors;
}

// ---- Chi phí thực tế: dự báo vs thực tế ----

function perOrderOf(raw, aliases, totalAliases, orderCount) {
  const direct = numOrNull(pick(raw, aliases));
  if (direct != null) return direct;
  const total = numOrNull(pick(raw, totalAliases));
  if (total != null && orderCount > 0) return Math.round(total / orderCount);
  return null;
}

function normalizeCostRow(raw) {
  const r = isObj(raw) ? raw : {};
  const orderCount = numOrNull(pick(r, ['order_count', 'orders', 'count'])) ?? 0;
  const forecastObj = pick(r, ['forecast', 'predicted', 'estimate']);
  const actualObj = pick(r, ['actual', 'actuals', 'real']);
  const forecast = perOrderOf(r,
    ['forecast_per_order_vnd', 'forecast_vnd_per_order', 'predicted_per_order_vnd', 'forecast_cost_per_order_vnd'],
    ['forecast_total_vnd', 'forecast_vnd'], orderCount)
    ?? (isObj(forecastObj) ? normalizeCostCell(forecastObj).total_vnd : numOrNull(forecastObj));
  const actual = perOrderOf(r,
    ['actual_per_order_vnd', 'actual_vnd_per_order', 'actual_cost_per_order_vnd'],
    ['actual_total_vnd', 'actual_vnd'], orderCount)
    ?? (isObj(actualObj) ? normalizeCostCell(actualObj).total_vnd : numOrNull(actualObj));
  const diff = forecast != null && actual != null ? actual - forecast : null;
  return {
    window_key: strOr(pick(r, ['window_key', 'window', 'slot_id', 'slot'])),
    window_label: strOr(pick(r, ['window_label', 'label', 'slot_label'])),
    plan: planOrNull(pick(r, ['plan', 'current_plan', 'plan_code'])),
    order_count: orderCount,
    forecast_per_order_vnd: forecast,
    actual_per_order_vnd: actual,
    diff_per_order_vnd: diff,
    diff_pct: diff != null && forecast ? Math.round((diff / forecast) * 1000) / 10 : null,
    actual_layers: {
      trunk_vnd: numOrNull(pick(r, ['actual_trunk_vnd', 'trunk_vnd'])),
      collection_vnd: numOrNull(pick(r, ['actual_collection_vnd', 'collection_vnd', 'collection_sorting_vnd'])),
      carrier_vnd: numOrNull(pick(r, ['actual_carrier_vnd', 'carrier_vnd', 'last_mile_vnd'])),
      gel_vnd: numOrNull(pick(r, ['actual_gel_vnd', 'gel_vnd', 'gel_packaging_vnd']))
    },
    note: strOr(pick(r, ['note', 'notes']))
  };
}

/**
 * Chuẩn hoá GET /ops/logistics/costs?date=.
 * Chấp nhận rows/items/entries/costs/actuals/comparison, mảng thuần, bọc data;
 * dòng tách forecast/actual theo kind/type thì gộp theo khung + phương án.
 */
export function normalizeCostsResponse(raw) {
  const root = unwrap(raw);
  if (root == null) return { date: '', rows: [] };
  const list = Array.isArray(root) ? root : pick(root, ['rows', 'items', 'entries', 'comparison', 'actuals', 'costs']);
  const rows = [];
  const byKey = new Map();
  for (const item of Array.isArray(list) ? list : []) {
    if (!isObj(item)) continue;
    const kind = strOr(pick(item, ['kind', 'type', 'row_type'])).toLowerCase();
    const row = normalizeCostRow(item);
    if (kind === 'forecast' || kind === 'actual') {
      const key = `${row.window_key}|${row.plan || ''}`;
      const base = byKey.get(key) || { ...row, forecast_per_order_vnd: null, actual_per_order_vnd: null };
      const amount = perOrderOf(item, ['per_order_vnd', 'amount_per_order_vnd', 'total_per_order_vnd'], ['total_vnd', 'amount_vnd', 'vnd'], row.order_count);
      if (kind === 'forecast') base.forecast_per_order_vnd = amount ?? row.forecast_per_order_vnd;
      else { base.actual_per_order_vnd = amount ?? row.actual_per_order_vnd; base.actual_layers = row.actual_layers; }
      base.order_count = base.order_count || row.order_count;
      const diff = base.forecast_per_order_vnd != null && base.actual_per_order_vnd != null
        ? base.actual_per_order_vnd - base.forecast_per_order_vnd : null;
      base.diff_per_order_vnd = diff;
      base.diff_pct = diff != null && base.forecast_per_order_vnd ? Math.round((diff / base.forecast_per_order_vnd) * 1000) / 10 : null;
      if (!byKey.has(key)) { byKey.set(key, base); rows.push(base); }
    } else {
      rows.push(row);
    }
  }
  return { date: isObj(root) ? strOr(pick(root, ['date', 'delivery_date', 'day'])) : '', rows };
}

/** Dòng dự báo suy từ nhóm điều phối (khi endpoint chi phí chưa trả dòng nào). */
export function forecastRowsFromGroups(groups) {
  return (groups || []).map((g) => ({
    window_key: g.window_key,
    window_label: g.window_label,
    plan: g.plan,
    order_count: g.order_count,
    forecast_per_order_vnd: g.plan ? g.cost_per_order[g.plan].total_vnd : null,
    actual_per_order_vnd: null,
    diff_per_order_vnd: null,
    diff_pct: null,
    actual_layers: { trunk_vnd: null, collection_vnd: null, carrier_vnd: null, gel_vnd: null },
    note: '',
    from_dispatch: true
  }));
}

const MONEY_FIELDS = ['trunk_vnd', 'collection_vnd', 'carrier_vnd', 'gel_vnd'];
/** Form chi phí thực tế: để trống = chưa nhập (không phải 0), ít nhất một lớp có số. */
export function validateActualCost(f = {}) {
  const errors = {};
  if (!strOr(f.window_key)) errors.window_key = 'Chọn khung giờ/chuyến.';
  if (!planOrNull(f.plan)) errors.plan = 'Chọn phương án A/B/C/D.';
  let filled = 0;
  for (const k of MONEY_FIELDS) {
    const v = f[k];
    if (v === '' || v == null) continue;
    filled += 1;
    if (!Number.isInteger(Number(v)) || Number(v) < 0) errors[k] = 'Phải là số nguyên ≥ 0 (đ), hoặc để trống khi chưa nhập.';
  }
  if (!filled) errors.trunk_vnd = 'Nhập ít nhất một lớp chi phí thực tế.';
  return errors;
}
/** Thân POST chi phí thực tế: bỏ lớp để trống, không gửi null/0 giả. */
export function buildActualCostBody(f = {}) {
  const body = { delivery_date: f.delivery_date, window_key: strOr(f.window_key), plan: planOrNull(f.plan) };
  for (const k of MONEY_FIELDS) if (f[k] !== '' && f[k] != null) body[k] = Number(f[k]);
  if (strOr(f.note)) body.note = strOr(f.note);
  return body;
}

/** Chênh lệch/đơn có dấu: "+2.000đ/đơn" / "−1.500đ/đơn" / "—" khi thiếu một phía. */
export function diffText(diff, fmt) {
  if (diff == null) return '—';
  if (diff === 0) return `${fmt(0)}/đơn`;
  return `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}/đơn`;
}

// ---- Hãng chặng cuối & API ----

const canonicalCarrierKey = (k) => strOr(k).toLowerCase().replace(/[^a-z0-9]/g, '');

function apiStatusOf(raw) {
  const s = strOr(pick(raw, ['api_status', 'connection_status', 'status', 'connection'])).toLowerCase();
  if (['connected', 'active', 'live', 'da_ket_noi'].includes(s)) return 'connected';
  if (['has_account', 'account_only', 'pending'].includes(s)) return 'has_account';
  if (boolOrNull(pick(raw, ['connected', 'is_connected', 'api_connected'])) === true) return 'connected';
  return 'not_connected';
}

/**
 * Chuẩn hoá cấu hình hãng từ hybrid-config (carrier_settings) hoặc dispatch.
 * Luôn đủ Ahamove/GrabExpress/Lalamove: hãng backend chưa trả thì hiện
 * "chưa kết nối" và from_backend=false để không gọi API đặt/huỷ/tắt khẩn.
 */
export function normalizeCarrierSettings(raw) {
  const root = unwrap(raw);
  const list = Array.isArray(root) ? root
    : isObj(root) ? pick(root, ['carrier_settings', 'carriers', 'carrier_configs', 'settings']) : null;
  const byCanonical = new Map();
  for (const item of Array.isArray(list) ? list : []) {
    if (!isObj(item)) continue;
    const key = strOr(pick(item, ['carrier_key', 'key', 'code', 'id', 'carrier']));
    if (!key) continue;
    const isActive = boolOrNull(pick(item, ['is_active', 'active', 'enabled', 'is_enabled']));
    const badge = carrierBadge(item);
    byCanonical.set(canonicalCarrierKey(key), {
      key,
      name: strOr(pick(item, ['display_name', 'name', 'label']), key),
      api_status: apiStatusOf(item),
      // Môi trường + badge từ backend (environment/connection_status/badge_label);
      // chỉ các trường này được đọc, secret như api_key/token không qua lớp này.
      environment: badge.environment,
      connection_status: strOr(pick(item, ['connection_status', 'connectionStatus'])) || apiStatusOf(item),
      badge_label: badge.label,
      badge_tone: badge.tone,
      // Thiếu is_active (cấu hình cũ) coi như đang bật; chỉ false rõ ràng mới là đã tắt khẩn.
      is_active: isActive !== false,
      is_active_known: isActive != null,
      max_fee_vnd: numOrNull(pick(item, ['max_fee_vnd', 'fee_cap_vnd', 'max_fee', 'cap_vnd', 'fee_limit_vnd'])),
      reference_price_note: strOr(pick(item, ['reference_price_note', 'reference_note', 'price_note'])),
      service_note: strOr(pick(item, ['service_note'])),
      from_backend: true
    });
  }
  const out = KNOWN_CARRIERS.map(({ key, name }) => byCanonical.get(key) || {
    key, name, api_status: 'not_connected', environment: null, connection_status: 'not_connected',
    badge_label: 'Chưa kết nối — ghi sự kiện tay', badge_tone: 'bad',
    is_active: false, is_active_known: false,
    max_fee_vnd: null, reference_price_note: '', service_note: '', from_backend: false
  });
  for (const [canonical, c] of byCanonical) {
    if (!KNOWN_CARRIERS.some((k) => k.key === canonical)) out.push(c);
  }
  return out;
}

/** Chỉ bật báo giá/đặt/huỷ khi hãng đã kết nối API và đang bật (không tắt khẩn). */
export const carrierCanBook = (c) => Boolean(c && c.from_backend && c.api_status === 'connected' && c.is_active && (c.environment === 'sandbox' || c.environment === 'production'));

export function validateCarrierAction({ order_code, reason } = {}, action) {
  const errors = {};
  if (strOr(order_code).length < 3) errors.order_code = 'Nhập mã đơn (order_code).';
  if (action === 'cancel' && !strOr(reason)) errors.reason = 'Bắt buộc nhập lý do huỷ đặt hãng.';
  return errors;
}

function normalizeRoutePoint(raw) {
  if (!isObj(raw)) return null;
  return {
    name: strOr(pick(raw, ['name', 'label'])),
    address: strOr(pick(raw, ['address', 'full_address'])),
    address_source: strOr(pick(raw, ['address_source', 'delivery_address_source', 'source'])),
    lat: numOrNull(pick(raw, ['lat', 'latitude'])),
    lng: numOrNull(pick(raw, ['lng', 'lon', 'longitude'])),
    // Hiển thị nguyên dạng backend trả; web không đổi storage/display phone.
    phone: strOr(pick(raw, ['phone', 'phone_number', 'contact_phone'])),
    is_dev: raw.is_dev === true || raw.isDev === true
  };
}

function etaMinutesOf(root) {
  const minutes = numOrNull(pick(root, ['eta_minutes', 'eta_min', 'duration_minutes', 'estimated_minutes', 'estimated_duration_minutes', 'travel_time_minutes', 'duration_min']));
  if (minutes != null) return Math.round(minutes);
  const seconds = numOrNull(pick(root, ['eta_seconds', 'eta_sec', 'duration_seconds', 'estimated_duration_seconds', 'travel_time_seconds', 'duration_sec']));
  if (seconds != null) return Math.max(1, Math.round(seconds / 60));
  const eta = pick(root, ['eta', 'estimated_duration']);
  if (isObj(eta)) return etaMinutesOf(eta);
  return null;
}

/** Kết quả báo giá/đặt/huỷ: chỉ hiện phí/ETA khi backend thật sự trả. */
export function normalizeCarrierActionResult(raw) {
  const unwrapped = unwrap(raw);
  const nested = isObj(unwrapped) ? pick(unwrapped, ['quote', 'booking', 'result', 'data']) : null;
  const root = isObj(unwrapped) && isObj(nested) ? { ...unwrapped, ...nested } : unwrapped;
  if (!isObj(root)) return { fee_vnd: null, tracking_code: '', status: '', status_label_vi: '', message: strOr(root), eta_minutes: null, eta_at: '', route: null, pickup_point: null, duplicate: false };
  const badge = carrierBadge(root);
  const routeRaw = isObj(root.route) ? root.route : {};
  const pickup = normalizeRoutePoint(routeRaw.pickup || routeRaw.origin || root.pickup || root.origin);
  const dropoff = normalizeRoutePoint(routeRaw.dropoff || routeRaw.destination || root.dropoff || root.destination);
  return {
    fee_vnd: numOrNull(pick(root, ['fee_vnd', 'price_vnd', 'amount_vnd', 'total_vnd', 'quoted_fee_vnd', 'cost_vnd', 'fee', 'price'])),
    tracking_code: strOr(pick(root, ['external_tracking_code', 'tracking_code', 'carrier_order_code', 'booking_code'])),
    status: strOr(pick(root, ['status', 'state', 'booking_status'])),
    status_label_vi: strOr(pick(root, ['status_label_vi', 'status_label', 'booking_status_label_vi'])),
    message: strOr(pick(root, ['message', 'note', 'message_vi'])),
    quote_id: strOr(pick(root, ['quote_id', 'quoteId', 'quotation_id', 'quotationId'])),
    environment: badge.environment || '',
    badge_label: badge.connected || badge.environment ? badge.label : strOr(root.badge_label),
    expires_at: strOr(pick(root, ['expires_at', 'expired_at', 'expiry', 'quote_expires_at'])),
    service_type: strOr(pick(root, ['service_type', 'service', 'vehicle_type'])),
    vehicle_label_vi: strOr(pick(root, ['vehicle_label_vi', 'vehicle_label', 'service_label_vi']), strOr(pick(root, ['service_type', 'vehicle_type']))),
    distance_m: numOrNull(pick(root, ['distance_m', 'distance_meters'])) ?? (numOrNull(root.distance_km) != null ? Math.round(numOrNull(root.distance_km) * 1000) : null),
    eta_minutes: etaMinutesOf(root),
    eta_at: strOr(pick(root, ['eta_at', 'estimated_arrival_at', 'arrival_at', 'dropoff_at'])),
    pickup_point: normalizePickupPoint(root),
    route: pickup || dropoff ? { pickup, dropoff } : null,
    duplicate: root.duplicate === true || root.is_duplicate === true || root.replayed === true
  };
}

const sentenceKey = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

/**
 * Câu kết quả hãng một lần, không lặp badge/message/ETA: báo giá nói rõ
 * CHƯA đặt hãng; đặt hãng mới nói đã tạo yêu cầu; duplicate nói không tạo mới.
 */
export function carrierActionResultText(result, { action = 'quote', carrierName = 'hãng', orderCode = '', fmt, fmtTime } = {}) {
  const r = result || {};
  const money = typeof fmt === 'function' ? fmt : (v) => `${Number(v).toLocaleString('vi-VN')}đ`;
  const time = typeof fmtTime === 'function' ? fmtTime : (v) => String(v || '');
  const head = action === 'quote'
    ? `Báo giá ${carrierName} cho đơn ${orderCode} thành công — đây chỉ là báo giá, chưa đặt hãng và chưa tạo đơn giao.`
    : action === 'book'
      ? (r.duplicate
        ? `Yêu cầu đặt ${carrierName} cho đơn ${orderCode} đã có từ trước — gửi trùng an toàn, không tạo thêm đơn hãng.`
        : `Đã gửi yêu cầu đặt ${carrierName} cho đơn ${orderCode}.`)
      : `Đã gửi yêu cầu huỷ đặt ${carrierName} cho đơn ${orderCode}.`;
  const parts = [head];
  const push = (text) => {
    const value = String(text || '').trim();
    if (!value) return;
    const key = sentenceKey(value);
    if (parts.some((part) => sentenceKey(part) === key || sentenceKey(part).includes(key))) return;
    parts.push(value.endsWith('.') ? value : `${value}.`);
  };
  if (r.fee_vnd != null) push(action === 'quote' ? `Phí báo giá: ${money(r.fee_vnd)}` : `Phí hãng trả về: ${money(r.fee_vnd)}`);
  else if (action === 'quote') push('Máy chủ không trả phí báo giá nên không hiển thị giá ước tính');
  if (r.environment) push(`Môi trường: ${r.environment === 'sandbox' ? 'Sandbox (thử, không tạo đơn thật)' : 'Production (đơn thật)'}`);
  else if (r.badge_label) push(r.badge_label);
  if (r.quote_id) push(`Mã báo giá: ${r.quote_id}`);
  if (r.vehicle_label_vi) push(`Loại xe/dịch vụ: ${r.vehicle_label_vi}`);
  if (r.distance_m != null) push(`Quãng đường hãng trả: ${(r.distance_m / 1000).toFixed(1).replace('.', ',')} km`);
  if (r.eta_minutes != null) push(`Thời gian dự kiến hãng trả: khoảng ${r.eta_minutes} phút`);
  if (r.eta_at) push(`Dự kiến tới lúc ${time(r.eta_at)} (giờ VN)`);
  if (r.eta_minutes == null && !r.eta_at && action === 'quote') push('Hãng không trả thời gian dự kiến (ETA) trong báo giá này');
  if (r.expires_at) push(`Báo giá hết hạn lúc ${time(r.expires_at)} (giờ VN)`);
  const pickup = r.route?.pickup;
  if (pickup && (pickup.name || pickup.address)) {
    push(`Điểm lấy: ${[pickup.name, pickup.address].filter(Boolean).join(' — ')}${pickup.lat != null && pickup.lng != null ? ` (${pickup.lat}, ${pickup.lng})` : ''}${pickup.phone ? ` · SĐT ${pickup.phone}` : ' · chưa có SĐT điểm lấy trong phản hồi'}${pickup.is_dev ? ' [DEV]' : ''}`);
  } else if (r.pickup_point) {
    const point = r.pickup_point;
    push(`Điểm lấy: ${[point.name, point.address].filter(Boolean).join(' — ')}${point.phone ? ` · SĐT ${point.phone}` : ' · chưa có SĐT điểm lấy trong phản hồi'}${point.is_dev ? ' [DEV]' : ''}`);
  }
  const dropoff = r.route?.dropoff;
  if (dropoff?.address) push(`Điểm giao: ${dropoff.address}`);
  if (r.tracking_code) push(`Mã hãng: ${r.tracking_code}`);
  if (r.status_label_vi) push(`Trạng thái: ${r.status_label_vi}`);
  else if (r.status) push(`Trạng thái máy chủ trả: ${r.status}`);
  if (r.message) push(r.message);
  return parts.join(' ');
}

/** Lỗi backend: có HTTP status thì "HTTP 401 · VALIDATION_ERROR · Invalid data" (mỗi phần một lần); không có status giữ dạng cũ "message (CODE)". */
export function backendErrorText(e) {
  const message = strOr(e?.message);
  const status = Number(e?.status ?? e?.statusCode ?? NaN);
  const detail = isObj(e?.details) ? strOr(pick(e.details, ['message', 'error', 'reason'])) : strOr(e?.details);
  if (Number.isFinite(status) && status > 0) {
    const parts = [`HTTP ${status}`];
    if (e?.code && !message.includes(e.code)) parts.push(String(e.code));
    else if (e?.code) parts.push(String(e.code));
    if (message && message !== e?.code) parts.push(message.replace(new RegExp(`^${e?.code}[:\\s-]*`), ''));
    if (detail && detail !== message) parts.push(detail);
    return [...new Set(parts.filter(Boolean))].join(' · ');
  }
  if (message) return e?.code && !message.includes(e.code) ? `${message} (${e.code})` : message;
  return strOr(e?.code, 'Không thực hiện được.');
}

/** Câu lỗi hãng hiện MỘT lần, rõ hậu quả + việc cần kiểm tra, không lặp 6 dòng giống nhau. */
export function carrierActionErrorText(e, { carrierName = 'hãng', actionLabel = 'Báo giá', orderCode = '', repeatCount = 1 } = {}) {
  const base = `${actionLabel} ${carrierName}${orderCode ? ` cho đơn ${orderCode}` : ''} thất bại: ${backendErrorText(e)}.`;
  const repeat = repeatCount > 1 ? ` Đã thử ${repeatCount} lần, lỗi giống nhau — không bấm lặp nữa.` : '';
  return `${base} Chưa tạo đơn hãng, chưa trừ tiền khách.${repeat} Kiểm tra: môi trường Sandbox/Production trên badge, điểm lấy hàng (địa chỉ/tọa độ/SĐT), mã đơn; chi tiết khóa API chỉ kiểm tra ở backend, không dán vào web.`;
}

/** Nhật ký gọi hãng: nhận mọi dạng bọc, giữ cả dòng lỗi (ok=false, HTTP, mã lỗi). */
export function normalizeCarrierCalls(raw) {
  const root = unwrap(raw);
  const list = Array.isArray(root) ? root : pick(root, ['calls', 'items', 'logs', 'entries', 'carrier_calls']);
  const rows = (Array.isArray(list) ? list : []).filter(isObj).map((c, i) => {
    const summary = isObj(c.response_summary) ? c.response_summary : isObj(c.summary) ? c.summary : {};
    const okRaw = pick(c, ['ok', 'success', 'is_success']);
    const status = numOrNull(pick(c, ['http_status', 'status_code', 'response_status'])) ?? numOrNull(summary.http_status);
    return {
      id: strOr(pick(c, ['id', 'call_id']), `call-${i}`),
      created_at: strOr(pick(c, ['created_at', 'at', 'called_at', 'time'])),
      carrier_key: strOr(pick(c, ['carrier_key', 'carrier', 'key'])),
      action: strOr(pick(c, ['action', 'kind', 'type'])),
      order_code: strOr(pick(c, ['order_code', 'orderCode'])),
      ok: typeof okRaw === 'boolean' ? okRaw : status != null ? status >= 200 && status < 300 : !pick(c, ['error_code', 'error']),
      http_status: status,
      error_code: strOr(pick(c, ['error_code', 'code'])) || strOr(summary.error_code),
      error_message: strOr(pick(c, ['error_message', 'message', 'error'])) || strOr(summary.error_message || summary.message),
      environment: strOr(summary.environment || c.environment),
      quote_id: strOr(summary.quote_id || c.quote_id),
      fee_vnd: numOrNull(summary.fee_vnd ?? c.fee_vnd),
      response_summary: summary,
      eta_minutes: etaMinutesOf({ ...summary, ...c }),
      eta_at: strOr(summary.eta_at || c.eta_at || summary.estimated_arrival_at || c.estimated_arrival_at)
    };
  });
  const seen = new Set();
  return rows.filter((row) => {
    const key = row.id && !/^call-\d+$/.test(row.id)
      ? `id:${row.id}`
      : [row.created_at, row.carrier_key, row.action, row.order_code, row.ok, row.http_status, row.error_code, row.quote_id, row.fee_vnd].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

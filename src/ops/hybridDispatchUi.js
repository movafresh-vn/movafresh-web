// Điều phối chuyến hybrid A/B/C/D (bước tiếp sau màn Cấu hình hybrid):
// lớp chuẩn hoá phòng thủ cho hợp đồng API điều phối/chi phí/hãng.
// Tên trường backend có thể lệch nhẹ nên mỗi trường đọc nhiều alias;
// dữ liệu thiếu/không đúng dạng thì trả giá trị rỗng rõ ràng, không ném lỗi,
// và giá null luôn hiển thị "Chưa có báo giá", tuyệt đối không thành 0đ.
import { carrierBadge, normalizePickupPoint } from './hybridConfigUi.js';

export const PLANS = ['A', 'B', 'C', 'D'];
export const PLAN_LABELS = {
  A: 'A · Giao thẳng điểm tòa/điểm gom khách tập trung',
  B: 'B · Tuyến trực tiếp phân tán',
  C: 'C · Hybrid qua điểm gom Quận 7',
  D: 'D · Cross-dock/kho lạnh cố định'
};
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
export function planOrNull(v) {
  const p = strOr(v).toUpperCase();
  return PLANS.includes(p) ? p : null;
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
    if (typeof w === 'string') return { message: w, code: '', level: 'warn' };
    if (!isObj(w)) return null;
    const message = strOr(pick(w, ['message', 'text', 'note', 'label']));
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

function normalizeGroup(raw, inherited = {}) {
  const r = isObj(raw) ? raw : {};
  const rawOrders = Array.isArray(r.orders) ? r.orders : [];
  const orders = rawOrders.map((o) => ({
    order_code: strOr(o?.order_code),
    payment_state: strOr(o?.payment_state, 'charged'),
    payment_label_vi: strOr(o?.payment_label_vi, 'Đã trừ tiền'),
    dispatchable: o?.dispatchable !== false,
    district: strOr(o?.district),
    delivery_fee_vnd: numOrNull(o?.delivery_fee_vnd),
    delivery_fee_zone: numOrNull(o?.delivery_fee_zone)
  })).filter((o) => o.order_code);
  const orderCodes = Array.isArray(r.order_codes) ? r.order_codes.map(String) : orders.map((o) => o.order_code);
  const orderCount = numOrNull(pick(r, ['order_count', 'count', 'orderCount', 'total_orders', 'customers'])) ?? (numOrNull(r.orders) ?? orderCodes.length);
  const proposed = planOrNull(pick(r, ['proposed_plan', 'recommended_plan', 'suggested_plan', 'proposal']));
  const plan = planOrNull(pick(r, ['plan', 'current_plan', 'selected_plan', 'chosen_plan', 'effective_plan'])) || proposed;
  const windowKey = strOr(pick(r, ['window_key', 'window', 'slot_id', 'slot', 'window_id']), inherited.window_key || '');
  return {
    window_key: windowKey,
    window_label: strOr(pick(r, ['window_label', 'slot_label', 'window_name']), inherited.window_label || windowKey),
    group_key: strOr(pick(r, ['group_key', 'group', 'cluster_key', 'cluster_id', 'id', 'key'])),
    label: strOr(pick(r, ['label', 'name', 'group_label', 'cluster_label', 'point_label', 'address']), 'Nhóm đơn'),
    order_count: orderCount,
    dispatchable_order_count: numOrNull(r.dispatchable_order_count) ?? orders.filter((o) => o.dispatchable).length,
    pending_order_count: numOrNull(r.pending_order_count) ?? orders.filter((o) => !o.dispatchable).length,
    order_codes: orderCodes,
    orders,
    capacity: numOrNull(pick(r, ['capacity', 'capacity_orders', 'max_orders', 'capacity_boxes'])),
    concentrated_pct: pctOrNull(r, orderCount),
    proposed_plan: proposed,
    plan,
    status: statusOrForecast(pick(r, ['status', 'state', 'decision_status']) ?? inherited.status),
    reason_line: strOr(pick(r, ['reason_line', 'reason', 'explanation', 'why', 'decision_reason'])),
    override_reason: strOr(pick(r, ['override_reason', 'manual_reason'])),
    cost_per_order: normalizePlanCosts(pick(r, ['cost_per_order', 'costs_per_order', 'plan_costs', 'costs', 'comparison'])),
    customer_fees: pick(r, ['customer_fee_tiers', 'customer_fees', 'fee_tiers', 'tiers']) !== undefined
      ? normalizeCustomerFees(pick(r, ['customer_fee_tiers', 'customer_fees', 'fee_tiers', 'tiers']))
      : (inherited.customer_fees || normalizeCustomerFees(null)),
    customer_fee_note: strOr(pick(r, ['customer_fee_note', 'fee_note'])),
    warnings: normalizeWarnings(pick(r, ['warnings', 'alerts']))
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
  const rows = Array.isArray(root) ? root : pick(root, ['groups', 'windows', 'trips', 'items', 'rows']);
  const rootFees = normalizeCustomerFees(isObj(root) ? pick(root, ['customer_fee_tiers', 'customer_fees', 'fee_tiers', 'tiers']) : null);
  const groups = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const nested = isObj(row) ? pick(row, ['groups', 'clusters', 'items']) : undefined;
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
    customer_fee_note: isObj(root) ? strOr(pick(root, ['customer_fee_note', 'fee_note'])) : '',
    warnings: normalizeWarnings(isObj(root) ? pick(root, ['warnings', 'alerts']) : null)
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

/** Kết quả báo giá/đặt/huỷ: chỉ hiện phí khi backend thật sự trả phí. */
export function normalizeCarrierActionResult(raw) {
  const root = unwrap(raw);
  if (!isObj(root)) return { fee_vnd: null, tracking_code: '', status: '', message: strOr(root) };
  return {
    fee_vnd: numOrNull(pick(root, ['fee_vnd', 'price_vnd', 'amount_vnd', 'total_vnd', 'quoted_fee_vnd', 'cost_vnd'])),
    tracking_code: strOr(pick(root, ['external_tracking_code', 'tracking_code', 'carrier_order_code', 'booking_code', 'order_id'])),
    status: strOr(pick(root, ['status', 'state', 'booking_status'])),
    message: strOr(pick(root, ['message', 'note'])),
    quote_id: strOr(root.quote_id),
    environment: strOr(root.environment),
    badge_label: strOr(root.badge_label),
    expires_at: strOr(root.expires_at),
    service_type: strOr(root.service_type),
    vehicle_label_vi: strOr(root.vehicle_label_vi, strOr(root.service_type)),
    distance_m: numOrNull(root.distance_m),
    eta_minutes: numOrNull(root.eta_minutes),
    pickup_point: isObj(root.pickup_point) ? root.pickup_point : null,
    route: isObj(root.route) ? root.route : null
  };
}

/** Lỗi backend nguyên văn cho khối hãng (không dịch, không rút gọn). */
export function backendErrorText(e) {
  const message = strOr(e?.message);
  if (message) return e?.code && !message.includes(e.code) ? `${message} (${e.code})` : message;
  return strOr(e?.code, 'Không thực hiện được.');
}

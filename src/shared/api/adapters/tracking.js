// Theo dõi đơn hàng: chuyển phản hồi GET /subscription/weeks/:week_id/tracking
// sang hình dạng màn khách dùng. Mọi hàm ở đây là hàm thuần, không gọi mạng
// (gọi mạng ở api.customer.getTracking / api.customer.simulateTracking).
// Trạng thái đơn backend: DRAFT | LOCKED | PREPPING | IN_TRANSIT | CROSS_DOCK
// | DELIVERING | COMPLETED | FAILED. Trang theo dõi chỉ hiện 6 bước
// locked → completed; FAILED hiện nhánh riêng, không gán vào bước nào.
import { reasonCodeOf, sanitizeTechText } from '../../domain/chargeLabels';
import { dayKey } from '../../utils/time';

export const TRACKING_STEP_KEYS = ['locked', 'prepping', 'in_transit', 'cross_dock', 'delivering', 'completed'];

// Thứ tự các trạng thái trên trục thời gian (DRAFT là trước khi chốt sổ,
// chưa có bước nào hoàn thành nên không có trong 6 bước hiển thị).
export const ORDER_STATE_ORDER = ['DRAFT', 'LOCKED', 'PREPPING', 'IN_TRANSIT', 'CROSS_DOCK', 'DELIVERING', 'COMPLETED'];

export const TERMINAL_ORDER_STATES = ['COMPLETED', 'FAILED'];

/** Chu kỳ polling (ms): giao chặng cuối thì 15s, còn lại 60s, xong/hỏng thì dừng hẳn. */
export function pollIntervalFor(orderState) {
  if (!orderState) return 60_000;
  if (TERMINAL_ORDER_STATES.includes(orderState)) return 0;
  if (orderState === 'DELIVERING') return 15_000;
  return 60_000;
}

/** Bước nào đang "current" theo trạng thái đơn (FAILED/COMPLETED xử lý riêng). */
export function currentStepKey(orderState) {
  switch (orderState) {
    case 'LOCKED': return 'locked';
    case 'PREPPING': return 'prepping';
    case 'IN_TRANSIT': return 'in_transit';
    case 'CROSS_DOCK': return 'cross_dock';
    case 'DELIVERING': return 'delivering';
    case 'COMPLETED': return 'completed';
    default: return null; // DRAFT / FAILED / lạ: chưa có bước đang chạy
  }
}

/**
 * Chuẩn hoá mảng steps backend về đủ 6 bước, mỗi bước có state
 * 'done' | 'current' | 'upcoming'. Backend đã gửi state thì giữ nguyên;
 * thiếu bước thì suy từ order_state để giao diện không vỡ.
 */
export function normalizeSteps(rawSteps, orderState) {
  const byKey = new Map((Array.isArray(rawSteps) ? rawSteps : []).map((s) => [s.key, s]));
  const current = currentStepKey(orderState);
  const currentIdx = current ? TRACKING_STEP_KEYS.indexOf(current) : -1;
  return TRACKING_STEP_KEYS.map((key, i) => {
    const raw = byKey.get(key) || {};
    let state = raw.state;
    if (!['done', 'current', 'upcoming'].includes(state)) {
      if (orderState === 'COMPLETED') state = 'done';
      else if (currentIdx >= 0) state = i < currentIdx ? 'done' : i === currentIdx ? 'current' : 'upcoming';
      else state = 'upcoming';
    }
    return {
      key,
      label: raw.label || null,
      state,
      at: raw.at || null,
      note: raw.note ? cleanNote(raw.note) : null
    };
  });
}

/** Ghi chú bước: thay chuỗi giờ kỹ thuật ISO (UTC) bằng giờ Việt Nam dễ đọc. */
export function cleanNote(note) {
  return sanitizeTechText(String(note)).replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?/g, (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const vn = new Date(d.getTime() + 7 * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)} ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
  });
}

/** Lý do đơn bị giữ: chuẩn hoá mọi mã máy chủ (kể cả bank_transfer_pending,
 * charge_failed) về mã hiển thị được; có lý do mà lạ thì 'generic' để giao
 * diện hiện thông điệp chung, không hiện mã thô và không im lặng. */
export const HELD_REASONS = [
  'not_yet_charged', 'insufficient_credit', 'no_active_token', 'batch_locked_unpaid',
  'bank_transfer_pending', 'charge_failed', 'generic'
];
const HELD_CANONICAL = {
  awaiting_charge: 'not_yet_charged',
  charge_scheduled: 'not_yet_charged',
  scheduled: 'not_yet_charged',
  insufficient_balance: 'insufficient_credit',
  insufficient_funds: 'insufficient_credit',
  insufficient: 'insufficient_credit',
  awaiting_bank_transfer: 'bank_transfer_pending',
  awaiting_payment: 'bank_transfer_pending',
  payment_pending: 'bank_transfer_pending',
  pending_payment: 'bank_transfer_pending',
  card_declined: 'no_active_token',
  card_expired: 'no_active_token',
  token_expired: 'no_active_token',
  locked_unpaid: 'batch_locked_unpaid',
  payment_failed: 'charge_failed',
  debit_failed: 'charge_failed'
};
export const heldReasonOf = (raw) => {
  const value = raw && (raw.held_reason || raw.charge_reason);
  if (!value) return null;
  const code = reasonCodeOf(value) || String(value).trim().toLowerCase();
  if (HELD_REASONS.includes(code)) return code;
  return HELD_CANONICAL[code] || 'generic';
};

/**
 * Đơn bị báo DELIVERING trước ngày giao (xuất kho sớm): khách chưa được
 * báo "đang giao". So ngày nghiệp vụ (business_now/server_now/now của máy
 * chủ, hoặc now truyền vào đã đồng bộ giờ máy chủ) với delivery_date.
 */
export function isBeforeDeliveryDay(raw, now = null) {
  if (!raw || !raw.delivery_date) return false;
  const nowValue = now || raw.business_now || raw.server_now || raw.now || null;
  if (!nowValue) return false;
  const nowDate = nowValue instanceof Date ? nowValue : new Date(nowValue);
  if (Number.isNaN(nowDate.getTime())) return false;
  return dayKey(nowDate) < String(raw.delivery_date).slice(0, 10);
}

// ---- Hybrid manual tracking (KCN Hiệp Phước → điểm gom Quận 7 → carrier) ----
// Contract backend (feat/hybrid-manual-tracking): tracking thêm substeps &
// shipment_events (cùng mảng [{type,label,at,location_name}]), carrier
// {name,external_tracking_code,tracking_url,handed_over_at,last_status}|null,
// locations {factory,collection_point} (field nullable), delivery_issue
// {failed_at,failed_reason_code,returned_at,return_location_name,
//  redelivery{day,slot_id,status}|null}|null. Cờ tắt: []/[]/null/nulls/null.
// Adapter chịu field thiếu/null (backend cũ) và KHÔNG bịa địa chỉ/tọa độ/mã.

const textOrNull = (v) => {
  const s = v == null ? '' : String(v).trim();
  return s ? sanitizeTechText(s) : null;
};
/** Mã/id kỹ thuật (type, status, UUID, mã vận đơn): chỉ trim, KHÔNG sanitize
 *  (sanitizeTechText biến mã snake_case/UUID thành nhãn tiếng Việt). */
const codeOrNull = (v) => {
  const s = v == null ? '' : String(v).trim();
  return s || null;
};

/** Tọa độ chỉ giữ khi là số hữu hạn trong miền hợp lệ; còn lại null. */
export function coordOrNull(lat, lng) {
  const la = lat == null || lat === '' ? NaN : Number(lat);
  const ln = lng == null || lng === '' ? NaN : Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return { lat: null, lng: null };
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return { lat: null, lng: null };
  return { lat: la, lng: ln };
}

/** Link tracking carrier: chỉ https, không localhost/IP/credentials. */
export function safeCarrierTrackingUrl(value) {
  const s = value == null ? '' : String(value).trim();
  if (!s) return null;
  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.localhost')) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return null;
  return u.toString();
}

export function normalizeFulfillmentLocation(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { lat, lng } = coordOrNull(raw.lat, raw.lng);
  return {
    id: raw.id != null ? String(raw.id) : null,
    kind: codeOrNull(raw.kind),
    name: textOrNull(raw.name),
    address: textOrNull(raw.address),
    lat,
    lng,
    active: raw.active == null ? null : Boolean(raw.active)
  };
}

/** locations {factory, collection_point} — chịu cả mảng fulfillment_locations. */
export function normalizeTrackingLocations(raw) {
  const empty = { factory: null, collection_point: null };
  if (!raw || typeof raw !== 'object') return empty;
  if (Array.isArray(raw)) {
    const byKind = (kind) => normalizeFulfillmentLocation(raw.find((x) => x && x.kind === kind));
    return { factory: byKind('factory'), collection_point: byKind('collection_point') };
  }
  return {
    factory: normalizeFulfillmentLocation(raw.factory),
    collection_point: normalizeFulfillmentLocation(raw.collection_point || raw.collectionPoint)
  };
}

export function normalizeCarrier(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const carrier = {
    name: textOrNull(raw.name),
    external_tracking_code: codeOrNull(raw.external_tracking_code),
    tracking_url: safeCarrierTrackingUrl(raw.tracking_url),
    handed_over_at: raw.handed_over_at || null,
    last_status: codeOrNull(raw.last_status)
  };
  return Object.values(carrier).some((v) => v != null) ? carrier : null;
}

export const SHIPMENT_EVENT_TYPES = [
  'batch_locked', 'production_started', 'production_finished', 'packed',
  'qc_temp_pass', 'qc_temp_fail', 'factory_departed', 'collection_arrived',
  'carrier_handed_over', 'route_dispatched', 'carrier_status',
  'delivery_failed', 'return_received', 'redelivery_scheduled',
  'redelivery_dispatched', 'delivered', 'cancelled', 'compensated',
  'temp_exception', 'qc_discard'
];

/** substeps/shipment_events → mảng sự kiện đã chuẩn hoá, xếp theo thời gian. */
export function normalizeShipmentEvents(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter((e) => e && typeof e === 'object' && (e.type || e.event_type || e.label))
    .map((e) => ({
      type: codeOrNull(e.type || e.event_type),
      label: textOrNull(e.label),
      at: e.at || e.created_at || null,
      location_name: textOrNull(e.location_name || e.locationName)
    }))
    .sort((a, b) => {
      const ta = Date.parse(a.at || '');
      const tb = Date.parse(b.at || '');
      if (Number.isFinite(ta) && Number.isFinite(tb)) return ta - tb;
      return 0;
    });
}

export function normalizeDeliveryIssue(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rd = raw.redelivery && typeof raw.redelivery === 'object' ? raw.redelivery : null;
  const issue = {
    failed_at: raw.failed_at || null,
    failed_reason_code: codeOrNull(raw.failed_reason_code),
    returned_at: raw.returned_at || null,
    return_location_name: textOrNull(raw.return_location_name),
    redelivery: rd
      ? { day: codeOrNull(rd.day), slot_id: codeOrNull(rd.slot_id), status: codeOrNull(rd.status) }
      : null
  };
  const has = issue.failed_at || issue.failed_reason_code || issue.returned_at
    || issue.return_location_name || (issue.redelivery && (issue.redelivery.day || issue.redelivery.slot_id || issue.redelivery.status));
  return has ? issue : null;
}

/**
 * Điểm bản đồ CHỈ từ tọa độ API trả. Thiếu tọa độ nhà máy/điểm gom thì
 * canDrawLongHaul=false (không vẽ tuyến giả); chặng cuối chỉ vẽ khi có
 * ít nhất một điểm thật (shipper/khách/điểm gom).
 */
export function trackingMapPoints(tracking) {
  const t = tracking || {};
  const point = (loc) => {
    if (!loc) return null;
    const { lat, lng } = coordOrNull(loc.lat, loc.lng);
    return lat == null ? null : [lat, lng];
  };
  const factory = point(t.locations && t.locations.factory);
  const collectionPoint = point(t.locations && t.locations.collection_point);
  const shipper = point(t.shipper_location);
  const customer = point(t.delivery_location) || point(t.stop);
  return {
    factory,
    collectionPoint,
    shipper,
    customer,
    canDrawLongHaul: Boolean(factory && collectionPoint),
    canDrawLastMile: Boolean(shipper || customer || collectionPoint)
  };
}

// ---- Ops manual: payload builders (body strict snake_case, đúng contract) ----
// Idempotency-Key đi ở HEADER (8–128 ký tự), KHÔNG nằm trong body.
export const MANUAL_EVENT_TYPES = ['return_received', 'carrier_status', 'redelivery_scheduled'];
export const CARRIER_MANUAL_STATUSES = ['in_transit', 'out_for_delivery', 'delivered', 'delivery_failed', 'returned'];
export const EXTERNAL_TRACKING_CODE_RE = /^[A-Za-z0-9._/-]{3,64}$/;

const orderRefOf = (input) => {
  const orderRef = codeOrNull(input && input.order_ref);
  const weekId = codeOrNull(input && input.week_id);
  if (Boolean(orderRef) === Boolean(weekId)) return null; // đúng một trong hai
  return orderRef ? { order_ref: orderRef } : { week_id: weekId };
};

/** POST /ops/logistics/carrier-handover body; {ok:false,error} khi sai. */
export function buildCarrierHandoverPayload(input = {}) {
  const ref = orderRefOf(input);
  if (!ref) return { ok: false, error: 'order_ref_or_week_id' };
  const carrierId = codeOrNull(input.carrier_id);
  const carrierName = textOrNull(input.carrier_name);
  if (Boolean(carrierId) === Boolean(carrierName)) return { ok: false, error: 'carrier_id_or_carrier_name' };
  const body = { ...ref, ...(carrierId ? { carrier_id: carrierId } : { carrier_name: carrierName }) };
  const code = codeOrNull(input.external_tracking_code);
  if (code) {
    if (!EXTERNAL_TRACKING_CODE_RE.test(code)) return { ok: false, error: 'external_tracking_code' };
    body.external_tracking_code = code;
  }
  if (input.tracking_url != null && String(input.tracking_url).trim()) {
    const url = safeCarrierTrackingUrl(input.tracking_url);
    if (!url) return { ok: false, error: 'tracking_url' };
    body.tracking_url = url;
  }
  const locationId = codeOrNull(input.location_id);
  if (locationId) body.location_id = locationId;
  return { ok: true, body };
}

/** POST /ops/logistics/shipment-events/manual body; {ok:false,error} khi sai. */
export function buildManualShipmentEventPayload(input = {}) {
  const ref = orderRefOf(input);
  if (!ref) return { ok: false, error: 'order_ref_or_week_id' };
  const eventType = codeOrNull(input.event_type);
  if (!MANUAL_EVENT_TYPES.includes(eventType)) return { ok: false, error: 'event_type' };
  const body = { ...ref, event_type: eventType };
  if (eventType === 'carrier_status') {
    const status = codeOrNull(input.status);
    if (!CARRIER_MANUAL_STATUSES.includes(status)) return { ok: false, error: 'status' };
    body.status = status;
  }
  if (eventType === 'return_received') {
    const locationId = codeOrNull(input.location_id);
    if (locationId) body.location_id = locationId;
  }
  if (eventType === 'redelivery_scheduled') {
    const day = codeOrNull(input.day);
    const slotId = codeOrNull(input.slot_id);
    if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: 'day' };
    if (!slotId) return { ok: false, error: 'slot_id' };
    body.day = day;
    body.slot_id = slotId;
  }
  return { ok: true, body };
}

/** GET fulfillment-locations → {enabled, locations[]} chịu field thiếu. */
export function normalizeFulfillmentLocationsResponse(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const list = Array.isArray(data.locations) ? data.locations : (Array.isArray(raw) ? raw : []);
  return {
    enabled: data.enabled == null ? list.length > 0 : Boolean(data.enabled),
    locations: list.map(normalizeFulfillmentLocation).filter(Boolean)
  };
}

/** GET carriers → {enabled, carriers[]} chịu field thiếu. */
export function normalizeCarriersResponse(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const list = Array.isArray(data.carriers) ? data.carriers : (Array.isArray(raw) ? raw : []);
  return {
    enabled: data.enabled == null ? list.length > 0 : Boolean(data.enabled),
    carriers: list
      .filter((c) => c && typeof c === 'object' && c.id != null && textOrNull(c.name))
      .map((c) => ({
        id: String(c.id),
        name: textOrNull(c.name),
        api_mode: codeOrNull(c.api_mode) || 'manual',
        active: c.active == null ? true : Boolean(c.active)
      }))
  };
}

/** GET /subscription/weeks/:week_id/tracking → hình dạng màn theo dõi dùng. */
export function adaptTracking(raw, { now = null } = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const orderState = raw.order_state || null;
  const beforeDeliveryDay = orderState === 'DELIVERING' && isBeforeDeliveryDay(raw, now);
  let steps = normalizeSteps(raw.steps, orderState);
  // Giờ chốt trên timeline là giờ chốt THẬT: ưu tiên locked_at của lô; bước
  // locked còn ở tương lai so với giờ nghiệp vụ là giờ dự kiến, không hiện.
  const lockedAt = raw.locked_at || raw.batch_locked_at || raw.lock_at || null;
  const businessNowMs = Date.parse(raw.business_now || raw.server_now || raw.now || '');
  steps = steps.map((step) => {
    if (step.key !== 'locked') return step;
    if (lockedAt) return { ...step, at: lockedAt };
    if (step.at && Number.isFinite(businessNowMs) && Date.parse(step.at) > businessNowMs) return { ...step, at: null };
    return step;
  });
  if (beforeDeliveryDay) {
    // Chưa tới ngày giao: bước giao chưa bắt đầu, bước kho phụ là bước hiện tại.
    steps = steps.map((step) => {
      if (step.key === 'delivering') return { ...step, state: 'upcoming', label: null, at: null, note: null };
      if (step.key === 'cross_dock' && step.state === 'done') return { ...step, state: 'current' };
      return step;
    });
  }
  const shipmentEvents = normalizeShipmentEvents(
    Array.isArray(raw.shipment_events) && raw.shipment_events.length ? raw.shipment_events : raw.substeps
  );
  return {
    week_id: raw.week_id ?? null,
    // Hybrid manual tracking: thiếu field (backend cũ/cờ tắt) → rỗng/null.
    substeps: shipmentEvents,
    shipment_events: shipmentEvents,
    carrier: normalizeCarrier(raw.carrier),
    locations: normalizeTrackingLocations(raw.locations),
    delivery_issue: normalizeDeliveryIssue(raw.delivery_issue),
    order_code: raw.order_code || null,
    order_state: orderState,
    delivery_date: raw.delivery_date || null,
    // Khung giờ giao đúng như máy chủ trả, để hiện lịch khi chưa tới ngày giao.
    delivery_window_label: raw.delivery_window_label || raw.slot_label || raw.delivery_slot_label || raw.window_label
      || (raw.delivery_window && (raw.delivery_window.label || null)) || null,
    delivery_window: raw.delivery_window && typeof raw.delivery_window === 'object'
      ? {
          label: raw.delivery_window.label || null,
          start_at: raw.delivery_window.start_at || raw.delivery_window.startAt || null,
          end_at: raw.delivery_window.end_at || raw.delivery_window.endAt || null
        }
      : null,
    business_now: raw.business_now || raw.server_now || raw.now || null,
    before_delivery_day: beforeDeliveryDay,
    charged_at: raw.charged_at || null,
    delivery_fee_vnd: raw.delivery_fee_vnd != null ? Number(raw.delivery_fee_vnd) : null,
    delivery_fee_zone: raw.delivery_fee_zone ?? raw.fee_zone ?? raw.delivery_zone ?? null,
    delivery_distance_km: raw.delivery_distance_km != null ? Number(raw.delivery_distance_km) : (raw.distance_km != null ? Number(raw.distance_km) : null),
    delivery_fee_note_vi: raw.delivery_fee_note_vi || null,
    payable_vnd: raw.payable_vnd != null ? Number(raw.payable_vnd) : null,
    payment_lock_label_vi: raw.payment_lock_label_vi || null,
    delivery_address: raw.delivery_address || null,
    steps,
    shipper: raw.shipper && raw.shipper.name ? { name: raw.shipper.name } : null,
    // KHÔNG có số điện thoại shipper: API không trả, giao diện không được tự thêm.
    shipper_location: raw.shipper_location && Number.isFinite(Number(raw.shipper_location.lat)) && Number.isFinite(Number(raw.shipper_location.lng))
      ? { lat: Number(raw.shipper_location.lat), lng: Number(raw.shipper_location.lng), recorded_at: raw.shipper_location.recorded_at || null }
      : null,
    stop: raw.stop && raw.stop.seq != null
      ? {
          seq: Number(raw.stop.seq),
          total: raw.stop.total != null ? Number(raw.stop.total) : null,
          // Tọa độ điểm giao (nếu backend gửi kèm): chỉ dùng khi có, không tự bịa.
          ...(Number.isFinite(Number(raw.stop.lat)) && Number.isFinite(Number(raw.stop.lng))
            ? { lat: Number(raw.stop.lat), lng: Number(raw.stop.lng) }
            : {})
        }
      : null,
    // Tọa độ điểm giao của khách: chỉ giữ khi backend gửi số hữu hạn, không tự bịa.
    delivery_location: raw.delivery_location && Number.isFinite(Number(raw.delivery_location.lat)) && Number.isFinite(Number(raw.delivery_location.lng))
      ? { lat: Number(raw.delivery_location.lat), lng: Number(raw.delivery_location.lng) }
      : null,
    eta_minutes: beforeDeliveryDay ? null : (raw.eta_minutes != null ? Number(raw.eta_minutes) : null),
    eta_label: beforeDeliveryDay ? null : (raw.eta_label ? sanitizeTechText(raw.eta_label) : null),
    delivery_proof: raw.delivery_proof
      ? {
          photo_url: raw.delivery_proof.photo_url || null,
          delivered_at: raw.delivery_proof.delivered_at || null,
          // Đúng trường máy chủ trả cho khách: không suy từ nguồn khác,
          // không làm tròn nhiệt độ (3,2°C giữ nguyên 3,2).
          handover_type: raw.delivery_proof.handover_type || raw.delivery_proof.handover_mode || null,
          receiver_name: raw.delivery_proof.receiver_name || raw.delivery_proof.alternate_receiver_name || null,
          handover_note: raw.delivery_proof.handover_note || null,
          delivery_temp_c: raw.delivery_proof.delivery_temp_c != null && Number.isFinite(Number(raw.delivery_proof.delivery_temp_c))
            ? Number(raw.delivery_proof.delivery_temp_c)
            : null
        }
      : null,
    // Đơn bị giữ: lý do + số tiền cần nạp + mốc trừ (backend cũ chưa có -> null, ẩn khối).
    held_reason: heldReasonOf(raw),
    amount_needed_vnd: raw.amount_needed_vnd != null && Number.isFinite(Number(raw.amount_needed_vnd)) ? Number(raw.amount_needed_vnd) : null,
    charge_at: raw.charge_at || null,
    // Số tổng đài: chỉ dùng khi backend trả; không tự bịa số.
    switchboard_phone: raw.switchboard_phone || null,
    route: raw.route || null
  };
}

// ---- Mô phỏng DEV (POST /dev/tracking/simulate) ----
// Thứ tự nút trong DevSimulationPanel phải giữ đúng thứ tự mảng này.
export const SIMULATION_STEPS = [
  { step: 'create', labelKey: 'create' },
  { step: 'lock', labelKey: 'lock' },
  { step: 'prep', labelKey: 'prep' },
  { step: 'dispatch', labelKey: 'dispatch' },
  { step: 'arrive_hub', labelKey: 'arrive_hub' },
  { step: 'deliver_start', labelKey: 'deliver_start' },
  { step: 'delivered', labelKey: 'delivered' },
  { step: 'reset', labelKey: 'reset' }
];

export const SIMULATION_STEP_VALUES = SIMULATION_STEPS.map((s) => s.step);

export function isValidSimulationStep(step) {
  return SIMULATION_STEP_VALUES.includes(step);
}

// OTP cố định của tài khoản demo ở dev (supabase/config.toml test_otp,
// demoData.ts DEMO_OTP phía backend). CHỈ dùng cho khách mẫu ở dev.
export const DEV_SAMPLE_OTP = '123456';

/**
 * Giá trị khởi tạo của ô mã tuần trong DevSimulationPanel: LUÔN rỗng.
 * Prop weekId của trang theo dõi là week_index (vd "1"), không phải UUID
 * của tuần test — điền sẵn vào ô sẽ khiến backend trả VALIDATION_ERROR.
 * Để trống = tạo đơn test mới; UUID tự điền sau khi backend trả về.
 */
export function initialDevWeekId() {
  return '';
}

/**
 * Số điện thoại backend trả (vd "84901000001") → dạng gõ vào form đăng
 * nhập: form có bộ chọn mã vùng +84 sẵn và placeholder dạng 0908 123 456,
 * nên hiển thị dạng nội địa 0xxxxxxxxx ("0901000001").
 */
export function displayPhoneForLogin(phone) {
  const raw = String(phone ?? '').trim().replace(/[\s.()-]/g, '');
  if (!raw) return '';
  if (raw.startsWith('+84')) return `0${raw.slice(3).replace(/^0+/, '')}`;
  if (raw.startsWith('84') && (raw.length === 11 || raw.length === 12)) return `0${raw.slice(2).replace(/^0+/, '')}`;
  return raw;
}

/**
 * Phản hồi POST /dev/tracking/simulate → hình dạng panel dùng.
 * Backend trả { week_id, order_state, tracking_path, sample_customer }
 * ở mọi bước; thiếu tracking_path thì tự dựng từ week_id, thiếu
 * sample_customer thì sample_customer = null (panel ẩn hộp khách mẫu).
 * tracking_path chỉ nhận đường dẫn nội bộ (bắt đầu bằng "/").
 */
export function adaptSimulationResult(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const weekId = data.week_id != null ? String(data.week_id) : null;
  const rawPath = typeof data.tracking_path === 'string' ? data.tracking_path.trim() : '';
  const trackingPath = rawPath.startsWith('/') && !rawPath.startsWith('//')
    ? rawPath
    : (weekId ? `/don-hang/${encodeURIComponent(weekId)}/theo-doi` : null);
  const sc = data.sample_customer && typeof data.sample_customer === 'object' ? data.sample_customer : null;
  return {
    week_id: weekId,
    order_state: data.order_state || null,
    tracking_path: trackingPath,
    sample_customer: sc && (sc.name || sc.phone)
      ? {
          name: sc.name || '',
          phone: sc.phone ? String(sc.phone) : '',
          login_phone: displayPhoneForLogin(sc.phone),
          otp: String(sc.otp || sc.dev_otp || DEV_SAMPLE_OTP)
        }
      : null
  };
}

/**
 * Lỗi mô phỏng → khóa i18n dưới account.tracking.dev.errors.*, hoặc null
 * nếu không nhận diện được (panel khi đó hiện nguyên văn message backend).
 * Nhận cả phong bì lỗi { code, message, status } của envelope() lẫn
 * HttpError ném ra { code, status, message } (lỗi mạng: NETWORK_ERROR/0).
 */
/**
 * Lỗi tải trang theo dõi → khóa i18n dưới account.tracking.*, hoặc null nếu
 * không nhận diện được (trang khi đó hiện nguyên văn message backend / lỗi
 * chung). TRACKING_SCHEMA_MISSING = DB chưa áp migration 052: phải hiện rõ
 * cách khắc phục thay vì "hệ thống đang bận".
 */
export function trackingErrorKey(error) {
  if (!error || typeof error !== 'object') return null;
  const code = String(error.code || '').toUpperCase();
  if (code === 'TRACKING_SCHEMA_MISSING') return 'schemaMissingError';
  return null;
}

export function simulationErrorKey(error) {
  if (!error || typeof error !== 'object') return null;
  const code = String(error.code || '').toUpperCase();
  const message = String(error.message || '');
  const status = Number(error.status) || 0;
  // Khách mẫu chưa seed: code backend có thể đổi, nên bắt cả message
  // nhắc seed:dev. Kiểm tra trước các nhánh chung chung bên dưới.
  if (code === 'TRACKING_SCHEMA_MISSING') return 'schemaMissing';
  if (/SEED|SAMPLE_CUSTOMER|DEMO_ACCOUNT/.test(code) || /seed:dev|chưa.*seed|not seeded|khách mẫu|sample customer/i.test(message)) return 'sampleNotSeeded';
  if (code === 'VALIDATION_ERROR' || status === 400 || status === 422) return 'validation';
  if (code === 'FORBIDDEN' || code === 'DEV_ONLY' || code === 'AUTH_REQUIRED' || code === 'UNAUTHORIZED'
    || /DEV_(TOOLS|SIMULATION)|dev tools? (is )?(disabled|off)/i.test(code)
    || status === 401 || status === 403) return 'forbidden';
  if (code === 'NETWORK_ERROR' || status === 0) return 'unreachable';
  // 404 trên đường /dev/*: backend không chạy hoặc dev tools đang tắt.
  // Trừ khi message nói rõ không tìm thấy tuần/đơn — khi đó giữ nguyên văn.
  if (status === 404 && !/week|tuần|đơn|order/i.test(message)) return 'unreachable';
  return null;
}

// ---- OSRM (TEST-ONLY, không bắt buộc) ----
// Vẽ đường bộ thật cho chặng cuối bằng máy chủ demo công khai của OSRM
// (router.project-osrm.org, miễn phí, không cần key). Chỉ dùng để THỬ:
// timeout ngắn (~3s), hỏng thì trả null để giao diện rơi về đường thẳng
// gợi ý — trang theo dõi KHÔNG bao giờ phụ thuộc vào OSRM.
export async function fetchOsrmRoute(points, { timeoutMs = 3000, fetchImpl = globalThis.fetch } = {}) {
  if (!Array.isArray(points) || points.length < 2) return null;
  if (typeof fetchImpl !== 'function') return null;
  const coords = points.map(([lat, lng]) => `${lng},${lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, ctrl ? { signal: ctrl.signal } : {});
    if (!res || !res.ok) return null;
    const payload = await res.json().catch(() => null);
    const line = payload && payload.routes && payload.routes[0] && payload.routes[0].geometry
      ? payload.routes[0].geometry.coordinates
      : null;
    if (!Array.isArray(line) || line.length < 2) return null;
    // OSRM trả [lng, lat]; Leaflet dùng [lat, lng].
    return line.map(([lng, lat]) => [lat, lng]);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

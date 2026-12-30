// Theo dõi đơn hàng: chuyển phản hồi GET /subscription/weeks/:week_id/tracking
// sang hình dạng màn khách dùng. Mọi hàm ở đây là hàm thuần, không gọi mạng
// (gọi mạng ở api.customer.getTracking / api.customer.simulateTracking).
// Trạng thái đơn backend: DRAFT | LOCKED | PREPPING | IN_TRANSIT | CROSS_DOCK
// | DELIVERING | COMPLETED | FAILED. Trang theo dõi chỉ hiện 6 bước
// locked → completed; FAILED hiện nhánh riêng, không gán vào bước nào.
import {
  AUTO_DISPATCH_ACTIVE, balancedParens, derivePaymentShortfall, isChargedEvidence, isWarehouseSemantic,
  milestoneSemanticKey, normalizeAutoDispatch, normalizeClock, normalizeDispatchPlan,
  cleanCustomerFactoryText, normalizeMilestones, normalizePaymentShortfall, reasonCodeOf, sanitizeTechText, trackingUsesWarehouse
} from '../../domain/chargeLabels';
import { dayKey } from '../../utils/time';

export const TRACKING_STEP_KEYS = ['locked', 'prepping', 'in_transit', 'cross_dock', 'delivering', 'completed'];

// Thứ tự các trạng thái trên trục thời gian (DRAFT là trước khi chốt sổ,
// chưa có bước nào hoàn thành nên không có trong 6 bước hiển thị).
export const ORDER_STATE_ORDER = ['DRAFT', 'LOCKED', 'PREPPING', 'IN_TRANSIT', 'CROSS_DOCK', 'DELIVERING', 'COMPLETED'];

export const TERMINAL_ORDER_STATES = ['COMPLETED', 'FAILED'];

/** Chu kỳ polling (ms): giao chặng cuối thì 15s, còn lại 60s, xong/hỏng thì dừng hẳn. */
export function pollIntervalFor(orderState, tracking = null) {
  if (TERMINAL_ORDER_STATES.includes(orderState)) return 0;
  // Đang tự đặt hãng/shipper đang chạy: polling gần realtime 10s để khách
  // thấy trạng thái, vị trí shipper và link hãng cập nhật không cần tải lại.
  const autoStatus = tracking?.auto_dispatch?.status || tracking?.auto_dispatch_status || null;
  if (orderState === 'DELIVERING') return 15_000;
  if (AUTO_DISPATCH_ACTIVE.includes(autoStatus)) return 10_000;
  if (!orderState) return 60_000;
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

/** Nhãn origin phía khách: chỉ "nhà máy", không tên nội bộ Hiệp Phước
 * (Admin giữ tên đầy đủ ở màn vận hành để đối chiếu). */
export function cleanOriginText(value) {
  if (!value) return null;
  const text = sanitizeTechText(String(value));
  if (/đắk lắk|dak lak|buôn ma thuột|buon ma thuot/i.test(text)) return 'Nhà máy';
  return cleanCustomerFactoryText(text);
}

/**
 * Chuẩn hoá mảng steps backend về đủ 6 bước, mỗi bước có state
 * 'done' | 'current' | 'upcoming'. Backend đã gửi state thì giữ nguyên;
 * thiếu bước thì suy từ order_state để giao diện không vỡ.
 */
export function normalizeSteps(rawSteps, orderState) {
  const byKey = new Map((Array.isArray(rawSteps) ? rawSteps : []).map((s) => [s.key || s.step_key || s.code, s]));
  const current = currentStepKey(orderState);
  const currentIdx = current ? TRACKING_STEP_KEYS.indexOf(current) : -1;
  return TRACKING_STEP_KEYS.map((key, i) => {
    const raw = byKey.get(key) || {};
    let state = raw.state || raw.status;
    if (state === 'completed' || state === 'complete') state = 'done';
    if (state === 'in_progress' || state === 'active') state = 'current';
    if (state === 'pending' || state === 'scheduled') state = 'upcoming';
    if (!['done', 'current', 'upcoming'].includes(state)) {
      if (orderState === 'COMPLETED') state = 'done';
      else if (currentIdx >= 0) state = i < currentIdx ? 'done' : i === currentIdx ? 'current' : 'upcoming';
      else state = 'upcoming';
    }
    const canonicalLabel = {
      locked: 'Lô giao đã chốt',
      prepping: 'Sơ chế xử lí tại nhà máy',
      in_transit: 'Vận chuyển từ nhà máy',
      cross_dock: 'Chia đơn tại điểm gom',
      delivering: 'Shipper giao chặng cuối',
      completed: 'Giao tới bạn'
    }[key];
    return {
      key,
      semantic: milestoneSemanticKey({ key, label_vi: raw.label_vi || raw.label }),
      label: canonicalLabel || cleanOriginText(raw.label_vi || raw.label || null),
      label_vi: canonicalLabel || cleanOriginText(raw.label_vi || raw.label || null),
      state,
      temporal_state: raw.temporal_state || null,
      // Nhãn trạng thái mốc luôn suy từ state: done/current/upcoming của
      // mọi khách cùng một bộ chữ, không theo state_label_vi lệch từng đơn.
      state_label_vi: null,
      at: raw.at || raw.occurred_at || raw.completed_at || raw.time || null,
      expected_at: raw.expected_at || raw.eta_at || raw.scheduled_at || null,
      location_name: cleanOriginText(raw.location_name || raw.location?.name || null),
      location_address: cleanOriginText(raw.location_address || raw.address || raw.location?.address || null),
      window_label: textOrNull(cleanCustomerFactoryText(raw.window_label || raw.delivery_window_label || raw.slot_label || raw.window?.label || '')),
      note: raw.note ? cleanNote(raw.note) : null
    };
  });
}

/** Ghi chú bước: thay chuỗi giờ kỹ thuật ISO (UTC) bằng giờ Việt Nam dễ đọc. */
export function cleanNote(note) {
  return cleanCustomerFactoryText(sanitizeTechText(String(note))).replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?/g, (iso) => {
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
  if (typeof raw === 'string' && raw.trim()) {
    return { id: null, kind: null, name: cleanOriginText(raw), address: null, address_source: null, lat: null, lng: null, active: null };
  }
  if (!raw || typeof raw !== 'object') return null;
  const { lat, lng } = coordOrNull(raw.lat ?? raw.latitude, raw.lng ?? raw.lon ?? raw.longitude);
  return {
    id: raw.id != null ? String(raw.id) : null,
    kind: codeOrNull(raw.kind || raw.type || raw.role),
    name: cleanOriginText(raw.name || raw.label),
    address: cleanOriginText(raw.address || raw.full_address),
    address_source: codeOrNull(raw.address_source || raw.source),
    lat,
    lng,
    active: raw.active == null ? null : Boolean(raw.active)
  };
}

/** locations {factory, collection_point} — chịu cả mảng fulfillment_locations. */
export function normalizeTrackingLocations(raw) {
  const empty = { factory: null, collection_point: null, origin: null, destination: null, customer: null };
  if (!raw || typeof raw !== 'object') return empty;
  if (Array.isArray(raw)) {
    const byKind = (...kinds) => normalizeFulfillmentLocation(raw.find((x) => x && kinds.includes(x.kind || x.type || x.role)));
    const factory = byKind('factory', 'origin', 'pickup', 'partner_factory');
    const customer = byKind('customer', 'destination', 'dropoff', 'delivery');
    return {
      factory,
      collection_point: byKind('collection_point', 'collection', 'hub'),
      origin: factory,
      destination: customer,
      customer
    };
  }
  const factory = normalizeFulfillmentLocation(raw.factory || raw.origin || raw.pickup_point || raw.pickup);
  const customer = normalizeFulfillmentLocation(raw.customer || raw.destination || raw.dropoff || raw.delivery_point);
  return {
    factory,
    collection_point: normalizeFulfillmentLocation(raw.collection_point || raw.collectionPoint || raw.hub),
    origin: factory,
    destination: customer,
    customer
  };
}

export function normalizeCarrier(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const carrier = {
    name: textOrNull(raw.name || raw.carrier_name),
    external_tracking_code: codeOrNull(raw.external_tracking_code || raw.tracking_code),
    tracking_url: safeCarrierTrackingUrl(raw.tracking_url),
    handed_over_at: raw.handed_over_at || raw.handover_at || null,
    last_status: codeOrNull(raw.last_status || raw.status),
    last_status_label_vi: textOrNull(cleanCustomerFactoryText(raw.last_status_label_vi || raw.status_label_vi || raw.status_label || '')),
    eta_minutes: raw.eta_minutes != null ? Number(raw.eta_minutes) : null,
    eta_at: raw.eta_at || raw.estimated_arrival_at || null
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

/** substeps/shipment_events → sự kiện chuẩn hoá, gộp trùng, xếp theo thời gian. */
export function normalizeShipmentEvents(raw) {
  const list = Array.isArray(raw) ? raw.flat(Infinity) : [];
  const rows = list
    .filter((e) => e && typeof e === 'object' && (e.type || e.event_type || e.label || e.label_vi))
    .map((e) => ({
      id: e.id != null ? String(e.id) : null,
      type: codeOrNull(e.type || e.event_type || e.code),
      semantic: milestoneSemanticKey(e),
      // Wording khách chuẩn như milestones: backend gửi tên nội bộ/cụm cũ
      // (nhà máy đối tác KCN Hiệp Phước, đang chuẩn bị giao, kho phụ) cũng
      // phải về Sơ chế xử lí tại nhà máy / Vận chuyển từ nhà máy / điểm gom.
      label: (() => {
        const canonical = {
          locked: 'Lô giao đã chốt', prepping: 'Sơ chế xử lí tại nhà máy',
          in_transit: 'Vận chuyển từ nhà máy',
          delivering: 'Shipper giao chặng cuối', completed: 'Giao tới bạn'
        }[milestoneSemanticKey(e)];
        return canonical || textOrNull(cleanOriginText(e.label_vi || e.label || ''));
      })(),
      label_vi: (() => {
        const canonical = {
          locked: 'Lô giao đã chốt', prepping: 'Sơ chế xử lí tại nhà máy',
          in_transit: 'Vận chuyển từ nhà máy',
          delivering: 'Shipper giao chặng cuối', completed: 'Giao tới bạn'
        }[milestoneSemanticKey(e)];
        return canonical || textOrNull(cleanOriginText(e.label_vi || e.label || ''));
      })(),
      at: e.at_business || e.business_at || e.at || e.occurred_at || e.time || null,
      at_business: e.at_business || e.business_at || e.at || e.occurred_at || e.time || null,
      at_real: e.at_real || e.real_at || e.recorded_at || null,
      temporal_state: e.temporal_state || null,
      payment_explanation_vi: textOrNull(cleanCustomerFactoryText(e.payment_explanation_vi || e.payment_explanation || '')),
      components: Array.isArray(e.components) ? e.components : [],
      expected_at: e.expected_at || e.eta_at || e.scheduled_at || null,
      location_name: textOrNull(cleanOriginText(e.location_name || e.locationName || e.location?.name || '')),
      location_address: textOrNull(cleanOriginText(e.location_address || e.address || e.location?.address || '')),
      address_source: codeOrNull(e.address_source || e.location?.address_source),
      window_label: textOrNull(cleanCustomerFactoryText(e.window_label || e.delivery_window_label || e.slot_label || e.window?.label || '')),
      status: codeOrNull(e.status || e.state),
      status_label_vi: textOrNull(cleanCustomerFactoryText(e.status_label_vi || e.status_label || '')),
      note: e.note ? cleanNote(e.note) : null
    }));
  // Dedupe semantic: Đã chốt đơn/Đang sơ chế/Đang vận chuyển lặp ở nhiều
  // event chỉ giữ một; sự kiện chi tiết khác (carrier_status...) dedupe theo id/nội dung.
  const CORE_SEMANTICS = ['locked', 'charged', 'prepping', 'packed', 'in_transit', 'warehouse', 'delivering', 'completed', 'failed'];
  const seen = new Set();
  return rows.filter((e) => {
    const key = CORE_SEMANTICS.includes(e.semantic)
      ? `semantic:${e.semantic}`
      : e.id ? `id:${e.id}` : [e.type, e.at, e.location_name, e.location_address, e.label].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => {
    const ta = Date.parse(a.at || a.expected_at || '');
    const tb = Date.parse(b.at || b.expected_at || '');
    if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb;
    if (Number.isFinite(ta) && !Number.isFinite(tb)) return -1;
    if (!Number.isFinite(ta) && Number.isFinite(tb)) return 1;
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
    return_location_name: textOrNull(cleanCustomerFactoryText(raw.return_location_name || '')),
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
  const clock = normalizeClock(raw);
  const businessAt = clock?.business_at || raw.business_now || raw.server_now || raw.now
    || (now instanceof Date ? now.toISOString() : now) || null;
  const businessNowMs = Date.parse(businessAt || '');
  const beforeDeliveryDay = orderState === 'DELIVERING'
    && isBeforeDeliveryDay({ ...raw, business_now: businessAt }, now);
  const plan = normalizeDispatchPlan(raw);
  const rawMilestones = Array.isArray(raw.milestones) ? raw.milestones : [];
  const rawEvents = [
    ...(Array.isArray(raw.shipment_events) ? raw.shipment_events : []),
    ...(Array.isArray(raw.substeps) ? raw.substeps : []),
    ...(Array.isArray(raw.events) ? raw.events : [])
  ];
  const legOrigin = (Array.isArray(raw.route_legs) ? raw.route_legs : Array.isArray(raw.legs) ? raw.legs : [])
    .map((leg) => leg?.origin || leg?.from || leg?.pickup_point || leg?.pickup).find(Boolean);
  const baseLocations = normalizeTrackingLocations(raw.locations || raw.fulfillment_locations || {});
  const fallbackLocations = normalizeTrackingLocations({
    factory: raw.origin || raw.pickup_point || raw.pickup || raw.factory_location || raw.origin_location || legOrigin,
    collection_point: raw.collection_point || raw.hub_location,
    customer: raw.destination || raw.customer_location || raw.delivery_point
  });
  const rawCollectionPoint = baseLocations.collection_point || fallbackLocations.collection_point;
  // Kho/điểm gom: chỉ khi plan C/D thực tế dùng + sự kiện/mốc/địa điểm tương
  // ứng. A/B/direct/carrier thẳng không kho; admin đổi phương án thì mốc kho
  // cũ trong payload bị loại, không giữ lại trên tracking khách.
  const usesWarehouse = trackingUsesWarehouse({
    plan,
    milestones: rawMilestones,
    events: rawEvents,
    collectionPoint: rawCollectionPoint
  });
  // Một chuỗi milestones backend duy nhất, dedupe semantic, wording backend.
  const milestones = normalizeMilestones(rawMilestones, { businessAt, usesWarehouse });
  const lockedAt = raw.locked_at || raw.batch_locked_at || raw.lock_at || null;
  let steps = normalizeSteps(raw.steps, orderState)
    .filter((step) => usesWarehouse || step.key !== 'cross_dock')
    .map((step) => {
      let out = step;
      if (out.key === 'locked' && lockedAt) out = { ...out, at: lockedAt };
      // Mốc tương lai so với giờ nghiệp vụ là Dự kiến, không phải đã xảy ra.
      if (out.at && Number.isFinite(businessNowMs) && Date.parse(out.at) > businessNowMs) {
        out = { ...out, state: 'upcoming', temporal_state: 'scheduled', expected_at: out.expected_at || out.at, at: null };
      }
      return out;
    });
  if (beforeDeliveryDay) {
    steps = steps.map((step) => {
      if (step.key === 'delivering') return { ...step, state: 'upcoming', temporal_state: 'scheduled', label: null, label_vi: null, at: null, note: null };
      return step;
    });
  }
  const chargedEvidence = isChargedEvidence(raw);
  const milestoneSemantics = new Set(milestones.map((m) => m.semantic));
  const stepSemantics = new Set(steps.map((step) => step.semantic));
  // Events dedupe semantic với milestones/steps: Đã chốt đơn, Đang sơ chế,
  // Đang vận chuyển không lặp hai lần. Có milestones thì substeps rỗng —
  // timeline chỉ render chuỗi milestones backend.
  const dedupedEvents = normalizeShipmentEvents(rawEvents)
    .filter((event) => usesWarehouse || !isWarehouseSemantic(event))
    .filter((event) => !milestoneSemantics.has(event.semantic))
    .filter((event) => !stepSemantics.has(event.semantic))
    .map((event) => (event.at && Number.isFinite(businessNowMs) && Date.parse(event.at) > businessNowMs
      ? { ...event, temporal_state: 'scheduled' }
      : event));
  const locations = {
    factory: baseLocations.factory || fallbackLocations.factory,
    // Địa điểm gom cho hành trình: plan C/D hoặc đã có sự kiện kho; A/B/
    // direct/carrier và plan lạ không sự kiện thì bỏ địa điểm cũ.
    collection_point: usesWarehouse || plan === 'C' || plan === 'D' ? rawCollectionPoint : null,
    customer: baseLocations.customer || fallbackLocations.customer
  };
  locations.origin = locations.factory;
  locations.destination = locations.customer;
  const numOrNull = (...values) => {
    for (const v of values) if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v);
    return null;
  };
  const etaSeconds = numOrNull(raw.eta_seconds, raw.duration_seconds, raw.estimated_duration_seconds, raw.carrier?.eta_seconds);
  const etaMinutes = numOrNull(raw.eta_minutes, raw.eta_min, raw.duration_minutes, raw.estimated_minutes, raw.carrier?.eta_minutes)
    ?? (etaSeconds != null ? Math.max(1, Math.round(etaSeconds / 60)) : null);
  const windowRaw = raw.delivery_window && typeof raw.delivery_window === 'object' ? raw.delivery_window : {};
  const deliveryWindowLabel = textOrNull(raw.delivery_window_label || raw.slot_label || raw.delivery_slot_label || raw.window_label
    || windowRaw.label || windowRaw.label_vi);
  const payableVnd = numOrNull(raw.payable_vnd, raw.amount_vnd, raw.week_amount_vnd, raw.total_vnd);
  const balanceVnd = numOrNull(raw.balance_total_vnd, raw.balance_vnd, raw.current_balance_vnd, raw.available_vnd);
  const rawShortfall = raw.payment_shortfall ?? raw.remaining_weeks_shortfall
    ?? raw.supplementary_payment?.payment_shortfall ?? raw.supplementary_payment?.remaining_weeks_shortfall ?? null;
  let paymentShortfall = rawShortfall
    ? normalizePaymentShortfall(rawShortfall, { now: businessAt })
    : null;
  if (!paymentShortfall && !chargedEvidence) {
    const legacy = numOrNull(raw.shortfall_vnd, raw.amount_needed_vnd, raw.missing_vnd);
    paymentShortfall = legacy != null && legacy > 0
      ? normalizePaymentShortfall({
          needs_topup: true, week_index: raw.week_index ?? null,
          amount_vnd: payableVnd, balance_vnd: balanceVnd, shortfall_vnd: legacy,
          suggested_pack: raw.suggested_pack || raw.suggested_topup || null,
          charge_at: raw.charge_at || null, cutoff_at: raw.cutoff_at || raw.deadline_at || null
        }, { now: businessAt })
      : derivePaymentShortfall({
          balanceVnd,
          weeks: [{
            week_index: raw.week_index ?? null, amount_vnd: payableVnd,
            charged_at: raw.charged_at || null, payment_state: raw.payment_state || null,
            external_paid_vnd: raw.external_paid_vnd ?? raw.direct_paid_vnd ?? null,
            charge_at: raw.charge_at || null, deadline_at: raw.deadline_at || raw.cutoff_at || null,
            suggested_pack: raw.suggested_pack || raw.suggested_topup || null
          }],
          now: businessAt
        });
  }
  // KHÔNG tắt cảnh báo backend chỉ vì tuần đang xem đã trừ tiền: Bảo tuần
  // hiện tại đã trừ/đủ tiền nhưng các tuần còn lại vẫn thiếu 387.000đ.
  // needs_topup/shortfall của payment_shortfall là nguồn sự thật; Lan/Hà
  // không thiếu thì backend trả thiếu 0 và normalize tự tắt cảnh báo.
  const warehouseLabel = (label) => Boolean(label) && isWarehouseSemantic({ label_vi: label });
  let phaseLabelVi = cleanOriginText(raw.status_label_vi || raw.phase_label_vi || raw.order_status_label_vi || raw.status_label || null);
  if (phaseLabelVi && /^đã chốt sổ$/i.test(phaseLabelVi.trim())) {
    phaseLabelVi = 'Lô giao đã chốt — sơ chế xử lí';
  }
  if (!usesWarehouse && warehouseLabel(phaseLabelVi)) {
    phaseLabelVi = milestones.find((m) => m.temporal_state === 'current')?.label_vi
      || (['IN_TRANSIT', 'DELIVERING', 'CROSS_DOCK'].includes(orderState) ? 'Đang vận chuyển' : null);
  }
  const autoDispatch = normalizeAutoDispatch(raw);
  // Mốc tự động: backend chưa gửi milestone factory_ready/đã đặt hãng thì
  // suy từ fields auto_dispatch (một mốc mỗi loại, không lặp chuỗi backend).
  const milestoneRows = [...milestones];
  if (milestones.length && autoDispatch?.factory_ready_at && !milestoneRows.some((m) => m.semantic === 'factory_ready')) {
    milestoneRows.push({
      key: 'factory_ready', type: 'factory_ready', semantic: 'factory_ready',
      label_vi: 'Nhà máy đã sẵn sàng giao', at_business: autoDispatch.factory_ready_at,
      at_real: null, at: autoDispatch.factory_ready_at, temporal_state: 'occurred',
      payment_explanation_vi: null, components: [], location_name: null, location_address: null, note: null
    });
  }
  if (milestones.length && autoDispatch?.carrier_order_id && !milestoneRows.some((m) => m.semantic === 'carrier_booked')) {
    milestoneRows.push({
      key: 'carrier_booked', type: 'carrier_booked', semantic: 'carrier_booked',
      label_vi: `Đã đặt ${autoDispatch.carrier_name} tự động`,
      at_business: autoDispatch.updated_at, at_real: null, at: autoDispatch.updated_at,
      temporal_state: 'occurred', payment_explanation_vi: null, components: [],
      location_name: null, location_address: null, note: null
    });
  }
  // Không sort theo giờ: mốc dự kiến không giờ (at null -> 0) từng nhảy
  // lên trước Đã thanh toán/Lô giao đã chốt. Thứ tự chuẩn do
  // normalizeMilestones (sequence/rank) quyết định ở render.
  let nextMilestoneLabelVi = cleanOriginText(raw.next_milestone_label_vi || raw.next_step_label_vi || null);
  if (!usesWarehouse && warehouseLabel(nextMilestoneLabelVi)) {
    nextMilestoneLabelVi = milestones.find((m) => m.temporal_state === 'scheduled')?.label_vi || null;
  }
  return {
    week_id: raw.week_id ?? null,
    // Hybrid manual tracking: thiếu field (backend cũ/cờ tắt) → rỗng/null.
    milestones: milestoneRows,
    substeps: milestoneRows.length ? [] : dedupedEvents,
    shipment_events: dedupedEvents,
    clock,
    plan,
    uses_warehouse: usesWarehouse,
    payment_shortfall: paymentShortfall,
    phase_label_vi: phaseLabelVi,
    auto_dispatch: autoDispatch,
    factory_ready_at: autoDispatch?.factory_ready_at || null,
    carrier: normalizeCarrier({
      ...(raw.carrier || {}),
      name: raw.carrier?.name || autoDispatch?.carrier_name,
      external_tracking_code: raw.carrier?.external_tracking_code || autoDispatch?.carrier_order_id,
      tracking_url: raw.carrier?.tracking_url || autoDispatch?.tracking_url,
      last_status: raw.carrier?.last_status || autoDispatch?.carrier_status,
      last_status_label_vi: raw.carrier?.last_status_label_vi || autoDispatch?.carrier_status_label_vi
    }),
    locations,
    delivery_issue: normalizeDeliveryIssue(raw.delivery_issue),
    order_code: raw.order_code || null,
    order_state: orderState,
    status_label_vi: phaseLabelVi,
    next_milestone_label_vi: nextMilestoneLabelVi,
    delivery_date: raw.delivery_date || null,
    // Khung giờ giao đúng như máy chủ trả, để hiện lịch khi chưa tới ngày giao.
    delivery_window_label: deliveryWindowLabel,
    delivery_window: {
      label: deliveryWindowLabel,
      start_at: windowRaw.start_at || windowRaw.startAt || raw.delivery_window_start_at || null,
      end_at: windowRaw.end_at || windowRaw.endAt || raw.delivery_window_end_at || null
    },
    business_now: businessAt,
    before_delivery_day: beforeDeliveryDay,
    charged_at: raw.charged_at || null,
    // Khách chỉ nhận delivery_fee_vnd (Hà 50.000đ lịch sử vẫn hiện).
    delivery_fee_vnd: raw.delivery_fee_vnd != null && Number.isFinite(Number(raw.delivery_fee_vnd)) ? Number(raw.delivery_fee_vnd) : null,
    locked_at: lockedAt,
    external_paid_vnd: numOrNull(raw.external_paid_vnd, raw.direct_paid_vnd, raw.card_paid_vnd, raw.bank_paid_vnd),
    route_kind: raw.route_kind || raw.plan || raw.dispatch_plan || null,
    payable_vnd: payableVnd,
    balance_vnd: balanceVnd,
    shortfall_vnd: paymentShortfall?.needs_topup ? paymentShortfall.shortfall_vnd : null,
    payment_state: raw.payment_state || raw.payment_status || raw.charge_state || null,
    payment_label_vi: cleanOriginText(raw.payment_label_vi || raw.payment_lock_label_vi || null),
    payment_lock_label_vi: cleanOriginText(raw.payment_lock_label_vi || raw.payment_label_vi || null),
    delivery_address: balancedParens(raw.delivery_address || raw.recipient_address || raw.address || locations.customer?.address || '') || null,
    delivery_address_source: raw.delivery_address_source || raw.address_source || locations.customer?.address_source || null,
    steps,
    shipper: (raw.shipper?.name || autoDispatch?.shipper_name) ? { name: raw.shipper?.name || autoDispatch.shipper_name } : null,
    // KHÔNG có số điện thoại shipper: API không trả, giao diện không được tự thêm.
    // GPS chỉ khi API trả tọa độ thật; thiếu thì null để giao diện ghi
    // "đang chờ vị trí shipper", tuyệt đối không bịa điểm trên bản đồ.
    shipper_location: (() => {
      const loc = raw.shipper_location || autoDispatch?.shipper_location;
      const { lat, lng } = coordOrNull(loc?.lat ?? loc?.latitude, loc?.lng ?? loc?.lon ?? loc?.longitude);
      return lat == null ? null : {
        lat, lng,
        updated_at: loc.updated_at || loc.recorded_at || null,
        recorded_at: loc.recorded_at || loc.updated_at || null,
        source: loc.source || null
      };
    })(),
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
    eta_minutes: beforeDeliveryDay ? null : etaMinutes,
    eta_at: beforeDeliveryDay ? null : (raw.eta_at || raw.estimated_arrival_at || raw.arrival_at || raw.carrier?.eta_at || null),
    eta_label: beforeDeliveryDay ? null : cleanOriginText(raw.eta_label_vi || raw.eta_label || null),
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
    held_reason: chargedEvidence ? null : heldReasonOf(raw),
    amount_needed_vnd: paymentShortfall?.needs_topup ? paymentShortfall.shortfall_vnd : null,
    charge_at: raw.charge_at || null,
    // Số tổng đài: chỉ dùng khi backend trả; không tự bịa số.
    switchboard_phone: raw.switchboard_phone || null,
    route: raw.route || null,
    route_legs: Array.isArray(raw.route_legs) ? raw.route_legs : (Array.isArray(raw.legs) ? raw.legs : [])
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


// Cấu hình Logistics hybrid (bước 1): nhãn + kiểm tra form phía web.
// Máy chủ vẫn là nơi quyết định; kiểm tra ở đây chỉ để báo đúng trường sai ngay tại form.
export const ROUTE_LABELS = {
  factory_to_building_point: 'A · Nhà máy Hiệp Phước → điểm tòa/điểm gom khách tập trung',
  factory_to_customer: 'B · Nhà máy Hiệp Phước → khách phân tán',
  factory_to_collection_point: 'C · Nhà máy Hiệp Phước → điểm gom Quận 7',
  direct_route: 'B · Tuyến trực tiếp nhiều điểm dừng',
  factory_to_crossdock: 'D · Nhà máy Hiệp Phước → cross-dock/kho lạnh cố định'
};
export const PRICE_STATUS_LABELS = {
  reference: 'Giá tham khảo',
  confirmed: 'Báo giá thật',
  no_quote: 'Chưa có báo giá'
};
export const API_STATUS_LABELS = {
  not_connected: 'Chưa kết nối — ghi sự kiện tay',
  has_account: 'Đã có tài khoản, chưa nối API',
  connected: 'Đã kết nối API'
};

/** Giá hiển thị: chưa có báo giá thì ghi chữ, tuyệt đối không hiện 0đ. */
export function priceText(line, fmt) {
  if (!line || line.price_vnd == null) return 'Chưa có báo giá';
  const unit = { trip: '/chuyến', km: '/km', kg: '/kg' }[line.price_unit] || '';
  return `${fmt(line.price_vnd)}${unit} (${PRICE_STATUS_LABELS[line.price_status] || line.price_status})`;
}

/** Trả về {trường: lỗi} cho form cấu hình ngưỡng/phí. */
export function validateHybridConfig(f) {
  const errors = {};
  const int = (v) => Number.isInteger(Number(v));
  if (!int(f.threshold_b_to_c_orders) || Number(f.threshold_b_to_c_orders) < 1) errors.threshold_b_to_c_orders = 'Ngưỡng B→C phải là số nguyên từ 1 đơn/chuyến.';
  if (!int(f.cluster_min_orders) || Number(f.cluster_min_orders) < 1) errors.cluster_min_orders = 'Cụm tập trung tối thiểu 1 đơn/điểm.';
  if (!int(f.hysteresis_orders) || Number(f.hysteresis_orders) < 0) errors.hysteresis_orders = 'Biên trễ phải là số nguyên từ 0.';
  if (!int(f.threshold_c_to_d_orders) || Number(f.threshold_c_to_d_orders) < 1) errors.threshold_c_to_d_orders = 'Ngưỡng C→D phải là số nguyên từ 1 khách/chuyến.';
  else if (int(f.threshold_b_to_c_orders) && Number(f.threshold_c_to_d_orders) <= Number(f.threshold_b_to_c_orders)) errors.threshold_c_to_d_orders = 'Ngưỡng C→D phải lớn hơn ngưỡng B→C.';
  if (!int(f.crossdock_min_stable_trips) || Number(f.crossdock_min_stable_trips) < 1) errors.crossdock_min_stable_trips = 'Số chuyến ổn định tối thiểu 1 chuyến.';
  if (f.collection_point_fee_vnd !== '' && f.collection_point_fee_vnd != null && (!int(f.collection_point_fee_vnd) || Number(f.collection_point_fee_vnd) < 0)) errors.collection_point_fee_vnd = 'Phí điểm gom phải là số nguyên ≥ 0, hoặc để trống khi chưa có báo giá.';
  if (!int(f.sorting_labor_vnd) || Number(f.sorting_labor_vnd) < 0) errors.sorting_labor_vnd = 'Nhân công chia hàng phải là số nguyên ≥ 0.';
  if (f.gel_packaging_vnd !== '' && f.gel_packaging_vnd != null && (!int(f.gel_packaging_vnd) || Number(f.gel_packaging_vnd) < 0)) errors.gel_packaging_vnd = 'Gel/bao bì phải là số nguyên ≥ 0, hoặc để trống.';
  return errors;
}

export function validatePriceLine(f) {
  const errors = {};
  if (!String(f.provider || '').trim()) errors.provider = 'Nhập tên nhà cung cấp.';
  if (!String(f.vehicle_type || '').trim()) errors.vehicle_type = 'Nhập loại xe.';
  const hasPrice = f.price_vnd !== '' && f.price_vnd != null;
  if (f.price_status === 'no_quote' && hasPrice) errors.price_vnd = 'Chưa có báo giá thì để trống giá.';
  if (f.price_status !== 'no_quote' && !hasPrice) errors.price_vnd = 'Nhập giá, hoặc chọn trạng thái chưa có báo giá.';
  if (hasPrice && (!Number.isInteger(Number(f.price_vnd)) || Number(f.price_vnd) <= 0)) errors.price_vnd = 'Giá phải là số nguyên lớn hơn 0.';
  return errors;
}

// ---- Điểm lấy hàng (pickup point) + môi trường hãng ----
// Backend trả config.pickup_point {name,address,lat,lng,is_dev}; chấp nhận cả
// camelCase pickupPoint/isDev. PATCH cấu hình nhận {pickup_point:{...}}.

/** Điểm DEV-giả định điền nhanh, chỉ dùng cho Sandbox. */
export const DEV_PICKUP_POINT = Object.freeze({
  name: '[DEV] Nhà máy MOVA Fresh — KCN Hiệp Phước',
  address: '[DEV] Khu công nghiệp Hiệp Phước, Nhà Bè, TP.HCM',
  lat: 10.629907,
  lng: 106.758138,
  is_dev: true
});

const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v);
const pickField = (obj, aliases) => {
  if (!isObj(obj)) return undefined;
  for (const a of aliases) if (obj[a] !== undefined && obj[a] !== null) return obj[a];
  return undefined;
};
/** Số từ số/chuỗi số (chấp nhận dấu phẩy thập phân), còn lại null. */
export function coordOrNull(v) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const n = Number(String(v).trim().replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const boolField = (v) => (typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : null);

/** Số pickup Việt Nam hợp lệ ở dạng lưu trữ hiện có; không tự đổi dạng. */
export function isValidVnPickupPhone(phone) {
  const compact = String(phone ?? '').replace(/[\s.()-]/g, '');
  return /^0\d{9}$/.test(compact) || /^84\d{9}$/.test(compact) || /^\+84\d{9}$/.test(compact);
}

/** Điểm lấy còn thiếu gì trước khi ĐẶT hãng (quote Sandbox vẫn giữ contract cũ). */
export function pickupBookBlockers(point) {
  if (!point) return ['chưa có điểm lấy hàng'];
  const blockers = [];
  if (!String(point.name || '').trim()) blockers.push('tên điểm lấy');
  if (!String(point.address || '').trim()) blockers.push('địa chỉ điểm lấy');
  if (point.lat == null) blockers.push('vĩ độ');
  if (point.lng == null) blockers.push('kinh độ');
  if (!String(point.phone || '').trim()) blockers.push('SĐT điểm lấy');
  else if (!isValidVnPickupPhone(point.phone)) blockers.push('SĐT điểm lấy đúng dạng số Việt Nam');
  return blockers;
}

/**
 * Chuẩn hoá điểm lấy hàng từ config, từ gốc phản hồi, hoặc chính object điểm.
 * Trả null khi backend chưa trả điểm nào (không bịa tọa độ).
 */
export function normalizePickupPoint(raw) {
  const root = isObj(raw) && isObj(raw.data) ? raw.data : raw;
  const cfg = isObj(root) ? pickField(root, ['config', 'config_snapshot', 'settings']) : undefined;
  const point = pickField(cfg, ['pickup_point', 'pickupPoint'])
    ?? pickField(root, ['pickup_point', 'pickupPoint'])
    ?? (isObj(root) && (root.lat !== undefined || root.latitude !== undefined || root.name !== undefined) ? root : undefined);
  if (!isObj(point)) return null;
  const name = String(pickField(point, ['name', 'label']) ?? '').trim();
  const address = String(pickField(point, ['address', 'full_address']) ?? '').trim();
  const lat = coordOrNull(pickField(point, ['lat', 'latitude']));
  const lng = coordOrNull(pickField(point, ['lng', 'lon', 'longitude']));
  const isDev = boolField(pickField(point, ['is_dev', 'isDev', 'dev', 'is_assumed', 'assumed']));
  if (!name && !address && lat == null && lng == null) return null;
  return { name, address, lat, lng, is_dev: isDev === true, phone: String(pickField(point, ['phone', 'phone_number', 'contact_phone']) ?? '').trim() };
}

/** Kiểm tra form điểm lấy hàng, lỗi đúng từng trường. */
export function validatePickupPoint(f = {}) {
  const errors = {};
  const name = String(f.name || '').trim();
  const address = String(f.address || '').trim();
  if (!name) errors.name = 'Nhập tên điểm lấy hàng.';
  if (!address) errors.address = 'Nhập địa chỉ điểm lấy hàng.';
  const lat = coordOrNull(f.lat);
  if (f.lat === '' || f.lat == null) errors.lat = 'Nhập vĩ độ (lat) của điểm lấy hàng.';
  else if (lat == null || lat < -90 || lat > 90) errors.lat = 'Vĩ độ phải là số từ -90 đến 90 (ví dụ 10.629907).';
  const lng = coordOrNull(f.lng);
  if (f.lng === '' || f.lng == null) errors.lng = 'Nhập kinh độ (lng) của điểm lấy hàng.';
  else if (lng == null || lng < -180 || lng > 180) errors.lng = 'Kinh độ phải là số từ -180 đến 180 (ví dụ 106.758138).';
  const phone = String(f.phone ?? '').trim();
  if (phone && !isValidVnPickupPhone(phone)) {
    errors.phone = 'SĐT điểm lấy phải là số Việt Nam 0xxxxxxxxx, 84xxxxxxxxx hoặc +84xxxxxxxxx, hoặc để trống để giữ nguyên SĐT máy chủ đang có. Số được lưu/hiển thị nguyên dạng đã nhập; backend chỉ đổi sang +84 khi tạo payload Lalamove.';
  }
  if (typeof f.is_dev !== 'boolean') errors.is_dev = 'Chọn điểm này là DEV-giả định hay điểm thật.';
  else if (!f.is_dev && /\[dev\]/i.test(`${name} ${address}`)) {
    errors.is_dev = 'Tên/địa chỉ có dấu [DEV] nhưng cờ DEV đang tắt — bật cờ DEV-giả định, hoặc bỏ dấu [DEV] nếu đây là điểm thật.';
  }
  return errors;
}

/** Thân PATCH cấu hình cho điểm lấy hàng (snake_case đúng hợp đồng). */
export function buildPickupPointPayload(f = {}) {
  const phone = String(f.phone ?? '').trim();
  return {
    pickup_point: {
      name: String(f.name || '').trim(),
      address: String(f.address || '').trim(),
      lat: coordOrNull(f.lat),
      lng: coordOrNull(f.lng),
      is_dev: f.is_dev === true,
      // Không gửi khóa phone khi ô trống để không ghi đè SĐT máy chủ đang
      // giữ. Có số thì gửi nguyên dạng đã nhập/lưu; chỉ payload Lalamove ở
      // backend mới chuẩn hoá E.164 (+84), web không đổi storage/display.
      ...(phone ? { phone } : {})
    }
  };
}

/** Dòng hiển thị điểm lấy hàng đang dùng, kèm cờ DEV. */
export function pickupPointText(point) {
  if (!point) return 'Chưa có điểm lấy hàng trong cấu hình.';
  const coords = point.lat != null && point.lng != null ? ` (${point.lat}, ${point.lng})` : '';
  const flag = point.is_dev ? ' · DEV-giả định (chỉ Sandbox)' : ' · điểm thật';
  const phone = String(point.phone ?? '').trim();
  const phoneText = phone
    ? ` · SĐT ${phone}${isValidVnPickupPhone(phone) ? '' : ' (chưa đúng dạng số Việt Nam — sửa trước khi đặt hãng)'}`
    : ' · chưa có SĐT điểm lấy trong cấu hình (máy chủ có thể đang giữ số mặc định)';
  return `${point.name || 'Điểm lấy hàng'}${point.address ? ` — ${point.address}` : ''}${coords}${phoneText}${flag}`;
}

/** Môi trường hãng từ backend: 'sandbox' | 'production' | null (chưa rõ). */
export function carrierEnvironment(raw) {
  if (!isObj(raw)) return null;
  const nested = [raw, raw.connection, raw.config, raw.carrier, raw.setting, raw.badge]
    .filter(isObj);
  for (const src of nested) {
    const s = String(pickField(src, ['environment', 'env', 'api_environment', 'api_env', 'mode', 'api_mode']) ?? '').trim().toLowerCase();
    if (['sandbox', 'test', 'testing', 'dev', 'development'].includes(s)) return 'sandbox';
    if (['production', 'prod', 'live'].includes(s)) return 'production';
    if (boolField(pickField(src, ['is_sandbox', 'sandbox'])) === true) return 'sandbox';
    if (boolField(pickField(src, ['is_production', 'production'])) === true) return 'production';
    const label = String(pickField(src, ['badge_label', 'badgeLabel', 'badge']) ?? '').toLowerCase();
    if (label.includes('sandbox')) return 'sandbox';
    if (label.includes('production')) return 'production';
  }
  return null;
}

/** Trạng thái kết nối hãng từ nhiều alias/nested object của backend. */
export function carrierConnectionStatus(raw) {
  if (!isObj(raw)) return '';
  const nested = [raw, raw.connection, raw.config, raw.carrier, raw.setting].filter(isObj);
  for (const src of nested) {
    const s = String(pickField(src, ['connection_status', 'connectionStatus', 'api_status', 'apiStatus', 'status']) ?? '').trim().toLowerCase();
    if (s) return s;
    if (boolField(pickField(src, ['connected', 'is_connected', 'api_connected'])) === true) return 'connected';
  }
  return '';
}

/**
 * Badge môi trường/kết nối của một hãng, lấy từ backend environment/badge_label.
 * Ưu tiên badge_label backend trả; thiếu thì suy từ environment + trạng thái kết nối.
 * Không bao giờ đọc/hiển thị secret (api_key/token...) — chỉ các trường trên.
 */
export function carrierBadge(raw = {}) {
  const environment = carrierEnvironment(raw);
  const status = carrierConnectionStatus(raw);
  const connected = ['connected', 'active', 'live', 'sandbox_connected', 'production_connected'].includes(status);
  const backendLabel = String(pickField(raw, ['badge_label', 'badgeLabel']) ?? '').trim();
  // Nhãn backend chung chung ("Đã kết nối API") KHÔNG được nuốt mất môi
  // trường: luôn gắn Sandbox/Production, hoặc nói rõ máy chủ chưa trả
  // environment (fail-closed, không bịa Sandbox). Đây là root cause badge
  // trên Windows chỉ hiện "Đã kết nối API · Đang bật".
  const envText = environment === 'sandbox' ? 'Sandbox' : environment === 'production' ? 'Production' : null;
  let label;
  if (connected && envText) {
    label = new RegExp(envText, 'i').test(backendLabel) ? backendLabel : `${envText} — đã kết nối`;
  } else if (connected) {
    label = 'Đã kết nối — chưa rõ môi trường';
  } else {
    label = backendLabel && !/đã kết nối/i.test(backendLabel) ? backendLabel : 'Chưa kết nối — ghi sự kiện tay';
  }
  const tone = connected && environment === 'production' ? 'ok'
    : connected && environment === 'sandbox' ? 'warn'
      : connected ? 'warn' : 'bad';
  return { label, environment, connected, tone };
}

/** Kết quả kiểm tra kết nối hãng: chỉ lấy trạng thái/môi trường/thông điệp, không secret. */
export function normalizeCarrierCheckResult(raw) {
  const root = isObj(raw) && isObj(raw.data) ? raw.data : raw;
  if (!isObj(root)) return { ok: null, environment: null, badge_label: '', message: String(root ?? '').trim() };
  const carrier = pickField(root, ['carrier', 'carrier_setting', 'setting']);
  const src = isObj(carrier) ? { ...root, ...carrier } : root;
  const badge = carrierBadge(src);
  const okRaw = pickField(src, ['ok', 'success', 'connected', 'is_connected']);
  return {
    ok: typeof okRaw === 'boolean' ? okRaw : badge.connected ? true : null,
    environment: badge.environment,
    badge_label: String(pickField(src, ['badge_label', 'badgeLabel']) ?? '').trim(),
    connection_status: String(pickField(src, ['connection_status', 'connectionStatus', 'api_status', 'status']) ?? '').trim(),
    message: String(pickField(src, ['message', 'note']) ?? '').trim()
  };
}

/** Lỗi kiểm tra kết nối: 404 nghĩa là backend chưa có endpoint, nói rõ thay vì lỗi thô. */
export function carrierCheckErrorText(e, carrierName = 'hãng') {
  const status = Number(e?.status ?? e?.statusCode ?? NaN);
  const message = String(e?.message || '').trim();
  if (status === 404 || /\b404\b/.test(message)) {
    return `Máy chủ chưa có endpoint kiểm tra kết nối cho ${carrierName} (404) — backend chưa triển khai POST /ops/logistics/carriers/:key/check-connection. Chưa kiểm tra được kết nối; hãng chưa xác nhận kết nối thì vẫn ghi sự kiện tay.`;
  }
  if (message) return e?.code && !message.includes(e.code) ? `${message} (${e.code})` : message;
  return String(e?.code || 'Không kiểm tra được kết nối.');
}

/** Sức chứa thiếu dữ liệu: ghi rõ chưa có báo giá, không hiện —/0 gây hiểu nhầm. */
export function capacityText(v) {
  return v == null || v === '' ? 'Chưa có báo giá sức chứa' : `${v} hộp`;
}

/** Ngày hiệu lực dễ đọc theo Asia/Bangkok (01/02/2027); datetime quy đổi đúng múi giờ. */
export function effectiveDateText(v) {
  if (!v) return 'Chưa có ngày hiệu lực';
  const raw = String(v).trim();
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Bangkok', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}

/** Biên trễ mặc định khi backend chưa trả: 0 (không có biên trễ) — hiện rõ để người vận hành quyết định. */
export const HYSTERESIS_DEFAULT = 3;
export function hysteresisNote(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n === 0) {
    return 'Mặc định 0 đơn = không có biên trễ: phương án có thể nhảy qua lại quanh ngưỡng khi số đơn dao động. Đặt lớn hơn 0 để giữ phương án ổn định hơn.';
  }
  return `Biên trễ ${n} đơn: chỉ đổi phương án khi vượt ngưỡng thêm ${n} đơn, tránh nhảy qua lại quanh ngưỡng.`;
}

/**
 * Trạng thái ghi sự kiện tay từ hybrid-config: true | false | null (chưa rõ).
 * Backend có thể đặt cờ ở gốc, trong config/settings hoặc bọc data; thiếu
 * hẳn thì trả null để giao diện nói "chưa rõ" thay vì mặc định "đang tắt".
 */
export function shipmentEventsState(raw) {
  const root = isObj(raw) && isObj(raw.data) ? raw.data : raw;
  const scopes = [root, pickField(root, ['config', 'config_snapshot', 'settings']), pickField(root, ['shipment_events', 'manual_events'])];
  for (const scope of scopes) {
    if (!isObj(scope)) continue;
    const v = boolField(pickField(scope, [
      'shipment_events_enabled', 'shipmentEventsEnabled', 'manual_shipment_events_enabled',
      'manual_events_enabled', 'shipment_events', 'enabled'
    ]));
    if (v != null) return v;
  }
  return null;
}

export function shipmentEventsStateText(state) {
  if (state === true) return 'Đang bật';
  if (state === false) return 'Đang tắt (SHIPMENT_EVENTS_DISABLED)';
  return 'Chưa rõ — máy chủ chưa trả shipment_events_enabled trong hybrid-config';
}

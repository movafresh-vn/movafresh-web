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
  return {
    week_id: raw.week_id ?? null,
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

// Hàm thuần cho các cải tiến vận hành (đề xuất mục 5 của báo cáo kiểm tra lại
// 13/12/2026): mã kệ duy nhất theo khung, chặn mềm xuất sớm, đếm ngược giữ
// lạnh, hình thức bàn giao mặc định, so niêm phong, nhiệt độ ngăn đông,
// nhật ký đọc được, lô gần nhất. Không gọi mạng, có test riêng.
import { fmtDeadline, vnParts } from '../shared/utils/time';
import { chargeReasonLabel, isUuidLike, sanitizeTechText, weekStatusLabel } from '../shared/domain/chargeLabels';

const pad = (n) => String(n).padStart(2, '0');
const vnd = (n) => `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0))}đ`;

// ---------- 2. Mã kệ duy nhất theo khung giờ + tuyến + vị trí ----------

/**
 * Chữ khung giờ cho mã kệ: S = sáng sớm, T = trưa, M = tối muộn.
 * Mã khung thật là early_morning_06_08 / noon_11_13 / evening_18_21 — lấy chữ
 * đầu sẽ trùng E cho cả sáng sớm lẫn tối muộn (lỗi E1-1), nên phải nhận diện
 * theo tên khung, nhãn, rồi tới giờ bắt đầu của khung.
 */
export function slotShort(slot) {
  const s = slot && typeof slot === 'object' ? slot : { slotId: slot };
  const id = String(s.slotId || s.slot_id || s.id || '').toLowerCase();
  const label = String(s.label || s.slotLabel || '').toLowerCase();
  if (id.includes('morning') || label.includes('sáng')) return 'S';
  if (id.includes('noon') || label.includes('trưa')) return 'T';
  if (id.includes('evening') || label.includes('tối')) return 'M';
  const start = s.startAt || s.start_at;
  if (start) {
    const h = vnParts(new Date(start)).h;
    if (Number.isFinite(h)) return h < 10 ? 'S' : h < 16 ? 'T' : 'M';
  }
  return 'K';
}

/** Mã kệ mặc định: <khung><số tuyến trong khung>-<vị trí>, vd S1-1, M1-1. */
export function shelfCode(slot, routeIndex, seq) {
  return `${slotShort(slot)}${(routeIndex || 0) + 1}-${seq != null ? seq : 1}`;
}

/** Nhãn tuyến kèm khung giờ để hai khung không chung một mã tuyến hiển thị. */
export function routeDisplayLabel(routeId, slot) {
  const base = typeof routeId === 'string' && routeId.includes(':')
    ? routeId.slice(routeId.lastIndexOf(':') + 1)
    : routeId || '';
  const label = slot && typeof slot === 'object' ? slot.label || slot.slotLabel : slot;
  if (!label || !base || String(base).includes(label)) return base;
  return `${base} · ${label}`;
}

const normShelf = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, '');

/**
 * Trùng mã kệ giữa các thùng khác nhau (đặc biệt khác khung giờ).
 * entries: [{ orderId, location, slotId }] -> [{ location, orderIds, slotIds }]
 */
export function shelfConflicts(entries = []) {
  const byLoc = new Map();
  for (const e of entries) {
    const loc = normShelf(e && e.location);
    if (!loc || !e.orderId) continue;
    if (!byLoc.has(loc)) byLoc.set(loc, []);
    byLoc.get(loc).push(e);
  }
  const out = [];
  for (const [location, list] of byLoc) {
    const orderIds = [...new Set(list.map((x) => x.orderId))];
    if (orderIds.length > 1) out.push({ location, orderIds, slotIds: [...new Set(list.map((x) => x.slotId || ''))] });
  }
  return out;
}

/** Câu báo lỗi trùng kệ cho người ở kho, hoặc '' nếu không trùng. */
export function shelfConflictMessage(entries = []) {
  const conflicts = shelfConflicts(entries);
  if (!conflicts.length) return '';
  const c = conflicts[0];
  return `Mã kệ ${c.location} đang trùng cho ${c.orderIds.length} thùng (${c.orderIds.join(', ')}). Mỗi thùng một mã kệ riêng theo khung giờ — sửa mã kệ rồi mới chia được.`;
}

// ---------- 3. Chặn mềm xuất bến / xuất kho sớm ----------

// Ngưỡng chọn từ lịch sẵn có (ghi rõ để điều phối biết):
// - Xe lạnh: giờ rời lịch là tripInfo.departAt (16:00 / 20:00 ngày D-1).
//   Cho phép rời sớm tối đa 60 phút (nạp hàng xong đi luôn); sớm hơn nữa
//   phải xác nhận + ghi lý do.
// - Xuất kho shipper: mốc xuất kho của khung là slot.dispatchBy. Cho phép
//   xuất sớm tối đa 30 phút trước mốc đó (khớp ngưỡng máy chủ); thiếu dispatchBy thì mốc mở xuất
//   kho là giờ bắt đầu khung trừ 120 phút (giới hạn giữ lạnh rời kho).
export const EARLY_TRUCK_GRACE_MIN = 60;
export const EARLY_RELEASE_GRACE_MIN = 30;
export const COLD_LIMIT_MIN = 120;

/**
 * Kiểm tra xuất sớm. kind: 'truck' | 'release'.
 * scheduledAt: giờ rời lịch (truck) hoặc dispatchBy (release);
 * windowStartAt: giờ bắt đầu khung giao (release, khi thiếu dispatchBy).
 * Trả { isEarly, minutesEarly, opensAt, scheduledAt }.
 */
export function earlyCheck({ kind = 'truck', now, scheduledAt, windowStartAt = null } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  let opensMs = NaN;
  let schedMs = scheduledAt ? Date.parse(scheduledAt) : NaN;
  if (kind === 'release') {
    if (Number.isFinite(schedMs)) opensMs = schedMs - EARLY_RELEASE_GRACE_MIN * 60_000;
    else if (windowStartAt) {
      schedMs = Date.parse(windowStartAt);
      opensMs = schedMs - COLD_LIMIT_MIN * 60_000;
    }
  } else if (Number.isFinite(schedMs)) {
    opensMs = schedMs - EARLY_TRUCK_GRACE_MIN * 60_000;
  }
  if (!Number.isFinite(nowMs) || !Number.isFinite(opensMs)) {
    return { isEarly: false, minutesEarly: 0, opensAt: null, scheduledAt: scheduledAt || null };
  }
  const isEarly = nowMs < opensMs;
  return {
    isEarly,
    minutesEarly: isEarly ? Math.ceil((opensMs - nowMs) / 60_000) : 0,
    opensAt: new Date(opensMs).toISOString(),
    scheduledAt: Number.isFinite(schedMs) ? new Date(schedMs).toISOString() : scheduledAt || null
  };
}

/** Câu cảnh báo xuất sớm kèm giờ lịch và giờ hiện tại (giờ nghiệp vụ). */
export function earlyWarningText(check, { now, kind = 'truck' } = {}) {
  if (!check || !check.isEarly) return '';
  const what = kind === 'release' ? 'Xuất kho cho shipper' : 'Xuất bến';
  const sched = check.scheduledAt ? fmtDeadline(new Date(check.scheduledAt)) : 'theo lịch';
  const nowText = now ? fmtDeadline(now instanceof Date ? now : new Date(now)) : '';
  return `${what} sớm hơn lịch: lịch ${sched}${nowText ? `, hiện tại ${nowText}` : ''}. Khách chưa được báo "đang giao" trước ngày giao. Nếu vẫn làm, tích xác nhận và ghi lý do (bắt buộc).`;
}

/** Lỗi khi xuất sớm mà chưa xác nhận / chưa ghi lý do; '' nếu được phép. */
export function earlyGateError(check, { confirmEarly, earlyReason } = {}) {
  if (!check || !check.isEarly) return '';
  if (!confirmEarly) return 'Đang xuất sớm hơn lịch: tích xác nhận xuất sớm trước khi tiếp tục.';
  if (!String(earlyReason || '').trim()) return 'Đang xuất sớm hơn lịch: ghi lý do xuất sớm (bắt buộc).';
  return '';
}

// ---------- 5. Đếm ngược giữ lạnh + hình thức bàn giao mặc định ----------

/** Số phút -> "HH:MM" (giờ có thể vượt 99, không còn dạng "10501p"). */
export function formatDurationHHMM(totalMinutes) {
  const mins = Math.max(0, Math.round(Math.abs(Number(totalMinutes) || 0)));
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
}

/**
 * Đếm ngược giữ lạnh: "Còn 01:45 giữ lạnh · hết hạn 08:24 Thứ Hai 21/12/2026".
 * Quá hạn: "QUÁ HẠN LẠNH 00:35 · hết hạn ...".
 */
export function coldCountdown(deadlineIso, nowMs = Date.now()) {
  if (!deadlineIso) return { over: false, warn: false, label: 'Giới hạn giữ lạnh 02:00' };
  const deadlineMs = Date.parse(deadlineIso);
  if (!Number.isFinite(deadlineMs)) return { over: false, warn: false, label: 'Giới hạn giữ lạnh 02:00' };
  const diffMin = Math.round((deadlineMs - nowMs) / 60_000);
  const expiry = fmtDeadline(new Date(deadlineMs));
  if (diffMin <= 0) return { over: true, warn: true, label: `QUÁ HẠN LẠNH ${formatDurationHHMM(diffMin)} · hết hạn ${expiry}` };
  return { over: false, warn: diffMin <= 20, label: `Còn ${formatDurationHHMM(diffMin)} giữ lạnh · hết hạn ${expiry}` };
}

const RECEPTION_MODES = ['approved_reception_cool', 'leave_with_reception', 'reception', 'security', 'guard', 'concierge', 'leave_at_reception'];
const DIRECT_MODES = ['direct_customer', 'hand_to_customer', 'direct', 'hand_to_me'];

/**
 * Hình thức bàn giao mặc định theo hướng dẫn của đơn. Hướng dẫn ghi gửi
 * bảo vệ/lễ tân thì mặc định gửi bảo vệ; giao trực tiếp thì mặc định trực
 * tiếp; không có hướng dẫn thì giữ mặc định sản phẩm (gửi lễ tân + ảnh).
 */
export function defaultHandoverMode(stop) {
  const s = stop || {};
  const ins = s.delivery_instruction || s.deliveryInstruction || {};
  const mode = String(s.default_handover_mode || s.handover_mode || ins.mode || ins.handover_mode || '').toLowerCase();
  if (RECEPTION_MODES.includes(mode)) return 'approved_reception_cool';
  if (DIRECT_MODES.includes(mode)) return 'direct_customer';
  const note = String(ins.note || s.instruction_note || '').toLowerCase();
  if (/bảo vệ|lễ tân|reception|security|concierge/.test(note)) return 'approved_reception_cool';
  if (/trực tiếp|tận tay|hand to/.test(note)) return 'direct_customer';
  return 'approved_reception_cool';
}

// ---------- 6. Niêm phong + túi đông ----------

/** So niêm phong lúc nhận với niêm phong lúc xuất: khớp / lệch / chưa nhập. */
export function sealCompare(expected, received) {
  const exp = String(expected || '').trim().toUpperCase();
  const rec = String(received || '').trim().toUpperCase();
  if (!rec) return { state: 'empty', match: false, message: '' };
  if (!exp) return { state: 'no_expected', match: false, message: 'Chuyến này chưa ghi niêm phong lúc xuất để đối chiếu.' };
  if (exp === rec) return { state: 'match', match: true, message: 'Niêm phong khớp với lúc xuất xưởng.' };
  return { state: 'mismatch', match: false, message: `Niêm phong lệch: lúc xuất là ${expected}, lúc nhận nhập ${received}. Kiểm tra lại thùng xe trước khi chốt.` };
}

/**
 * Túi đông trong payload: { known, bags }.
 * known=false nghĩa là payload KHÔNG mang thông tin túi đông (bảng tuyến và
 * bảng kê nhận xe hiện tại của backend đều vậy: tuyến/điểm giao không có
 * frozen_bags/bagsByTemp, trong khi backend vẫn chặn 422 khi tuyến có hàng
 * đông mà thiếu nhiệt độ ngăn đông). Không được suy known=false thành
 * "không có hàng đông / tùy chọn" — đó là lỗi nhãn "tùy chọn" 15/12.
 * Backend bổ sung frozen_bag_lines/frozen_bags vào payload thì known=true
 * và nhãn/validate tự khớp số thật, kể cả trường hợp biết chắc 0 túi.
 */
export function frozenBagInfo(input) {
  if (!input) return { known: false, bags: 0 };
  if (Array.isArray(input)) {
    const parts = input.map(frozenBagInfo);
    return { known: parts.some((p) => p.known), bags: parts.reduce((sum, p) => sum + p.bags, 0) };
  }
  const direct = input.frozen_bags ?? input.frozenBags ?? input.frozen_bag_count ?? input.frozenCount
    ?? input.frozen_bag_lines ?? input.frozenBagLines;
  if (direct != null && Number.isFinite(Number(direct))) return { known: true, bags: Math.max(0, Number(direct)) };
  const byTemp = input.bags_by_temp || input.bagsByTemp;
  if (byTemp && Number.isFinite(Number(byTemp.frozen))) return { known: true, bags: Math.max(0, Number(byTemp.frozen)) };
  if (input.has_frozen === true || input.hasFrozen === true || input.frozen_required === true || input.frozenRequired === true) {
    return { known: true, bags: 1 };
  }
  if (Array.isArray(input.manifest)) return frozenBagInfo(input.manifest);
  if (Array.isArray(input.stops)) return frozenBagInfo(input.stops);
  if (Array.isArray(input.items) && input.items.some((i) => i && i.temp)) {
    const bags = input.items
      .filter((i) => i && i.temp === 'frozen')
      .reduce((sum, i) => sum + (Number(i.bags) > 0 ? Number(i.bags) : 1), 0);
    return { known: true, bags };
  }
  return { known: false, bags: 0 };
}

/** Số túi đông từ nhiều dạng payload (manifest thùng / tuyến / điểm giao). */
export function frozenBagCount(input) {
  return frozenBagInfo(input).bags;
}

/**
 * Nhiệt độ ngăn đông có bắt buộc không: bắt buộc khi biết có túi đông,
 * và cả khi payload không cho biết (known=false) — thà bắt nhập số đo
 * ngăn đông còn hơn ghi "tùy chọn" rồi bị máy chủ chặn 422. Chỉ tùy chọn
 * khi biết chắc không có túi đông.
 */
export function frozenTempState(input) {
  const { known, bags } = frozenBagInfo(input);
  return { known, bags, required: !known || bags > 0 };
}

/** Phần nhãn trong ngoặc của ô nhiệt độ ngăn đông. */
export function frozenTempLabel(input) {
  const { known, bags, required } = frozenTempState(input);
  if (known && bags > 0) return `bắt buộc — có ${bags} túi đông`;
  if (!required) return 'tùy chọn — không có túi đông';
  // Chưa biết có túi đông hay không: nhãn phải khớp validate (bắt nhập),
  // không ghi "nếu có" rồi lại chặn khi để trống.
  return 'bắt buộc';
}

const frozenMissing = (v) => v === '' || v == null || !Number.isFinite(Number(v));

/** Câu lỗi khi thiếu nhiệt độ ngăn đông (đúng trường + ngưỡng), '' nếu đủ. */
export function frozenTempError(frozenBags, frozenTempC, { required = Number(frozenBags) > 0, max = -18, context = 'trước khi chốt' } = {}) {
  if (!required || !frozenMissing(frozenTempC)) return '';
  const head = Number(frozenBags) > 0 ? `Có ${frozenBags} túi đông: nhập` : 'Nhập';
  return `${head} nhiệt độ ngăn đông (ngưỡng ≤ ${max}°C) ${context}.`;
}

/** Validate nhiệt độ ngăn đông theo payload tuyến/chuyến, trước khi gửi máy chủ. */
export function frozenTempErrorFor(input, frozenTempC, opts = {}) {
  const { bags, required } = frozenTempState(input);
  return frozenTempError(bags, frozenTempC, { ...opts, required });
}

// ---------- 7. Nhật ký thao tác đọc được ----------

export const AUDIT_ACTION_LABEL = {
  batch_locked: 'Chốt sổ lô giao',
  batch_lock: 'Chốt sổ lô giao',
  lock: 'Chốt sổ lô giao',
  locked: 'Chốt sổ lô giao',
  batch_lock_repair: 'Đồng bộ lại trạng thái chốt sổ',
  repair_lock: 'Đồng bộ lại trạng thái chốt sổ',
  lock_repair: 'Đồng bộ lại trạng thái chốt sổ',
  charge_and_accept: 'Trừ tiền và nhận đơn vào lô',
  charge_accept: 'Trừ tiền và nhận đơn vào lô',
  charge_and_accept_failed: 'Trừ tiền nhận vào lô không thành công',
  charge_accept_failed: 'Trừ tiền nhận vào lô không thành công',
  held_order_charge_failed: 'Đơn giữ lại vì chưa trừ được tiền',
  start_prep: 'Bắt đầu sơ chế',
  prep_started: 'Bắt đầu sơ chế',
  prepping_started: 'Bắt đầu sơ chế',
  batch_created: 'Tạo mẻ túi',
  box_packed: 'Đóng thùng',
  box_closed: 'Đóng thùng',
  close_box: 'Đóng thùng',
  trip_departed: 'Xe lạnh xuất bến',
  depart: 'Xe lạnh xuất bến',
  departed: 'Xe lạnh xuất bến',
  hub_arrival: 'Điểm tập kết nhận xe',
  arrival_closed: 'Điểm tập kết chốt nhận xe',
  close_arrival: 'Điểm tập kết chốt nhận xe',
  route_planned: 'Lập tuyến giao',
  plan_route: 'Lập tuyến giao',
  box_sorted: 'Chia thùng vào tuyến / kệ',
  sort_box: 'Chia thùng vào tuyến / kệ',
  sorted: 'Chia thùng vào tuyến / kệ',
  route_dispatched: 'Xuất kho cho shipper',
  dispatch_route: 'Xuất kho cho shipper',
  dispatched: 'Xuất kho cho shipper',
  delivery_completed: 'Bàn giao thành công',
  delivered: 'Bàn giao thành công',
  delivery_failed: 'Giao không thành công',
  order_state_transition: 'Chuyển trạng thái đơn',
  order_transition: 'Chuyển trạng thái đơn',
  transition: 'Chuyển trạng thái đơn',
  payment_exception_accepted: 'Nhận thanh toán muộn vào lô',
  payment_exception_rejected: 'Từ chối thanh toán muộn',
  late_payment_accepted: 'Nhận thanh toán muộn vào lô',
  late_payment_rejected: 'Từ chối thanh toán muộn',
  refund: 'Hoàn tiền / hoàn Fresh Credit',
  refunded: 'Hoàn tiền / hoàn Fresh Credit',
  move_week: 'Chuyển đơn sang tuần khác',
  week_moved: 'Chuyển đơn sang tuần khác',
  seafood_merged: 'Ghép hải sản vào thùng',
  location_shared: 'Shipper chia sẻ vị trí'
};

export const auditActionLabel = (action) => {
  const key = String(action || '').trim().toLowerCase();
  return AUDIT_ACTION_LABEL[key] || 'Thao tác vận hành';
};

export const AUDIT_ENTITY_LABEL = {
  batch: 'Lô giao',
  production_batch: 'Lô giao',
  week: 'Đơn',
  subscription_week: 'Đơn',
  order: 'Đơn',
  route: 'Tuyến giao',
  trip: 'Chuyến xe',
  truck_trip: 'Chuyến xe',
  box: 'Thùng',
  shipper: 'Shipper',
  customer: 'Khách hàng',
  payment: 'Thanh toán'
};

export const ROLE_LABEL = {
  admin: 'Quản trị viên',
  hub: 'Nhân viên điểm tập kết',
  factory: 'Nhân viên xưởng',
  workshop: 'Nhân viên xưởng',
  shipper: 'Shipper',
  dispatch: 'Điều phối',
  dispatcher: 'Điều phối',
  finance: 'Kế toán',
  support: 'Hỗ trợ khách hàng',
  system: 'Hệ thống',
  customer: 'Khách hàng'
};

/** Người thao tác thân thiện: tên (vai trò), không bao giờ là UUID trần. */
export function auditActorLabel(item) {
  const it = item || {};
  const name = it.actor_name || it.actorName || it.name || it.display_name || null;
  const roleRaw = it.actor_role || it.actorRole || it.role || null;
  const role = roleRaw ? ROLE_LABEL[String(roleRaw).toLowerCase()] || null : null;
  if (name && !isUuidLike(name)) return role ? `${name} (${role})` : String(name);
  const actor = it.actor || it.actor_id || it.user_id || null;
  if (actor && !isUuidLike(actor)) {
    const asRole = ROLE_LABEL[String(actor).toLowerCase()];
    if (asRole) return asRole;
    if (!String(actor).includes('@')) return sanitizeTechText(actor);
    return role || 'Nhân viên vận hành';
  }
  return role || 'Nhân viên vận hành';
}

/** Đối tượng thân thiện: nhãn tiếng Việt + mã đơn/ngày nếu có, ẩn UUID. */
export function auditEntityLabel(item) {
  const it = item || {};
  const label = AUDIT_ENTITY_LABEL[String(it.entity || it.entity_type || '').toLowerCase()] || 'Đối tượng vận hành';
  const ref = it.order_code || it.orderCode || (it.entity_id && !isUuidLike(it.entity_id) ? it.entity_id : null)
    || (it.entityId && !isUuidLike(it.entityId) ? it.entityId : null);
  return ref ? `${label} ${ref}` : label;
}

const DETAIL_FIELDS = [
  ['order_code', 'Mã đơn', (v) => v],
  ['delivery_date', 'Ngày giao', (v) => v],
  ['from_state', 'Từ', (v) => weekStatusLabel(v)],
  ['from', 'Từ', (v) => weekStatusLabel(v)],
  ['to_state', 'Sang', (v) => weekStatusLabel(v)],
  ['to', 'Sang', (v) => weekStatusLabel(v)],
  ['reason', 'Lý do', (v) => chargeReasonLabel(v)],
  ['charge_reason', 'Lý do', (v) => chargeReasonLabel(v)],
  ['held_reason', 'Lý do', (v) => chargeReasonLabel(v)],
  ['early_reason', 'Lý do xuất sớm', (v) => sanitizeTechText(v)],
  ['amount_vnd', 'Số tiền', vnd],
  ['charged_amount_vnd', 'Số tiền đã trừ', vnd],
  ['amount_needed_vnd', 'Cần nạp thêm', vnd],
  ['driver_name', 'Tài xế', (v) => v],
  ['vehicle_plate', 'Biển số', (v) => v],
  ['seal_no', 'Niêm phong', (v) => v],
  ['received_seal_no', 'Niêm phong lúc nhận', (v) => v],
  ['temp_c', 'Nhiệt độ ngăn mát', (v) => `${v}°C`],
  ['frozen_temp_c', 'Nhiệt độ ngăn đông', (v) => `${v}°C`],
  ['location', 'Kệ', (v) => v],
  ['shelf_code', 'Kệ', (v) => v],
  ['receiver_name', 'Người nhận thay', (v) => v],
  ['handover_mode', 'Hình thức bàn giao', (v) => (String(v).includes('reception') ? 'Gửi bảo vệ / lễ tân' : 'Giao trực tiếp')],
  ['note', 'Ghi chú', (v) => sanitizeTechText(v)],
  ['message', 'Nội dung', (v) => sanitizeTechText(v)]
];

/** Chi tiết nhật ký thành câu đọc được; bỏ khóa kỹ thuật, UUID và JSON thô. */
export function auditDetailSummary(detail) {
  if (detail == null || detail === '') return '—';
  let d = detail;
  if (typeof d === 'string') {
    const trimmed = d.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try { d = JSON.parse(trimmed); } catch { return sanitizeTechText(trimmed) || '—'; }
    } else {
      return sanitizeTechText(trimmed) || '—';
    }
  }
  if (Array.isArray(d)) return d.map((x) => auditDetailSummary(x)).filter((x) => x !== '—').join(' · ') || '—';
  if (typeof d !== 'object') return sanitizeTechText(d) || '—';
  const seen = new Set();
  const parts = [];
  for (const [key, label, format] of DETAIL_FIELDS) {
    if (seen.has(label)) continue;
    const v = d[key];
    if (v == null || v === '' || (typeof v === 'string' && isUuidLike(v))) continue;
    seen.add(label);
    parts.push(`${label}: ${format(v)}`);
  }
  if (d.ok === true) parts.unshift('Kết quả: thành công');
  if (d.ok === false) parts.unshift('Kết quả: không thành công');
  return parts.length ? parts.join(' · ') : '—';
}

/** Giờ nghiệp vụ thống nhất của một dòng nhật ký (ưu tiên business_at). */
export function auditBusinessAt(item) {
  const it = item || {};
  return it.at_business || it.business_at || it.business_time || it.occurred_at || it.at || it.created_at || null;
}

export function auditRecordedAt(item) {
  const it = item || {};
  return it.recorded_at || it.created_at || it.inserted_at || it.at || null;
}

/**
 * Parse mốc audit đồng bộ backend: epoch giây/ms, ISO có Z/+07:00/+0700,
 * fractional seconds, và chuỗi naive là giờ tường Việt Nam.
 */
export function parseAuditAt(value) {
  if (value == null || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number' || /^\d{10,13}$/.test(String(value).trim())) {
    const n = Number(value);
    const ms = n < 100000000000 ? n * 1000 : n;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const raw = String(value).trim();
  const naive = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?)?$/.exec(raw);
  if (naive) {
    const [, y, m, d, h = '0', min = '0', sec = '0', frac = ''] = naive;
    const ms = Number((frac + '000').slice(0, 3) || 0);
    return new Date(Date.UTC(+y, +m - 1, +d, +h, +min, +sec, ms) - 7 * 3600 * 1000);
  }
  const normalized = raw.replace(/([+-]\d{2})(\d{2})$/, '$1:$2').replace(' ', 'T');
  const t = Date.parse(normalized);
  return Number.isNaN(t) ? null : new Date(t);
}

export function auditTimeLabel(item) {
  const it = item || {};
  const detail = it.detail && typeof it.detail === 'object' ? it.detail : {};
  // Chỉ trường nghiệp vụ tường minh mới là giờ nghiệp vụ; occurred_at/at/
  // created_at là giờ ghi thật. Không mượn một phía giả danh phía kia.
  const businessRaw = it.at_business || it.business_at || it.business_time
    || detail.business_at || detail.business_time || detail.at_business || null;
  const recordedRaw = it.recorded_at || it.created_at || it.inserted_at || it.occurred_at || it.at
    || detail.recorded_at || detail.created_at || null;
  const businessLabel = String(it.business_time_label_vi || it.business_time_label || it.time_label_vi || '').trim()
    || (parseAuditAt(businessRaw) ? fmtDeadline(parseAuditAt(businessRaw)) : '');
  const recordedLabel = String(it.recorded_time_label_vi || it.recorded_time_label || '').trim()
    || (parseAuditAt(recordedRaw) ? fmtDeadline(parseAuditAt(recordedRaw)) : '');
  const business = businessLabel || 'chưa rõ (máy chủ chưa trả giờ nghiệp vụ riêng)';
  const recorded = recordedLabel || 'chưa rõ (máy chủ chưa trả giờ ghi thật riêng)';
  return `Giờ nghiệp vụ: ${business} · ghi lúc ${recorded} (giờ ghi thật, giờ VN)`;
}

/** Ngày thao tác theo giờ Việt Nam (YYYY-MM-DD) của một dòng nhật ký. */
export function auditVnDateKey(item) {
  const explicit = String(item?.business_date || item?.date_vn || item?.vn_date || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(explicit)) return explicit;
  const at = parseAuditAt(auditBusinessAt(item));
  if (!at) return null;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Lọc lại phía giao diện theo ngày thao tác giờ VN (phòng máy chủ lọc theo UTC). */
export function filterAuditByVnDate(items = [], date = null) {
  if (!date) return [...items];
  return items.filter((it) => auditVnDateKey(it) === date);
}

/** Sắp xếp mới nhất trước theo giờ ghi thật, rồi giờ nghiệp vụ, rồi id. */
export function sortAuditItems(items = []) {
  return [...items].sort((a, b) => {
    const recorded = (parseAuditAt(auditRecordedAt(b))?.getTime() || 0) - (parseAuditAt(auditRecordedAt(a))?.getTime() || 0);
    if (recorded) return recorded;
    const byTime = (parseAuditAt(auditBusinessAt(b))?.getTime() || 0) - (parseAuditAt(auditBusinessAt(a))?.getTime() || 0);
    if (byTime) return byTime;
    return String(b.id ?? '').localeCompare(String(a.id ?? ''), undefined, { numeric: true });
  });
}

// ---------- 8/9. Lô kết thúc + lô gần nhất ----------

/** Lô đã kết thúc (đã giao hết / đã đóng): không cứu đơn vào lô này nữa. */
export const isFinishedPhase = (phase) => ['delivered', 'closed'].includes(String(phase || '').toLowerCase());

/** Hướng dẫn xử lý đơn giữ lại sau khi lô kết thúc, theo next_action của máy chủ nếu có. */
export function finishedBatchGuidance(week) {
  const next = String((week && (week.nextAction || week.next_action || week.resolution || week.disposition)) || '').toLowerCase();
  if (next.includes('refund')) return 'Lô đã kết thúc: hoàn Fresh Credit / tiền cho khách theo chính sách, không nhận vào lô này nữa.';
  if (next.includes('move') || next.includes('next_week') || next.includes('rollover')) {
    return 'Lô đã kết thúc: chuyển đơn sang tuần giao kế tiếp, không nhận vào lô này nữa.';
  }
  return 'Lô đã kết thúc nên không nhận đơn vào lô này được nữa. Xử lý tiếp: chuyển sang tuần giao kế tiếp nếu khách còn muốn nhận, hoặc hoàn Fresh Credit / tiền theo chính sách nếu khách không nhận nữa — điều phối xác nhận với khách trước khi thao tác.';
}

/**
 * Ngày lô gần nhất để màn xưởng mở mặc định: ngày giao sớm nhất từ hôm nay
 * (giờ nghiệp vụ) trở đi; không có ngày tương lai thì ngày sớm nhất trong
 * danh sách. days: ['YYYY-MM-DD'] hoặc [{ day }].
 */
export function nearestBatchDay(days = [], todayKey = null) {
  const keys = (days || []).map((d) => (typeof d === 'string' ? d : d && d.day)).filter(Boolean).sort();
  if (!keys.length) return null;
  if (todayKey) {
    const upcoming = keys.find((k) => k >= todayKey);
    if (upcoming) return upcoming;
  }
  return keys[0];
}

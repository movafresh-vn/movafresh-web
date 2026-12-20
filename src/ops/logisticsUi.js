import { fmtDeadline } from '../shared/utils/time';
import { sanitizeTechText } from '../shared/domain/chargeLabels';

const nf1 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

/** "2,5°C" */
export const tempText = (n) => (n == null ? '—' : `${nf1.format(n)}°C`);

/** "75%" hoặc "—" khi chưa có dữ liệu */
export const pctText = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);

export const dt = (iso) => (iso ? fmtDeadline(new Date(iso)) : '—');

/** Số thập phân kiểu Việt */
export const dec = (n) => (n == null ? '—' : nf1.format(n));

export const EXCEPTION_KIND = {
  missing_box: 'Thùng thiếu ở kho phụ',
  damaged_box: 'Thùng hỏng ở kho phụ',
  delivery_failed: 'Giao không thành công',
  cold_discard: 'QC hủy hàng (vượt nhiệt)'
};

export const FAIL_REASON = {
  unreachable: 'Không liên lạc được',
  wrong_address: 'Sai địa chỉ',
  customer_reschedule: 'Khách hẹn lại',
  temp_breach: 'Lỗi chuỗi lạnh / nhiệt độ ngoài 0–4°C',
  technical_issue: 'Sự cố kỹ thuật / phương tiện'
};

export const FLEET_MODE = {
  shift_6h: 'Shipper ca 6h (12–18k/đơn)',
  per_order: 'Shipper riêng theo đơn',
  app_multistop: 'App đa điểm (15–25k/đơn)',
  app_single: 'App tức thì đơn lẻ (35–60k/đơn)',
  van_500kg: 'Van 500 kg (ngoài giờ cấm QĐ 23/2018)',
  reefer_van: 'Xe tải lạnh / 3PL (<= 2,5 tấn)'
};

export const HUB_LABEL = {
  thu_duc_bac: 'Hub Thủ Đức Bắc',
  an_phu_cat_lai: 'Hub An Phú / Cát Lái',
  pilot_q12: 'Hub Quận 12 (Pilot)'
};

export const HANDOVER_MODE = {
  direct_customer: 'Giao trực tiếp cho khách',
  approved_reception_cool: 'Gửi bảo vệ / lễ tân (có nơi mát + khách đồng ý)'
};

export const WAIT_REASON = {
  waiting_truck: 'Chờ xe về kho phụ',
  box_missing: 'Thùng thiếu / hỏng',
  seafood: 'Chưa ghép hải sản',
  exception: 'Đang có ngoại lệ'
};

export const ROUTE_STATUS = { planned: 'Đã lập, chưa xuất kho', dispatched: 'Đang giao', done: 'Đã xong' };
export const STOP_STATUS = { planned: 'Chờ xuất kho', pending: 'Chờ giao', delivered: 'Đã giao', failed: 'Không giao được', moved: 'Đã chuyển', unrouted: 'Chưa lên tuyến' };
export const STOP_PILL = { planned: '', pending: 'ops-pill-warn', delivered: 'ops-pill-ok', failed: 'ops-pill-bad', moved: '' };

// Mã lỗi của máy chủ (nhóm logistics, C16) thành câu tiếng Việt cho người đứng ở kho / ngoài đường. Mã lạ thì dùng lời nhắn của máy chủ.
const LOGISTICS_ERRORS = {
  NETWORK_ERROR: 'Không kết nối được máy chủ. Thử lại sau.',
  UPLOAD_FAILED: 'Không tải được ảnh lên. Chụp lại rồi thử lại.',
  PHOTO_INVALID: 'Ảnh không đúng định dạng. Chụp lại.',
  PHOTO_REQUIRED: 'Cần chụp ảnh trước khi xác nhận.',
  ARRIVAL_CLOSED: 'Chuyến này đã chốt nhận xe.',
  ARRIVAL_INVALID: 'Thông tin nhận xe chưa hợp lệ.',
  TRIP_NOT_DEPARTED: 'Chuyến xe này chưa xuất bến từ xưởng.',
  TRIP_INVALID: 'Thông tin chuyến xe chưa hợp lệ.',
  SEAFOOD_INVALID: 'Số liệu hải sản chưa hợp lệ.',
  SEAFOOD_INCOMPLETE: 'Chưa ghép đủ hải sản cho thùng này.',
  BOX_NOT_AT_HUB: 'Thùng này chưa về tới kho phụ.',
  ROUTE_NOT_FOUND: 'Không tìm thấy tuyến này (có thể đã được lập lại).',
  ROUTE_STATE: 'Tuyến này không còn ở trạng thái cho phép thao tác.',
  NOT_SORTED: 'Còn thùng chưa chia vào tuyến.',
  TEMP_REQUIRED: 'Nhập nhiệt độ ngăn mát (ngưỡng 0–4°C) trước khi xác nhận.',
  ORDER_ON_HOLD: 'Đơn đang bị giữ để QC kiểm tra chất lượng / chuỗi lạnh.',
  SHIPPER_NOT_FOUND: 'Không tìm thấy shipper.',
  SHIPPER_BUSY: 'Shipper đã nhận tuyến khác trong cùng khung giờ.',
  NOT_YOUR_STOP: 'Điểm giao này không thuộc tuyến của bạn.',
  STOP_STATE: 'Điểm giao này đã được xử lý.',
  REASON_INVALID: 'Chọn lý do không giao được.',
  CALL_REQUIRED: 'Cần gọi khách ít nhất 2 lần trước khi báo không liên lạc được.',
  RECEPTION_CONSENT_REQUIRED: 'Gửi bảo vệ/lễ tân bắt buộc có đồng ý của khách, nơi mát/tủ lạnh và tên người nhận thay.',
  LEAVE_AT_DOOR_FORBIDDEN: 'Hàng tươi 0–4°C tuyệt đối không được để trước cửa dưới nắng.',
  EXCEPTION_NOT_FOUND: 'Không tìm thấy ngoại lệ này.',
  RESOLVE_INVALID: 'Cách xử lý chưa hợp lệ cho ngoại lệ này.',
  ALERT_NOT_FOUND: 'Không tìm thấy cảnh báo nhiệt độ này.',
  DECISION_INVALID: 'Quyết định chưa hợp lệ.',
  COST_INVALID: 'Số chi phí chưa hợp lệ.',
  CAPACITY_INVALID: 'Sức chứa chưa hợp lệ.',
  ZONE_NOT_FOUND: 'Không tìm thấy khu giao này.',
  RECOVERY_INVALID: 'Số thùng xốp / túi gel thu về chưa hợp lệ.',
  RECOVERY_EXCEEDS: 'Số thu về nhiều hơn số đã giao.',
  FORBIDDEN: 'Tài khoản này không có quyền thao tác này.',
  EARLY_REASON_REQUIRED: 'Xuất sớm hơn lịch cần ghi lý do và xác nhận.',
  EARLY_CONFIRM_REQUIRED: 'Xuất sớm hơn lịch cần tích xác nhận.',
  SEAL_MISMATCH: 'Niêm phong lúc nhận lệch với lúc xuất. Kiểm tra lại thùng xe.',
  SEAL_REQUIRED: 'Nhập số niêm phong lúc nhận để đối chiếu.',
  FROZEN_TEMP_REQUIRED: 'Có hàng đông: nhập nhiệt độ ngăn đông (ngưỡng ≤ -18°C) trước khi chốt.',
  SHELF_CONFLICT: 'Mã kệ đang trùng với thùng khác. Mỗi thùng một mã kệ riêng theo khung giờ.',
  DRIVER_REQUIRED: 'Nhập tên tài xế và biển số xe.'
};

export function logisticsError(e) {
  // Backend dùng chung mã TEMP_REQUIRED cho cả ngăn mát lẫn ngăn đông
  // (thiếu nhiệt độ ngăn đông khi có hàng đông: details.frozen_bag_lines,
  // lời nhắn nhắc "ngăn đông"). Dịch theo trường thật, không báo nhầm
  // "nhiệt độ 0–4°C" khi trường thiếu là ngăn đông (lỗi 15/12).
  if (e && ['TEMP_REQUIRED', 'FROZEN_TEMP_REQUIRED', 'ARRIVAL_INVALID'].includes(e.code)) {
    const lines = Number(e.details && (e.details.frozen_bag_lines ?? e.details.frozenBagLines));
    const frozenMsg = /ngăn đông/i.test(String(e.message || ''));
    if (e.code === 'FROZEN_TEMP_REQUIRED' || lines > 0 || frozenMsg) {
      const head = lines > 0 ? `Có ${lines} dòng túi đông: nhập` : 'Nhập';
      return `${head} nhiệt độ ngăn đông (ngưỡng ≤ -18°C) trước khi xác nhận.`;
    }
    if (e.code === 'TEMP_REQUIRED') return LOGISTICS_ERRORS.TEMP_REQUIRED;
  }
  if (e && LOGISTICS_ERRORS[e.code] && e.code !== 'CAPACITY_BELOW_USED') return LOGISTICS_ERRORS[e.code];
  // Không hiện mã kỹ thuật thô trong lời nhắn của máy chủ.
  return sanitizeTechText(e && e.message) || 'Không thực hiện được.';
}

/** Mã tuyến của máy chủ là "<lô>:<khung>:<tuyến>"; người dùng chỉ cần phần cuối ("R-Q2-THAODIEN~2"). */
export const routeLabel = (id) => (typeof id === 'string' && id.includes(':') ? id.slice(id.lastIndexOf(':') + 1) : id || '');

/** Điểm giao có cần ảnh bằng chứng không: mặc định CÓ (hướng dẫn mặc định của khách là "để ở lễ tân + shipper chụp ảnh"); chỉ khi máy chủ báo rõ photoRequired=false mới được bỏ. */
export const photoRequired = (stop) => !stop || stop.photoRequired !== false;

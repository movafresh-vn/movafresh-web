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

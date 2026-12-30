// Xuất xe lạnh (rule 7): mỗi chuyến phải có sổ bàn giao chuỗi lạnh gồm NHIỆT ĐỘ + ẢNH + thời điểm; không có thì máy chủ từ chối
// (PHOTO_REQUIRED / HANDOVER_REQUIRED) và đơn không sang IN_TRANSIT. Kiểm ở web chỉ để báo lỗi sớm, đỡ phải chờ mạng.
export function checkDepart({ tempC, frozenTempC, frozenBags = 0, sealNo, photo, loadedCount, missingCount, confirmMissing, driverName, vehiclePlate }) {
  if (tempC === '' || tempC === null || tempC === undefined || !Number.isFinite(Number(tempC))) return 'Nhập nhiệt độ thùng xe ngăn mát (ngưỡng 0–4°C).';
  // Có túi đông đã lên xe thì nhiệt độ ngăn đông bắt buộc, báo đúng trường
  // + ngưỡng trước khi gửi (backend ghi cảnh báo QC nếu vượt ngưỡng).
  if (Number(frozenBags) > 0 && (frozenTempC === '' || frozenTempC === null || frozenTempC === undefined || !Number.isFinite(Number(frozenTempC)))) {
    return `Có ${frozenBags} túi đông đã lên xe: nhập nhiệt độ ngăn đông (ngưỡng ≤ -18°C) trước khi xuất xe.`;
  }
  if (!String(sealNo || '').trim()) return 'Nhập số niêm phong.';
  // Tài xế + biển số: chỉ bắt buộc khi biểu mẫu có hai trường này (LoadView luôn gửi).
  if (driverName !== undefined && !String(driverName || '').trim()) return 'Nhập tên tài xế.';
  if (vehiclePlate !== undefined && !String(vehiclePlate || '').trim()) return 'Nhập biển số xe.';
  if (!photo) return 'Chụp ảnh thùng xe và nhiệt kế trước khi xuất xe.';
  if (!loadedCount) return 'Chưa có thùng nào lên xe.';
  if (missingCount && !confirmMissing) return `Còn ${missingCount} thùng chưa lên xe. Tích xác nhận nếu vẫn xuất xe.`;
  return '';
}

/**
 * Thao tác `depart` gửi vào hàng đợi. `photo` là data URL; hàng đợi tải lên
 * kho rồi đổi thành đường dẫn trước khi gửi. Tài xế/biển số và lý do xuất
 * sớm gửi dạng snake_case (driver_name, vehicle_plate, early_reason,
 * confirm_early) để điểm tập kết đối chiếu lúc nhận xe.
 */
export function departOp({ scope, tempC, frozenTempC = null, sealNo, photo, confirmMissing, expected, driverName = '', vehiclePlate = '', earlyReason = '', confirmEarly = false }) {
  const frozen = frozenTempC === '' || frozenTempC === null || frozenTempC === undefined || !Number.isFinite(Number(frozenTempC)) ? null : Number(frozenTempC);
  return {
    scope,
    tempC: Number(tempC),
    ...(frozen !== null ? { frozenTempC: frozen, frozen_temp_c: frozen } : {}),
    sealNo: String(sealNo).trim(),
    photo,
    confirmMissing: Boolean(confirmMissing),
    expected,
    ...(String(driverName || '').trim() ? { driver_name: String(driverName).trim() } : {}),
    ...(String(vehiclePlate || '').trim() ? { vehicle_plate: String(vehiclePlate).trim().toUpperCase() } : {}),
    ...(confirmEarly ? { confirm_early: true, early_reason: String(earlyReason || '').trim() } : {})
  };
}

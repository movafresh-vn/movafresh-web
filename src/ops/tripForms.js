// Trạng thái biểu mẫu theo từng chuyến (scope/tripId): đổi chuyến không mang
// nhiệt độ / niêm phong / ảnh / ghi chú của chuyến này sang chuyến kia.
// Dùng với reactive() của Vue: const forms = reactive({}); const form = computed(() => tripForm(forms, scope, defaults));

/** Lấy (tạo nếu chưa có) biểu mẫu của một chuyến; mỗi chuyến một đối tượng riêng. */
export function tripForm(forms, key, defaults) {
  const k = key || '__none__';
  if (!forms[k]) forms[k] = { ...defaults };
  return forms[k];
}

/** Đặt lại biểu mẫu của đúng một chuyến về mặc định, không đụng chuyến khác. */
export function resetTripForm(forms, key, defaults) {
  const k = key || '__none__';
  forms[k] = { ...defaults };
  return forms[k];
}

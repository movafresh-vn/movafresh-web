// Hiển thị số điện thoại thống nhất mọi màn: số Việt Nam dạng quốc tế
// luôn có dấu + (84901000001 -> +84901000001), số nội địa 0xxxxxxxxx giữ
// nguyên, số đã che (có *) chỉ bổ sung + khi bắt đầu bằng 84.
export function formatPhoneDisplay(phone) {
  const raw = String(phone ?? '').trim();
  if (!raw) return '';
  const compact = raw.replace(/[\s.()-]/g, '');
  if (compact.startsWith('+')) return compact;
  const digits = compact.replace(/\D/g, '');
  const masked = compact.includes('*');
  if (!masked && digits.length !== compact.length) return raw;
  if (compact.startsWith('84') && (masked || digits.length === 11)) return `+${compact}`;
  return compact;
}

/** href tel: luôn dạng quốc tế khi nhận diện được số Việt Nam. */
export function phoneHref(phone) {
  const display = formatPhoneDisplay(phone);
  return display ? `tel:${display}` : '';
}

// Che số điện thoại khách ở mọi màn hình vận hành: ưu tiên phoneMasked máy chủ gửi,
// backend cũ chỉ gửi phone thô thì tự che tại chỗ, không bao giờ hiện số đầy đủ.

/**
 * Chuẩn hoá SĐT Việt Nam về dạng quốc tế +84xxxxxxxxx.
 * Nhận 09xxxxxxxx / 84xxxxxxxxx / +84xxxxxxxxx (kể cả có dấu * che một phần).
 * Không nhận diện được thì trả chuỗi đã làm sạch nguyên trạng (không bịa mã quốc gia).
 */
export function normalizeVnPhone(phone) {
  const raw = String(phone ?? '').replace(/[\s.()-]/g, '');
  if (!raw) return '';
  const digits = raw.replace(/^\+/, '');
  if (/^84[\d*]{9,10}$/.test(digits)) return `+${digits}`;
  if (/^0[\d*]{9,10}$/.test(digits)) return `+84${digits.slice(1)}`;
  return raw;
}

/** SĐT gửi hãng (pickup) hợp lệ dạng +84 + 9 số, không dấu che. */
export function isE164VnPhone(phone) {
  return /^\+84\d{9}$/.test(String(phone ?? '').trim());
}

/** "0901234567" -> "+84901***567"; số ngắn/lạ thì che gần hết. Rỗng -> ''. */
export function maskPhone(phone) {
  const raw = String(phone ?? '').replace(/[\s.()-]/g, '');
  if (!raw) return '';
  const e164 = normalizeVnPhone(raw);
  if (e164.includes('*')) return e164;
  if (e164.length <= 6) return `${e164.slice(0, 2)}***`;
  return `${e164.slice(0, 6)}***${e164.slice(-3)}`;
}

/** Số hiển thị của người nhận: phoneMasked (mới) trước, phone (cũ) tự che. */
export function recipientPhone(recipient) {
  if (!recipient) return '';
  if (recipient.phoneMasked) return maskPhone(recipient.phoneMasked);
  if (recipient.phone_masked) return maskPhone(recipient.phone_masked);
  return maskPhone(recipient.phone);
}

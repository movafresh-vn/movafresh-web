// Che số điện thoại khách ở mọi màn hình vận hành: ưu tiên phoneMasked máy chủ gửi,
// backend cũ chỉ gửi phone thô thì tự che tại chỗ, không bao giờ hiện số đầy đủ.

/** "0901234567" -> "090***567"; số ngắn/lạ thì che gần hết. Rỗng -> ''. */
export function maskPhone(phone) {
  const raw = String(phone ?? '').replace(/[\s.()-]/g, '');
  if (!raw) return '';
  if (raw.includes('*')) return raw; // đã được máy chủ che
  const digits = raw.replace(/^\+/, '');
  if (digits.length <= 6) return `${digits.slice(0, 2)}***`;
  return `${digits.slice(0, 3)}***${digits.slice(-3)}`;
}

/** Số hiển thị của người nhận: phoneMasked (mới) trước, phone (cũ) tự che. */
export function recipientPhone(recipient) {
  if (!recipient) return '';
  if (recipient.phoneMasked) return String(recipient.phoneMasked);
  if (recipient.phone_masked) return String(recipient.phone_masked);
  return maskPhone(recipient.phone);
}

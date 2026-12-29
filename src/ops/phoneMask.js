// Che số điện thoại khách ở mọi màn hình vận hành: ưu tiên phoneMasked máy chủ gửi,
// backend cũ chỉ gửi phone thô thì tự che tại chỗ, không bao giờ hiện số đầy đủ.

/** "0901234567" -> "090***567"; số ngắn/lạ thì che gần hết. Rỗng -> ''. */
export function maskPhone(phone) {
  const raw = String(phone ?? '').replace(/[\s.()-]/g, '');
  if (!raw) return '';
  const digits = raw.replace(/^\+/, '');
  const e164 = digits.startsWith('84') && digits.length >= 11 ? `+${digits}`
    : digits.startsWith('0') && digits.length === 10 ? `+84${digits.slice(1)}` : raw;
  if (e164.includes('*')) return e164.startsWith('84') ? `+${e164}` : e164;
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

// Sinh chuỗi VietQR theo chuẩn EMVCo Merchant Presented Mode (NAPAS 24/7).
// Dùng nội bộ với `qrMatrix` / `qrPath` trong `./qr.js` để render SVG offline, không phụ thuộc ảnh ngoài hay CSP.

function tlv(id, value) {
  const s = String(value ?? '');
  const len = String(s.length).padStart(2, '0');
  return `${id}${len}${s}`;
}

function asciiFold(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9 .\-_/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) theo chuẩn EMVCo tag 63. */
export function crc16Ccitt(input) {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Tạo chuỗi payload VietQR chuẩn NAPAS 24/7.
 * @param {{ bankBin?: string, accountNo?: string, amount?: number, addInfo?: string }} [opts]
 */
export function buildVietQrPayload({
  bankBin = '970436',
  accountNo = '0071000000000',
  amount = 0,
  addInfo = ''
} = {}) {
  const cleanBin = String(bankBin).replace(/\D/g, '') || '970436';
  const cleanAcc = String(accountNo).replace(/\s+/g, '') || '0071000000000';
  const amt = Math.round(Number(amount) || 0);
  const dynamic = amt > 0;

  const beneficiary = tlv('00', cleanBin) + tlv('01', cleanAcc);
  const consumerInfo = tlv('00', 'A000000727') + tlv('01', beneficiary) + tlv('02', 'QRIBFTTA');
  const note = asciiFold(addInfo).slice(0, 50);

  let body =
    tlv('00', '01') +
    tlv('01', dynamic ? '12' : '11') +
    tlv('38', consumerInfo) +
    tlv('53', '704') +
    (dynamic ? tlv('54', String(amt)) : '') +
    tlv('58', 'VN') +
    (note ? tlv('62', tlv('08', note)) : '') +
    '6304';

  return body + crc16Ccitt(body);
}

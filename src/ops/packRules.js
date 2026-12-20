// Quy tắc đếm túi + quét mã + hạn dùng nhãn của màn Đóng gói (hàm thuần, có test).
// Một nguồn đếm duy nhất: "đã làm" suy từ giá trị lớn nhất của ba nguồn đã biết
// (đếm tay ở màn Hôm nay, túi đã gán lô, túi đã tích vào thùng) nên không còn
// cảnh báo "vượt số túi đã làm" sai khi đếm tay chưa kịp cập nhật.

/** Đếm túi một dòng SKU/xốt: { made, batched, ticked, unbatched, remainingToBatch }. */
export function bagCounts({ progress = 0, batched = 0, ticked = 0, need = 0 } = {}) {
  const made = Math.max(0, progress || 0, batched || 0, ticked || 0);
  return {
    made,
    batched: batched || 0,
    ticked: ticked || 0,
    unbatched: Math.max(0, made - (batched || 0)),
    remainingToBatch: Math.max(0, (need || 0) - (batched || 0))
  };
}

/** Chỉ cảnh báo thật khi tích vượt tổng số túi cần cho chuyến (không so với đếm tay nữa). */
export const tickedOverNeed = ({ ticked = 0, need = 0 } = {}) => need > 0 && ticked > need;

/** Hạn dùng nhãn có trước ngày giao của lô không (so theo ngày, deliveryDay dạng YYYY-MM-DD). */
export function expiryBeforeDelivery(expiresAt, deliveryDay) {
  if (!expiresAt || !deliveryDay) return false;
  const exp = new Date(expiresAt);
  if (Number.isNaN(exp.getTime())) return false;
  // Ngày hạn dùng theo giờ Việt Nam (UTC+7 cố định, không DST).
  const vn = new Date(exp.getTime() + 7 * 3600 * 1000);
  const expDay = vn.toISOString().slice(0, 10);
  return expDay < String(deliveryDay).slice(0, 10);
}

const normCode = (s) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, ' ');

/**
 * Mã quét (máy quét dạng bàn phím gõ + Enter) -> khóa mặt hàng trong thùng.
 * Nhận: mã mẻ (B-...), mã lô nguyên liệu, đường dẫn QR (.../q/MÃ-LÔ), mã SKU/xốt, tên mặt hàng.
 * Không khớp mặt hàng nào của thùng thì trả null (không tự đoán).
 */
export function resolveScanCode(code, { items = [], batches = [] } = {}) {
  let c = normCode(code);
  if (!c) return null;
  const qr = c.match(/\/Q\/([^/?#]+)/);
  if (qr) c = qr[1];
  const keys = new Set(items.map((i) => i.key));
  const batch = batches.find((b) => normCode(b.id) === c || (b.lotCode && normCode(b.lotCode) === c));
  if (batch && keys.has(batch.key)) return batch.key;
  const byKey = items.find((i) => normCode(i.key) === c);
  if (byKey) return byKey.key;
  const byName = items.find((i) => normCode(i.name) === c);
  return byName ? byName.key : null;
}

/**
 * Lô mặc định khi gán lô: lô đạt còn tồn, hạn/nhận gần nhất trước (FEFO theo ngày nhận
 * khi không có hạn dùng riêng của lô), nhân viên vẫn đổi được trong ô chọn.
 * lots: [{ lotCode, leftKg, at, expiresAt? }] đã lọc đạt + đúng SKU.
 */
export function defaultLot(lots = []) {
  const usable = lots.filter((l) => l && l.lotCode && (l.leftKg == null || l.leftKg > 0));
  if (!usable.length) return '';
  const when = (l) => {
    const t = Date.parse(l.expiresAt || l.at || '');
    return Number.isFinite(t) ? t : Number.MAX_SAFE_INTEGER;
  };
  return [...usable].sort((a, b) => when(a) - when(b))[0].lotCode;
}

/**
 * Kế hoạch tạo mẻ hàng loạt cho một chuyến: mọi dòng còn túi chưa gán lô.
 * Dòng bắt buộc lô mà chưa có lô đạt, hoặc nhãn hạn dùng trước ngày giao,
 * thì bỏ qua kèm lý do tiếng Việt thay vì tạo mẻ sai.
 * lines: [{ key, name, type, requiresLot, remainingToBatch }]
 * lotFor(line) -> mã lô mặc định ('' nếu không có); expiryBadFor(line) -> bool.
 */
export function bulkBatchPlan(lines = [], { lotFor = () => '', expiryBadFor = () => false } = {}) {
  const create = [];
  const skipped = [];
  for (const l of lines) {
    const bags = Math.max(0, Math.round(Number(l.remainingToBatch) || 0));
    if (!bags) continue;
    const lotCode = l.type === 'sku' ? lotFor(l) || '' : '';
    if (l.requiresLot && !lotCode) {
      skipped.push({ key: l.key, name: l.name, reason: 'chưa có lô nguyên liệu đạt để gắn' });
      continue;
    }
    if (expiryBadFor(l)) {
      skipped.push({ key: l.key, name: l.name, reason: 'hạn dùng trên nhãn sẽ trước ngày giao' });
      continue;
    }
    create.push({ key: l.key, name: l.name, bags, lotCode: lotCode || null });
  }
  return { create, skipped };
}

/** Câu xác nhận sau khi tạo mẻ hàng loạt / đóng thùng. */
export function bulkBatchSummary({ created = null, create = [], skipped = [] } = {}) {
  created = created || create;
  const bags = created.reduce((sum, c) => sum + (Number(c.bags) || 0), 0);
  const head = created.length
    ? `Đã tạo ${created.length} mẻ (${bags} túi) cho chuyến này.`
    : 'Chưa tạo được mẻ nào cho chuyến này.';
  const tail = skipped.length
    ? ` Bỏ qua ${skipped.length} dòng: ${skipped.map((x) => `${x.name} (${x.reason})`).join('; ')}.`
    : '';
  return `${head}${tail}`;
}

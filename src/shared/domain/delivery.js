import { BUSINESS, getZone } from '../config/business';
import { atDay, addDays, dayKeySequence, dayKey, HOUR } from '../utils/time';

const ZONE_ALIASES = [
  {
    zoneId: 'Z4',
    zoneName: 'Thủ Đức',
    district: 'Thủ Đức',
    patterns: [
      /(?:^|[^a-z0-9])(?:quan|district|q\.?|d\.?)\s*2(?![0-9])/i,
      /(?:^|[^a-z0-9])(?:quan|district|q\.?|d\.?)\s*9(?![0-9])/i,
      /(?:^|[^a-z0-9])thao\s*dien(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])an\s*phu(?!\s*dong)(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])thu\s*thiem(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])cat\s*lai(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])thanh\s*my\s*loi(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])binh\s*trung(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])phuoc\s*long\s*[ab](?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])tang\s*nhon\s*phu(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])hiep\s*phu(?=$|[^a-z0-9])/i,
      /(?:^|[^a-z0-9])long\s*thanh\s*my(?=$|[^a-z0-9])/i
    ]
  }
];

const ENGLISH_DISTRICT_TOKENS = [
  { district: 'Quận 1', pattern: /(?:^|[^a-z0-9])(?:district|dist\.?|d\.?)\s*1(?![0-9])/i },
  { district: 'Quận 3', pattern: /(?:^|[^a-z0-9])(?:district|dist\.?|d\.?)\s*3(?![0-9])/i },
  { district: 'Quận 7', pattern: /(?:^|[^a-z0-9])(?:district|dist\.?|d\.?)\s*7(?![0-9])/i },
  { district: 'Quận 10', pattern: /(?:^|[^a-z0-9])(?:district|dist\.?|d\.?)\s*10(?![0-9])/i },
  { district: 'Quận 12', pattern: /(?:^|[^a-z0-9])(?:district|dist\.?|d\.?)\s*12(?![0-9])/i }
];

export function stripDistrictDiacritics(str) {
  return stripDiacritics(str);
}

/** Tìm vùng giao khớp từ địa chỉ tiếng Việt hoặc tiếng Anh (có hỗ trợ tên không dấu và District/D). */
export function findZoneForText(text, list = []) {
  const rawLower = String(text || '').toLowerCase();
  const direct = list.find((z) => (z.districts || []).some((d) => rawLower.includes(d.toLowerCase())));
  if (direct) return direct;

  const normalized = stripDiacritics(text);
  if (!normalized) return null;

  const accentless = list.find((z) =>
    (z.districts || []).some((d) => {
      const nd = stripDiacritics(d);
      return nd && normalized.includes(nd);
    })
  );
  if (accentless) return accentless;

  for (const en of ENGLISH_DISTRICT_TOKENS) {
    if (en.pattern.test(normalized)) {
      const target = stripDiacritics(en.district);
      const hit = list.find((z) => (z.districts || []).some((d) => stripDiacritics(d) === target));
      if (hit) return hit;
    }
  }

  const alias = resolveZoneAlias(text);
  if (alias) {
    return list.find((z) => z.zone_id === alias.zoneId || z.id === alias.zoneId)
      || list.find((z) => (z.districts || []).some((d) => d.toLowerCase() === alias.district.toLowerCase()))
      || null;
  }
  return null;
}

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

/** Nhận diện các tên quận cũ / phường thuộc vùng giao hợp lệ (vd: Q2, Q9, Thảo Điền, An Phú → Thủ Đức Z4). */
export function resolveZoneAlias(text) {
  const normalized = stripDiacritics(text);
  if (!normalized) return null;
  for (const entry of ZONE_ALIASES) {
    if (entry.patterns.some((re) => re.test(normalized))) {
      return { zoneId: entry.zoneId, zoneName: entry.zoneName, district: entry.district };
    }
  }
  return null;
}

export const ACTIVE_ORDER_STATUSES = ['scheduled', 'paid', 'charge_failed', 'locked', 'in_production', 'shipped', 'delivered'];

export function findSlot(zone, slotId) {
  return zone.slots.find((s) => s.id === slotId) || null;
}

/** Thời điểm bắt đầu khung giao của một ngày. */
export function deliveryStartAt(dayKeyStr, slot) {
  return atDay(dayKeyStr, slot.startHour, slot.startMin);
}

export function chargeAtFor(dayKeyStr, slot, cfg = BUSINESS) {
  return new Date(deliveryStartAt(dayKeyStr, slot).getTime() - cfg.timings.chargeBeforeDeliveryHours * HOUR);
}

export function remindAtFor(dayKeyStr, slot, cfg = BUSINESS) {
  return new Date(deliveryStartAt(dayKeyStr, slot).getTime() - cfg.timings.remindBeforeDeliveryHours * HOUR);
}

/** Giờ chốt sổ của một ngày giao (khóa đổi món, gom BOM, tạo PO). */
export function cutoffAtFor(dayKeyStr, cfg = BUSINESS) {
  const t = cfg.timings;
  return atDay(addDays(dayKeyStr, -t.cutoffDaysBeforeDelivery), t.cutoffHour, t.cutoffMinute);
}

/** Các ngày giao KẾ TIẾP của một khu mà giờ chốt sổ còn ở tương lai. */
export function upcomingDeliveryDays(zoneId, now, count = 4, cfg = BUSINESS) {
  const zone = getZone(zoneId);
  if (!zone) throw new Error(`Khu giao không tồn tại: ${zoneId}`);
  const start = dayKey(now);
  const all = dayKeySequence(zone.deliveryDays, start, count + 8);
  return all.filter((k) => cutoffAtFor(k, cfg).getTime() > now.getTime()).slice(0, count);
}

export const capacityKey = (zoneId, day, slotId) => `${zoneId}|${day}|${slotId}`;

/**
 * Sức chứa (thùng) của một khung giờ. P2C: điều phối có thể ghi đè trong `db.logistics.capacity` theo (khu, ngày, khung)
 * hoặc theo (khu, '*', khung) cho mọi ngày; không có thì lấy số trong cấu hình (`BUSINESS.zones`).
 */
export function slotCapacity(overrides, zoneId, day, slot) {
  const o = overrides || {};
  const exact = o[capacityKey(zoneId, day, slot.id)];
  if (Number.isFinite(exact)) return exact;
  const any = o[capacityKey(zoneId, '*', slot.id)];
  if (Number.isFinite(any)) return any;
  return slot.capacityBoxes;
}

/** Số thùng đã đặt cho một khu / ngày / khung. */
export function slotUsage(orders, zoneId, dayKeyStr, slotId) {
  return orders.filter(
    (o) =>
      o.zoneId === zoneId &&
      o.deliveryDay === dayKeyStr &&
      o.slotId === slotId &&
      ACTIVE_ORDER_STATUSES.includes(o.status)
  ).length;
}

/** Các khung giao còn chỗ của một khu trong vài ngày tới. */
export function availableSlots(orders, zoneId, now, daysCount = 4, cfg = BUSINESS, overrides = null) {
  const zone = getZone(zoneId);
  const out = [];
  for (const day of upcomingDeliveryDays(zoneId, now, daysCount, cfg)) {
    for (const slot of zone.slots) {
      const used = slotUsage(orders, zoneId, day, slot.id);
      const remaining = slotCapacity(overrides, zoneId, day, slot) - used;
      if (remaining > 0) {
        out.push({
          day,
          slotId: slot.id,
          label: slot.label,
          remaining,
          cutoffAt: cutoffAtFor(day, cfg).toISOString(),
          chargeAt: chargeAtFor(day, slot, cfg).toISOString()
        });
      }
    }
  }
  return out;
}

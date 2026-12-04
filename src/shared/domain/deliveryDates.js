import { t } from '../i18n';

/**
 * @file deliveryDates.js
 * Pure domain helpers cho việc chọn ngày giao khả dụng sớm nhất và đồng bộ
 * trạng thái từng khung giờ từ dữ liệu GET /delivery/available-dates & /delivery/options.
 */

export const DATE_REASON_LABELS = {
  holiday: 'Ngày lễ',
  batch_locked: 'Lô đã chốt',
  cutoff_passed: 'Qua giờ chốt',
  lead_time_not_met: 'Chưa đủ giờ đặt trước',
  slot_full: 'Hết chỗ',
  cycle_overlap: 'Trùng chu kỳ đang hoạt động'
};

export function reasonLabel(reason) {
  if (reason && DATE_REASON_LABELS[reason]) {
    return t(`domain.dateReasons.${reason}`);
  }
  return t('domain.dateReasons.fallback');
}

function addDaysIso(isoDate, days) {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(ms)) return isoDate;
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Kiểm tra gói mới bắt đầu từ `startDate` (chu kỳ `durationWeeks` tuần = `[startDate, startDate + durationWeeks*7 - 1]`)
 * có giao cắt với bất kỳ khoảng chu kỳ đang hoạt động nào không.
 */
export function hasCycleOverlap(occupiedIntervals = [], startDate = '', durationWeeks = 4) {
  if (!startDate || !Array.isArray(occupiedIntervals) || !occupiedIntervals.length) return null;
  const endDate = addDaysIso(startDate, Math.max(1, durationWeeks) * 7 - 1);
  for (const iv of occupiedIntervals) {
    if (!iv?.start || !iv?.end) continue;
    if (startDate <= iv.end && iv.start <= endDate) return iv;
  }
  return null;
}

/**
 * Kiểm tra ngày `isoDate` có bị khóa do trùng chu kỳ đang hoạt động hay không.
 * Ưu tiên kiểm tra overlap đa gói theo `occupiedIntervals`; fallback `isoDate < earliestCycleDate`.
 */
export function isDateCycleBlocked(isoDate, earliestCycleDate = null, occupiedIntervals = [], durationWeeks = 4) {
  if (!isoDate) return false;
  if (Array.isArray(occupiedIntervals) && occupiedIntervals.length) {
    return Boolean(hasCycleOverlap(occupiedIntervals, isoDate, durationWeeks));
  }
  return Boolean(earliestCycleDate && isoDate < earliestCycleDate);
}

/**
 * Kiểm tra một khung giờ trong ngày có cho phép đặt giao mới hay không.
 */
export function isSlotSelectable(day, slot, earliestCycleDate = null, occupiedIntervals = [], durationWeeks = 4) {
  if (!day || !slot) return false;
  if (day.is_holiday || day.batch_locked || day.cycle_blocked) return false;
  if (slot.reason === 'cycle_overlap') return false;
  if (isDateCycleBlocked(day.delivery_date, earliestCycleDate, occupiedIntervals, durationWeeks)) return false;
  if (!slot.available) return false;
  return Number(slot.remaining || 0) > 0;
}

/**
 * Tìm ngày + khung giờ khả dụng sớm nhất trong danh sách ngày từ máy chủ.
 * Tự động bỏ qua ngày nghỉ lễ, lô đã chốt, trùng chu kỳ, quá giờ chốt hoặc hết suất.
 */
export function pickEarliestFeasibleDate(dates = [], earliestCycleDate = null, occupiedIntervals = [], durationWeeks = 4) {
  if (!Array.isArray(dates) || !dates.length) return null;
  const sorted = [...dates].sort((a, b) => String(a.delivery_date).localeCompare(String(b.delivery_date)));
  for (const day of sorted) {
    const slots = Array.isArray(day.slots) ? day.slots : [];
    const slot = slots.find((s) => isSlotSelectable(day, s, earliestCycleDate, occupiedIntervals, durationWeeks));
    if (slot) {
      return {
        delivery_date: day.delivery_date,
        day_name: day.day_name || '',
        slot_id: slot.slot_id,
        day,
        slot
      };
    }
  }
  return null;
}

/**
 * Tìm ngày tối thiểu được phép chọn trên #first-date.
 */
export function resolveMinDeliveryDate(dates = [], earliestCycleDate = null, occupiedIntervals = [], durationWeeks = 4) {
  const earliest = pickEarliestFeasibleDate(dates, earliestCycleDate, occupiedIntervals, durationWeeks);
  if (earliest?.delivery_date) return earliest.delivery_date;
  return earliestCycleDate || '';
}

/**
 * Kiểm tra xem ngày `isoDate` (và khung giờ `slotId` nếu có) có bị đóng/quá hạn/trùng chu kỳ hay không.
 * Lưu ý: Ngày tương lai xa nằm ngoài cửa sổ 14 ngày của `dates` được coi là hợp lệ
 * (không ép quay về ngày sớm nhất) miễn là >= minDate và không giao cắt với `occupiedIntervals`.
 */
export function isDateKnownClosed(
  dates = [],
  isoDate,
  slotId = '',
  earliestCycleDate = null,
  occupiedIntervals = [],
  durationWeeks = 4
) {
  if (!isoDate) return true;
  if (isDateCycleBlocked(isoDate, earliestCycleDate, occupiedIntervals, durationWeeks)) return true;
  const minDate = resolveMinDeliveryDate(dates, earliestCycleDate, occupiedIntervals, durationWeeks);
  if (minDate && isoDate < minDate) return true;
  const day = dates.find((d) => d.delivery_date === isoDate);
  if (!day) return false;
  const slots = Array.isArray(day.slots) ? day.slots : [];
  if (slotId) {
    return !slots.some((s) => s.slot_id === slotId && isSlotSelectable(day, s, earliestCycleDate, occupiedIntervals, durationWeeks));
  }
  return !slots.some((s) => isSlotSelectable(day, s, earliestCycleDate, occupiedIntervals, durationWeeks));
}

/**
 * Trả về metadata trình bày sạch cho từng Date Group Card.
 */
export function resolveDateCardState(
  day,
  earliestCycleDate = null,
  earliestFeasibleDate = null,
  occupiedIntervals = [],
  durationWeeks = 4
) {
  const slots = Array.isArray(day?.slots) ? day.slots : [];
  const isCycleBlocked = Boolean(
    day?.cycle_blocked || isDateCycleBlocked(day?.delivery_date, earliestCycleDate, occupiedIntervals, durationWeeks)
  );
  const openSlots = slots.filter((s) => isSlotSelectable(day, s, earliestCycleDate, occupiedIntervals, durationWeeks));
  const hasAvailable = openSlots.length > 0 && !day?.is_holiday && !day?.batch_locked && !isCycleBlocked;

  let statusTag = '';
  let statusKind = 'open';
  if (isCycleBlocked) {
    statusTag = t('domain.dateReasons.cycleBlockedTag');
    statusKind = 'blocked';
  } else if (day?.is_holiday) {
    statusTag = t('domain.dateReasons.holiday');
    statusKind = 'holiday';
  } else if (day?.batch_locked) {
    statusTag = t('domain.dateReasons.batch_locked');
    statusKind = 'closed';
  } else if (!openSlots.length) {
    const reasons = slots.map((s) => s.reason).filter(Boolean);
    if (reasons.includes('cycle_overlap')) {
      statusTag = t('domain.dateReasons.overlapTag');
      statusKind = 'blocked';
    } else if (reasons.includes('slot_full') && !reasons.includes('cutoff_passed')) {
      statusTag = t('domain.dateReasons.slot_full');
      statusKind = 'closed';
    } else if (reasons.includes('lead_time_not_met')) {
      statusTag = t('domain.dateReasons.lead_time_not_met');
      statusKind = 'closed';
    } else {
      statusTag = t('domain.dateReasons.cutoffTag');
      statusKind = 'closed';
    }
  } else if (earliestFeasibleDate && day.delivery_date === earliestFeasibleDate) {
    statusTag = t('domain.dateReasons.earliestTag');
    statusKind = 'earliest';
  }

  return {
    isCycleBlocked,
    hasAvailable,
    isClosed: !hasAvailable,
    isEarliest: statusKind === 'earliest',
    statusTag,
    statusKind
  };
}

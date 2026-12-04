import { computed, ref, watch } from 'vue';
import { api } from '../../../shared/api';
import {
  hasCycleOverlap,
  isDateCycleBlocked,
  isDateKnownClosed,
  isSlotSelectable,
  pickEarliestFeasibleDate,
  resolveDateCardState,
  resolveMinDeliveryDate
} from '../../../shared/domain/deliveryDates';
import { normalizeContact } from '../../../shared/domain/leads';
import { t } from '../../../shared/i18n';
import { fmtDay } from '../../../shared/utils/time';

export function useCheckoutDates({
  store,
  account,
  phoneValue,
  phoneNotVerified,
  syncCustomerFieldsFromAccount,
  save,
  refresh,
  watchAuth = true
}) {
  const c = store.checkout;
  const options = computed(() => store.options);
  const preview = computed(() => store.preview);

  const loadingDates = ref(false);
  const dateSnapNotice = ref('');
  const mountReady = ref(false);
  const lastReconciledUserId = ref('');
  const dateReconcileNotice = ref('');
  let reconcilingAuthPromise = null;

  const baseAvailDates = ref([]);
  const availDates = ref([]);
  const availDatesMeta = ref({ min_lead_hours: 36 });
  const availEarliestCycleDate = ref(null);
  const availOccupiedIntervals = ref([]);

  const selectedDayLabel = computed(() => {
    const opt = options.value && options.value.options[c.optionIndex];
    return opt ? opt.day_labels.join(t('plans.checkout.delivery.andJoin')) : t('plans.checkout.delivery.defaultDayLabel');
  });

  const slots = computed(() => (options.value && options.value.options[c.optionIndex] ? options.value.options[c.optionIndex].slots : []));

  const hasFullDate = computed(() => {
    const full = new Set([...(preview.value ? preview.value.full_dates : []), ...store.fullDates]);
    const dates = preview.value ? preview.value.deliveries.map((x) => x.delivery_date) : [];
    return dates.length ? dates.some((d) => full.has(d)) : full.size > 0;
  });

  const earliestCycleDate = computed(() => options.value?.earliest_delivery_date || availEarliestCycleDate.value || store.errorDetails?.earliest_delivery_date || null);
  const occupiedIntervals = computed(() =>
    availOccupiedIntervals.value.length ? availOccupiedIntervals.value : (options.value?.occupied_intervals || [])
  );
  const selectedFirstDate = computed(() => options.value?.options?.[c.optionIndex]?.first_delivery_date || c.startDate || '');
  const cycleConflictDate = computed(() =>
    options.value?.cycle_blocked ||
    store.errorDetails?.earliest_delivery_date ||
    isDateCycleBlocked(selectedFirstDate.value, earliestCycleDate.value, occupiedIntervals.value)
      ? (options.value?.suggested_start_date || store.errorDetails?.earliest_delivery_date || earliestCycleDate.value)
      : null
  );

  const earliestFeasible = computed(() => {
    const source = baseAvailDates.value.length ? baseAvailDates.value : availDates.value;
    return pickEarliestFeasibleDate(source, earliestCycleDate.value, occupiedIntervals.value);
  });
  const minSelectableDate = computed(() => {
    const source = baseAvailDates.value.length ? baseAvailDates.value : availDates.value;
    return resolveMinDeliveryDate(source, earliestCycleDate.value, occupiedIntervals.value);
  });
  const dateCardStates = computed(() => {
    const map = {};
    const efDate = earliestFeasible.value?.delivery_date || null;
    for (const d of availDates.value) {
      map[d.delivery_date] = resolveDateCardState(d, earliestCycleDate.value, efDate, occupiedIntervals.value);
    }
    return map;
  });

  // Tầng 1: tối đa 6 ngày thực sự còn suất (ẩn ngày đã chốt sổ / quá hạn / đã có gói)
  const selectableAvailDates = computed(() =>
    availDates.value.filter((d) => dateCardStates.value[d.delivery_date]?.hasAvailable).slice(0, 6)
  );
  const activeQuickDate = computed(() => {
    const match = selectableAvailDates.value.find((d) => d.delivery_date === c.startDate);
    return match ? match.delivery_date : (selectableAvailDates.value[0]?.delivery_date || '');
  });
  const activeQuickDay = computed(() =>
    selectableAvailDates.value.find((d) => d.delivery_date === activeQuickDate.value) || null
  );
  const selectedSlotObj = computed(() => slots.value.find((s) => s.slot_id === c.slotId) || null);

  function autoPick() {
    const o = options.value && options.value.options[c.optionIndex];
    if (o && !o.slots.some((s) => s.slot_id === c.slotId)) c.slotId = o.slots[0].slot_id;
  }

  let availDatesSeq = 0;

  async function loadAvailableDates(fromDate = null, fallbackZoneId = null) {
    const zoneId = options.value?.zone_id || fallbackZoneId;
    if (!zoneId) return;
    const seq = ++availDatesSeq;
    loadingDates.value = true;
    try {
      const r = await api.customer.availableDates(zoneId, 21, fromDate || null);
      if (seq !== availDatesSeq) return;
      if (r.status === 'success' && r.data) {
        const list = (r.data.dates || []).slice(0, 10);
        availDates.value = list;
        if (!fromDate) baseAvailDates.value = list;
        availDatesMeta.value = { min_lead_hours: r.data.min_lead_hours ?? 36 };
        availEarliestCycleDate.value = r.data.earliest_delivery_date || null;
        availOccupiedIntervals.value = Array.isArray(r.data.occupied_intervals) ? r.data.occupied_intervals : [];
      }
    } finally {
      if (seq === availDatesSeq) loadingDates.value = false;
    }
  }

  async function syncInitialEarliestDate(hadDraftStartDate) {
    const earliest = earliestFeasible.value;
    if (!earliest) {
      autoPick();
      return;
    }
    const shouldAutoPickEarliest =
      !hadDraftStartDate ||
      isDateKnownClosed(baseAvailDates.value, c.startDate, '', earliestCycleDate.value, occupiedIntervals.value);

    if (shouldAutoPickEarliest) {
      const needReload = c.startDate !== earliest.delivery_date || Boolean(options.value?.cycle_blocked);
      c.startDate = earliest.delivery_date;
      c.slotId = earliest.slot_id;
      if (needReload) {
        c.optionIndex = 0;
        await store.loadOptions();
      }
      if (options.value?.options?.length && earliest.day_name) {
        const idx = options.value.options.findIndex((o) => o.preferred_days.includes(earliest.day_name));
        if (idx >= 0) c.optionIndex = idx;
      }
      const curOptSlots = options.value?.options?.[c.optionIndex]?.slots || [];
      if (curOptSlots.some((s) => s.slot_id === earliest.slot_id)) {
        c.slotId = earliest.slot_id;
      } else {
        autoPick();
      }
      save();
      return;
    }

    // Nếu khách đã chọn ngày tương lai xa ngoài cửa sổ đầu tiên -> đồng bộ danh sách chọn nhanh xoay quanh ngày đó
    if (c.startDate && !baseAvailDates.value.some((d) => d.delivery_date === c.startDate) && c.startDate > earliest.delivery_date) {
      await loadAvailableDates(c.startDate);
    }

    // Khách đã có ngày tương lai hợp lệ trước đó: giữ nguyên ngày, chỉ đảm bảo khung giờ hợp lệ
    const existingDay = availDates.value.find((d) => d.delivery_date === c.startDate);
    if (existingDay) {
      const curSlotObj = (existingDay.slots || []).find((s) => s.slot_id === c.slotId);
      if (!isSlotSelectable(existingDay, curSlotObj, earliestCycleDate.value, occupiedIntervals.value)) {
        const firstOpen = (existingDay.slots || []).find((s) => isSlotSelectable(existingDay, s, earliestCycleDate.value, occupiedIntervals.value));
        if (firstOpen) c.slotId = firstOpen.slot_id;
      }
      if (options.value?.options?.length) {
        const idx = options.value.options.findIndex((o) => o.preferred_days.includes(existingDay.day_name));
        if (idx >= 0) c.optionIndex = idx;
      }
    }
    autoPick();
  }

  async function reconcileDatesAfterAuthChange(force = false) {
    const uid = account.authUser?.id || '';
    if (!uid) return;
    if (!force && uid === lastReconciledUserId.value) return;
    if (reconcilingAuthPromise) return reconcilingAuthPromise;

    reconcilingAuthPromise = (async () => {
      lastReconciledUserId.value = uid;
      const prevStartDate = c.startDate;
      dateSnapNotice.value = '';
      dateReconcileNotice.value = '';
      availEarliestCycleDate.value = null;
      availOccupiedIntervals.value = [];
      baseAvailDates.value = [];
      store.error = '';
      store.errorCode = '';
      store.errorDetails = null;
      loadingDates.value = true;
      try {
        await store.loadOptions();
        await loadAvailableDates(null, options.value?.zone_id || null);

        const effectiveEarliest = earliestCycleDate.value;
        const effectiveOccupied = occupiedIntervals.value;
        const earliest = earliestFeasible.value;
        const wasMoved =
          Boolean(prevStartDate && isDateCycleBlocked(prevStartDate, effectiveEarliest, effectiveOccupied)) ||
          Boolean(prevStartDate && isDateKnownClosed(baseAvailDates.value, prevStartDate, '', effectiveEarliest, effectiveOccupied));

        if (wasMoved && earliest) {
          c.startDate = earliest.delivery_date;
          if (options.value?.options?.length && earliest.day_name) {
            const idx = options.value.options.findIndex((o) => o.preferred_days.includes(earliest.day_name));
            if (idx >= 0) c.optionIndex = idx;
          }
          const curFirstDate = options.value?.options?.[c.optionIndex]?.first_delivery_date;
          if (curFirstDate !== c.startDate || options.value?.cycle_blocked) {
            await store.loadOptions();
            if (options.value?.options?.length && earliest.day_name) {
              const idx = options.value.options.findIndex((o) => o.preferred_days.includes(earliest.day_name));
              if (idx >= 0) c.optionIndex = idx;
            }
          }
          const openOnEarliest = (earliest.day?.slots || []).filter((s) => isSlotSelectable(earliest.day, s, effectiveEarliest, effectiveOccupied));
          const keptSlot = openOnEarliest.find((s) => s.slot_id === c.slotId);
          c.slotId = keptSlot ? keptSlot.slot_id : earliest.slot_id;

          const blockingIv = effectiveOccupied.find((iv) => hasCycleOverlap([iv], prevStartDate, 4));
          const [by, bm] = String(blockingIv?.start || '').split('-');
          const periodText = by && bm ? t('plans.checkout.dates.activeCyclePeriod', { m: bm, y: by }) : t('plans.checkout.dates.activePeriodFallback');
          const ddmmyyyy = c.startDate ? c.startDate.split('-').reverse().join('/') : '';
          dateReconcileNotice.value = t('plans.checkout.dates.reconciledNotice', { period: periodText, date: ddmmyyyy });
          account.toast(t('plans.checkout.dates.reconciledToast', { date: ddmmyyyy }));
        } else {
          await syncInitialEarliestDate(Boolean(c.startDate));
        }

        if (syncCustomerFieldsFromAccount) syncCustomerFieldsFromAccount();
        const rawAuthPhone = account.authUser?.phone || (account.account?.customer?.phone_verified ? account.account?.customer?.phone : '') || '';
        const authNorm = rawAuthPhone ? normalizeContact(rawAuthPhone.startsWith('+') || rawAuthPhone.startsWith('0') ? rawAuthPhone : `+${rawAuthPhone}`) : null;
        if (authNorm && phoneValue.value && authNorm.value === phoneValue.value) {
          c.phoneVerified = true;
          phoneNotVerified.value = false;
        }
        save();
        await refresh();
      } finally {
        loadingDates.value = false;
        reconcilingAuthPromise = null;
      }
    })();

    return reconcilingAuthPromise;
  }

  async function changeStartDate() {
    dateSnapNotice.value = '';
    const prevSlot = c.slotId;
    if (c.startDate && minSelectableDate.value && c.startDate < minSelectableDate.value) {
      c.startDate = minSelectableDate.value;
      dateSnapNotice.value = t('plans.checkout.dates.snappedNotice', { date: fmtDay(minSelectableDate.value) });
    }
    loadingDates.value = true;
    const prevZoneId = options.value?.zone_id || '';
    c.optionIndex = 0;
    c.slotId = '';
    store.options = null;
    store.preview = null;
    store.capacity = null;
    try {
      await Promise.all([
        store.loadOptions(),
        loadAvailableDates(c.startDate || null, prevZoneId)
      ]);
      const matchedDay = availDates.value.find((d) => d.delivery_date === c.startDate);
      if (matchedDay && options.value?.options?.length) {
        const optIdx = options.value.options.findIndex((o) => o.preferred_days.includes(matchedDay.day_name));
        if (optIdx >= 0) c.optionIndex = optIdx;
        const openSlots = (matchedDay.slots || []).filter((s) => isSlotSelectable(matchedDay, s, earliestCycleDate.value, occupiedIntervals.value));
        const kept = openSlots.find((s) => s.slot_id === prevSlot);
        if (kept) c.slotId = kept.slot_id;
        else if (openSlots.length) c.slotId = openSlots[0].slot_id;
      } else if (availDates.value.length && options.value?.options?.length) {
        const nextBest = pickEarliestFeasibleDate(availDates.value, earliestCycleDate.value, occupiedIntervals.value);
        if (nextBest) {
          const optIdx = options.value.options.findIndex((o) => o.preferred_days.includes(nextBest.day_name));
          if (optIdx >= 0) c.optionIndex = optIdx;
          const optSlots = options.value.options[c.optionIndex]?.slots || [];
          c.slotId = optSlots.some((s) => s.slot_id === prevSlot) ? prevSlot : nextBest.slot_id;
        }
      } else if (prevSlot && options.value?.options?.[c.optionIndex]?.slots?.some((s) => s.slot_id === prevSlot)) {
        c.slotId = prevSlot;
      }
      autoPick();
      save();
      await refresh();
    } finally {
      loadingDates.value = false;
    }
  }

  async function jumpToEarliestDate() {
    if (!cycleConflictDate.value) return;
    c.startDate = cycleConflictDate.value;
    await changeStartDate();
  }

  async function pickQuickDate(dayObj) {
    const openSlots = (dayObj?.slots || []).filter((s) => isSlotSelectable(dayObj, s, earliestCycleDate.value, occupiedIntervals.value));
    const chosen = openSlots.find((s) => s.slot_id === c.slotId) || openSlots[0];
    if (chosen) await pickAvailableDate(dayObj, chosen);
  }

  async function pickAvailableDate(dayObj, slotObj) {
    if (!isSlotSelectable(dayObj, slotObj, earliestCycleDate.value, occupiedIntervals.value) || loadingDates.value) return;
    dateSnapNotice.value = '';
    loadingDates.value = true;
    c.startDate = dayObj.delivery_date;
    c.optionIndex = 0;
    c.slotId = slotObj.slot_id;
    store.options = null;
    store.preview = null;
    store.capacity = null;
    try {
      await store.loadOptions();
      if (options.value?.options?.length) {
        const idx = options.value.options.findIndex((o) => o.preferred_days.includes(dayObj.day_name));
        if (idx >= 0) c.optionIndex = idx;
      }
      c.slotId = slotObj.slot_id;
      save();
      await refresh();
    } finally {
      loadingDates.value = false;
    }
  }

  async function pickOption(i) {
    c.optionIndex = i;
    const list = options.value.options[i].slots;
    if (!list.some((s) => s.slot_id === c.slotId)) c.slotId = list.length ? list[0].slot_id : '';
    await refresh();
  }

  async function pickSlot(id) {
    c.slotId = id;
    await refresh();
  }

  if (watchAuth) {
    watch(
      () => account.authUser?.id || '',
      (uid) => {
        if (!mountReady.value || !uid) return;
        if (uid !== lastReconciledUserId.value) {
          void reconcileDatesAfterAuthChange(false);
        }
      }
    );
  }

  const deliveryProps = computed(() => ({
    loadingDates: loadingDates.value,
    minSelectableDate: minSelectableDate.value,
    dateReconcileNotice: dateReconcileNotice.value,
    earliestFeasible: earliestFeasible.value,
    dateSnapNotice: dateSnapNotice.value,
    availDatesMeta: availDatesMeta.value,
    selectableAvailDates: selectableAvailDates.value,
    activeQuickDate: activeQuickDate.value,
    activeQuickDay: activeQuickDay.value,
    earliestCycleDate: earliestCycleDate.value,
    occupiedIntervals: occupiedIntervals.value,
    selectedDayLabel: selectedDayLabel.value,
    selectedSlotObj: selectedSlotObj.value,
    slots: slots.value,
    hasFullDate: hasFullDate.value
  }));

  return {
    loadingDates,
    dateSnapNotice,
    mountReady,
    lastReconciledUserId,
    dateReconcileNotice,
    baseAvailDates,
    availDates,
    availDatesMeta,
    availEarliestCycleDate,
    availOccupiedIntervals,
    selectedDayLabel,
    slots,
    hasFullDate,
    earliestCycleDate,
    occupiedIntervals,
    selectedFirstDate,
    cycleConflictDate,
    earliestFeasible,
    minSelectableDate,
    dateCardStates,
    selectableAvailDates,
    activeQuickDate,
    activeQuickDay,
    selectedSlotObj,
    deliveryProps,
    autoPick,
    loadAvailableDates,
    syncInitialEarliestDate,
    reconcileDatesAfterAuthChange,
    changeStartDate,
    jumpToEarliestDate,
    pickQuickDate,
    pickAvailableDate,
    pickOption,
    pickSlot
  };
}

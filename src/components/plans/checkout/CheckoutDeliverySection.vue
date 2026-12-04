<template>
  <!-- 1. Giao hàng -->
  <section class="pl-card sec">
    <h2 class="pl-h2">{{ t('plans.checkout.delivery.title') }}</h2>
    <div class="pl-chips freq-chips">
      <span class="pl-chip freq-chip on">
        <span class="freq-title">{{ t('plans.checkout.delivery.freqOnce') }}</span>
        <span class="pl-pill recommend-pill">{{ t('plans.checkout.delivery.freqPill') }}</span>
      </span>
    </div>

    <label class="pl-label" for="first-date">{{ t('plans.checkout.delivery.firstDateLabel') }}</label>
    <div class="date-field-wrap" :class="{ 'is-date-active': isDateMode }">
      <input
        id="first-date"
        ref="firstDateRef"
        v-model="c.startDate"
        class="pl-input date-input"
        :type="isDateMode ? 'date' : 'text'"
        :readonly="!isDateMode"
        :placeholder="t('plans.checkout.delivery.firstDatePlaceholder')"
        :min="minSelectableDate || undefined"
        :disabled="loadingDates"
        @focus="activateDatePicker"
        @click="activateDatePicker"
        @blur="onDateBlur"
        @change="emit('change-start-date')"
      />
      <span v-if="!isDateMode" class="date-ico-right" aria-hidden="true">
        <Calendar :size="18" :stroke-width="2" />
      </span>
    </div>
    <div v-if="dateReconcileNotice" class="pl-panel good date-reconcile-banner" data-testid="date-reconcile-notice" role="status">
      <CalendarCheck :size="17" aria-hidden="true" class="earliest-ico" />
      <span>{{ dateReconcileNotice }}</span>
    </div>
    <div v-else-if="earliestFeasible" class="earliest-banner" data-testid="earliest-available" role="status">
      <CalendarCheck :size="16" aria-hidden="true" class="earliest-ico" />
      <span><b>{{ t('plans.checkout.delivery.earliestLabel') }}</b> {{ fmtDay(earliestFeasible.delivery_date) }} · {{ earliestFeasible.slot.label }}</span>
    </div>
    <p v-if="dateSnapNotice" class="pl-note need" role="status">{{ dateSnapNotice }}</p>
    <p class="pl-note">{{ t('plans.checkout.delivery.autoSkipNote') }}<template v-if="availDatesMeta.min_lead_hours"> {{ t('plans.checkout.delivery.leadHoursNote', { hours: availDatesMeta.min_lead_hours }) }}</template>.</p>

    <!-- 2-tầng chọn nhanh ngày & khung giờ giao khả dụng (tinh gọn) -->
    <div v-if="selectableAvailDates.length" class="avail-board" data-testid="available-dates">
      <div class="avail-tier-head">
        <p class="pl-label avail-board-title">{{ t('plans.checkout.delivery.quickPickTitle') }}</p>
        <span class="avail-hint-tag">{{ t('plans.checkout.delivery.onlyAvailableHint') }}</span>
      </div>
      <!-- Tầng 1: Thanh chọn ngày ngang gọn -->
      <div class="date-pills-grid" role="radiogroup" :aria-label="t('plans.checkout.delivery.quickPickAria')">
        <button
          v-for="d in selectableAvailDates"
          :key="d.delivery_date"
          type="button"
          role="radio"
          class="date-pill-btn"
          :aria-checked="activeQuickDate === d.delivery_date"
          :class="{
            on: activeQuickDate === d.delivery_date,
            'is-earliest': earliestFeasible?.delivery_date === d.delivery_date
          }"
          :disabled="loadingDates"
          @click="emit('pick-quick-date', d)"
        >
          <span class="dp-top">
            <span class="dp-dow">{{ shortDowOf(d.delivery_date) }}</span>
            <span v-if="earliestFeasible?.delivery_date === d.delivery_date" class="dp-earliest-badge">
              <span class="dp-dot" aria-hidden="true"></span>{{ t('plans.checkout.delivery.earliestBadge') }}
            </span>
          </span>
          <b class="dp-date num avail-day-label">{{ fmtDateOnly(d.delivery_date) }}</b>
        </button>
      </div>

      <!-- Tầng 2: Hàng 3 khung giờ của ngày đang chọn -->
      <div v-if="activeQuickDay" class="slots-tier">
        <p class="pl-label slots-tier-label">{{ t('plans.checkout.delivery.slotsForDate') }} <b class="num">{{ fmtDay(activeQuickDay.delivery_date) }}</b></p>
        <div class="avail-slots" role="radiogroup" :aria-label="t('plans.checkout.delivery.slotsAria')">
          <button
            v-for="s in activeQuickDay.slots"
            :key="activeQuickDay.delivery_date + ':' + s.slot_id"
            type="button"
            role="radio"
            class="avail-slot-btn"
            :class="{
              on: c.startDate === activeQuickDay.delivery_date && c.slotId === s.slot_id && isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals),
              'is-green-hour': s.slot_id === 'early_morning_06_08',
              'is-disabled': !isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)
            }"
            :disabled="!isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals) || loadingDates"
            :aria-checked="c.startDate === activeQuickDay.delivery_date && c.slotId === s.slot_id && isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)"
            @click="emit('pick-available-date', activeQuickDay, s)"
          >
            <span class="slot-left slot-title-line">
              <span v-if="c.startDate === activeQuickDay.delivery_date && c.slotId === s.slot_id && isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)" class="slot-active-check" aria-hidden="true">
                <Check :size="13" :stroke-width="2.6" />
              </span>
              <span class="slot-time-label">{{ s.label }}</span>
            </span>
            <span class="slot-row-bottom">
              <span v-if="s.slot_id === 'early_morning_06_08'" class="slot-green-tag">{{ t('plans.checkout.delivery.greenHourTag') }}</span>
              <span
                class="slot-right-pill num"
                :class="isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals) ? 'is-open' : 'is-off'"
              >
                <template v-if="isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)">{{ t('plans.checkout.delivery.remainingSlots', { count: s.remaining }) }}</template>
                <template v-else>{{ reasonLabel(s.reason) }}</template>
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>

    <template v-if="options && options.options.length">
      <div v-if="selectableAvailDates.length" class="schedule-sync-bar" data-testid="schedule-sync-summary">
        <CalendarCheck :size="15" aria-hidden="true" class="sync-ico" />
        <span>
          {{ t('plans.checkout.delivery.syncSummaryPre') }} <b>{{ t('plans.checkout.delivery.syncWeekly', { day: selectedDayLabel }) }}</b>
          <template v-if="selectedSlotObj"> · {{ selectedSlotObj.label }}</template>
          · {{ t('plans.checkout.delivery.syncNotifyHours', { hours: options.lead_time_notice_hours }) }}
        </span>
      </div>

      <template v-else>
        <p class="pl-label">{{ t('plans.checkout.delivery.fixedDaysLabel') }}</p>
        <div class="pl-chips col" role="radiogroup" :aria-label="t('plans.checkout.delivery.deliveryDaysAria')">
          <button
            v-for="(o, i) in options.options"
            :key="o.preferred_days.join()"
            type="button"
            role="radio"
            :aria-checked="c.optionIndex === i"
            class="pl-chip big"
            :class="{ on: c.optionIndex === i }"
            @click="emit('pick-option', i)"
          >
            <b>{{ o.day_labels.join(t('plans.checkout.delivery.andJoin')) }}</b>
            <small>{{ t('plans.checkout.delivery.firstDeliveryDate', { label: o.first_delivery_label }) }}</small>
          </button>
        </div>

        <p class="pl-label">{{ t('plans.checkout.delivery.slotsAvailLabel') }}</p>
        <div class="pl-chips col" role="radiogroup" :aria-label="t('plans.checkout.delivery.slotsAria')">
          <button
            v-for="s in slots"
            :key="s.slot_id"
            type="button"
            role="radio"
            :aria-checked="c.slotId === s.slot_id"
            class="pl-chip slot-chip"
            :class="{ on: c.slotId === s.slot_id, 'green-slot': s.slot_id === 'early_morning_06_08' }"
            @click="emit('pick-slot', s.slot_id)"
          >
            <span class="slot-text">{{ s.label }}</span>
            <span v-if="s.slot_id === 'early_morning_06_08'" class="slot-badge">{{ t('plans.checkout.delivery.greenSlotPromo') }}</span>
          </button>
        </div>
        <p class="pl-note">{{ t('plans.checkout.delivery.exactNoticeNote', { hours: options.lead_time_notice_hours }) }}</p>
      </template>

      <p v-if="hasFullDate" class="pl-error" role="alert" data-testid="capacity-full">
        {{ t('plans.checkout.delivery.capacityFull') }}
      </p>

      <!-- Hướng dẫn giao hàng lạnh: BẮT BUỘC chọn, mặc định để ở lễ tân + shipper chụp ảnh -->
      <fieldset class="delivery-instruct-wrap" data-testid="instruction">
        <legend class="pl-label">{{ t('plans.checkout.delivery.instructionLegend') }} <span class="req">{{ t('plans.checkout.delivery.requiredTag') }}</span></legend>
        <label v-for="m in instructionModes" :key="m.mode" class="instr" :class="{ on: c.instruction.mode === m.mode }">
          <input type="radio" name="coInstruction" :value="m.mode" :checked="c.instruction.mode === m.mode" @change="setInstruction(m)" />
          <span>{{ m.label }}</span>
        </label>
        <p v-if="c.instruction.photo_required" class="pl-note">{{ t('plans.checkout.delivery.photoProofNote') }}</p>
        <input
          v-model="c.instruction.note"
          type="text"
          class="pl-input"
          maxlength="200"
          :placeholder="t('plans.checkout.delivery.notePlaceholder')"
          @input="emit('save')"
        />
      </fieldset>

      <!-- Dòng nhắc lịch giao cố định -->
      <p class="fixed-delivery-reminder">
        <CalendarCheck :size="17" aria-hidden="true" class="inline-icon-top" />
        <span><b>{{ t('plans.checkout.delivery.fixedReminderPre') }}</b> {{ t('plans.checkout.delivery.fixedReminderBody', { day: selectedDayLabel }) }} <b>{{ t('plans.checkout.delivery.fixedReminderCutoff') }}</b>.</span>
      </p>
    </template>
    <div v-else-if="options" class="pl-panel warn" role="alert">
      <b>{{ t('plans.checkout.delivery.zoneFullTitle') }}</b>
      <p>{{ t('plans.checkout.delivery.zoneFullDesc') }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue';
import { Calendar, CalendarCheck, Check } from 'lucide-vue-next';
import { localizedInstructionModes } from '../../../shared/api/adapters/checkout';
import { isSlotSelectable, reasonLabel } from '../../../shared/domain/deliveryDates';
import { useI18n } from '../../../shared/i18n';
import { fmtDay } from '../../../shared/utils/time';
import { formatDdMmYyyy } from './checkoutLogic';

const { t, formatShortWeekday } = useI18n();
const instructionModes = computed(() => localizedInstructionModes());

const props = defineProps({
  checkout: { type: Object, required: true },
  options: { type: Object, default: null },
  loadingDates: { type: Boolean, default: false },
  minSelectableDate: { type: String, default: null },
  dateReconcileNotice: { type: String, default: '' },
  earliestFeasible: { type: Object, default: null },
  dateSnapNotice: { type: String, default: '' },
  availDatesMeta: { type: Object, default: () => ({ min_lead_hours: 36 }) },
  selectableAvailDates: { type: Array, default: () => [] },
  activeQuickDate: { type: String, default: '' },
  activeQuickDay: { type: Object, default: null },
  earliestCycleDate: { type: String, default: null },
  occupiedIntervals: { type: Array, default: () => [] },
  selectedDayLabel: { type: String, default: '' },
  selectedSlotObj: { type: Object, default: null },
  slots: { type: Array, default: () => [] },
  hasFullDate: { type: Boolean, default: false }
});

const emit = defineEmits([
  'save',
  'change-start-date',
  'pick-quick-date',
  'pick-available-date',
  'pick-option',
  'pick-slot'
]);

const c = props.checkout;
const firstDateRef = ref(null);
const datePickerActive = ref(false);
const isDateMode = computed(() => Boolean(datePickerActive.value || c.startDate));

async function activateDatePicker() {
  if (props.loadingDates) return;
  datePickerActive.value = true;
  await nextTick();
  const el = firstDateRef.value;
  if (!el) return;
  try {
    el.showPicker?.();
  } catch {
    // Bỏ qua nếu trình duyệt không hỗ trợ showPicker()
  }
}

function onDateBlur() {
  if (!c.startDate) {
    datePickerActive.value = false;
  }
}

function setInstruction(m) {
  c.instruction.mode = m.mode;
  c.instruction.photo_required = m.photo_required;
  emit('save');
}

const selectedDayLabel = computed(() => props.selectedDayLabel || t('plans.checkout.delivery.defaultDayLabel'));

const shortDowOf = (iso) => formatShortWeekday(iso);
const fmtDateOnly = (iso) => formatDdMmYyyy(iso);
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }
.date-field-wrap { position: relative; display: flex; align-items: center; min-width: 0; }
.date-ico-right { position: absolute; right: 14px; color: var(--green-d); display: grid; place-items: center; pointer-events: none; z-index: 2; }
.date-input { color-scheme: light; min-height: 48px; padding-right: 42px; cursor: pointer; }
.date-input::placeholder { font-size: 14.5px; }
.date-field-wrap.is-date-active .date-input { padding-right: 14px; }

.earliest-banner,
.date-reconcile-banner {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--r-ctl);
  background: var(--green-tint);
  border: 1px solid var(--green-line);
  color: var(--green-dd);
  font-size: 13.5px;
  line-height: 1.4;
}
.earliest-ico { flex-shrink: 0; color: var(--green-d); display: block; }

.avail-board { display: grid; gap: 12px; margin-top: 2px; min-width: 0; max-width: 100%; }
.avail-tier-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.avail-board-title { margin: 0; }
.avail-hint-tag {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 2px 8px;
  border-radius: var(--r-pill);
  white-space: nowrap;
}
.date-pills-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}
.date-pill-btn {
  display: grid;
  gap: 3px;
  text-align: left;
  min-width: 0;
  min-height: 52px;
  padding: 8px 11px;
  border-radius: var(--r-ctl);
  border: 1.5px solid var(--line);
  background: var(--surface-tint);
  color: var(--ink-dark);
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease, transform .15s ease;
}
.date-pill-btn:hover:not(:disabled) {
  border-color: var(--green);
  transform: translateY(-1px);
}
.date-pill-btn.is-earliest {
  border-color: var(--green-line);
  background: var(--cream-card);
}
.date-pill-btn.on {
  border: 2px solid var(--green-d);
  background: var(--green-tint);
}
.date-pill-btn:focus-visible {
  outline: 2px solid var(--green-d);
  outline-offset: 2px;
}
.dp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.dp-dow {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  white-space: nowrap;
}
.date-pill-btn.on .dp-dow { color: var(--green-dd); }
.dp-earliest-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10.5px;
  font-weight: 800;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 1px 6px;
  border-radius: var(--r-pill);
  white-space: nowrap;
}
.dp-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--green-d);
}
.dp-date {
  font-size: 14px;
  font-weight: 800;
  color: var(--ink-dark);
  white-space: nowrap;
}

.slots-tier {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.slots-tier-label { margin: 0; font-size: 13.5px; }
.avail-slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}
.avail-slot-btn {
  display: grid;
  gap: 6px;
  align-content: space-between;
  min-width: 0;
  max-width: 100%;
  min-height: 62px;
  padding: 9px 11px;
  border-radius: var(--r-ctl);
  border: 1.5px solid var(--line);
  background: var(--white);
  color: var(--ink-dark);
  text-align: left;
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease, transform .15s ease;
}
.avail-slot-btn:hover:not(:disabled) {
  border-color: var(--green);
  transform: translateY(-1px);
}
.avail-slot-btn.on {
  border: 2px solid var(--green-d);
  background: var(--green-tint);
}
.avail-slot-btn.is-disabled {
  background: var(--surface);
  color: var(--muted);
  cursor: not-allowed;
}
.avail-slot-btn:focus-visible {
  outline: 2px solid var(--green-d);
  outline-offset: 2px;
}
.slot-title-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.slot-active-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--green-d);
  color: var(--text-on-primary);
  flex-shrink: 0;
}
.slot-time-label { font-size: 13px; font-weight: 800; line-height: 1.3; }
.slot-row-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.slot-green-tag {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: var(--r-pill);
  background: var(--green-soft);
  color: var(--green-d);
  white-space: nowrap;
}
.slot-right-pill {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: var(--r-pill);
  white-space: nowrap;
}
.slot-right-pill.is-open {
  background: var(--green-soft);
  color: var(--green-dd);
}
.slot-right-pill.is-off {
  background: var(--line-2);
  color: var(--muted);
}

.schedule-sync-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--r-ctl);
  background: var(--surface);
  border: 1px solid var(--line);
  font-size: 13.5px;
  color: var(--ink-2);
  line-height: 1.4;
}
.sync-ico { flex-shrink: 0; color: var(--green-d); display: block; }

.freq-chips { display: flex; gap: 10px; flex-wrap: wrap; }
.freq-chip { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 10px 14px; text-align: left; max-width: 100%; }
.freq-title { font-weight: 700; font-size: 16px; }
.recommend-pill { font-size: 12px; font-weight: 700; background: var(--green-d); color: var(--text-on-primary); padding: 3px 10px; border-radius: 99px; }

.slot-chip { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; text-align: left; width: 100%; min-height: 48px; }
.slot-badge { font-size: 12px; font-weight: 700; background: var(--green-soft); color: var(--green-d); padding: 3px 8px; border-radius: 6px; }

.req { font-weight: 600; color: var(--orange-ink); font-size: 14px; }
.instr { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 8px 12px; border: 1.5px solid var(--line); border-radius: 12px; margin-bottom: 8px; font-size: 16px; cursor: pointer; }
.instr.on { border-color: var(--green); background: var(--green-soft); }
fieldset.delivery-instruct-wrap { border: 0; padding: 0; margin: 0; display: grid; gap: 4px; min-width: 0; min-inline-size: 0; width: 100%; max-width: 100%; }
.pl-panel.good { background: var(--green-soft); }
.need { color: var(--orange-ink); }
.delivery-instruct-wrap {
  margin-top: 10px;
  display: grid;
  gap: 6px;
}
.fixed-delivery-reminder {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 10px 14px;
  border-radius: 10px;
  margin: 10px 0 0;
  line-height: 1.45;
}
.inline-icon-top { flex-shrink: 0; display: block; color: var(--green-d); }

@media (max-width: 768px) {
  .date-pills-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .avail-slots { grid-template-columns: minmax(0, 1fr); }
  .avail-slot-btn { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; min-height: 48px; padding: 9px 11px; gap: 6px 8px; }
  .slot-time-label { white-space: normal; }
}
</style>

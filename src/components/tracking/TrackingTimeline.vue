<template>
  <ol class="tracking-timeline" aria-label="Tiến trình đơn hàng">
    <li v-for="step in steps" :key="step.key" class="tl-step" :data-state="step.state">
      <span class="tl-dot" aria-hidden="true">
        <span v-if="step.state === 'done'">✓</span>
        <span v-else-if="step.state === 'current'">●</span>
      </span>
      <div class="tl-body">
        <p class="tl-label">
          <b>{{ stepLabel(step) }}</b>
          <span class="tl-state">{{ t(`account.tracking.stepState.${step.state}`) }}</span>
        </p>
        <p v-if="step.at" class="tl-time num">{{ fmtTime(step.at) }}</p>
        <p v-if="step.note" class="tl-note">{{ step.note }}</p>
      </div>
    </li>
    <li v-for="(event, i) in substeps" :key="`${event.type || 'event'}-${event.at || i}`" class="tl-step substep" data-testid="tracking-substep">
      <span class="tl-dot small" aria-hidden="true">·</span>
      <div class="tl-body">
        <p class="tl-label"><b>{{ eventLabel(event) }}</b></p>
        <p v-if="event.at" class="tl-time num">{{ fmtTime(event.at) }}</p>
        <p v-if="event.location_name" class="tl-note">{{ event.location_name }}</p>
      </div>
    </li>
    <li v-if="failed" class="tl-step failed" data-state="failed">
      <span class="tl-dot" aria-hidden="true">!</span>
      <div class="tl-body">
        <p class="tl-label">
          <b>{{ t('account.tracking.failedTitle') }}</b>
        </p>
        <p class="tl-note">{{ t('account.tracking.failedNote') }}</p>
      </div>
    </li>
  </ol>
</template>

<script setup>
import { useI18n } from '../../shared/i18n';
import { fmtDeadline } from '../../shared/utils/time';

const { t } = useI18n();

const props = defineProps({
  steps: { type: Array, required: true },
  // Mốc chi tiết hybrid (đóng hộp/QC, rời nhà máy, tới điểm gom, bàn giao
  // carrier, thất bại/giao lại/hoàn) từ substeps/shipment_events của API.
  substeps: { type: Array, default: () => [] },
  failed: { type: Boolean, default: false }
});

const stepLabel = (step) => step.label || t(`account.tracking.steps.${step.key}`) || step.key;
// Nhãn sự kiện: ưu tiên i18n theo type, thiếu thì dùng label API trả.
const eventLabel = (event) => (event.type && t(`account.tracking.events.${event.type}`)) || event.label || event.type || '';
const fmtTime = (at) => {
  try {
    return fmtDeadline(new Date(at));
  } catch {
    return String(at);
  }
};
</script>

<style scoped>
.tracking-timeline { list-style: none; margin: 0; padding: 0; display: grid; }
.tl-step { display: flex; gap: 12px; padding: 10px 0; position: relative; }
.tl-step:not(:last-child)::before {
  content: ''; position: absolute; left: 15px; top: 44px; bottom: -6px; width: 2px;
  background: var(--line);
}
.tl-step[data-state="done"]:not(:last-child)::before { background: var(--green); }
.tl-dot {
  flex-shrink: 0; width: 32px; height: 32px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  border: 2px solid var(--line); background: var(--white); color: var(--muted);
  font-size: 15px; font-weight: 700; z-index: 1;
}
.tl-step[data-state="done"] .tl-dot { background: var(--green-d); border-color: var(--green-d); color: var(--white); }
.tl-step[data-state="current"] .tl-dot { border-color: var(--orange); color: var(--orange-ink); background: var(--orange-soft); }
.tl-step.failed .tl-dot { background: var(--red); border-color: var(--red); color: var(--white); }
.tl-dot.small { width: 32px; height: 32px; font-size: 20px; }
.tl-body { display: grid; gap: 2px; min-width: 0; }
.tl-label { margin: 0; display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; font-size: 16px; }
.tl-state { font-size: 14px; font-weight: 400; color: var(--muted); }
.tl-step[data-state="current"] .tl-state { color: var(--orange-ink); font-weight: 700; }
.tl-time { margin: 0; font-size: 14px; color: var(--muted); }
.tl-note { margin: 0; font-size: 15px; color: var(--ink); }
</style>

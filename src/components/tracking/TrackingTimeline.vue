<template>
  <ol class="tracking-timeline" aria-label="Tiến trình đơn hàng">
    <template v-for="row in rows" :key="row.id">
      <li v-if="row.kind === 'milestone'" class="tl-step" :data-state="row.state" data-testid="tracking-milestone">
        <span class="tl-dot" aria-hidden="true">
          <span v-if="row.state === 'done'">✓</span>
          <span v-else-if="row.state === 'current'">●</span>
        </span>
        <div class="tl-body">
          <p class="tl-label">
            <b>{{ row.milestone.label_vi }}</b>
            <span class="tl-state">{{ row.stateLabel }}</span>
          </p>
          <p v-if="row.milestone.at_business" class="tl-time num">
            <template v-if="row.milestone.temporal_state === 'scheduled'">Dự kiến {{ fmtTime(row.milestone.at_business) }} (giờ VN)</template>
            <template v-else>{{ fmtTime(row.milestone.at_business) }} (giờ VN)</template>
          </p>
          <p v-if="showRealAt(row.milestone)" class="tl-time num">Ghi lúc {{ fmtTime(row.milestone.at_real) }} (giờ thật)</p>
          <p v-if="row.milestone.payment_explanation_vi" class="tl-note">{{ row.milestone.payment_explanation_vi }}</p>
          <ul v-if="row.milestone.components?.length" class="tl-components">
            <li v-for="(c, i) in row.milestone.components" :key="i">
              <span>{{ c.label_vi }}</span>
              <b v-if="c.amount_vnd != null" class="num">{{ fmt(c.amount_vnd) }}</b>
              <small v-if="c.note_vi">{{ c.note_vi }}</small>
            </li>
          </ul>
          <p v-if="row.milestone.location_name || row.milestone.location_address" class="tl-note">
            {{ [row.milestone.location_name, row.milestone.location_address].filter(Boolean).join(' · ') }}
          </p>
          <p v-if="row.milestone.note" class="tl-note">{{ row.milestone.note }}</p>
        </div>
      </li>
      <li v-else-if="row.kind === 'step'" class="tl-step" :data-state="row.step.state">
        <span class="tl-dot" aria-hidden="true">
          <span v-if="row.step.state === 'done'">✓</span>
          <span v-else-if="row.step.state === 'current'">●</span>
        </span>
        <div class="tl-body">
          <p class="tl-label">
            <b>{{ stepLabel(row.step) }}</b>
            <span class="tl-state">{{ row.step.temporal_state === 'scheduled' ? 'Dự kiến' : t(`account.tracking.stepState.${row.step.state}`) }}</span>
          </p>
          <p v-if="row.step.at" class="tl-time num">{{ fmtTime(row.step.at) }} (giờ VN)</p>
          <p v-else-if="row.step.expected_at" class="tl-time num">Dự kiến {{ fmtTime(row.step.expected_at) }} (giờ VN)</p>
          <p v-if="row.step.window_label" class="tl-note">Khung giờ: {{ row.step.window_label }}</p>
          <p v-if="row.step.location_name || row.step.location_address" class="tl-note">
            {{ [row.step.location_name, row.step.location_address].filter(Boolean).join(' · ') }}
          </p>
          <p v-if="row.step.note" class="tl-note">{{ row.step.note }}</p>
        </div>
      </li>
      <li v-else class="tl-step substep" data-testid="tracking-substep">
        <span class="tl-dot small" aria-hidden="true">·</span>
        <div class="tl-body">
          <p class="tl-label"><b>{{ eventLabel(row.event) }}</b><span v-if="row.event.temporal_state === 'scheduled'" class="tl-state">Dự kiến</span><span v-else-if="row.event.status_label_vi" class="tl-state">{{ row.event.status_label_vi }}</span></p>
          <p v-if="row.event.at" class="tl-time num"><template v-if="row.event.temporal_state === 'scheduled'">Dự kiến </template>{{ fmtTime(row.event.at) }} (giờ VN)</p>
          <p v-else-if="row.event.expected_at" class="tl-time num">Dự kiến {{ fmtTime(row.event.expected_at) }} (giờ VN)</p>
          <p v-if="row.event.payment_explanation_vi" class="tl-note">{{ row.event.payment_explanation_vi }}</p>
          <p v-if="row.event.window_label" class="tl-note">Khung giờ: {{ row.event.window_label }}</p>
          <p v-if="row.event.location_name || row.event.location_address" class="tl-note">
            {{ [row.event.location_name, row.event.location_address].filter(Boolean).join(' · ') }}
          </p>
          <p v-if="row.event.note" class="tl-note">{{ row.event.note }}</p>
        </div>
      </li>
    </template>
    <li v-if="failed" class="tl-step failed" data-state="failed">
      <span class="tl-dot" aria-hidden="true">!</span>
      <div class="tl-body">
        <p class="tl-label"><b>{{ t('account.tracking.failedTitle') }}</b></p>
        <p class="tl-note">{{ t('account.tracking.failedNote') }}</p>
      </div>
    </li>
  </ol>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from '../../shared/i18n';
import { fmtDeadline } from '../../shared/utils/time';
import { fmt } from '../../shared/utils/formatters';
import { isDevClock, milestoneSemanticKey, normalizeMilestones } from '../../shared/domain/chargeLabels';

const { t } = useI18n();

const props = defineProps({
  steps: { type: Array, default: () => [] },
  substeps: { type: Array, default: () => [] },
  // Chuỗi milestones backend: có thì CHỈ render chuỗi này (một chuỗi duy
  // nhất), không cộng thêm steps/events trùng semantic.
  milestones: { type: Array, default: () => [] },
  clock: { type: Object, default: null },
  usesWarehouse: { type: Boolean, default: true },
  failed: { type: Boolean, default: false }
});

const milestoneRows = computed(() => normalizeMilestones(props.milestones, {
  businessAt: props.clock?.business_at || null,
  usesWarehouse: props.usesWarehouse
}).map((milestone, index) => ({
  kind: 'milestone',
  id: `milestone-${milestone.semantic || index}`,
  milestone,
  state: milestone.temporal_state === 'occurred' ? 'done'
    : milestone.temporal_state === 'current' ? 'current' : 'upcoming',
  stateLabel: milestone.temporal_state === 'scheduled' ? 'Dự kiến'
    : milestone.temporal_state === 'current' ? 'Đang thực hiện'
    : milestone.temporal_state === 'occurred' ? 'Đã xong' : ''
})));

const rows = computed(() => {
  if (milestoneRows.value.length) return milestoneRows.value;
  const stepRows = props.steps.map((step, index) => ({
    kind: 'step', id: `step-${step.key}`, step,
    at: Date.parse(step.at || step.expected_at || ''),
    order: index * 2
  }));
  const stepSemantics = new Set(props.steps.map((step) => step.semantic || milestoneSemanticKey(step)));
  const seenEvent = new Set();
  const eventRows = props.substeps
    .filter((event) => {
      const semantic = event.semantic || milestoneSemanticKey(event);
      if (stepSemantics.has(semantic)) return false;
      const key = ['locked', 'charged', 'prepping', 'packed', 'in_transit', 'warehouse', 'delivering', 'completed', 'failed'].includes(semantic)
        ? `semantic:${semantic}` : `event:${event.id || ''}|${event.type || ''}|${event.at || ''}|${event.label || ''}`;
      if (seenEvent.has(key)) return false;
      seenEvent.add(key);
      return true;
    })
    .map((event, index) => ({
      kind: 'event', id: `event-${event.id || index}-${event.type || 'event'}-${event.at || ''}`, event,
      at: Date.parse(event.at || event.expected_at || ''),
      order: 100 + index
    }));
  const timed = [...stepRows, ...eventRows].filter((row) => Number.isFinite(row.at));
  const untimedSteps = stepRows.filter((row) => !Number.isFinite(row.at));
  const untimedEvents = eventRows.filter((row) => !Number.isFinite(row.at));
  if (!timed.length) return [...stepRows, ...eventRows];
  timed.sort((a, b) => a.at - b.at || a.order - b.order);
  return [...timed, ...untimedSteps, ...untimedEvents];
});
const stepLabel = (step) => step.label_vi || step.label || t(`account.tracking.steps.${step.key}`) || step.key;
// Wording backend trước; thiếu mới dùng i18n theo type.
const eventLabel = (event) => event.label_vi || event.label
  || (event.type && t(`account.tracking.events.${event.type}`)) || event.type || '';
const showRealAt = (milestone) => Boolean(milestone.at_real && isDevClock(props.clock)
  && milestone.at_real !== milestone.at_business);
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
.tl-note { margin: 0; font-size: 15px; color: var(--ink); overflow-wrap: anywhere; }
.tl-components { list-style: none; margin: 2px 0 0; padding: 0; display: grid; gap: 2px; font-size: 15px; }
.tl-components li { display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; }
.tl-components small { color: var(--muted); width: 100%; }
</style>

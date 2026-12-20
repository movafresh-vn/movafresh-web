<template>
  <section v-if="monitor && monitor.day" class="ops-card ops-noprint" aria-label="Giám sát chặng cuối 0–4°C" data-testid="lm-monitor">
    <div class="head-row">
      <h2 class="plan-h2">Giám sát chặng cuối 0–4°C</h2>
      <span class="ops-muted">Giới hạn lạnh rời Hub: 120 phút</span>
    </div>
    <div class="ops-grid kpi-grid">
      <div class="plan-kpi">
        <span class="ops-stat-n">{{ monitor.summary.deliveredStops }} / {{ monitor.summary.totalStops }}</span>
        <span class="ops-muted">Đơn đã giao <small>({{ monitor.summary.pendingStops }} đang đi · {{ monitor.summary.failedStops }} hụt)</small></span>
      </div>
      <div class="plan-kpi">
        <span class="ops-stat-n">{{ monitor.summary.needConfirm0709Count }}</span>
        <span class="ops-muted">Cần gọi xác nhận <small>(khung 07:00–09:00)</small></span>
      </div>
      <div class="plan-kpi">
        <span class="ops-stat-n" :class="{ 'ops-error': monitor.summary.over120mCount > 0 }" data-testid="lm-over120m">{{ monitor.summary.over120mCount }}</span>
        <span class="ops-muted">Tuyến quá 120 phút <small>(rời Hub)</small></span>
      </div>
      <div class="plan-kpi">
        <span class="ops-stat-n" :class="{ 'ops-error': monitor.summary.tempBreachCount > 0 }" data-testid="lm-temp-breach">{{ monitor.summary.tempBreachCount }}</span>
        <span class="ops-muted">Cảnh báo nhiệt <small>(ngoài 0–4°C)</small></span>
      </div>
    </div>
    <div v-if="dispatchedRoutes.length" class="rb-counts" style="margin-top: 10px;">
      <span
        v-for="rt in dispatchedRoutes"
        :key="rt.routeId"
        class="ops-pill"
        :class="rt.overColdLimit || rt.tempBreaches ? 'ops-pill-bad' : 'ops-pill-ok'"
      >
        {{ routeDisplayLabel(rt.routeId, rt.slotLabel || rt.slot_label) }} ({{ rt.shipperName || 'Chưa gán' }}):
        {{ rt.overColdLimit ? `QUÁ ${formatDurationHHMM(rt.coldMinutesRemaining)}` : `còn ${formatDurationHHMM(rt.coldMinutesRemaining)}` }}
        · {{ rt.deliveredCount }}/{{ rt.deliveredCount + rt.pendingCount + rt.failedCount }} đơn
      </span>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { formatDurationHHMM, routeDisplayLabel } from '../improve';

const props = defineProps({ monitor: { type: Object, default: null } });

const dispatchedRoutes = computed(() =>
  props.monitor && Array.isArray(props.monitor.routes)
    ? props.monitor.routes.filter((r) => r.status === 'dispatched')
    : []
);
</script>

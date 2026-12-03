<template>
  <section class="ops-card" aria-label="Mô phỏng chi phí toàn tuyến và chặng cuối 0–4°C" data-testid="cost-sim-panel">
    <div class="head-row">
      <h2 class="plan-h2">Mô phỏng Chi phí Toàn tuyến (BMT → TP.HCM) &amp; Chặng cuối 0–4°C</h2>
      <span v-if="result" class="ops-pill" :class="result.inputs.priceStatus === 'confirmed' ? 'ops-pill-ok' : 'ops-pill-warn'">
        {{ result.inputs.priceStatus === 'confirmed' ? 'Đơn giá: Đã chốt' : 'Đơn giá: Giá tham khảo' }}
      </span>
    </div>
    <p v-if="error" class="ops-error" role="alert">{{ error }}</p>

    <form class="sim-controls" novalidate @submit.prevent="simulate">
      <div class="field-grid">
        <div>
          <label for="sim-cust">Số khách / tuần: <b>{{ input.weekly_customers }} đơn</b></label>
          <input id="sim-cust" v-model.number="input.weekly_customers" type="range" min="15" max="500" step="5" data-testid="sim-customers" @input="simulate" />
          <input v-model.number="input.weekly_customers" class="ops-input ops-input-sm" type="number" min="1" max="5000" @change="simulate" />
        </div>
        <div>
          <label for="sim-prem">Tỷ lệ cụm cao cấp (Q1 · Thảo Điền · PMH): <b>{{ input.premium_share_pct }}%</b></label>
          <input id="sim-prem" v-model.number="input.premium_share_pct" type="range" min="0" max="100" step="5" data-testid="sim-premium" @input="simulate" />
          <small class="ops-muted">Tự động tách shipper riêng từ Hub An Phú / Cát Lái.</small>
        </div>
        <div>
          <label for="sim-trips">Số chuyến xe / tuần</label>
          <input id="sim-trips" v-model.number="input.trips_per_week" class="ops-input" type="number" min="1" max="21" @change="simulate" />
        </div>
        <div>
          <label for="sim-wt">Trọng lượng thịt TB / đơn (kg)</label>
          <input id="sim-wt" v-model.number="input.order_weight_kg" class="ops-input" type="number" min="0.5" max="20" step="0.1" @change="simulate" />
        </div>
      </div>

      <details class="sim-rates">
        <summary class="ops-muted">Tùy chỉnh đơn giá đầu vào (đồng/đơn vị)</summary>
        <div class="field-grid">
          <div><label>Đá gel 500g (đ/túi)</label><input v-model.number="overrides.gel_pack_vnd" class="ops-input" type="number" min="0" @change="simulate" /></div>
          <div><label>Túi giữ nhiệt (đ/đơn)</label><input v-model.number="overrides.insulated_bag_vnd" class="ops-input" type="number" min="0" @change="simulate" /></div>
          <div><label>Cước ghép chuyến BMT→SG (đ/kg)</label><input v-model.number="overrides.reefer_consolidation_per_kg_vnd" class="ops-input" type="number" min="0" @change="simulate" /></div>
          <div><label>Shipper riêng cụm cao cấp (đ/đơn)</label><input v-model.number="overrides.last_mile_premium_dedicated_vnd" class="ops-input" type="number" min="0" @change="simulate" /></div>
        </div>
      </details>
    </form>

    <template v-if="result">
      <div class="alert-ok" style="margin: 12px 0;" data-testid="sim-recommended">
        <strong>Cấu hình khuyến nghị ({{ result.inputs.weeklyCustomers }} đơn · {{ result.inputs.totalServings }} suất 0,4 kg):</strong>
        {{ result.recommendedPlan.longHaulLabel }} + {{ result.recommendedPlan.lastMileLabel }}
        tại <b>{{ result.recommendedPlan.hubs.join(' & ') }}</b>
        → Tổng <b>{{ fmt(result.recommendedPlan.weeklyTotalVnd) }}/tuần</b>
        · <b>{{ fmt(result.recommendedPlan.perOrderVnd) }}/đơn</b>
        · <b>{{ fmt(result.recommendedPlan.perServingVnd) }}/suất</b>
      </div>

      <h3>1. Tuyến dài BMT → TP.HCM (4 phương án)</h3>
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="sim-longhaul">
          <thead><tr><th>Phương án</th><th class="r">Tổng / tuần</th><th class="r">Chi phí / đơn</th><th class="r">Chi phí / suất 0,4kg</th><th>Ghi chú kỹ thuật</th></tr></thead>
          <tbody>
            <tr v-for="o in result.longHaulOptions" :key="o.id" :class="{ 'row-hi': o.recommended }">
              <td><strong>{{ o.label }}</strong> <span v-if="o.recommended" class="ops-pill ops-pill-ok">Khuyến nghị</span></td>
              <td class="r">{{ fmt(o.weeklyVnd) }}</td>
              <td class="r"><b>{{ fmt(o.perOrderVnd) }}</b></td>
              <td class="r">{{ fmt(o.perServingVnd) }}</td>
              <td><small class="ops-muted">{{ o.note }}</small></td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 style="margin-top: 14px;">2. Chặng cuối TP.HCM (4 nấc quy mô &amp; tách cụm cao cấp)</h3>
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="sim-lastmile">
          <thead><tr><th>Mô hình chặng cuối</th><th>Ngưỡng</th><th class="r">Tổng / tuần</th><th class="r">TB / đơn</th><th class="r">TB / suất 0,4kg</th><th>Thường / Cao cấp</th></tr></thead>
          <tbody>
            <tr v-for="t in result.lastMileTiers" :key="t.id" :class="{ 'row-hi': t.activeForVolume }">
              <td><strong>{{ t.label }}</strong> <span v-if="t.activeForVolume" class="ops-pill ops-pill-ok">Nấc hiện tại</span></td>
              <td>{{ t.volumeRange }}</td>
              <td class="r">{{ fmt(t.weeklyVnd) }}</td>
              <td class="r"><b>{{ fmt(t.perOrderVnd) }}</b></td>
              <td class="r">{{ fmt(t.perServingVnd) }}</td>
              <td><small>{{ t.standardOrders }}đ×{{ fmt(t.standardPerOrderVnd) }} · {{ t.premiumOrders }}đ×{{ fmt(t.premiumPerOrderVnd) }}</small></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="alert-bad" style="margin-top: 12px;" data-testid="sim-banned">
        <strong>Kênh CẤM tuyệt đối cho thịt tươi 0–4°C:</strong>
        <span v-for="b in result.bannedChannels" :key="b.name"> • {{ b.name }}: {{ b.reason }}</span>
      </div>
    </template>
  </section>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import { api } from '../../shared/api';
import { fmt } from '../../shared/utils/formatters';
import { ctx } from '../session';
import { logisticsError } from '../logisticsUi';

const input = reactive({ weekly_customers: 50, trips_per_week: 2, premium_share_pct: 30, order_weight_kg: 3.5 });
const overrides = reactive({
  gel_pack_vnd: 5000,
  insulated_bag_vnd: 8000,
  reefer_consolidation_per_kg_vnd: 4200,
  last_mile_premium_dedicated_vnd: 30000
});
const result = ref(null);
const error = ref('');
let initDone = false;

async function simulate() {
  error.value = '';
  try {
    result.value = await api.ops.logistics.simulate(ctx.value, {
      weekly_customers: Math.max(1, Math.round(Number(input.weekly_customers) || 1)),
      trips_per_week: Math.max(1, Math.round(Number(input.trips_per_week) || 1)),
      premium_share_pct: Math.min(100, Math.max(0, Number(input.premium_share_pct) || 0)),
      order_weight_kg: Math.max(0.5, Number(input.order_weight_kg) || 3.5),
      overrides: {
        gel_pack_vnd: Math.max(0, Math.round(Number(overrides.gel_pack_vnd) || 0)),
        insulated_bag_vnd: Math.max(0, Math.round(Number(overrides.insulated_bag_vnd) || 0)),
        reefer_consolidation_per_kg_vnd: Math.max(0, Math.round(Number(overrides.reefer_consolidation_per_kg_vnd) || 0)),
        last_mile_premium_dedicated_vnd: Math.max(0, Math.round(Number(overrides.last_mile_premium_dedicated_vnd) || 0))
      }
    });
  } catch (e) {
    error.value = logisticsError(e);
  }
}

watch(ctx, async (v) => {
  if (v && !initDone) {
    initDone = true;
    await simulate();
  }
}, { immediate: true });
</script>

<template>
  <section class="ops-card" aria-label="Mô phỏng chi phí toàn tuyến và chặng cuối 0–4°C" data-testid="cost-sim-panel">
    <div class="head-row">
      <h2 class="plan-h2">Mô phỏng Chi phí Toàn tuyến (BMT → TP.HCM) &amp; Chặng cuối 0–4°C</h2>
      <span v-if="result" class="ops-pill" :class="result.inputs.priceStatus === 'confirmed' ? 'ops-pill-ok' : 'ops-pill-warn'">
        {{ result.inputs.priceStatus === 'confirmed' ? 'Đơn giá: Đã chốt' : 'Đơn giá: Giá tham khảo' }}
      </span>
    </div>
    <div class="alert-warn" style="margin: 12px 0;" data-testid="sim-unconfirmed-note">
      <strong>Chưa chốt — cần hỏi chủ kho:</strong> đơn giá kho mặc định tính theo ngày
      (Hub Thủ Đức Bắc 1.800.000đ/ngày + An Phú/Cát Lái 1.400.000đ/ngày = 3.200.000đ/ngày) chưa được xác nhận —
      phương án gốc tính thuê kho theo tháng (theo m³/pallet), chưa rõ chủ kho tính theo ngày hay theo m³.
      Mô phỏng tính theo 0,4 kg/suất — trọng lượng giao hàng thực tế là 0,6 kg/suất (12 kg/đơn tuần).
      Trọng lượng mặc định 3,5 kg/đơn cũng là số cũ — thực tế ~10,7 kg nguyên liệu/đơn tuần.
    </div>
    <p v-if="error" class="ops-error" role="alert">{{ error }}</p>

    <div v-if="result && econ" class="sim-kpi-grid" data-testid="sim-kpis">
      <article class="sim-kpi-card" :class="econ.isCrossDock ? 'is-ok' : 'is-warn'" data-testid="sim-kpi-warehouse">
        <div class="sim-kpi-head">
          <span class="sim-kpi-title"><Warehouse :size="18" aria-hidden="true" /><span>Chi phí kho / tháng</span></span>
          <span v-if="econ.isCrossDock" class="ops-pill ops-pill-ok">Kho chành cross-dock</span>
          <span v-else class="ops-pill" :class="econ.hubPriceStatus === 'confirmed' ? 'ops-pill-ok' : 'ops-pill-warn'">
            {{ econ.hubPriceStatus === 'confirmed' ? 'Giá đã chốt' : 'Giá tham khảo' }}
          </span>
        </div>

        <div class="sim-kpi-num" data-testid="sim-kpi-warehouse-val">
          <template v-if="econ.isCrossDock">{{ fmt(0) }}/tháng</template>
          <template v-else-if="econ.warehouseMonthMinVnd === econ.warehouseMonthMaxVnd">{{ fmt(econ.warehouseMonthMaxVnd) }}/tháng</template>
          <template v-else>{{ fmt(econ.warehouseMonthMinVnd) }} – {{ fmt(econ.warehouseMonthMaxVnd) }}/tháng</template>
        </div>

        <p v-if="econ.isCrossDock" class="sim-kpi-note">
          Dưới 100 khách/tuần: dùng kho chành cross-dock trong ngày, chưa phát sinh định phí thuê kho cố định.
        </p>
        <p v-else class="sim-kpi-note">
          Ngày chạy thật (~{{ dec(econ.actualRunDaysPerMonth) }} ngày · {{ econ.tripsPerWeek }} chuyến/tuần):
          <b>{{ fmt(econ.warehouseMonthMinVnd) }}</b> vs Giữ chỗ 30 ngày: <b>{{ fmt(econ.warehouseMonthMaxVnd) }}</b>
          ({{ econ.activeHubLabel }} · {{ fmt(econ.dailyHubRateVnd) }}/ngày).
        </p>

        <div class="sim-kpi-total" data-testid="sim-kpi-logistics-month">
          <span class="sim-kpi-total-lbl">Tổng chi phí logistics / tháng (30 ngày)</span>
          <strong class="sim-kpi-total-val">
            <template v-if="econ.totalMonthMinVnd === econ.totalMonthMaxVnd">{{ fmt(econ.totalMonthMaxVnd) }}/tháng</template>
            <template v-else>{{ fmt(econ.totalMonthMinVnd) }} – {{ fmt(econ.totalMonthMaxVnd) }}/tháng</template>
          </strong>
          <small class="ops-muted">
            Vận chuyển {{ fmt(econ.monthlyTransportVnd) }}/tháng
            <template v-if="econ.isCrossDock"> · 0đ chi phí kho</template>
            <template v-else> + định phí kho {{ fmt(econ.warehouseMonthMinVnd) }}–{{ fmt(econ.warehouseMonthMaxVnd) }}</template>
          </small>
        </div>
      </article>

      <article class="sim-kpi-card" :class="econ.breakEvenTone" data-testid="sim-kpi-breakeven">
        <div class="sim-kpi-head">
          <span class="sim-kpi-title"><TrendingUp :size="18" aria-hidden="true" /><span>Số đơn trang trải / tuần</span></span>
          <span class="ops-pill" :class="econ.breakEvenPillClass">{{ econ.breakEvenBadge }}</span>
        </div>

        <div class="sim-kpi-num" data-testid="sim-kpi-breakeven-val">
          <template v-if="econ.feePerOrder <= 0">Nhập mức trích &gt; 0đ</template>
          <template v-else-if="econ.isCrossDock">0 đơn/tuần</template>
          <template v-else-if="econ.breakEvenMinOrders === econ.breakEvenMaxOrders">{{ econ.breakEvenMaxOrders }} đơn/tuần</template>
          <template v-else>{{ econ.breakEvenMinOrders }} – {{ econ.breakEvenMaxOrders }} đơn/tuần</template>
        </div>

        <div class="sim-alloc-row">
          <label for="sim-wh-alloc">Mức trích phí kho / đơn (đ)</label>
          <input
            id="sim-wh-alloc"
            v-model.number="warehouseAllocPerOrderVnd"
            class="ops-input ops-input-sm sim-alloc-input"
            type="number"
            min="1000"
            step="1000"
            inputmode="numeric"
            data-testid="sim-wh-alloc"
          />
        </div>

        <p v-if="econ.feePerOrder > 0 && econ.isCrossDock" class="sim-kpi-note">
          Đang dùng kho chành cross-dock (0đ/tháng). Nếu mở Hub cố định (≥ 100 đơn/tuần): cần
          <b>{{ econ.projectedMinOrders }} – {{ econ.projectedMaxOrders }} đơn/tuần</b> ở mức trích {{ fmt(econ.feePerOrder) }}/đơn.
        </p>
        <p v-else-if="econ.feePerOrder > 0" class="sim-kpi-note">
          Gánh ngày chạy thật ({{ fmt(econ.weeklyWarehouseActualVnd) }}/tuần): <b>{{ econ.breakEvenMinOrders }} đơn</b> ·
          Gánh giữ chỗ 30 ngày ({{ fmt(econ.weeklyWarehouse30DaysVnd) }}/tuần): <b>{{ econ.breakEvenMaxOrders }} đơn</b>
          (hiện mô phỏng {{ econ.customers }} đơn/tuần).
        </p>

        <div class="sim-milestones" data-testid="sim-milestones">
          <span v-for="m in econ.milestones" :key="m.id" class="sim-ms" :class="{ 'is-done': m.reached }">
            <Check v-if="m.reached" :size="14" aria-hidden="true" />
            <span><b>{{ m.orders }}</b> · {{ m.label }}</span>
          </span>
        </div>
      </article>
    </div>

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
import { computed, reactive, ref, watch } from 'vue';
import { Check, TrendingUp, Warehouse } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { fmt } from '../../shared/utils/formatters';
import { ctx } from '../session';
import { dec, logisticsError } from '../logisticsUi';

const DEFAULT_HUB_RATES = {
  thu_duc_bac: { daily_fixed_vnd: 1800000, price_status: 'reference' },
  an_phu_cat_lai: { daily_fixed_vnd: 1400000, price_status: 'reference' }
};
const DAYS_IN_MONTH = 30;
const WEEKS_PER_MONTH = DAYS_IN_MONTH / 7;

const input = reactive({ weekly_customers: 50, trips_per_week: 2, premium_share_pct: 30, order_weight_kg: 3.5 });
const overrides = reactive({
  gel_pack_vnd: 5000,
  insulated_bag_vnd: 8000,
  reefer_consolidation_per_kg_vnd: 4200,
  last_mile_premium_dedicated_vnd: 30000
});
const warehouseAllocPerOrderVnd = ref(10000);
const hubConfig = ref(null);
const result = ref(null);
const error = ref('');
let initDone = false;

const econ = computed(() => {
  if (!result.value) return null;
  const r = result.value;
  const customers = r.inputs?.weeklyCustomers ?? Math.max(1, Math.round(Number(input.weekly_customers) || 1));
  const tripsPerWeek = r.inputs?.tripsPerWeek ?? Math.max(1, Math.round(Number(input.trips_per_week) || 1));
  const isCrossDock = customers < 100;
  const hasPremiumHub = (r.recommendedPlan?.hubs || []).length > 1;
  const activeHubKeys = hasPremiumHub ? ['thu_duc_bac', 'an_phu_cat_lai'] : ['thu_duc_bac'];
  const activeHubLabel = hasPremiumHub ? 'Hub Thủ Đức Bắc + An Phú / Cát Lái' : 'Hub Thủ Đức Bắc';

  const hubsMap = hubConfig.value || DEFAULT_HUB_RATES;
  const dailyHubRateVnd = activeHubKeys.reduce(
    (sum, k) => sum + (Number(hubsMap[k]?.daily_fixed_vnd) || DEFAULT_HUB_RATES[k].daily_fixed_vnd),
    0
  );
  const hubPriceStatus = hubConfig.value && activeHubKeys.every((k) => hubsMap[k]?.price_status === 'confirmed')
    ? 'confirmed'
    : 'reference';

  const actualRunDaysPerMonth = Math.min(DAYS_IN_MONTH, tripsPerWeek * WEEKS_PER_MONTH);
  const weeklyWarehouseActualVnd = dailyHubRateVnd * Math.min(7, tripsPerWeek);
  const weeklyWarehouse30DaysVnd = dailyHubRateVnd * 7;
  const projectedMonthMinVnd = Math.round(dailyHubRateVnd * actualRunDaysPerMonth);
  const projectedMonthMaxVnd = dailyHubRateVnd * DAYS_IN_MONTH;

  const warehouseMonthMinVnd = isCrossDock ? 0 : projectedMonthMinVnd;
  const warehouseMonthMaxVnd = isCrossDock ? 0 : projectedMonthMaxVnd;
  const monthlyTransportVnd = Math.round((r.recommendedPlan?.weeklyTotalVnd || 0) * WEEKS_PER_MONTH);
  const totalMonthMinVnd = monthlyTransportVnd + warehouseMonthMinVnd;
  const totalMonthMaxVnd = monthlyTransportVnd + warehouseMonthMaxVnd;

  const feePerOrder = Math.max(0, Math.round(Number(warehouseAllocPerOrderVnd.value) || 0));
  const projectedMinOrders = feePerOrder > 0 ? Math.ceil(weeklyWarehouseActualVnd / feePerOrder) : 0;
  const projectedMaxOrders = feePerOrder > 0 ? Math.ceil(weeklyWarehouse30DaysVnd / feePerOrder) : 0;
  const breakEvenMinOrders = isCrossDock ? 0 : projectedMinOrders;
  const breakEvenMaxOrders = isCrossDock ? 0 : projectedMaxOrders;

  let breakEvenBadge = 'Chưa tốn định phí kho';
  let breakEvenPillClass = 'ops-pill-ok';
  let breakEvenTone = 'is-ok';
  if (feePerOrder <= 0) {
    breakEvenBadge = 'Nhập mức trích > 0đ';
    breakEvenPillClass = 'ops-pill-warn';
    breakEvenTone = 'is-warn';
  } else if (!isCrossDock) {
    if (customers >= breakEvenMaxOrders) {
      breakEvenBadge = 'Đủ gánh giữ chỗ 30 ngày';
    } else if (customers >= breakEvenMinOrders) {
      breakEvenBadge = 'Đủ gánh ngày chạy thật';
    } else {
      breakEvenBadge = `Cần thêm ${breakEvenMinOrders - customers} đơn/tuần`;
      breakEvenPillClass = 'ops-pill-warn';
      breakEvenTone = 'is-warn';
    }
  }

  return {
    customers,
    tripsPerWeek,
    isCrossDock,
    activeHubLabel,
    dailyHubRateVnd,
    hubPriceStatus,
    actualRunDaysPerMonth,
    weeklyWarehouseActualVnd,
    weeklyWarehouse30DaysVnd,
    warehouseMonthMinVnd,
    warehouseMonthMaxVnd,
    monthlyTransportVnd,
    totalMonthMinVnd,
    totalMonthMaxVnd,
    feePerOrder,
    projectedMinOrders,
    projectedMaxOrders,
    breakEvenMinOrders,
    breakEvenMaxOrders,
    breakEvenBadge,
    breakEvenPillClass,
    breakEvenTone,
    milestones: [
      { id: 'ms-30', orders: '30 đơn/tuần', label: 'Multi-stop', reached: customers >= 30 },
      { id: 'ms-100', orders: '100 đơn/tuần', label: 'Shipper ca', reached: customers >= 100 },
      { id: 'ms-250', orders: '250–300 đơn/tuần', label: 'Bao xe lạnh', reached: customers >= 250 }
    ]
  };
});

async function loadHubRates() {
  try {
    const res = await api.ops.logistics.planConfig(ctx.value);
    if (res && res.config && res.config.hubs) hubConfig.value = res.config.hubs;
  } catch {
    // Giữ đơn giá tham chiếu mặc định khi chưa tải được plan-config.
  }
}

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
    await Promise.all([loadHubRates(), simulate()]);
  }
}, { immediate: true });
</script>

<style scoped>
.sim-kpi-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sp-3); margin: 12px 0 14px; }
.sim-kpi-card { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 2px solid var(--line); border-radius: var(--r-card); background: var(--surface); }
.sim-kpi-card.is-ok { border-color: var(--green-line); background: var(--green-tint); }
.sim-kpi-card.is-warn { border-color: var(--amber-line); background: var(--amber-soft); }
.sim-kpi-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.sim-kpi-title { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 16px; color: var(--ink); }
.sim-kpi-title svg { flex-shrink: 0; color: var(--green-d); }
.sim-kpi-num { font-size: clamp(24px, 2.8vw, 32px); font-weight: 800; line-height: 1.15; color: var(--ink); font-variant-numeric: tabular-nums; }
.sim-kpi-note { margin: 0; font-size: 14.5px; line-height: 1.45; color: var(--muted); }
.sim-kpi-total { margin-top: auto; padding: 10px 12px; border-radius: var(--r-md); background: var(--white); border: 1px solid var(--line); display: flex; flex-direction: column; gap: 2px; }
.sim-kpi-total-lbl { font-size: 13px; font-weight: 600; color: var(--muted); }
.sim-kpi-total-val { font-size: 18px; font-weight: 800; color: var(--green-d); font-variant-numeric: tabular-nums; }
.sim-alloc-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.sim-alloc-row label { margin: 0; font-size: 14.5px; font-weight: 700; color: var(--ink); }
.sim-alloc-input { width: 148px; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
.sim-milestones { margin-top: auto; display: flex; flex-wrap: wrap; gap: 6px; }
.sim-ms { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: var(--r-pill); border: 1px solid var(--line); background: var(--white); font-size: 13px; color: var(--muted); }
.sim-ms.is-done { border-color: var(--green); background: var(--green-soft); color: var(--green-d); }
.sim-ms svg { flex-shrink: 0; }
@media (max-width: 720px) {
  .sim-kpi-grid { grid-template-columns: 1fr; }
  .sim-alloc-input { width: 100%; }
}
</style>

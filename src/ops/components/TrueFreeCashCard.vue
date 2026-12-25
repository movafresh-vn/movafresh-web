<template>
  <section v-if="fiveFunds" class="ops-card tfc-card" data-testid="true-free-cash-card">
    <div class="tfc-head">
      <div>
        <h2>Trần Tiền mặt Thực chi (True Free Cash) &amp; Phân bổ 5 Quỹ</h2>
        <p class="ops-muted">
          Công thức Blueprint V3.0: Tiền ngân hàng (1121) − Tổng 5 Quỹ bị khóa.
        </p>
      </div>
      <div class="tfc-kpi" :class="{ negative: fiveFunds.is_true_free_cash_negative }">
        <span>True Free Cash</span>
        <b class="num" data-testid="true-free-cash-value">{{ fmt(fiveFunds.true_free_cash_vnd) }}</b>
      </div>
    </div>

    <!-- EMPTY LEDGER STATE -->
    <div
      v-if="isLedgerEmpty && !hasSuspense"
      class="tfc-empty"
      role="status"
      data-testid="tfc-empty-state"
    >
      Chưa phát sinh giao dịch trên Sổ cái — sẵn sàng ghi nhận đơn đầu tiên.
    </div>

    <!-- KILL-SWITCH BANNER -->
    <div
      v-else-if="showKillSwitch"
      class="ops-alert ops-alert-err tfc-killswitch"
      role="alert"
      data-testid="tfc-kill-switch"
    >
      <b>KILL-SWITCH CẢNH BÁO DÒNG TIỀN!</b>
      <span v-if="isCashDepleted">
        True Free Cash đang ở mức {{ fmt(fiveFunds.true_free_cash_vnd) }}. Tạm dừng mọi khoản chi không thiết yếu ngay lập tức.
      </span>
      <span v-if="hasSuspense">
        Đang có giao dịch treo đối soát 3388 ({{ fmt(suspenseVnd) }}) chưa xử lý.
      </span>
    </div>

    <!-- 5-FUND VISUAL BAR -->
    <div class="tfc-bar" aria-label="Phân bổ 5 Quỹ và Tiền mặt thực chi">
      <div v-if="pct(fiveFunds.fund_1_kitchen_payable_vnd) > 0" class="seg s1" :style="{ width: pct(fiveFunds.fund_1_kitchen_payable_vnd) + '%' }" title="Quỹ 1: Công nợ Bếp / NCC (331)" />
      <div v-if="pct(fiveFunds.fund_2_deferred_revenue_vnd) > 0" class="seg s2" :style="{ width: pct(fiveFunds.fund_2_deferred_revenue_vnd) + '%' }" title="Quỹ 2: Doanh thu chưa thực hiện B2C & Cọc B2B" />
      <div v-if="pct(fiveFunds.fund_3_vat_reserve_vnd) > 0" class="seg s3" :style="{ width: pct(fiveFunds.fund_3_vat_reserve_vnd) + '%' }" title="Quỹ 3: Dự phòng Thuế VAT (33311)" />
      <div v-if="pct(fiveFunds.fund_4_commission_payable_vnd) > 0" class="seg s4" :style="{ width: pct(fiveFunds.fund_4_commission_payable_vnd) + '%' }" title="Quỹ 4: Hoa hồng Sales / CTV (3388)" />
      <div v-if="pct(fiveFunds.other_locked_vnd) > 0" class="seg s5" :style="{ width: pct(fiveFunds.other_locked_vnd) + '%' }" title="Treo đối soát / Chờ hoàn (3388)" />
      <div v-if="freePct > 0" class="seg sfree" :style="{ width: freePct + '%' }" title="Được phép chi (True Free Cash)" />
    </div>

    <div class="tfc-grid num">
      <div class="tfc-item"><i class="dot s1" /><span>Quỹ 1 · Công nợ Bếp/NCC (331)</span><b>{{ fmt(fiveFunds.fund_1_kitchen_payable_vnd) }}</b></div>
      <div class="tfc-item"><i class="dot s2" /><span>Quỹ 2 · B2C chưa giao + Cọc B2B</span><b>{{ fmt(fiveFunds.fund_2_deferred_revenue_vnd) }}</b></div>
      <div class="tfc-item"><i class="dot s3" /><span>Quỹ 3 · Dự phòng VAT (33311)</span><b>{{ fmt(fiveFunds.fund_3_vat_reserve_vnd) }}</b></div>
      <div class="tfc-item"><i class="dot s4" /><span>Quỹ 4 · Hoa hồng Sales/CTV</span><b>{{ fmt(fiveFunds.fund_4_commission_payable_vnd) }}</b></div>
      <div class="tfc-item"><i class="dot s5" /><span>Treo đối soát / Chờ hoàn (3388)</span><b>{{ fmt(fiveFunds.other_locked_vnd) }}</b></div>
      <div class="tfc-item"><i class="dot sfree" /><span>Tỷ lệ tiền bị khóa</span><b>{{ fiveFunds.locked_ratio_pct }}%</b></div>
    </div>

    <!-- DYNAMIC FINTECH & CUT-OFF CONFIG -->
    <div v-if="config" class="tfc-config">
      <h3>Cấu hình thông số Fintech &amp; Cut-off (Xưởng KCN Hiệp Phước)</h3>
      <form class="tfc-config-form" @submit.prevent="saveConfig">
        <label>
          <span>Dự phòng VAT (%)</span>
          <input v-model.number="cfgForm.vat_reserve_rate_pct" type="number" step="0.001" min="0" max="30" />
        </label>
        <label>
          <span>COGS Bếp ước tính (%)</span>
          <input v-model.number="cfgForm.kitchen_payable_cogs_pct" type="number" step="0.5" min="0" max="100" />
        </label>
        <label>
          <span>Hoa hồng CTV (%)</span>
          <input v-model.number="cfgForm.sales_commission_rate_pct" type="number" step="0.5" min="0" max="50" />
        </label>
        <label>
          <span>Giờ Cut-off (h)</span>
          <input v-model.number="cfgForm.cutoff_lead_hours" type="number" step="1" min="0" max="168" />
        </label>
        <button type="submit" class="ops-btn" :disabled="saving">
          {{ saving ? 'Đang lưu…' : 'Lưu cấu hình' }}
        </button>
      </form>
      <p v-if="cfgMsg" class="ops-muted">{{ cfgMsg }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { patchOpsFintechConfig } from '../../shared/api/quickOrderApi.js';

const props = defineProps({
  fiveFunds: { type: Object, default: null },
  config: { type: Object, default: null },
  suspenseVnd: { type: Number, default: 0 }
});

const emit = defineEmits(['updated']);

const saving = ref(false);
const cfgMsg = ref('');
const cfgForm = reactive({
  vat_reserve_rate_pct: 9.091,
  kitchen_payable_cogs_pct: 50,
  sales_commission_rate_pct: 0,
  cutoff_lead_hours: 48
});

watch(
  () => props.config,
  (c) => {
    if (!c) return;
    cfgForm.vat_reserve_rate_pct = Number(c.vat_reserve_rate_pct ?? 9.091);
    cfgForm.kitchen_payable_cogs_pct = Number(c.kitchen_payable_cogs_pct ?? 50);
    cfgForm.sales_commission_rate_pct = Number(c.sales_commission_rate_pct ?? 0);
    cfgForm.cutoff_lead_hours = Number(c.cutoff_lead_hours ?? 48);
  },
  { immediate: true }
);

const hasSuspense = computed(() => Number(props.suspenseVnd || 0) > 0);
const bankCash = computed(() => Number(props.fiveFunds?.bank_cash_vnd || 0));
const totalLocked = computed(() => Number(props.fiveFunds?.total_locked_vnd || 0));
const trueFreeCash = computed(() => Number(props.fiveFunds?.true_free_cash_vnd || 0));
const isLedgerEmpty = computed(() => bankCash.value === 0 && totalLocked.value === 0);
const isCashDepleted = computed(
  () => trueFreeCash.value < 0 || (bankCash.value > 0 && trueFreeCash.value === 0)
);
const showKillSwitch = computed(() => isCashDepleted.value || hasSuspense.value);
const denom = computed(() => Math.max(1, bankCash.value, totalLocked.value));
const pct = (v) => Math.max(0, Math.min(100, Math.round((Number(v || 0) / denom.value) * 1000) / 10));
const freePct = computed(() => Math.max(0, pct(props.fiveFunds?.true_free_cash_vnd || 0)));

function fmt(v) {
  return `${Number(v || 0).toLocaleString('vi-VN')}đ`;
}

async function saveConfig() {
  saving.value = true;
  cfgMsg.value = '';
  try {
    await patchOpsFintechConfig({ ...cfgForm });
    cfgMsg.value = 'Đã lưu cấu hình Fintech & Cut-off.';
    emit('updated');
  } catch (e) {
    cfgMsg.value = e?.message || 'Lỗi lưu cấu hình.';
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.tfc-head {
  min-width: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.tfc-kpi {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  padding: 10px 16px;
  border-radius: 12px;
  text-align: right;
}
.tfc-kpi.negative {
  background: #fef2f2;
  border-color: #fecaca;
}
.tfc-kpi span {
  display: block;
  font-size: 12px;
  color: #4b5563;
}
.tfc-kpi b {
  font-size: 24px;
  color: #065f46;
}
.tfc-kpi.negative b {
  color: #b91c1c;
}
.tfc-empty {
  margin: 12px 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f3f4f6;
  color: #4b5563;
  font-size: 13px;
}
.tfc-bar {
  display: flex;
  height: 16px;
  border-radius: 999px;
  overflow: hidden;
  background: #e5e7eb;
  margin: 14px 0;
}
.seg { height: 100%; }
.s1 { background: #d97706; }
.s2 { background: #2563eb; }
.s3 { background: #7c3aed; }
.s4 { background: #db2777; }
.s5 { background: #dc2626; }
.sfree { background: #16a34a; }
.tfc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  gap: 8px 14px;
  font-size: 13px;
}
.tfc-item {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}
.tfc-item span { min-width: 0; overflow-wrap: anywhere; }
.tfc-item b {
  margin-left: auto;
  white-space: nowrap;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}
.tfc-config {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #e5e7eb;
}
.tfc-config h3 {
  margin: 0 0 10px;
  font-size: 14px;
}
.tfc-config-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
}
.tfc-config-form label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}
.tfc-config-form input {
  width: 110px;
  padding: 6px 8px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
}
</style>

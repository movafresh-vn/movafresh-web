<template>
  <div v-if="plan" class="fh-sections">
    <section class="ops-card" aria-label="Cảnh báo kho lạnh 0–4°C">
      <div class="head-row">
        <h2 class="plan-h2">2 Cụm Hub mục tiêu TP.HCM &amp; Kiểm định nhiệt 0–4°C</h2>
        <span class="ops-pill" :class="warnings.length ? 'ops-pill-bad' : 'ops-pill-ok'">
          {{ warnings.length ? `${warnings.length} cảnh báo kho chưa đạt 0–4°C` : 'Đạt chuẩn 0–4°C' }}
        </span>
      </div>
      <div v-if="warnings.length" class="alert-bad" role="alert" style="margin-bottom: 10px;" data-testid="hub-temp-warnings">
        <div v-for="w in warnings" :key="w.hubCode">• {{ w.message }}</div>
      </div>
      <p class="ops-muted">
        <strong>QĐ 23/2018:</strong> Cấm xe tải nặng &gt; 2,5 tấn từ {{ plan.truck_ban_qd23.heavy_over_2_5t_banned }};
        xe tải nhẹ / van ≤ 2,5 tấn cấm {{ plan.truck_ban_qd23.light_under_2_5t_banned.join(' và ') }}
        (khung hợp lệ: {{ plan.truck_ban_qd23.light_valid_windows.join(', ') }}).
      </p>

      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="hub-config-table">
          <thead>
            <tr>
              <th>Cụm Hub</th><th>Vai trò &amp; khu</th><th>Nhiệt độ kho</th>
              <th class="r">Đơn giá/m²</th><th class="r">Diện tích</th><th class="r">Phí cố định/ngày</th><th>Báo giá</th><th v-if="canEdit"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(h, code) in plan.hubs" :key="code" :data-hub="code">
              <td><strong>{{ h.name }}</strong><small class="ops-muted">{{ h.temp_target }}</small></td>
              <td>{{ h.role }}<small class="ops-muted">{{ (h.priority_zones || []).join(', ') }}</small></td>
              <td>
                <select v-model="drafts[code].warehouse_temp_mode" class="ops-input ops-input-sm" :disabled="!canEdit" :data-testid="`hub-mode-${code}`">
                  <option value="0_4c_certified">Đạt chuẩn 0–4°C</option>
                  <option value="unverified_5_10c">Cảnh báo 5–10°C (chưa đạt)</option>
                  <option value="ambient_15_25c">Cảnh báo 15–25°C (thường)</option>
                </select>
                <label class="check-row"><input v-model="drafts[code].temp_certified_0_4c" type="checkbox" :disabled="!canEdit" /><span>Đã kiểm định 0–4°C</span></label>
              </td>
              <td class="r"><input v-model.number="drafts[code].rent_per_m2_vnd" class="ops-input ops-input-sm r" type="number" min="0" :disabled="!canEdit" /></td>
              <td class="r"><input v-model.number="drafts[code].area_m2" class="ops-input ops-input-sm r" type="number" min="1" :disabled="!canEdit" /></td>
              <td class="r"><input v-model.number="drafts[code].daily_fixed_vnd" class="ops-input ops-input-sm r" type="number" min="0" :disabled="!canEdit" /></td>
              <td>
                <select v-model="drafts[code].price_status" class="ops-input ops-input-sm" :disabled="!canEdit">
                  <option value="reference">Giá tham khảo</option>
                  <option value="confirmed">Đã chốt</option>
                </select>
              </td>
              <td v-if="canEdit">
                <button class="ops-btn ops-btn-small ops-btn-primary" type="button" :data-testid="`hub-save-${code}`" @click="saveOne(code)">Lưu Hub</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="ops-card" aria-label="Lịch trình chuẩn BMT -> TP.HCM -> Khách">
      <div class="head-row">
        <h2 class="plan-h2">Lịch trình chuẩn BMT → TP.HCM → Khách</h2>
        <div class="fh-price-toggle">
          <span class="ops-pill" :class="pricingStatus === 'confirmed' ? 'ops-pill-ok' : 'ops-pill-warn'">
            Bảng giá toàn tuyến: {{ pricingStatus === 'confirmed' ? 'Đã chốt' : 'Giá tham khảo' }}
          </span>
          <button v-if="canEdit" class="ops-btn ops-btn-small" type="button" data-testid="toggle-price-confirmed" @click="togglePricingStatus">
            {{ pricingStatus === 'confirmed' ? 'Chuyển về Giá tham khảo' : 'Đánh dấu Đã chốt báo giá' }}
          </button>
        </div>
      </div>
      <ol class="temp-line">
        <li v-for="m in plan.schedule" :key="m.id" class="pt-ok">
          <b>{{ m.time }} · {{ m.title }}</b>
          <span class="ops-muted">{{ m.detail }}</span>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue';

const props = defineProps({
  plan: { type: Object, default: null },
  warnings: { type: Array, default: () => [] },
  canEdit: { type: Boolean, default: false }
});
const emit = defineEmits(['saveHub', 'savePricing']);

const drafts = reactive({ thu_duc_bac: {}, an_phu_cat_lai: {}, pilot_q12: {} });

watch(() => props.plan, (p) => {
  if (!p || !p.hubs) return;
  for (const [k, h] of Object.entries(p.hubs)) {
    drafts[k] = {
      warehouse_temp_mode: h.warehouse_temp_mode,
      temp_certified_0_4c: h.temp_certified_0_4c,
      rent_per_m2_vnd: h.rent_per_m2_vnd,
      area_m2: h.area_m2,
      daily_fixed_vnd: h.daily_fixed_vnd,
      price_status: h.price_status
    };
  }
}, { immediate: true });

const pricingStatus = computed(() => (props.plan && props.plan.pricing ? props.plan.pricing.price_status : 'reference'));

function saveOne(code) {
  const d = drafts[code];
  emit('saveHub', code, {
    warehouse_temp_mode: d.warehouse_temp_mode,
    temp_certified_0_4c: Boolean(d.temp_certified_0_4c) && d.warehouse_temp_mode === '0_4c_certified',
    rent_per_m2_vnd: Math.round(Number(d.rent_per_m2_vnd) || 0),
    area_m2: Math.max(1, Math.round(Number(d.area_m2) || 1)),
    daily_fixed_vnd: Math.round(Number(d.daily_fixed_vnd) || 0),
    price_status: d.price_status
  });
}

function togglePricingStatus() {
  emit('savePricing', { price_status: pricingStatus.value === 'confirmed' ? 'reference' : 'confirmed' });
}
</script>

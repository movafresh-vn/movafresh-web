<template>
  <section class="ops-card" aria-label="Chi phí thực tế" data-testid="hybrid-actual-costs">
    <h2>Chi phí thực tế theo chuyến</h2>
    <p class="ops-muted">
      Nhập phí thật sau chuyến theo khung giờ + phương án, tách 4 lớp. Ô để trống nghĩa là chưa nhập,
      không phải 0đ. Bảng dưới so dự báo/đơn với thực tế/đơn và chênh lệch/đơn.
    </p>
    <p v-if="loadError" class="ops-error" role="alert" data-testid="actual-costs-error">
      Chưa tải được chi phí ngày {{ date }}: {{ loadError }}
      <button class="ops-btn" type="button" @click="load">Thử lại</button>
    </p>
    <p v-if="ok" class="ops-ok" role="status" data-testid="actual-costs-ok">{{ ok }}</p>
    <p v-if="loading" class="ops-muted">Đang tải chi phí…</p>

    <form class="field-grid" novalidate data-testid="actual-cost-form" @submit.prevent="save">
      <div>
        <label for="ac-window">Khung giờ/chuyến (window_key)</label>
        <select v-if="windowOptions.length" id="ac-window" v-model="form.window_key" class="ops-input" data-testid="ac-window">
          <option value="">— Chọn khung giờ —</option>
          <option v-for="w in windowOptions" :key="w.window_key" :value="w.window_key">{{ w.window_label }} ({{ w.window_key }})</option>
        </select>
        <input v-else id="ac-window" v-model="form.window_key" class="ops-input mono" autocomplete="off" placeholder="Nhập mã khung giờ" data-testid="ac-window" />
        <p v-if="errors.window_key" class="ops-error">{{ errors.window_key }}</p>
      </div>
      <div>
        <label for="ac-plan">Phương án đã chạy</label>
        <select id="ac-plan" v-model="form.plan" class="ops-input" data-testid="ac-plan">
          <option v-for="p in PLANS" :key="p" :value="p">{{ PLAN_LABELS[p] }}</option>
        </select>
        <p v-if="errors.plan" class="ops-error">{{ errors.plan }}</p>
      </div>
      <div>
        <label for="ac-trunk">Phí xe tuyến trục thực tế (đ/chuyến, để trống = chưa nhập)</label>
        <input id="ac-trunk" v-model="form.trunk_vnd" class="ops-input" type="number" min="0" inputmode="numeric" data-testid="ac-trunk" />
        <p v-if="errors.trunk_vnd" class="ops-error">{{ errors.trunk_vnd }}</p>
      </div>
      <div>
        <label for="ac-collection">Phí điểm gom + chia hàng thực tế (đ/chuyến)</label>
        <input id="ac-collection" v-model="form.collection_vnd" class="ops-input" type="number" min="0" inputmode="numeric" data-testid="ac-collection" />
        <p v-if="errors.collection_vnd" class="ops-error">{{ errors.collection_vnd }}</p>
      </div>
      <div>
        <label for="ac-carrier">Phí hãng/shipper chặng cuối thực tế (đ/chuyến)</label>
        <input id="ac-carrier" v-model="form.carrier_vnd" class="ops-input" type="number" min="0" inputmode="numeric" data-testid="ac-carrier" />
        <p v-if="errors.carrier_vnd" class="ops-error">{{ errors.carrier_vnd }}</p>
      </div>
      <div>
        <label for="ac-gel">Gel/bao bì giữ lạnh thực tế (đ/chuyến)</label>
        <input id="ac-gel" v-model="form.gel_vnd" class="ops-input" type="number" min="0" inputmode="numeric" data-testid="ac-gel" />
        <p v-if="errors.gel_vnd" class="ops-error">{{ errors.gel_vnd }}</p>
      </div>
      <div>
        <label for="ac-note">Ghi chú đối soát (hoá đơn/biên nhận)</label>
        <input id="ac-note" v-model="form.note" class="ops-input" autocomplete="off" data-testid="ac-note" />
      </div>
      <div>
        <button class="ops-btn ops-btn-primary" type="submit" :disabled="saving" data-testid="ac-save">
          {{ saving ? 'Đang lưu…' : `Lưu chi phí thực tế ngày ${date}` }}
        </button>
      </div>
    </form>

    <h3>Dự báo vs thực tế ngày {{ date }}</h3>
    <p v-if="!loading && !displayRows.length" class="ops-muted" data-testid="actual-costs-empty">
      Chưa có dòng dự báo/thực tế nào cho ngày này. Khi có nhóm đơn ở khối Điều phối chuyến hoặc đã nhập chi phí thực tế, bảng sẽ hiện tại đây.
    </p>
    <div v-else class="ops-table-wrap">
      <table class="ops-table">
        <thead>
          <tr>
            <th>Khung giờ</th><th>Phương án</th><th>Số đơn</th>
            <th>Dự báo/đơn</th><th>Thực tế/đơn</th><th>Chênh lệch/đơn</th><th>Thực tế tách lớp</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in displayRows" :key="`${r.window_key}-${r.plan}-${i}`">
            <td>{{ r.window_label || r.window_key || '—' }}</td>
            <td>{{ r.plan ? PLAN_SHORT[r.plan] : '—' }}</td>
            <td>{{ r.order_count || '—' }}</td>
            <td>{{ r.forecast_per_order_vnd == null ? 'Chưa có báo giá' : `${fmt(r.forecast_per_order_vnd)}/đơn` }}</td>
            <td>{{ r.actual_per_order_vnd == null ? 'Chưa nhập thực tế' : `${fmt(r.actual_per_order_vnd)}/đơn` }}</td>
            <td>
              {{ diffText(r.diff_per_order_vnd, fmt) }}
              <span v-if="r.diff_pct != null" class="ops-muted">({{ r.diff_pct > 0 ? '+' : '' }}{{ String(r.diff_pct).replace('.', ',') }}%)</span>
            </td>
            <td class="ops-muted">
              trục {{ layerText(r.actual_layers.trunk_vnd, fmt) }} · điểm gom+chia {{ layerText(r.actual_layers.collection_vnd, fmt) }}
              · chặng cuối {{ layerText(r.actual_layers.carrier_vnd, fmt) }} · gel {{ layerText(r.actual_layers.gel_vnd, fmt) }}
              <span v-if="r.from_dispatch"> · dự báo lấy từ khối Điều phối chuyến, chưa có thực tế</span>
              <span v-if="r.note"> · {{ r.note }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { api } from '../../shared/api';
import { ctx } from '../session';
import { fmt } from '../../shared/utils/formatters';
import { logisticsError } from '../logisticsUi';
import {
  PLAN_LABELS, PLAN_SHORT, PLANS, buildActualCostBody, diffText, forecastRowsFromGroups,
  layerText, normalizeCostsResponse, validateActualCost
} from '../hybridDispatchUi';

const props = defineProps({
  date: { type: String, required: true },
  groups: { type: Array, default: () => [] },
  windows: { type: Array, default: () => [] }
});

const rows = ref([]);
const loading = ref(false);
const loadError = ref('');
const ok = ref('');
const saving = ref(false);
const errors = reactive({});
const form = reactive({ window_key: '', plan: 'C', trunk_vnd: '', collection_vnd: '', carrier_vnd: '', gel_vnd: '', note: '' });

const windowOptions = computed(() => props.windows.filter((w) => w.window_key));
const displayRows = computed(() => (rows.value.length ? rows.value : forecastRowsFromGroups(props.groups)));

watch(() => form.window_key, (key) => {
  const g = props.groups.find((x) => x.window_key === key && x.plan);
  if (g) form.plan = g.plan;
});
watch(windowOptions, (opts) => {
  if (!form.window_key && opts.length) form.window_key = opts[0].window_key;
}, { immediate: true });

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    rows.value = normalizeCostsResponse(await api.ops.logistics.dispatchCosts(ctx.value, { date: props.date })).rows;
  } catch (e) {
    rows.value = [];
    loadError.value = logisticsError(e);
  } finally {
    loading.value = false;
  }
}
watch(() => props.date, load, { immediate: true });

async function save() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  Object.assign(errors, validateActualCost(form));
  if (Object.keys(errors).length) return;
  saving.value = true;
  ok.value = '';
  loadError.value = '';
  try {
    await api.ops.logistics.saveActualCost(ctx.value, buildActualCostBody({ ...form, delivery_date: props.date }));
    ok.value = `Đã lưu chi phí thực tế khung ${form.window_key}, phương án ${form.plan}, ngày ${props.date}.`;
    form.trunk_vnd = ''; form.collection_vnd = ''; form.carrier_vnd = ''; form.gel_vnd = ''; form.note = '';
    await load();
  } catch (e) {
    loadError.value = logisticsError(e);
  } finally {
    saving.value = false;
  }
}
</script>

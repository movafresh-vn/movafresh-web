<template>
  <section>
    <h1>Cấu hình Logistics hybrid</h1>
    <p class="ops-muted proc-note">
      Bốn phương án: <b>A</b> giao thẳng điểm tòa/điểm gom khách tập trung · <b>B</b> tuyến thẳng phân tán ≤ ngưỡng ·
      <b>C</b> hybrid qua điểm gom Quận 7 &gt; ngưỡng · <b>D</b> cross-dock/kho lạnh cố định khi vượt ngưỡng cao ổn định.
      Ngưỡng và giá sửa tại đây, mọi lần sửa đều ghi lịch sử. Giá để trống nghĩa là chưa có báo giá, không phải 0đ.
      Phương án D chỉ được xét khi đạt ngưỡng ổn định, hệ thống không tự thuê kho.
    </p>
    <p v-if="error" class="ops-error" role="alert" data-testid="hybrid-error">{{ error }}</p>
    <p v-if="ok" class="ops-ok" role="status" data-testid="hybrid-ok">{{ ok }}</p>
    <p v-if="loading" class="ops-muted">Đang tải cấu hình…</p>

    <template v-if="data">
      <section class="ops-card" aria-label="Ngưỡng phương án">
        <h2>Ngưỡng chuyển phương án A / B / C / D</h2>
        <form class="field-grid" novalidate @submit.prevent="saveConfig">
          <div>
            <label for="hc-cluster">A · Tối thiểu đơn cùng một điểm tòa/điểm gom khách (đơn/điểm)</label>
            <input id="hc-cluster" v-model.number="form.cluster_min_orders" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-cluster" />
            <p v-if="errors.cluster_min_orders" class="ops-error">{{ errors.cluster_min_orders }}</p>
          </div>
          <div>
            <label for="hc-threshold">B → C · Ngưỡng đơn phân tán (đơn/chuyến)</label>
            <input id="hc-threshold" v-model.number="form.threshold_b_to_c_orders" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-threshold" />
            <p class="ops-muted">≤ ngưỡng đi B tuyến thẳng, &gt; ngưỡng đi C hybrid qua điểm gom Quận 7.</p>
            <p v-if="errors.threshold_b_to_c_orders" class="ops-error">{{ errors.threshold_b_to_c_orders }}</p>
          </div>
          <div>
            <label for="hc-threshold-d">C → D · Ngưỡng khách/chuyến xét cross-dock/kho lạnh cố định</label>
            <input id="hc-threshold-d" v-model.number="form.threshold_c_to_d_orders" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-threshold-d" />
            <p v-if="errors.threshold_c_to_d_orders" class="ops-error">{{ errors.threshold_c_to_d_orders }}</p>
          </div>
          <div>
            <label for="hc-stable">D · Số chuyến liên tục vượt ngưỡng để coi là ổn định</label>
            <input id="hc-stable" v-model.number="form.crossdock_min_stable_trips" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-stable" />
            <p class="ops-muted">Chưa đủ ổn định thì vẫn đi C. Đạt ngưỡng chỉ mở việc xét thuê, không tự thuê kho.</p>
            <p v-if="errors.crossdock_min_stable_trips" class="ops-error">{{ errors.crossdock_min_stable_trips }}</p>
          </div>
          <div>
            <label for="hc-hyst">Biên trễ chống nhảy phương án (đơn)</label>
            <input id="hc-hyst" v-model.number="form.hysteresis_orders" class="ops-input" type="number" min="0" inputmode="numeric" />
            <p v-if="errors.hysteresis_orders" class="ops-error">{{ errors.hysteresis_orders }}</p>
          </div>
          <div>
            <label for="hc-auto">Tự chuyển phương án khi đạt ngưỡng</label>
            <select id="hc-auto" v-model="form.auto_switch_enabled" class="ops-input" data-testid="hc-auto">
              <option :value="true">Bật — tự chuyển tại chốt sổ</option>
              <option :value="false">Tắt — hệ thống chỉ đề xuất, người xác nhận</option>
            </select>
          </div>
          <div>
            <label for="hc-point-fee">Phí điểm gom Quận 7 (đ, để trống = chưa có báo giá)</label>
            <input id="hc-point-fee" v-model="form.collection_point_fee_vnd" class="ops-input" type="number" min="0" inputmode="numeric" placeholder="Chưa có báo giá" />
            <p v-if="errors.collection_point_fee_vnd" class="ops-error">{{ errors.collection_point_fee_vnd }}</p>
          </div>
          <div>
            <label for="hc-point-unit">Đơn vị phí điểm gom</label>
            <select id="hc-point-unit" v-model="form.collection_point_fee_unit" class="ops-input">
              <option value="trip">Theo chuyến</option>
              <option value="order">Theo đơn</option>
            </select>
          </div>
          <div>
            <label for="hc-labor">Nhân công chia hàng (đ/chuyến)</label>
            <input id="hc-labor" v-model.number="form.sorting_labor_vnd" class="ops-input" type="number" min="0" inputmode="numeric" />
            <p v-if="errors.sorting_labor_vnd" class="ops-error">{{ errors.sorting_labor_vnd }}</p>
          </div>
          <div>
            <label for="hc-gel">Gel/bao bì giữ lạnh (đ/đơn, để trống = chưa chốt)</label>
            <input id="hc-gel" v-model="form.gel_packaging_vnd" class="ops-input" type="number" min="0" inputmode="numeric" placeholder="Chưa chốt" />
            <p v-if="errors.gel_packaging_vnd" class="ops-error">{{ errors.gel_packaging_vnd }}</p>
          </div>
          <div>
            <label for="hc-reason">Lý do/nguồn sửa</label>
            <input id="hc-reason" v-model="form.reason" class="ops-input" placeholder="Ví dụ: báo giá nhà xe ngày…" />
          </div>
          <div><button class="ops-btn ops-btn-primary" type="submit" data-testid="hc-save">Lưu cấu hình ngưỡng</button></div>
        </form>
      </section>

      <section class="ops-card" aria-label="Bảng giá xe lạnh">
        <h2>Bảng giá xe lạnh theo phương án (sửa từng dòng)</h2>
        <div class="ops-table-wrap">
          <table class="ops-table">
            <thead><tr><th>Phương án/tuyến</th><th>Nhà cung cấp</th><th>Loại xe</th><th>Sức chứa</th><th>Giá</th><th>Nguồn</th><th>Hiệu lực</th><th></th></tr></thead>
            <tbody>
              <tr v-for="p in data.price_lines" :key="p.id">
                <td>{{ ROUTE_LABELS[p.route_kind] || p.route_kind }}</td>
                <td>{{ p.provider }}</td>
                <td>{{ p.vehicle_type }}</td>
                <td>{{ p.capacity_boxes ?? '—' }}</td>
                <td>{{ priceText(p, fmt) }}</td>
                <td>{{ p.source_note || '—' }}</td>
                <td>{{ p.effective_from || '—' }}</td>
                <td><button class="ops-btn" type="button" @click="editPrice(p)">Sửa</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <h3>{{ priceForm.id ? 'Sửa dòng giá' : 'Thêm dòng giá' }}</h3>
        <form class="field-grid" novalidate @submit.prevent="savePrice">
          <div>
            <label for="hp-route">Phương án/tuyến</label>
            <select id="hp-route" v-model="priceForm.route_kind" class="ops-input">
              <option v-for="(label, key) in ROUTE_LABELS" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          <div>
            <label for="hp-provider">Nhà cung cấp</label>
            <input id="hp-provider" v-model="priceForm.provider" class="ops-input" data-testid="hp-provider" />
            <p v-if="priceErrors.provider" class="ops-error">{{ priceErrors.provider }}</p>
          </div>
          <div>
            <label for="hp-vehicle">Loại xe</label>
            <input id="hp-vehicle" v-model="priceForm.vehicle_type" class="ops-input" />
            <p v-if="priceErrors.vehicle_type" class="ops-error">{{ priceErrors.vehicle_type }}</p>
          </div>
          <div>
            <label for="hp-cap">Sức chứa (hộp, để trống nếu chưa rõ)</label>
            <input id="hp-cap" v-model="priceForm.capacity_boxes" class="ops-input" type="number" min="1" inputmode="numeric" />
          </div>
          <div>
            <label for="hp-status">Trạng thái giá</label>
            <select id="hp-status" v-model="priceForm.price_status" class="ops-input">
              <option value="reference">Giá tham khảo</option>
              <option value="confirmed">Báo giá thật</option>
              <option value="no_quote">Chưa có báo giá</option>
            </select>
          </div>
          <div>
            <label for="hp-price">Giá (đ, để trống khi chưa có báo giá)</label>
            <input id="hp-price" v-model="priceForm.price_vnd" class="ops-input" type="number" min="1" inputmode="numeric" placeholder="Chưa có báo giá" data-testid="hp-price" />
            <p v-if="priceErrors.price_vnd" class="ops-error">{{ priceErrors.price_vnd }}</p>
          </div>
          <div>
            <label for="hp-unit">Đơn vị tính</label>
            <select id="hp-unit" v-model="priceForm.price_unit" class="ops-input">
              <option value="trip">Theo chuyến</option>
              <option value="km">Theo km</option>
              <option value="kg">Theo kg</option>
            </select>
          </div>
          <div>
            <label for="hp-effective">Ngày hiệu lực</label>
            <input id="hp-effective" v-model="priceForm.effective_from" class="ops-input" type="date" />
          </div>
          <div>
            <label for="hp-source">Nguồn báo giá</label>
            <input id="hp-source" v-model="priceForm.source_note" class="ops-input" placeholder="Số báo giá/ngày/nhà xe" />
          </div>
          <div>
            <button class="ops-btn ops-btn-primary" type="submit" data-testid="hp-save">Lưu dòng giá</button>
            <button v-if="priceForm.id" class="ops-btn" type="button" @click="resetPrice">Bỏ sửa, thêm dòng mới</button>
          </div>
        </form>
      </section>

      <section class="ops-card" aria-label="Hãng giao chặng cuối">
        <h2>Hãng giao chặng cuối + API + trần phí</h2>
        <p class="ops-muted">Chưa có tài khoản/API key và xác nhận văn bản nhận hộp mát 0–4°C thì hãng ở trạng thái chưa kết nối, chỉ ghi sự kiện tay, không tự đặt đơn.</p>
        <div v-for="c in data.carrier_settings" :key="c.carrier_key" class="carrier-row">
          <h3>{{ c.display_name }}</h3>
          <p class="ops-muted">{{ c.reference_price_note || '' }}</p>
          <form class="field-grid" novalidate @submit.prevent="saveCarrier(c)">
            <div>
              <label :for="`api-${c.carrier_key}`">Trạng thái API</label>
              <select :id="`api-${c.carrier_key}`" v-model="carrierForms[c.carrier_key].api_status" class="ops-input">
                <option v-for="(label, key) in API_STATUS_LABELS" :key="key" :value="key">{{ label }}</option>
              </select>
            </div>
            <div>
              <label :for="`max-${c.carrier_key}`">Trần phí tự đặt (đ/đơn, để trống = chưa đặt)</label>
              <input :id="`max-${c.carrier_key}`" v-model="carrierForms[c.carrier_key].max_fee_vnd" class="ops-input" type="number" min="1" inputmode="numeric" />
            </div>
            <div>
              <label :for="`note-${c.carrier_key}`">Dịch vụ được phép/ghi chú</label>
              <input :id="`note-${c.carrier_key}`" v-model="carrierForms[c.carrier_key].service_note" class="ops-input" />
            </div>
            <div><button class="ops-btn ops-btn-primary" type="submit">Lưu {{ c.display_name }}</button></div>
          </form>
        </div>
      </section>

      <section class="ops-card" aria-label="Lịch sử sửa cấu hình">
        <h2>Lịch sử sửa cấu hình/giá</h2>
        <p v-if="!data.history.length" class="ops-muted">Chưa có lần sửa nào.</p>
        <ul v-else>
          <li v-for="h in data.history" :key="h.id">
            {{ dt(h.created_at) }} · {{ h.actor_name || '—' }} · {{ h.entity }} {{ h.entity_id }}<span v-if="h.reason"> · {{ h.reason }}</span>
            <span class="ops-muted"> — {{ changeText(h.changes) }}</span>
          </li>
        </ul>
      </section>
    </template>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { api } from '../../../shared/api';
import { ctx } from '../../session';
import { fmt } from '../../../shared/utils/formatters';
import { logisticsError } from '../../logisticsUi';
import { API_STATUS_LABELS, ROUTE_LABELS, priceText, validateHybridConfig, validatePriceLine } from '../../hybridConfigUi';

const data = ref(null);
const loading = ref(true);
const error = ref('');
const ok = ref('');
const errors = reactive({});
const priceErrors = reactive({});
const form = reactive({});
const carrierForms = reactive({});
const blankPrice = () => ({ id: '', provider: '', vehicle_type: '', route_kind: 'factory_to_collection_point', capacity_boxes: '', price_vnd: '', price_unit: 'trip', price_status: 'no_quote', source_note: '', effective_from: '' });
const priceForm = reactive(blankPrice());

const dt = (v) => (v ? new Date(v).toLocaleString('vi-VN') : '—');
const numOrNull = (v) => (v === '' || v == null ? null : Number(v));
const changeText = (changes) => Object.entries(changes || {}).map(([k, v]) => `${k}: ${v.from ?? 'trống'} → ${v.to ?? 'trống'}`).join('; ');

function apply(d) {
  data.value = d;
  Object.assign(form, { ...d.config, collection_point_fee_vnd: d.config.collection_point_fee_vnd ?? '', gel_packaging_vnd: d.config.gel_packaging_vnd ?? '', reason: '' });
  for (const c of d.carrier_settings) {
    carrierForms[c.carrier_key] = { api_status: c.api_status, max_fee_vnd: c.max_fee_vnd ?? '', service_note: c.service_note || '' };
  }
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    apply(await api.ops.logistics.hybridConfig(ctx.value));
  } catch (e) {
    error.value = logisticsError(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

async function saveConfig() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  Object.assign(errors, validateHybridConfig(form));
  if (Object.keys(errors).length) { error.value = 'Kiểm tra lại các trường được đánh dấu.'; return; }
  error.value = ''; ok.value = '';
  try {
    apply(await api.ops.logistics.saveHybridConfig(ctx.value, {
      threshold_b_to_c_orders: Number(form.threshold_b_to_c_orders),
      auto_switch_enabled: form.auto_switch_enabled,
      cluster_min_orders: Number(form.cluster_min_orders),
      hysteresis_orders: Number(form.hysteresis_orders),
      threshold_c_to_d_orders: Number(form.threshold_c_to_d_orders),
      crossdock_min_stable_trips: Number(form.crossdock_min_stable_trips),
      collection_point_fee_vnd: numOrNull(form.collection_point_fee_vnd),
      collection_point_fee_unit: form.collection_point_fee_unit,
      sorting_labor_vnd: Number(form.sorting_labor_vnd),
      gel_packaging_vnd: numOrNull(form.gel_packaging_vnd),
      ...(form.reason ? { reason: form.reason } : {})
    }));
    ok.value = 'Đã lưu cấu hình ngưỡng A/B/C/D và ghi lịch sử sửa.';
  } catch (e) { error.value = logisticsError(e); }
}

function editPrice(p) {
  Object.assign(priceForm, { ...p, capacity_boxes: p.capacity_boxes ?? '', price_vnd: p.price_vnd ?? '', source_note: p.source_note || '', effective_from: p.effective_from || '' });
}
function resetPrice() { Object.assign(priceForm, blankPrice()); }

async function savePrice() {
  Object.keys(priceErrors).forEach((k) => delete priceErrors[k]);
  Object.assign(priceErrors, validatePriceLine(priceForm));
  if (Object.keys(priceErrors).length) { error.value = 'Kiểm tra lại dòng giá được đánh dấu.'; return; }
  error.value = ''; ok.value = '';
  try {
    apply(await api.ops.logistics.saveHybridPriceLine(ctx.value, {
      ...(priceForm.id ? { id: priceForm.id } : {}),
      provider: priceForm.provider.trim(),
      vehicle_type: priceForm.vehicle_type.trim(),
      route_kind: priceForm.route_kind,
      capacity_boxes: numOrNull(priceForm.capacity_boxes),
      price_vnd: numOrNull(priceForm.price_vnd),
      price_unit: priceForm.price_unit,
      price_status: priceForm.price_status,
      source_note: priceForm.source_note || null,
      effective_from: priceForm.effective_from || null,
      is_active: true
    }));
    resetPrice();
    ok.value = 'Đã lưu dòng giá và ghi lịch sử sửa.';
  } catch (e) { error.value = logisticsError(e); }
}

async function saveCarrier(c) {
  const f = carrierForms[c.carrier_key];
  error.value = ''; ok.value = '';
  if (f.max_fee_vnd !== '' && (!Number.isInteger(Number(f.max_fee_vnd)) || Number(f.max_fee_vnd) <= 0)) {
    error.value = `Trần phí ${c.display_name} phải là số nguyên lớn hơn 0, hoặc để trống.`;
    return;
  }
  try {
    apply(await api.ops.logistics.saveHybridCarrier(ctx.value, {
      key: c.carrier_key,
      api_status: f.api_status,
      max_fee_vnd: numOrNull(f.max_fee_vnd),
      service_note: f.service_note || null
    }));
    ok.value = `Đã lưu cấu hình hãng ${c.display_name}.`;
  } catch (e) { error.value = logisticsError(e); }
}
</script>

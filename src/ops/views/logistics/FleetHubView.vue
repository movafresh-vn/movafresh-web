<template>
  <section>
    <h1>Đội xe Shipper &amp; điểm tập kết 0–4°C</h1>
    <p class="ops-muted proc-note">
      Quản lý đội shipper, thùng giữ lạnh 0–4°C, tải trọng tối đa 30 kg/xe máy, cụm điểm tập kết TP.HCM (Thủ Đức Bắc &amp; An Phú / Cát Lái) và trục thời gian chuẩn BMT → TP.HCM.
      Tuyệt đối không dùng GHN / GHTK / Shopee Xpress cho thịt tươi; cụm cao cấp giao bằng shipper riêng.
    </p>
    <p v-if="error" class="ops-error" role="alert" data-testid="fh-error">{{ error }}</p>
    <p v-if="ok" class="ops-ok" role="status" data-testid="fh-ok">{{ ok }}</p>

    <section class="ops-card" aria-label="Danh sách đội shipper">
      <div class="head-row">
        <h2 class="plan-h2">Đội shipper &amp; phương tiện chặng cuối ({{ shippers.length }})</h2>
        <button v-if="canEdit && !showForm" class="ops-btn ops-btn-primary ops-btn-small" type="button" data-testid="fh-add-btn" @click="startCreate">Thêm shipper / xe</button>
      </div>

      <form v-if="showForm && canEdit" class="fh-form" novalidate data-testid="fh-form" @submit.prevent="saveShipper">
        <h3>{{ editId ? `Sửa shipper ${editId}` : 'Thêm shipper / phương tiện mới' }}</h3>
        <div class="field-grid">
          <div><label for="sh-name">Tên shipper / xe</label><input id="sh-name" v-model="form.name" class="ops-input" required data-testid="fh-name" /></div>
          <div><label for="sh-phone">SĐT</label><input id="sh-phone" v-model="form.phone" class="ops-input" /></div>
          <div>
            <label for="sh-mode">Loại hình</label>
            <select id="sh-mode" v-model="form.fleet_mode" class="ops-input" data-testid="fh-mode">
              <option v-for="(lbl, k) in FLEET_MODE" :key="k" :value="k">{{ lbl }}</option>
            </select>
          </div>
          <div><label for="sh-plate">Biển số</label><input id="sh-plate" v-model="form.license_plate" class="ops-input" placeholder="59X3-..." /></div>
          <div><label for="sh-cap">Sức chở (thùng/chuyến)</label><input id="sh-cap" v-model.number="form.capacity_boxes" class="ops-input" type="number" min="1" max="200" /></div>
          <div><label for="sh-kg">Tải tối đa (kg)</label><input id="sh-kg" v-model.number="form.max_weight_kg" class="ops-input" type="number" min="1" max="5000" data-testid="fh-maxkg" /></div>
          <div><label for="sh-zones">Khu ưu tiên (Z1, Z2...)</label><input id="sh-zones" v-model="form.zonesText" class="ops-input" placeholder="Z1, Z2" /></div>
          <div><label for="sh-notes">Ghi chú</label><input id="sh-notes" v-model="form.notes" class="ops-input" /></div>
        </div>
        <div class="fh-checks">
          <label class="check-row"><input v-model="form.has_cold_box_0_4c" type="checkbox" /><span>Có thùng cách nhiệt 0–4°C &amp; đá gel</span></label>
          <label class="check-row"><input v-model="form.is_dedicated_team" type="checkbox" /><span>Shipper đội riêng Mova Fresh (đủ chuẩn cụm cao cấp)</span></label>
          <label class="check-row"><input v-model="form.active" type="checkbox" /><span>Đang hoạt động</span></label>
        </div>
        <div class="btn-row">
          <button class="ops-btn ops-btn-primary" type="submit" data-testid="fh-save">{{ editId ? 'Cập nhật' : 'Tạo shipper' }}</button>
          <button class="ops-btn" type="button" @click="showForm = false">Hủy</button>
        </div>
      </form>

      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="fh-table">
          <thead>
            <tr>
              <th>Mã</th><th>Tên &amp; Biển số</th><th>Loại hình</th><th class="r">Tải tối đa</th><th>Thùng 0–4°C</th><th>Đội</th><th>Khu</th><th>Trạng thái</th><th v-if="canEdit"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in shippers" :key="s.id" :data-shipper-row="s.id">
              <td class="mono">{{ s.id }}</td>
              <td><strong>{{ s.name }}</strong><small class="ops-muted">{{ s.licensePlate || s.phone || '—' }}</small></td>
              <td>{{ FLEET_MODE[s.fleetMode] || s.fleetMode }}</td>
              <td class="r">{{ s.capacityBoxes }} thùng<small class="ops-muted">{{ s.maxWeightKg }} kg</small></td>
              <td><span class="ops-pill" :class="s.hasColdBox04c ? 'ops-pill-ok' : 'ops-pill-bad'">{{ s.hasColdBox04c ? 'Đạt 0–4°C' : 'Thiếu thùng lạnh' }}</span></td>
              <td>{{ s.isDedicatedTeam ? 'Đội riêng' : 'App đối tác' }}</td>
              <td>{{ (s.preferredZones || []).join(', ') || 'Chung' }}</td>
              <td><span class="ops-pill" :class="s.active ? 'ops-pill-ok' : 'ops-pill-warn'">{{ s.active ? 'Hoạt động' : 'Tạm ngưng' }}</span></td>
              <td v-if="canEdit" class="fh-row-actions">
                <button class="ops-btn ops-btn-small" type="button" @click="startEdit(s)">Sửa</button>
                <button class="ops-btn ops-btn-small" type="button" @click="toggleActive(s)">{{ s.active ? 'Tắt' : 'Bật' }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <PlanScheduleHubCard :plan="plan" :warnings="warnings" :can-edit="canEdit" @save-hub="saveHub" @save-pricing="savePricing" />
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { api } from '../../../shared/api';
import { ctx, session } from '../../session';
import { useLive } from '../../useLive';
import { FLEET_MODE, logisticsError } from '../../logisticsUi';
import PlanScheduleHubCard from '../../components/PlanScheduleHubCard.vue';

const shippers = ref([]);
const plan = ref(null);
const warnings = ref([]);
const error = ref('');
const ok = ref('');
const showForm = ref(false);
const editId = ref('');

const form = reactive({
  name: '',
  phone: '',
  fleet_mode: 'shift_6h',
  vehicle_type: 'motorbike_insulated',
  license_plate: '',
  capacity_boxes: 8,
  max_weight_kg: 30,
  has_cold_box_0_4c: true,
  is_dedicated_team: true,
  active: true,
  zonesText: 'Z1, Z2',
  notes: ''
});

const canEdit = computed(() => Boolean(session.value && ['dispatch', 'admin'].includes(session.value.role)));

async function load() {
  try {
    const [sRes, pRes] = await Promise.all([api.ops.logistics.shippers(ctx.value), api.ops.logistics.planConfig(ctx.value)]);
    shippers.value = sRes.shippers || [];
    plan.value = pRes.config || null;
    warnings.value = pRes.warnings || [];
  } catch (e) {
    error.value = logisticsError(e);
  }
}
useLive(load, { every: 8000 });

function startCreate() {
  editId.value = '';
  Object.assign(form, {
    name: '', phone: '', fleet_mode: 'shift_6h', vehicle_type: 'motorbike_insulated', license_plate: '',
    capacity_boxes: 8, max_weight_kg: 30, has_cold_box_0_4c: true, is_dedicated_team: true, active: true, zonesText: 'Z1, Z2', notes: ''
  });
  showForm.value = true;
}

function startEdit(s) {
  editId.value = s.id;
  Object.assign(form, {
    name: s.name, phone: s.phone || '', fleet_mode: s.fleetMode, vehicle_type: s.vehicleType || 'motorbike_insulated',
    license_plate: s.licensePlate || '', capacity_boxes: s.capacityBoxes, max_weight_kg: s.maxWeightKg,
    has_cold_box_0_4c: s.hasColdBox04c, is_dedicated_team: s.isDedicatedTeam, active: s.active,
    zonesText: (s.preferredZones || []).join(', '), notes: s.notes || ''
  });
  showForm.value = true;
}

async function saveShipper() {
  error.value = '';
  ok.value = '';
  const zones = form.zonesText.split(',').map((z) => z.trim()).filter(Boolean);
  const vType = form.fleet_mode === 'van_500kg' ? 'van_500kg' : form.fleet_mode === 'reefer_van' ? 'reefer_van' : 'motorbike_insulated';
  const payload = {
    name: form.name, phone: form.phone, fleet_mode: form.fleet_mode, vehicle_type: vType,
    license_plate: form.license_plate, capacity_boxes: Number(form.capacity_boxes) || 8, max_weight_kg: Number(form.max_weight_kg) || 30,
    has_cold_box_0_4c: form.has_cold_box_0_4c, is_dedicated_team: form.is_dedicated_team, active: form.active,
    preferred_zones: zones, notes: form.notes
  };
  try {
    if (editId.value) await api.ops.logistics.updateShipper(ctx.value, { id: editId.value, ...payload });
    else await api.ops.logistics.createShipper(ctx.value, payload);
    ok.value = editId.value ? `Đã cập nhật shipper ${editId.value}.` : 'Đã thêm shipper mới vào đội 0–4°C.';
    showForm.value = false;
  } catch (e) {
    error.value = logisticsError(e);
  }
  await load();
}

async function toggleActive(s) {
  error.value = '';
  ok.value = '';
  try {
    await api.ops.logistics.updateShipper(ctx.value, { id: s.id, active: !s.active });
    ok.value = `${s.name}: ${!s.active ? 'đã bật lại' : 'đã tạm ngưng'}.`;
  } catch (e) {
    error.value = logisticsError(e);
  }
  await load();
}

async function saveHub(code, patch) {
  error.value = '';
  ok.value = '';
  try {
    await api.ops.logistics.savePlanConfig(ctx.value, { hubs: { [code]: patch } });
    ok.value = 'Đã lưu cấu hình Hub & kiểm định 0–4°C.';
  } catch (e) {
    error.value = logisticsError(e);
  }
  await load();
}

async function savePricing(pricingPatch) {
  error.value = '';
  ok.value = '';
  try {
    await api.ops.logistics.savePlanConfig(ctx.value, { pricing: pricingPatch });
    ok.value = 'Đã cập nhật trạng thái báo giá toàn tuyến.';
  } catch (e) {
    error.value = logisticsError(e);
  }
  await load();
}
</script>

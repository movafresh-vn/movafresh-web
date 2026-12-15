<template>
  <section class="load">
    <div class="ops-noprint">
      <h1>Xuất xe</h1>
      <p class="ops-muted">Quét hoặc tích từng thùng lên xe, ghi nhiệt độ thùng xe và số niêm phong rồi xuất bến. Thiếu thùng thì hệ thống cảnh báo.</p>
    </div>

    <template v-if="tripInfo">
      <section class="ops-card ops-noprint" aria-label="Lên xe">
        <h2>{{ tripInfo.label }} · xe rời theo lịch {{ fmtDeadline(new Date(tripInfo.departAt)) }} <small class="ops-muted">{{ loadedCount }} / {{ rows.length }} thùng đã lên xe</small></h2>
        <div class="ops-bar-track"><div class="ops-bar-fill" :style="{ width: pct + '%' }"></div></div>

        <form v-if="!state.departedAt" class="scan-form" @submit.prevent="scanSubmit">
          <label for="scan">Quét hoặc nhập mã đơn rồi bấm Enter</label>
          <div class="scan-row">
            <input id="scan" ref="scanEl" v-model="form.scan" class="ops-input" autocomplete="off" autocapitalize="characters" placeholder="MV-261221-0001" data-testid="scan" />
            <button class="ops-btn ops-btn-primary" type="submit" data-testid="scan-go">Lên xe</button>
          </div>
          <p v-if="form.scanMsg" class="scan-msg" :class="form.scanOk ? 'ops-ok' : 'ops-error'" role="status" data-testid="scan-msg">{{ form.scanMsg }}</p>
        </form>

        <ul class="load-list" data-testid="load-list">
          <li v-for="r in rows" :key="r.list.orderId" class="load-row" :class="{ on: r.loadedAt }" :data-order="r.list.orderId">
            <div class="load-info">
              <strong class="mono">{{ r.list.orderId }}</strong>
              <span class="ops-muted">{{ zoneName(r.list.zoneId) }} · {{ slotLabel(r.list.zoneId, r.list.slotId) }}</span>
              <span v-if="!r.packed" class="ops-pill ops-pill-bad">Chưa đóng thùng</span>
              <span v-else-if="r.loadedAt" class="ops-pill ops-pill-ok">Đã lên xe</span>
              <span v-else class="ops-pill ops-pill-warn">Chờ lên xe</span>
              <span v-if="r.pending" class="ops-pill ops-pill-warn" data-testid="row-unsent">chưa gửi</span>
            </div>
            <button
              class="ops-btn load-btn" :class="{ 'ops-btn-primary': !r.loadedAt }" :disabled="!!state.departedAt || (!r.packed && !r.loadedAt)" data-testid="load-btn"
              @click="toggle(r)"
            >{{ r.loadedAt ? 'Bỏ khỏi xe' : 'Lên xe' }}</button>
          </li>
          <li v-if="!rows.length" class="ops-muted">Chuyến này chưa có thùng.</li>
        </ul>

        <div v-if="missing.length && !state.departedAt" class="alert alert-warn" role="alert" data-testid="missing-warning">
          <strong>Thiếu {{ missing.length }} thùng chưa lên xe:</strong>
          {{ missing.map((m) => m.list.orderId).join(', ') }}
        </div>
      </section>

      <section v-if="!state.departedAt" class="ops-card ops-noprint" aria-label="Xuất xe">
        <h2>Xuất bến</h2>
        <div class="field-row">
          <div>
            <label for="d-temp">Nhiệt độ thùng xe ngăn mát (°C, bắt buộc)</label>
            <input id="d-temp" v-model="form.tempC" class="ops-input" type="number" inputmode="decimal" step="0.1" data-testid="d-temp" />
            <p class="help">Ngưỡng ngăn mát {{ chillMin }}–{{ chillMax }}°C.</p>
          </div>
          <div>
            <label for="d-temp-frozen">Nhiệt độ ngăn đông (°C, {{ frozenBagsLoaded > 0 ? `bắt buộc — có ${frozenBagsLoaded} túi đông đã lên xe` : 'tùy chọn — chưa có túi đông lên xe' }})</label>
            <input id="d-temp-frozen" v-model="form.frozenTempC" class="ops-input" type="number" inputmode="decimal" step="0.1" data-testid="d-temp-frozen" />
            <p class="help" :class="{ 'ops-error': frozenTempCheck && Number(form.frozenTempC) > frozenMax }">Ngưỡng ngăn đông ≤ {{ frozenMax }}°C.</p>
          </div>
          <div>
            <label for="d-seal">Số niêm phong</label>
            <input id="d-seal" v-model="form.sealNo" class="ops-input" autocomplete="off" data-testid="d-seal" />
          </div>
          <div>
            <label for="d-driver">Tên tài xế</label>
            <input id="d-driver" v-model="form.driverName" class="ops-input" autocomplete="off" data-testid="d-driver" />
          </div>
          <div>
            <label for="d-plate">Biển số xe</label>
            <input id="d-plate" v-model="form.vehiclePlate" class="ops-input" autocomplete="off" autocapitalize="characters" placeholder="51C-123.45" data-testid="d-plate" />
          </div>
        </div>
        <template v-if="early.isEarly">
          <p class="ops-error" role="alert" data-testid="d-early-warn">{{ earlyWarningText(early, { now: serverNow(), kind: 'truck' }) }}</p>
          <label class="check-row">
            <input v-model="form.confirmEarly" type="checkbox" data-testid="d-early-confirm" />
            <span>Xác nhận xuất bến sớm hơn lịch</span>
          </label>
          <label for="d-early-reason">Lý do xuất bến sớm (bắt buộc)</label>
          <input id="d-early-reason" v-model="form.earlyReason" class="ops-input" autocomplete="off" data-testid="d-early-reason" />
        </template>
        <label>Ảnh thùng xe và nhiệt kế (bắt buộc)</label>
        <PhotoInput v-model="form.photo" label="Chụp ảnh thùng xe + nhiệt kế" testid="d-photo" />
        <p class="ops-muted">Giờ xuất ghi tự động lúc bấm Xuất xe (theo đồng hồ nghiệp vụ). Thùng xe lạnh phải từ {{ chillMax }}°C trở xuống.</p>
        <p v-if="tempCheck && (Number(form.tempC) > chillMax || Number(form.tempC) < chillMin)" class="ops-error" role="alert" data-testid="d-temp-breach">Cảnh báo nhiệt độ vượt ngưỡng: ngăn mát {{ form.tempC }}°C ngoài ngưỡng {{ chillMin }}–{{ chillMax }}°C. Kiểm tra máy lạnh trước khi xuất; nếu vẫn xuất, hệ thống ghi cảnh báo cho QC.</p>
        <p v-if="frozenTempCheck && Number(form.frozenTempC) > frozenMax" class="ops-error" role="alert" data-testid="d-temp-frozen-breach">Cảnh báo nhiệt độ vượt ngưỡng: ngăn đông {{ form.frozenTempC }}°C trên ngưỡng ≤ {{ frozenMax }}°C. Kiểm tra máy lạnh trước khi xuất; nếu vẫn xuất, hệ thống ghi cảnh báo cho QC.</p>
        <label v-if="missing.length" class="check-row">
          <input v-model="form.confirmMissing" type="checkbox" data-testid="confirm-missing" />
          <span>Vẫn xuất xe, thiếu {{ missing.length }} thùng</span>
        </label>
        <p v-if="form.error" class="ops-error" role="alert" data-testid="d-error">{{ form.error }}</p>
        <button class="ops-btn ops-btn-primary ops-btn-block" data-testid="depart" @click="depart">Xuất xe</button>
      </section>

      <section v-else class="ops-card ops-noprint" aria-label="Đã xuất xe">
        <h2><span class="ops-pill ops-pill-ok">ĐÃ XUẤT BẾN</span> lúc {{ fmtDeadline(new Date(state.departedAt)) }}</h2>
        <p>Nhiệt độ thùng xe {{ state.tempC }}°C · niêm phong <strong class="mono">{{ state.sealNo }}</strong><template v-if="driverText"> · tài xế {{ driverText }}</template>
          <span v-if="state.tempOk === false" class="ops-pill ops-pill-bad">vượt {{ chillMax }}°C</span></p>
        <div v-if="state.photo" class="depart-photo-wrap">
          <PhotoThumbnail :photo="state.photo" alt="Ảnh thùng xe và nhiệt kế" cls="receipt-photo" />
        </div>
        <p v-if="state.missing.length" class="ops-error">Thiếu {{ state.missing.length }} thùng khi xuất: {{ state.missing.join(', ') }}</p>
      </section>

      <section v-if="loadedCount" class="ops-card ops-noprint">
        <div class="ops-actions">
          <button class="ops-btn" data-testid="show-manifest" @click="form.manifest = !form.manifest">{{ form.manifest ? 'Ẩn bảng kê' : 'Xem bảng kê chuyến' }}</button>
        </div>
      </section>

      <section v-if="form.manifest && loadedCount" class="ops-card ops-print-block manifest" data-testid="manifest">
        <div class="ops-actions ops-noprint"><button class="ops-btn ops-btn-primary" data-testid="print-manifest" @click="printManifest">In bảng kê</button></div>
        <h2 class="manifest-title">BẢNG KÊ CHUYẾN XE · {{ tripInfo.label }}</h2>
        <dl class="sheet-meta manifest-meta">
          <div><dt>Ngày giao</dt><dd>{{ fmtDay(selDay) }}</dd></div>
          <div><dt>Xe rời theo lịch</dt><dd>{{ fmtDeadline(new Date(tripInfo.departAt)) }}</dd></div>
          <div><dt>Giờ xuất</dt><dd>{{ state.departedAt ? fmtDeadline(new Date(state.departedAt)) : 'Chưa xuất' }}</dd></div>
          <div><dt>Nhiệt độ thùng xe</dt><dd>{{ state.tempC != null ? `${state.tempC}°C` : '—' }}</dd></div>
          <div><dt>Số niêm phong</dt><dd>{{ state.sealNo || '—' }}</dd></div>
          <div><dt>Tài xế / biển số</dt><dd>{{ driverText || '—' }}</dd></div>
          <div><dt>Số thùng</dt><dd>{{ loadedCount }} / {{ rows.length }}</dd></div>
        </dl>
        <table class="sheet-table">
          <thead><tr><th>#</th><th>Mã đơn</th><th>Khu</th><th>Khung giờ</th><th class="r">Túi mát (xanh lá)</th><th class="r">Túi đông (xanh dương)</th><th class="r">Túi thường</th></tr></thead>
          <tbody>
            <tr v-for="(r, i) in loadedRows" :key="r.list.orderId">
              <td>{{ i + 1 }}</td><td class="mono">{{ r.list.orderId }}</td><td>{{ zoneName(r.list.zoneId) }}</td><td>{{ slotLabel(r.list.zoneId, r.list.slotId) }}</td>
              <td class="r">{{ r.list.bagsByTemp.chill }}</td><td class="r">{{ r.list.bagsByTemp.frozen }}</td><td class="r">{{ r.list.bagsByTemp.ambient }}</td>
            </tr>
          </tbody>
          <tfoot><tr><td colspan="4"><strong>Cộng</strong></td><td class="r">{{ sumTemp('chill') }}</td><td class="r">{{ sumTemp('frozen') }}</td><td class="r">{{ sumTemp('ambient') }}</td></tr></tfoot>
        </table>
        <p v-if="(state.departedAt ? state.missing : missing.map((m) => m.list.orderId)).length" class="manifest-missing">
          Thiếu: {{ (state.departedAt ? state.missing : missing.map((m) => m.list.orderId)).join(', ') }}
        </p>
      </section>
    </template>
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { fmtDay, fmtDeadline, serverNow } from '../../../shared/utils/time';
import { BUSINESS } from '../../../shared/config/business';
import { boxProgress } from '../../../shared/domain/factory';
import { apply, hasUnsent } from '../../queue';
import { boxes, loadState as state, scope, selDay, slotLabel, tripInfo, tripOrders, zoneName } from '../../factoryStore';
import { hhmm } from '../../format';
import PhotoInput from '../../components/PhotoInput.vue';
import PhotoThumbnail from '../../components/PhotoThumbnail.vue';
import { checkDepart, departOp } from '../../departRules';
import { earlyCheck, earlyGateError, earlyWarningText } from '../../improve';
import { tripForm } from '../../tripForms';

const chillMax = BUSINESS.temperature.chill.max;
const chillMin = BUSINESS.temperature.chill.min;
const frozenMax = BUSINESS.temperature.frozen.max;
// Biểu mẫu theo từng chuyến (scope = ngày|chuyến): đổi chuyến không mang
// nhiệt độ / niêm phong / ảnh / xác nhận thiếu của chuyến này sang chuyến kia.
const FORM_DEFAULTS = { scan: '', scanMsg: '', scanOk: false, tempC: '', frozenTempC: '', sealNo: '', driverName: '', vehiclePlate: '', confirmEarly: false, earlyReason: '', photo: '', confirmMissing: false, error: '', manifest: false };
const forms = reactive({});
const form = computed(() => tripForm(forms, scope.value, FORM_DEFAULTS));
const scanEl = ref(null);

const rows = computed(() =>
  boxes.value.map(({ list, box, loadedAt }) => ({
    list, box, loadedAt,
    packed: boxProgress(list, box).packed,
    pending: hasUnsent((a) => a.type === 'load' && a.orderId === list.orderId)
  }))
);
const loadedRows = computed(() => rows.value.filter((r) => r.loadedAt));
const loadedCount = computed(() => loadedRows.value.length);
const missing = computed(() => rows.value.filter((r) => !r.loadedAt));
const pct = computed(() => (rows.value.length ? Math.round((loadedCount.value / rows.value.length) * 100) : 0));
const tempCheck = computed(() => form.value.tempC !== '' && Number.isFinite(Number(form.value.tempC)));
const frozenTempCheck = computed(() => form.value.frozenTempC !== '' && form.value.frozenTempC != null && Number.isFinite(Number(form.value.frozenTempC)));
const frozenBagsLoaded = computed(() => loadedRows.value.reduce((s, r) => s + (r.list.bagsByTemp.frozen || 0), 0));
const sumTemp = (t) => loadedRows.value.reduce((s, r) => s + r.list.bagsByTemp[t], 0);
// Xuất bến sớm hơn lịch quá 60 phút: chặn mềm (xác nhận + lý do bắt buộc),
// tính theo giờ nghiệp vụ của máy chủ và giờ rời lịch của chuyến.
const early = computed(() => earlyCheck({
  kind: 'truck',
  now: serverNow(),
  scheduledAt: tripInfo.value ? tripInfo.value.departAt : null
}));
const driverText = computed(() => {
  const name = state.value.driverName || state.value.driver_name || '';
  const plate = state.value.vehiclePlate || state.value.vehicle_plate || '';
  return [name, plate].filter(Boolean).join(' · ');
});

function load(orderId, loaded) {
  apply('load', { scope: scope.value, orderId, loaded });
}
const toggle = (r) => load(r.list.orderId, !r.loadedAt);

function scanSubmit() {
  const code = form.value.scan.trim().toUpperCase().replace(/^MOVA-BOX[:/]/, '');
  form.value.scan = '';
  if (!code) { form.value.scanOk = false; form.value.scanMsg = 'Nhập hoặc quét mã đơn trước.'; return; }
  const r = rows.value.find((x) => x.list.orderId.toUpperCase() === code);
  form.value.scanOk = false;
  if (!r) form.value.scanMsg = `${code}: không thuộc ${tripInfo.value.label} ngày này.`;
  else if (!r.packed) form.value.scanMsg = `${r.list.orderId}: thùng chưa đóng xong, không lên xe được.`;
  else if (r.loadedAt) form.value.scanMsg = `${r.list.orderId}: đã lên xe rồi.`;
  else {
    load(r.list.orderId, true);
    form.value.scanOk = true;
    form.value.scanMsg = `${r.list.orderId}: đã lên xe (${zoneName(r.list.zoneId)}).`;
  }
  if (scanEl.value) scanEl.value.focus();
}

function depart() {
  form.value.error = '';
  const bad = checkDepart({
    tempC: form.value.tempC, frozenTempC: form.value.frozenTempC, frozenBags: frozenBagsLoaded.value,
    sealNo: form.value.sealNo, photo: form.value.photo,
    loadedCount: loadedCount.value, missingCount: missing.value.length, confirmMissing: form.value.confirmMissing,
    driverName: form.value.driverName, vehiclePlate: form.value.vehiclePlate
  });
  if (bad) return (form.value.error = bad);
  const gate = earlyGateError(early.value, { confirmEarly: form.value.confirmEarly, earlyReason: form.value.earlyReason });
  if (gate) return (form.value.error = gate);
  // Rule 7: sổ bàn giao chuỗi lạnh = nhiệt độ + ảnh + giờ. Ảnh (data URL) được hàng đợi tải lên kho trước khi gửi thao tác.
  apply('depart', departOp({
    scope: scope.value, tempC: form.value.tempC, frozenTempC: form.value.frozenTempC, sealNo: form.value.sealNo, photo: form.value.photo, confirmMissing: form.value.confirmMissing,
    driverName: form.value.driverName, vehiclePlate: form.value.vehiclePlate,
    confirmEarly: early.value.isEarly && form.value.confirmEarly,
    earlyReason: form.value.earlyReason,
    expected: tripOrders.value.map((o) => o.orderId)
  }));
  form.value.photo = '';
  form.value.manifest = true;
}

function printManifest() {
  window.print();
}
</script>

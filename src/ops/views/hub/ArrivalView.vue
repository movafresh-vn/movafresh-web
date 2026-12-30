<template>
  <section>
    <h1>Nhận xe lạnh từ nhà máy đối tác KCN Hiệp Phước</h1>
    <p class="ops-muted proc-note">
      Đối chiếu từng thùng với bảng kê của xưởng: quét hoặc tích thùng nhận được. Thùng có trong bảng kê mà không về là <b>thiếu</b>, thùng không có trong bảng kê là <b>thừa</b>, thùng về bị hư là <b>hỏng</b>.
      Đo nhiệt độ, chụp ảnh rồi chốt. Thiếu và hỏng thành ngoại lệ cho điều phối xử lý.
    </p>
    <p v-if="error" class="ops-error" role="alert" data-testid="arr-error">{{ error }}</p>
    <p v-if="okMsg" class="ops-ok" role="status" data-testid="arr-ok">{{ okMsg }}</p>

    <section v-if="data && data.days.length" class="ops-card ops-noprint chips-card" aria-label="Ngày giao và chuyến xe">
      <div class="daytrip-row">
        <span class="daytrip-label">Ngày giao</span>
        <div class="chips">
          <button v-for="d in data.days" :key="d" class="chip" :class="{ on: d === data.day }" :data-day="d" @click="pickDay(d)">{{ shortDay(d) }}</button>
        </div>
      </div>
      <div class="daytrip-row">
        <span class="daytrip-label">Chuyến xe</span>
        <div class="chips">
          <button v-for="t in data.trips" :key="t.scope" class="chip" :class="{ on: cur && t.scope === cur.scope }" :data-trip="t.tripId" @click="selTrip = t.tripId">
            {{ t.label }} <small>{{ t.manifest.length }} thùng</small><em v-if="t.closed" class="chip-tag">đã nhận xong</em>
          </button>
        </div>
      </div>
    </section>
    <section v-else-if="data" class="ops-card" data-testid="arr-none">
      <h2>Chưa có xe nào xuất bến</h2>
      <p class="ops-muted">Xe lạnh xuất bến từ nhà máy đối tác KCN Hiệp Phước (màn Xuất xe của xưởng) thì bảng kê hiện ở đây.</p>
    </section>

    <template v-if="cur">
      <section class="ops-card" aria-label="Thông tin chuyến xe">
        <div class="head-row">
          <h2 class="plan-h2">{{ cur.label }} · xuất bến {{ dt(cur.departedAt) }}</h2>
          <span class="ops-pill" :class="cur.closed ? 'ops-pill-ok' : 'ops-pill-warn'">{{ cur.closed ? 'Đã chốt nhận xe' : 'Đang nhận' }}</span>
        </div>
        <dl class="kv">
          <div><dt>Nhiệt độ lúc xuất xưởng</dt><dd>{{ tempText(cur.tempC) }} <span v-if="!cur.tempOk" class="ops-pill ops-pill-bad">vượt ngưỡng</span></dd></div>
          <div><dt>Số niêm phong</dt><dd class="mono">{{ cur.sealNo }}</dd></div>
          <div><dt>Tài xế / biển số</dt><dd>{{ driverText || 'Chưa ghi tài xế / biển số' }}</dd></div>
          <div><dt>Thùng trên bảng kê</dt><dd>{{ cur.manifest.length }}</dd></div>
        </dl>
        <p v-if="cur.expectedMissing.length" class="ops-error">Xưởng xuất bến thiếu {{ cur.expectedMissing.length }} thùng: {{ cur.expectedMissing.join(', ') }}</p>
      </section>

      <template v-if="!cur.closed">
        <section class="ops-card" aria-label="Quét thùng">
          <div class="head-row">
            <h2 class="plan-h2">Tích thùng nhận được <small class="ops-muted" data-testid="arr-counts">Đã nhận {{ counts.ok }} · Hỏng {{ counts.damaged }} · Chưa nhận {{ missing.length }} / {{ cur.manifest.length }} thùng</small></h2>
            <button class="ops-btn ops-btn-small" type="button" data-testid="arr-all" @click="tickAll">Tích hết thùng chưa nhận</button>
          </div>
          <div class="ops-bar-track"><div class="ops-bar-fill" :style="{ width: pct + '%' }"></div></div>
          <form class="scan-form" @submit.prevent="scan">
            <label for="arr-scan">Quét hoặc nhập mã thùng rồi bấm Enter (mã không có trong bảng kê sẽ ghi là thừa)</label>
            <div class="scan-row">
              <input id="arr-scan" v-model="form.code" class="ops-input" autocomplete="off" autocapitalize="characters" placeholder="MV-261221-0001" data-testid="arr-scan" />
              <button class="ops-btn ops-btn-primary" type="submit" data-testid="arr-scan-go">Nhận</button>
            </div>
            <p v-if="form.scanMsg" class="scan-msg" :class="form.scanOk ? 'ops-ok' : 'ops-error'" role="status" data-testid="arr-scan-msg">{{ form.scanMsg }}</p>
          </form>

          <ul class="load-list" data-testid="arr-list">
            <li v-for="m in cur.manifest" :key="m.orderId" class="load-row" :class="{ on: m.state === 'ok', bad: m.state === 'damaged' }" :data-order="m.orderId">
              <div class="load-info">
                <strong class="mono">{{ m.orderId }}</strong>
                <span class="ops-muted">{{ m.zoneName }} · {{ m.slotLabel }}</span>
                <span v-if="m.seafood" class="ops-pill">có hải sản</span>
                <span v-if="m.state === 'ok'" class="ops-pill ops-pill-ok">Đã nhận</span>
                <span v-else-if="m.state === 'damaged'" class="ops-pill ops-pill-bad">Hỏng</span>
                <span v-else class="ops-pill ops-pill-warn">Chưa nhận</span>
              </div>
              <div class="btn-row load-actions">
                <button class="ops-btn load-btn" :class="{ 'ops-btn-primary': m.state !== 'ok' }" type="button" data-testid="arr-ok" @click="mark(m, m.state === 'ok' ? 'clear' : 'ok')">{{ m.state === 'ok' ? 'Bỏ tích' : 'Nhận' }}</button>
                <button class="ops-btn ops-btn-danger load-btn" type="button" data-testid="arr-damaged" @click="mark(m, m.state === 'damaged' ? 'clear' : 'damaged')">{{ m.state === 'damaged' ? 'Bỏ hỏng' : 'Hỏng' }}</button>
              </div>
            </li>
          </ul>
          <div v-if="cur.extra.length" class="alert-bad" data-testid="arr-extra">
            <strong>Thừa {{ cur.extra.length }} thùng không có trong bảng kê:</strong> {{ cur.extra.join(', ') }}
            <button v-for="x in cur.extra" :key="x" class="ops-btn ops-btn-small" type="button" @click="removeExtra(x)">Bỏ {{ x }}</button>
          </div>
        </section>

        <section v-if="missing.length || counts.damaged || cur.extra.length" class="alert-bad" role="alert" data-testid="arr-warning">
          <strong>Cảnh báo chưa khớp bảng kê:</strong>
          <ul>
            <li v-if="missing.length" data-testid="arr-missing">Thiếu {{ missing.length }} thùng: {{ missing.map((m) => m.orderId).join(', ') }}</li>
            <li v-if="counts.damaged">Hỏng {{ counts.damaged }} thùng</li>
            <li v-if="cur.extra.length">Thừa {{ cur.extra.length }} thùng</li>
          </ul>
          Khi chốt, mỗi thùng thiếu hoặc hỏng thành một ngoại lệ để điều phối xử lý (giao lại, giữ lạnh hoặc bù Fresh Credit). Ảnh lúc nhận được lưu vào sổ bàn giao.
        </section>

        <form class="ops-card" novalidate data-testid="arr-form" @submit.prevent="close">
          <h2 class="plan-h2">Đo nhiệt độ và chốt</h2>
          <div class="field-grid">
            <div>
              <label for="arr-temp">Nhiệt độ thùng xe ngăn mát lúc nhận (°C, bắt buộc)</label>
              <input id="arr-temp" v-model="form.tempC" class="ops-input" type="number" step="0.1" inputmode="decimal" data-testid="arr-temp" />
              <p class="help" :class="{ 'ops-error': tempBad(form.tempC, 'chill') }">Ngưỡng ngăn mát {{ chill.min }}–{{ chill.max }}°C.</p>
            </div>
            <div>
              <label for="arr-temp-f">Nhiệt độ ngăn đông (°C, {{ frozenTempLabel(cur) }})</label>
              <input id="arr-temp-f" v-model="form.frozenC" class="ops-input" type="number" step="0.1" inputmode="decimal" data-testid="arr-temp-frozen" />
              <p class="help" :class="{ 'ops-error': tempBad(form.frozenC, 'frozen') }">Ngưỡng ngăn đông ≤ {{ frozen.max }}°C. Chuyến có hàng đông mà thiếu số đo này máy chủ sẽ chặn chốt nhận xe.</p>
            </div>
          </div>
          <div>
            <label for="arr-seal">Số niêm phong lúc nhận (đối chiếu với lúc xuất: <span class="mono">{{ cur.sealNo || 'chưa ghi' }}</span>)</label>
            <input id="arr-seal" v-model="form.receivedSealNo" class="ops-input" autocomplete="off" autocapitalize="characters" data-testid="arr-seal" />
            <p v-if="sealCheck.message" :class="sealCheck.match ? 'ops-ok' : 'ops-error'" role="status" data-testid="arr-seal-check">{{ sealCheck.message }}</p>
            <label v-if="sealCheck.state === 'mismatch'" class="check-row">
              <input v-model="form.sealMismatchConfirmed" type="checkbox" data-testid="arr-seal-confirm" />
              <span>Đã kiểm tra lại thùng xe, vẫn chốt nhận dù niêm phong lệch (ghi rõ trong ghi chú)</span>
            </label>
          </div>
          <div v-if="tempBreach" class="alert-bad" role="alert" data-testid="arr-temp-breach">
            <strong>Cảnh báo nhiệt độ vượt ngưỡng:</strong> {{ tempBreach }}
            <label class="check-row">
              <input v-model="form.tempBreachConfirmed" type="checkbox" data-testid="arr-temp-confirm" />
              <span>Đã kiểm tra lại nhiệt độ và tình trạng thùng, vẫn chốt nhận dù vượt ngưỡng (bắt buộc ghi lý do ở ghi chú, hệ thống ghi nhật ký)</span>
            </label>
          </div>
          <label>Ảnh xe / thùng lúc nhận (bắt buộc: là sổ bàn giao chuỗi lạnh bất biến của điểm tập kết)</label>
          <PhotoInput v-model="form.photo" testid="arr-photo" />
          <label for="arr-note">Ghi chú</label>
          <input id="arr-note" v-model="form.note" class="ops-input" />
          <p v-if="form.closeError" class="ops-error" role="alert" data-testid="arr-close-error">{{ form.closeError }}</p>
          <button class="ops-btn ops-btn-primary ops-btn-block" type="submit" data-testid="arr-close"  :disabled="form.closing">{{ form.closing ? 'Đang chốt…' : 'Chốt nhận xe' }}</button>
        </form>
      </template>

      <section v-else class="ops-card" data-testid="arr-result">
        <h2 class="plan-h2">Kết quả nhận xe lúc {{ dt(cur.result.closedAt) }}</h2>
        <p>Nhiệt độ ngăn mát <b>{{ tempText(cur.result.tempC) }}</b><template v-if="cur.result.frozenTempC != null">, ngăn đông <b>{{ tempText(cur.result.frozenTempC) }}</b></template>.</p>
        <p v-if="driverText" class="ops-muted">Tài xế / biển số: {{ driverText }}.</p>
        <p v-if="cur.result.receivedSealNo || cur.result.received_seal_no" class="ops-muted">Niêm phong lúc nhận: <span class="mono">{{ cur.result.receivedSealNo || cur.result.received_seal_no }}</span> (lúc xuất: <span class="mono">{{ cur.sealNo }}</span>).</p>
        <div v-if="cur.result.photo" class="arrival-photo-wrap" style="margin: 8px 0;">
          <PhotoThumbnail :photo="typeof cur.result.photo === 'string' ? cur.result.photo : ''" alt="Ảnh xe / thùng lúc nhận" cls="receipt-photo" />
        </div>
        <p v-if="cur.result.missing.length" class="ops-error" data-testid="arr-result-missing">Thiếu {{ cur.result.missing.length }} thùng: {{ cur.result.missing.join(', ') }}. Đã chuyển cho điều phối xử lý.</p>
        <p v-if="resultDamaged.length" class="ops-error">Hỏng {{ resultDamaged.length }} thùng: {{ resultDamaged.join(', ') }}.</p>
        <p v-if="cur.extra.length" class="ops-error">Thừa {{ cur.extra.length }} thùng: {{ cur.extra.join(', ') }}.</p>
        <p v-if="!cur.result.missing.length && !resultDamaged.length && !cur.extra.length" class="ops-ok">Nhận đủ {{ cur.manifest.length }} thùng, khớp bảng kê.</p>
        <p class="ops-muted">Tiếp theo: <RouterLink to="/kho/ghep-hai-san">ghép hải sản</RouterLink>, rồi <RouterLink to="/kho/chia-tuyen">chia khung giờ / tuyến</RouterLink>.</p>
      </section>
    </template>
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { api } from '../../../shared/api';
import { BUSINESS } from '../../../shared/config/business';
import { evaluateTemp } from '../../../shared/domain/logistics';
import { ctx } from '../../session';
import { useLive } from '../../useLive';
import { shortDay } from '../../format';
import { dt, logisticsError, tempText } from '../../logisticsUi';
import PhotoInput from '../../components/PhotoInput.vue';
import PhotoThumbnail from '../../components/PhotoThumbnail.vue';
import { resetTripForm, tripForm } from '../../tripForms';
import { frozenTempErrorFor, frozenTempLabel, sealCompare } from '../../improve';

const chill = BUSINESS.temperature.chill;
const frozen = BUSINESS.temperature.frozen;
const data = ref(null);
const error = ref('');
const okMsg = ref('');
const selDay = ref(null);
const selTrip = ref(null);
// Biểu mẫu theo từng chuyến (scope): đổi chuyến không mang nhiệt độ / ảnh /
// ghi chú / mã quét của chuyến này sang chuyến kia.
const FORM_DEFAULTS = { code: '', scanMsg: '', scanOk: false, tempC: '', frozenC: '', receivedSealNo: '', sealMismatchConfirmed: false, tempBreachConfirmed: false, photo: '', note: '', closeError: '', closing: false };
const forms = reactive({});
const form = computed(() => tripForm(forms, cur.value ? cur.value.scope : null, FORM_DEFAULTS));

async function load() {
  try {
    data.value = await api.ops.hub.arrivals(ctx.value, selDay.value);
    selDay.value = data.value.day;
    if (!data.value.trips.some((t) => t.tripId === selTrip.value)) {
      const next = data.value.trips.find((t) => !t.closed) || data.value.trips[0];
      selTrip.value = next ? next.tripId : null;
    }
  } catch (e) {
    error.value = e.message;
  }
}
useLive(load, { every: 7000 });

const cur = computed(() => (data.value ? data.value.trips.find((t) => t.tripId === selTrip.value) || null : null));
const counts = computed(() => ({
  ok: cur.value ? cur.value.manifest.filter((m) => m.state === 'ok').length : 0,
  damaged: cur.value ? cur.value.manifest.filter((m) => m.state === 'damaged').length : 0
}));
const missing = computed(() => (cur.value ? cur.value.manifest.filter((m) => !m.state) : []));
const pct = computed(() => (cur.value && cur.value.manifest.length ? Math.round(((counts.value.ok + counts.value.damaged) / cur.value.manifest.length) * 100) : 0));
const resultDamaged = computed(() => (cur.value ? cur.value.manifest.filter((m) => m.state === 'damaged').map((m) => m.orderId) : []));
const tempBad = (v, cls) => v !== '' && v != null && Number.isFinite(Number(v)) && !evaluateTemp(cls, Number(v)).ok;
const driverText = computed(() => {
  const c = cur.value || {};
  const name = c.driver_name || c.driverName || (c.carrier && (c.carrier.driver_name || c.carrier.driverName || c.carrier.carrier)) || '';
  const plate = c.vehicle_plate || c.vehiclePlate || (c.carrier && (c.carrier.vehicle_plate || c.carrier.plate)) || '';
  return [name, plate].filter(Boolean).join(' · ');
});
const sealCheck = computed(() => sealCompare(cur.value ? cur.value.sealNo : '', form.value.receivedSealNo));
const tempBreach = computed(() => {
  const f = form.value; const parts = [];
  if (tempBad(f.tempC, 'chill')) parts.push(`ngăn mát ${f.tempC}°C (ngưỡng ${chill.min}–${chill.max}°C)`);
  if (tempBad(f.frozenC, 'frozen')) parts.push(`ngăn đông ${f.frozenC}°C (ngưỡng ≤ ${frozen.max}°C)`);
  return parts.length ? parts.join('; ') + '.' : '';
});

function pickDay(d) {
  selDay.value = d;
  selTrip.value = null;
  load();
}

async function act(fn) {
  error.value = '';
  try {
    return await fn();
  } catch (e) {
    error.value = logisticsError(e);
    return null;
  } finally {
    await load();
  }
}

const mark = (m, state) => act(() => api.ops.hub.scanArrival(ctx.value, { scope: cur.value.scope, code: m.orderId, state }));
const removeExtra = (x) => act(() => api.ops.hub.scanArrival(ctx.value, { scope: cur.value.scope, code: x, state: 'clear' }));
async function tickAll() {
  await act(async () => {
    for (const m of cur.value.manifest) if (!m.state) await api.ops.hub.scanArrival(ctx.value, { scope: cur.value.scope, code: m.orderId, state: 'ok' });
  });
}

async function scan() {
  const c = form.value.code.trim();
  form.value.code = '';
  if (!c) { form.value.scanOk = false; form.value.scanMsg = 'Nhập hoặc quét mã đơn trước.'; return; }
  const r = await act(() => api.ops.hub.scanArrival(ctx.value, { scope: cur.value.scope, code: c, state: 'ok' }));
  form.value.scanOk = Boolean(r) && r.result === 'ok';
  if (!r) form.value.scanMsg = `${c}: không ghi được.`;
  else if (r.result === 'extra') form.value.scanMsg = `${r.code}: THỪA, không có trong bảng kê của ${cur.value.label}.`;
  else form.value.scanMsg = `${r.code}: đã nhận.`;
}

async function close() {
  const f = form.value;
  const scope = cur.value.scope;
  f.closeError = '';
  if (f.closing) return;
  // Ảnh dỡ hàng LUÔN bắt buộc: nó là dòng sổ bàn giao chuỗi lạnh (nhiệt độ + ảnh + người + giờ) mở khóa bước thùng vào điểm tập kết.
  if (f.tempC === '' || !Number.isFinite(Number(f.tempC))) {
    f.closeError = `Nhập nhiệt độ ngăn mát lúc nhận (ngưỡng ${chill.min}–${chill.max}°C).`;
    return;
  }
  const frozenErr = frozenTempErrorFor(cur.value, f.frozenC, { max: frozen.max, context: 'trước khi chốt nhận xe' });
  if (frozenErr) {
    f.closeError = frozenErr;
    return;
  }
  if (!String(f.receivedSealNo || '').trim()) {
    f.closeError = 'Nhập số niêm phong lúc nhận để đối chiếu với lúc xuất xưởng.';
    return;
  }
  if (sealCheck.value.state === 'mismatch' && !f.sealMismatchConfirmed) {
    f.closeError = `${sealCheck.value.message} Tích xác nhận sau khi kiểm tra lại, hoặc sửa số niêm phong.`;
    return;
  }
  if (tempBreach.value && !f.tempBreachConfirmed) {
    f.closeError = `Nhiệt độ vượt ngưỡng (${tempBreach.value}) Tích xác nhận sau khi kiểm tra lại, hoặc sửa số đo.`;
    return;
  }
  if (tempBreach.value && !String(f.note || '').trim()) {
    f.closeError = 'Nhiệt độ vượt ngưỡng: bắt buộc ghi lý do trong ghi chú trước khi chốt nhận xe.';
    return;
  }
  if (!f.photo) {
    f.closeError = 'Cần chụp ảnh xe / thùng lúc nhận trước khi chốt.';
    return;
  }
  f.closing = true;
  try {
    await api.ops.hub.closeArrival(ctx.value, {
      scope,
      tempC: Number(f.tempC),
      frozenTempC: f.frozenC === '' || !Number.isFinite(Number(f.frozenC)) ? null : Number(f.frozenC),
      receivedSealNo: String(f.receivedSealNo).trim(),
      sealMismatchConfirmed: sealCheck.value.state === 'mismatch' && f.sealMismatchConfirmed,
      tempBreachConfirmed: Boolean(tempBreach.value) && f.tempBreachConfirmed,
      photo: f.photo,
      note: f.note
    });
    okMsg.value = `Đã chốt nhận xe ${cur.value ? cur.value.label : ''}: ngăn mát ${f.tempC}°C${f.frozenC !== '' ? `, ngăn đông ${f.frozenC}°C` : ''}, niêm phong ${String(f.receivedSealNo).trim()}${sealCheck.value.match ? ' khớp lúc xuất' : ' (đã ghi nhận lệch niêm phong)'}${tempBreach.value ? ` — CẢNH BÁO nhiệt độ vượt ngưỡng (${tempBreach.value}) đã ghi nhật ký kèm lý do` : ''}.`;
    resetTripForm(forms, scope, FORM_DEFAULTS);
  } catch (e) {
    f.closeError = logisticsError(e);
  } finally {
    f.closing = false;
  }
  await load();
}
</script>

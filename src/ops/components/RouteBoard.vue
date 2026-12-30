<template>
  <section class="rb">
    <p v-if="error" class="ops-error" role="alert" data-testid="rb-error">{{ error }}</p>
    <p v-if="ok" class="ops-ok" role="status" data-testid="rb-ok">{{ ok }}</p>
    <section v-if="board && board.days.length" class="ops-card ops-noprint chips-card" aria-label="Ngày giao">
      <div class="daytrip-row">
        <span class="daytrip-label">Ngày giao</span>
        <div class="chips">
          <button v-for="d in board.days" :key="d" class="chip" :class="{ on: d === board.day }" :data-day="d" @click="pick(d)">{{ shortDay(d) }}</button>
        </div>
      </div>
    </section>
    <section v-else-if="board" class="ops-card" data-testid="rb-none">
      <h2>Chưa có ngày nào chốt sổ</h2>
      <p class="ops-muted">Tuyến chỉ lập cho các đơn đã chốt sổ và đã về điểm tập kết (xe lạnh đã nhận xong).</p>
    </section>
    <LastMileMonitorBar v-if="mode === 'plan'" :monitor="monitor" />

    <section v-if="board && board.day && mode === 'plan'" class="alert-ok mock-note" data-testid="mock-note">
      <strong>Lập tuyến theo cụm &amp; chuẩn lạnh 0–4°C.</strong> {{ board.engine }}
    </section>
    <section v-for="s in board ? board.slots : []" :key="s.slotId" class="ops-card rb-slot" :class="{ 'ops-noprint': sheet }" :data-slot="s.slotId">
      <div class="head-row">
        <h2 class="plan-h2">{{ s.label }}</h2>
        <span class="ops-muted">Xuất kho trước {{ hhmm(s.dispatchBy) }} · giao {{ hhmm(s.startAt) }}–{{ hhmm(s.endAt) }}</span>
      </div>
      <p class="rb-counts">
        <span class="ops-pill ops-pill-ok" data-testid="rb-eligible">{{ s.eligible }} thùng sẵn sàng lên tuyến</span>
        <span v-if="s.routes.length" class="ops-pill">{{ s.routes.length }} tuyến · {{ s.totalBoxes }} thùng</span>
        <span v-for="(n, reason) in waitCounts(s)" :key="reason" class="ops-pill ops-pill-warn" :data-wait="reason">{{ n }} thùng: {{ WAIT_REASON[reason] }}</span>
      </p>

      <div v-if="canPlan && hasPlanned(s) === false && s.eligible > 0" class="rb-plan">
        <fieldset v-if="mode === 'plan'" class="rb-shippers">
          <legend class="ops-muted">Shipper chạy khung này (sức chở thùng / chuyến)</legend>
          <label v-for="sh in board.shippers" :key="sh.id" class="check-row">
            <input v-model="chosen" type="checkbox" :value="sh.id" :disabled="s.busyShippers.includes(sh.id)" :data-shipper="sh.id" />
            <span>{{ sh.name }} ({{ sh.capacityBoxes }} thùng · {{ sh.maxWeightKg || 30 }} kg)</span>
          </label>
        </fieldset>
        <button class="ops-btn ops-btn-primary" type="button" data-testid="rb-plan" @click="plan(s)">Lập tuyến tự động</button>
      </div>
      <div v-else-if="canPlan && hasPlanned(s) && mode === 'plan'" class="rb-plan">
        <button class="ops-btn" type="button" data-testid="rb-replan" @click="plan(s)">Lập lại các tuyến chưa xuất kho</button>
      </div>
      <p v-if="unassigned[s.slotId] && unassigned[s.slotId].length" class="alert-bad" role="alert" data-testid="rb-unassigned">
        {{ unassigned[s.slotId].length }} thùng chưa xếp được vì shipper đã đủ sức chở: {{ unassigned[s.slotId].map((u) => u.orderId).join(', ') }}. Thêm shipper hoặc dời sang khung khác.
      </p>

      <article v-for="r in s.routes" :key="r.id" class="rb-route" :class="'st-' + r.status" :data-route="r.id">
        <div class="head-row">
          <h3 class="mono" :title="r.id">{{ routeDisplayLabel(r.id, s) }}</h3>
          <span class="ops-pill" :class="r.status === 'planned' ? 'ops-pill-warn' : 'ops-pill-ok'">{{ ROUTE_STATUS[r.status] }}</span>
        </div>
        <p class="rb-meta">
          <b>{{ r.shipperName || 'Chưa gán shipper' }}</b> · {{ r.boxes }} / {{ r.capacityBoxes || '—' }} thùng
          · {{ r.estimatedWeightKg != null ? r.estimatedWeightKg : (r.boxes * 3.5).toFixed(1) }} / {{ r.maxWeightKg || 30 }} kg
          · {{ r.gelPacksTotal || r.stops.length }} túi gel 500g
          · <span class="ops-pill">{{ HUB_LABEL[r.hubCode] || r.hubCode || 'Chưa rõ hub' }}</span>
          · ước tính {{ r.estMinutes }} phút
          <span v-if="!r.fitsWindow" class="ops-pill ops-pill-bad">dài hơn khung giờ</span>
          <span v-if="r.mock" class="ops-pill" title="Thứ tự điểm theo cụm khu - phường, chưa tối ưu theo bản đồ">cụm khu</span>
        </p>

        <div v-if="r.warnings && r.warnings.length" class="alert-bad" role="alert" style="margin-bottom: 8px;" data-testid="rb-route-warnings">
          <div v-for="w in r.warnings" :key="w.code">• {{ sanitizeTechText(w.message) }}</div>
        </div>

        <div v-if="mode === 'plan' && r.status === 'planned' && canPlan" class="rb-assign-bar">
          <label class="ops-muted">Shipper:</label>
          <select class="ops-input ops-input-sm" :value="r.shipperId || ''" :aria-label="`Shipper cho ${routeDisplayLabel(r.id, s)}`" data-testid="rb-assign-shipper" @change="assignShipper(r, $event)">
            <option value="">— Chưa gán shipper —</option><option v-if="r.shipperId && !board.shippers.some((sh) => sh.id === r.shipperId)" :value="r.shipperId">{{ r.shipperName || r.shipperId }} (đã gán)</option>
            <option v-for="sh in board.shippers" :key="sh.id" :value="sh.id">{{ sh.name }} ({{ sh.capacityBoxes }} thùng / {{ sh.maxWeightKg || 30 }}kg)</option>
          </select>
          <label class="ops-muted">Xuất từ Hub:</label>
          <select class="ops-input ops-input-sm" :value="r.hubCode || ''" :aria-label="`Hub cho ${routeDisplayLabel(r.id, s)}`" data-testid="rb-assign-hub" @change="assignHub(r, $event)">
            <option value="">— Chưa rõ hub —</option>
            <option v-if="r.hubCode && !HUB_LABEL[r.hubCode]" :value="r.hubCode">{{ r.hubCode }}</option>
            <option v-for="(label, code) in HUB_LABEL" :key="code" :value="code">{{ label }}</option>
          </select>
        </div>

        <div class="ops-bar-track"><div class="ops-bar-fill" :class="{ 'bar-bad': (r.estimatedWeightKg || 0) > (r.maxWeightKg || 30) }" :style="{ width: Math.min(100, Math.round((r.boxes / (r.capacityBoxes || 10)) * 100)) + '%' }"></div></div>

        <div class="ops-table-wrap">
          <table class="ops-table rb-stops">
            <thead>
              <tr>
                <th>#</th><th>Mã đơn</th><th>Khu · phường</th>
                <th v-if="mode === 'plan'">Đá gel</th>
                <th v-if="withRecipient">Người nhận</th>
                <th>Trạng thái</th>
                <th v-if="mode === 'sort'">Chia / kệ</th>
                <th v-if="mode === 'plan'">Thứ tự &amp; chuyển tuyến</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(st, idx) in r.stops" :key="st.orderId" :data-stop="st.orderId">
                <td>{{ st.seq }}</td>
                <td class="mono">{{ st.orderId }}</td>
                <td>{{ st.district }}<small>{{ st.ward }}</small></td>
                <td v-if="mode === 'plan'">
                  <span class="ops-pill" :class="(st.recommendedGelPacks || 1) >= 2 ? 'ops-pill-warn' : ''">{{ st.recommendedGelPacks || 1 }} túi{{ (st.recommendedGelPacks || 1) >= 2 ? ' (cuối tuyến dày)' : '' }}</span>
                </td>
                <td v-if="withRecipient">
                  <template v-if="st.recipient"><strong>{{ st.recipient.name }}</strong><small>{{ st.recipient.address }}</small><small>{{ recipientPhone(st.recipient) }}</small></template>
                </td>
                <td><span class="ops-pill" :class="STOP_PILL[st.status]">{{ STOP_STATUS[st.status] || 'Đang xử lý' }}</span></td>
                <td v-if="mode === 'sort'" class="rb-sort">
                  <template v-if="r.status === 'planned'">
                    <input v-model="loc[st.orderId]" class="ops-input ops-input-sm" :aria-label="`Kệ của ${st.orderId}`" placeholder="Kệ" :disabled="!!st.sorted" data-testid="rb-loc" @input="editedLoc.add(st.orderId)" />
                    <small v-if="shelfDup(st.orderId)" class="ops-error" data-testid="rb-loc-dup">Trùng mã kệ với {{ shelfDup(st.orderId) }}</small>
                    <button v-if="!st.sorted" class="ops-btn ops-btn-small" type="button" data-testid="rb-sort-one" @click="sortOne(r, st)">Chia</button>
                    <button v-else class="ops-btn ops-btn-small ops-btn-primary" type="button" :title="'Bỏ chia'" data-testid="rb-unsort" @click="unsort(r, st)">✓ {{ st.sorted.location || 'đã chia' }}</button>
                  </template>
                  <span v-else class="ops-muted">{{ st.sorted ? st.sorted.location || 'đã chia' : '' }}</span>
                </td>
                <td v-if="mode === 'plan'" class="rb-order-cell">
                  <div v-if="r.status === 'planned' && canPlan && r.stops.length > 1" class="rb-seq-btns">
                    <button class="ops-btn ops-btn-small" type="button" :disabled="idx === 0" data-testid="rb-seq-up" @click="reorderStop(r, idx, -1)">↑</button>
                    <button class="ops-btn ops-btn-small" type="button" :disabled="idx === r.stops.length - 1" data-testid="rb-seq-down" @click="reorderStop(r, idx, 1)">↓</button>
                  </div>
                  <select v-if="r.status === 'planned' && plannedOthers(s, r).length" class="ops-input ops-input-sm" :aria-label="`Chuyển ${st.orderId}`" data-testid="rb-move" @change="move(st, $event)">
                    <option value="">Giữ nguyên</option>
                    <option v-for="o in plannedOthers(s, r)" :key="o.id" :value="o.id">{{ o.shipperName || 'Chưa gán' }} ({{ o.boxes }}/{{ o.capacityBoxes || '—' }})</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="mode === 'sort' && r.status === 'planned'" class="btn-row">
          <button class="ops-btn" type="button" data-testid="rb-sort-all" @click="sortAll(r)">Chia hết {{ r.stops.length - r.sortedCount }} thùng còn lại vào tuyến</button>
          <button v-if="canPrint" class="ops-btn" type="button" data-testid="rb-sheet" @click="openSheet(r)">Phiếu tuyến để in</button>
        </div>
        <div v-else-if="mode === 'sort' && canPrint" class="btn-row">
          <button class="ops-btn" type="button" data-testid="rb-sheet" @click="openSheet(r)">Phiếu tuyến để in</button>
        </div>

        <form v-if="mode === 'dispatch' && r.status === 'planned'" class="rb-dispatch" novalidate @submit.prevent="dispatch(r, s)">
          <p v-if="r.sortedCount < r.stops.length" class="ops-error" data-testid="rb-unsorted">Tuyến này còn {{ r.stops.length - r.sortedCount }} thùng đã nằm trong tuyến nhưng chưa bấm “Chia” xác nhận vị trí kệ. Vào Chia khung/tuyến bấm Chia cho các thùng đó rồi mới xuất kho được (thùng ở tuyến/khung khác không tính vào đây).</p>
          <div class="field-grid">
            <div>
              <label :for="`dt-${r.id}`">Nhiệt độ ngăn mát lúc xuất kho (°C, bắt buộc)</label>
              <input :id="`dt-${r.id}`" v-model="temp[r.id]" class="ops-input" type="number" step="0.1" inputmode="decimal" data-testid="rb-temp" />
              <p class="help" :class="{ 'ops-error': tempBad(temp[r.id], 'chill') }">Ngưỡng ngăn mát {{ chill.min }}–{{ chill.max }}°C. Vượt ngưỡng vẫn xuất được nhưng thành cảnh báo cho QC.</p>
            </div>
            <div>
              <label :for="`df-${r.id}`">Nhiệt độ ngăn đông (°C, {{ frozenTempLabel(r) }})</label>
              <input :id="`df-${r.id}`" v-model="tempF[r.id]" class="ops-input" type="number" step="0.1" inputmode="decimal" data-testid="rb-temp-frozen" />
              <p class="help" :class="{ 'ops-error': tempBad(tempF[r.id], 'frozen') }">Ngưỡng ngăn đông ≤ {{ frozen.max }}°C. Tuyến có hàng đông mà thiếu số đo này máy chủ sẽ chặn xuất kho.</p>
            </div>
          </div>
          <template v-if="earlyOf(s).isEarly">
            <p class="alert-bad" role="alert" data-testid="rb-early-warn">{{ earlyWarningText(earlyOf(s), { now: serverNow(), kind: 'release' }) }}</p>
            <label class="check-row">
              <input v-model="earlyConfirm[r.id]" type="checkbox" data-testid="rb-early-confirm" />
              <span>Xác nhận xuất kho sớm hơn lịch cho tuyến {{ routeDisplayLabel(r.id, s) }}</span>
            </label>
            <label :for="`er-${r.id}`">Lý do xuất kho sớm (bắt buộc)</label>
            <input :id="`er-${r.id}`" v-model="earlyReason[r.id]" class="ops-input" autocomplete="off" data-testid="rb-early-reason" />
          </template>
          <button class="ops-btn ops-btn-primary ops-btn-block" type="submit" :disabled="r.sortedCount < r.stops.length" data-testid="rb-dispatch">Xuất kho · giao cho {{ r.shipperName || 'shipper' }}</button>
        </form>
        <p v-else-if="mode === 'dispatch' && r.dispatchedAt" class="ops-muted" data-testid="rb-dispatched">
          Xuất kho lúc {{ dt(r.dispatchedAt) }} · nhiệt độ ngăn mát {{ tempText(r.dispatchTempC) }}<template v-if="dispatchFrozenTemp(r) != null"> · nhiệt độ ngăn đông {{ tempText(dispatchFrozenTemp(r)) }}</template>.
          Đã giao {{ r.stops.filter((x) => x.status === 'delivered').length }} / {{ r.stops.length }}.
        </p>
      </article>
      <p v-if="!s.routes.length && !s.eligible && !Object.keys(waitCounts(s)).length" class="ops-muted">Khung này không có thùng nào.</p>
    </section>

    <RouteSheet v-if="sheet" :sheet="sheet" @close="sheet = null" />
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { api } from '../../shared/api';
import { BUSINESS } from '../../shared/config/business';
import { ctx, session } from '../session';
import { useLive } from '../useLive';
import { hhmm, shortDay } from '../format';
import { HUB_LABEL, ROUTE_STATUS, STOP_PILL, STOP_STATUS, WAIT_REASON, dt, logisticsError, routeLabel, tempText } from '../logisticsUi';
import LastMileMonitorBar from './LastMileMonitorBar.vue';
import RouteSheet from './RouteSheet.vue';
import { recipientPhone } from '../phoneMask';
import { normalizeBoard } from '../routeBoardUi';
import { sanitizeTechText } from '../../shared/domain/chargeLabels';
import { serverNow, dayKey } from '../../shared/utils/time';
import {
  earlyCheck, earlyGateError, earlyWarningText, frozenTempErrorFor, frozenTempLabel,
  routeDisplayLabel, shelfCode, shelfConflictMessage, shelfConflicts
} from '../improve';

const props = defineProps({ mode: { type: String, default: 'plan' } });

const chill = BUSINESS.temperature.chill;
const frozen = BUSINESS.temperature.frozen;
const board = ref(null);
const monitor = ref(null);
const error = ref('');
const ok = ref('');
const sel = ref(null);
const chosen = ref([]);
let chosenInit = false;
const unassigned = reactive({});
const loc = reactive({});
const editedLoc = new Set();
const temp = reactive({});
const tempF = reactive({});
const earlyConfirm = reactive({});
const earlyReason = reactive({});
const sheet = ref(null);

const role = computed(() => (session.value ? session.value.role : ''));
const canPlan = computed(() => ['dispatch', 'hub', 'admin'].includes(role.value));
const canPrint = computed(() => ['hub', 'admin'].includes(role.value));
const withRecipient = computed(() => Boolean(board.value && board.value.canSeeRecipient) && props.mode !== 'plan');

async function load() {
  try {
    const b = normalizeBoard(await api.ops.routes.board(ctx.value, sel.value));
    const mon = props.mode === 'plan' ? await api.ops.logistics.lastMileMonitor(ctx.value, b.day || sel.value) : null;
    board.value = b;
    monitor.value = mon;
    sel.value = b.day;
    if (b.shippers) {
      const ids = b.shippers.map((x) => String(x.id));
      chosen.value = chosenInit ? chosen.value.map(String).filter((id) => ids.includes(id)) : ids;
      chosenInit = true;
    }
    for (const s of b.slots) {
      s.routes.forEach((r, i) => {
        for (const st of r.stops) {
          // Mã kệ mặc định theo khung/tuyến/thứ tự đơn; thùng chuyển tuyến thì mã tự cập nhật
          // (trừ khi nhân viên đã tự sửa mã của thùng đó).
          if (!st.sorted && !editedLoc.has(st.orderId)) loc[st.orderId] = defaultLoc(s, r, i, st);
          else if (loc[st.orderId] === undefined) loc[st.orderId] = defaultLoc(s, r, i, st);
        }
      });
    }
  } catch (e) {
    error.value = logisticsError(e);
  }
}
useLive(load, { every: 5000 });

// Mã kệ mặc định: S = sáng sớm, T = trưa, M = tối muộn + số tuyến trong khung
// + thứ tự đơn (vd S1-2, M1-1). Mã khung thật early_morning_06_08 và
// evening_18_21 cùng bắt đầu bằng E nên không được lấy chữ đầu (lỗi E1-1).
const defaultLoc = (s, r, i, st) => (st && (st.shelf_code || st.shelfCode)) || shelfCode(s, i, st && st.seq != null ? st.seq : r.stops.indexOf(st) + 1);

// Mọi mã kệ đang dùng trên bảng (đã chia + đang nhập, mọi khung giờ) để chặn trùng.
function shelfEntries(exceptOrderId = null) {
  const entries = [];
  for (const s of board.value ? board.value.slots : []) {
    for (const r of s.routes) {
      for (const st of r.stops) {
        if (st.orderId === exceptOrderId) continue;
        const location = st.sorted ? st.sorted.location : loc[st.orderId];
        if (location) entries.push({ orderId: st.orderId, location, slotId: s.slotId });
      }
    }
  }
  return entries;
}
const shelfDup = (orderId) => {
  const mine = loc[orderId];
  if (!mine) return '';
  const conflicts = shelfConflicts([...shelfEntries(orderId), { orderId, location: mine }]);
  return conflicts.length ? conflicts[0].orderIds.filter((id) => id !== orderId).join(', ') : '';
};
const dispatchFrozenTemp = (r) => r.dispatchFrozenTempC ?? r.dispatch_frozen_temp_c ?? r.frozenTempC ?? r.frozen_temp_c ?? null;
const earlyOf = (s) => earlyCheck({ kind: 'release', now: serverNow(), scheduledAt: s.dispatchBy, windowStartAt: s.startAt });
const hasPlanned = (s) => s.routes.some((r) => r.status === 'planned');
const plannedOthers = (s, r) => s.routes.filter((o) => o.status === 'planned' && o.id !== r.id);
const waitCounts = (s) => {
  const out = {};
  for (const w of s.waiting) out[w.reason] = (out[w.reason] || 0) + 1;
  return out;
};
const tempBad = (v, cls) => {
  if (v === '' || v == null || !Number.isFinite(Number(v))) return false;
  const n = Number(v);
  return cls === 'frozen' ? n > frozen.max : n > chill.max || n < chill.min;
};

async function pick(d) {
  sel.value = d;
  await load();
}

async function run(fn, okText) {
  error.value = '';
  ok.value = '';
  try {
    const r = await fn();
    if (okText) ok.value = typeof okText === 'function' ? okText(r) : okText;
    return r;
  } catch (e) {
    error.value = logisticsError(e);
    return null;
  } finally {
    await load();
  }
}

async function plan(s) {
  const shipperIds = props.mode === 'plan' ? chosen.value : null;
  const r = await run(() => api.ops.routes.plan(ctx.value, { day: board.value.day, slotId: s.slotId, shipperIds }), (x) => `Đã lập ${x.routes.length} tuyến cho ${x.totalBoxes - x.unassigned.length} thùng.`);
  if (r) unassigned[s.slotId] = r.unassigned;
}

async function move(st, ev) {
  const to = ev.target.value;
  if (!to) return;
  await run(() => api.ops.routes.moveStop(ctx.value, { orderId: st.orderId, toRouteId: to }), `Đã chuyển ${st.orderId} sang tuyến ${routeLabel(to)}.`);
}

async function assignShipper(r, ev) {
  const val = ev.target.value || null;
  await run(() => api.ops.logistics.assignRoute(ctx.value, { routeId: r.id, shipperId: val }), (x) => `Đã gán ${x.shipperName || 'trống'} cho ${routeLabel(r.id)}.`);
}

async function assignHub(r, ev) {
  const hubCode = ev.target.value;
  await run(() => api.ops.logistics.assignRoute(ctx.value, { routeId: r.id, hubCode }), `Đã đổi Hub cho ${routeLabel(r.id)}.`);
}

async function reorderStop(r, idx, dir) {
  const next = idx + dir;
  if (next < 0 || next >= r.stops.length) return;
  const ids = r.stops.map((s) => s.orderId);
  [ids[idx], ids[next]] = [ids[next], ids[idx]];
  await run(() => api.ops.logistics.assignRoute(ctx.value, { routeId: r.id, stopOrder: ids }), `Đã cập nhật thứ tự điểm dừng tuyến ${routeLabel(r.id)}.`);
}

async function sortOne(r, st) {
  const location = String(loc[st.orderId] || '').trim();
  if (!location) { error.value = `Nhập mã kệ cho thùng ${st.orderId} trước khi chia.`; return; }
  const conflict = shelfConflictMessage([...shelfEntries(st.orderId), { orderId: st.orderId, location }]);
  if (conflict) { error.value = conflict; return; }
  await run(
    () => api.ops.hub.sortBox(ctx.value, { routeId: r.id, orderId: st.orderId, location }),
    `Đã chia thùng ${st.orderId} vào kệ ${location.toUpperCase()}.`
  );
}
const unsort = (r, st) => run(() => api.ops.hub.sortBox(ctx.value, { routeId: r.id, orderId: st.orderId, clear: true }), `Đã bỏ chia thùng ${st.orderId}.`);
async function sortAll(r) {
  const pending = r.stops.filter((st) => !st.sorted);
  const entries = [...shelfEntries()];
  // shelfEntries đã gồm mã đang nhập của các thùng chưa chia; kiểm tra trùng toàn bảng trước khi gọi máy chủ.
  const conflict = shelfConflictMessage(entries);
  if (conflict) { error.value = conflict; return; }
  if (pending.some((st) => !String(loc[st.orderId] || '').trim())) {
    error.value = 'Còn thùng chưa có mã kệ. Điền mã kệ cho mọi thùng rồi mới chia hết được.';
    return;
  }
  await run(async () => {
    for (const st of pending) await api.ops.hub.sortBox(ctx.value, { routeId: r.id, orderId: st.orderId, location: loc[st.orderId] || '' });
  }, `Đã chia đủ ${r.stops.length} thùng vào tuyến ${routeLabel(r.id)}.`);
}

async function openSheet(r) {
  sheet.value = await run(() => api.ops.hub.routeSheet(ctx.value, r.id));
}

const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));

async function dispatch(r, s) {
  const tempC = num(temp[r.id]);
  if (tempC === null) {
    error.value = logisticsError({ code: 'TEMP_REQUIRED' });
    return;
  }
  const frozenErr = frozenTempErrorFor(r, tempF[r.id], { max: frozen.max, context: 'trước khi xuất kho tuyến' });
  if (frozenErr) { error.value = frozenErr; return; }
  const check = s ? earlyOf(s) : { isEarly: false };
  const gate = earlyGateError(check, { confirmEarly: earlyConfirm[r.id], earlyReason: earlyReason[r.id] });
  if (gate) { error.value = gate; return; }
  const frozenTempC = num(tempF[r.id]);
  await run(() => api.ops.hub.dispatchRoute(ctx.value, {
    routeId: r.id,
    tempC,
    frozenTempC,
    ...(check.isEarly ? { earlyReason: String(earlyReason[r.id]).trim(), confirmEarly: true } : {})
  }), (x) => {
    const beforeDeliveryDay = board.value && board.value.day && board.value.day > dayKey(serverNow());
    const customerNote = beforeDeliveryDay
      ? `khách sẽ được báo theo lịch giao ${board.value.day}${s && s.label ? ` (${s.label})` : ''}, chưa báo "đang giao"`
      : 'khách được báo "đang giao"';
    const frozenNote = frozenTempC != null ? ` Nhiệt độ ngăn đông ${tempText(frozenTempC)}.` : '';
    const breaches = x && Array.isArray(x.breaches) ? x.breaches : [];
    return `Đã xuất kho tuyến ${routeDisplayLabel(x.routeId || r.id, s)}, ${r.shipperName || 'shipper'} nhận tuyến; ${customerNote}.${frozenNote}${breaches.length ? ' Nhiệt độ vượt ngưỡng: đã tạo cảnh báo cho QC.' : ''}`;
  });
}
</script>

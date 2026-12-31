<template>
  <section class="plan">
    <div class="ops-noprint">
      <h1>Kế hoạch &amp; chốt sổ</h1>
      <p class="ops-muted">Nhà máy cần làm bao nhiêu cho ngày giao đã chọn (số đã chốt sau giờ chốt sổ) và dự kiến 4 tuần tới từ các gói đang chạy.</p>
      <p v-if="error" class="ops-error" role="alert">{{ error }}</p>
    </div>

    <template v-if="ov">
      <section class="ops-card ops-noprint" aria-label="Chọn ngày giao">
        <div class="daytrip-row">
          <span class="daytrip-label">Ngày giao</span>
          <div class="chips" data-testid="plan-days">
            <button v-for="d in ov.days" :key="d.day" class="chip" :class="{ on: d.day === ov.day }" :data-day="d.day" :title="fullDay(d.day)" :aria-label="fullDay(d.day)" @click="load(d.day)">
              {{ shortDay(d.day) }}/{{ String(d.day).slice(0, 4) }}
              <small>{{ d.closed ? 'đã chốt' : 'dự kiến' }}</small>
            </button>
          </div>
        </div>
      </section>

      <template v-if="ov.detail">
        <section class="ops-card ops-noprint" aria-label="Trạng thái chốt sổ">
          <div class="plan-status">
            <div>
              <h2 class="plan-h2">{{ fmtDay(ov.detail.day) }}</h2>
              <p v-if="ov.detail.closed" class="plan-closed" data-testid="plan-status">
                <span class="ops-pill ops-pill-ok">ĐÃ CHỐT SỔ</span>
                lúc {{ fmtDeadline(new Date(ov.detail.closedAt)) }}
              </p>
              <p v-else class="plan-open" data-testid="plan-status">
                <span class="ops-pill ops-pill-warn">CHƯA CHỐT</span>
                Chốt sổ lúc <strong>{{ fmtDeadline(new Date(ov.detail.cutoffAt)) }}</strong>. Số dưới đây là dự kiến.
              </p>
            </div>
          </div>
          <div class="ops-grid plan-kpis">
            <div class="ops-stat plan-kpi">
              <span class="ops-stat-n" data-testid="kpi-boxes">{{ ov.detail.boxes }}</span>
              <span>{{ ov.detail.closed ? 'Đơn (thùng) đã chốt' : 'Đơn (thùng) dự kiến' }}</span>
            </div>
            <div class="ops-stat plan-kpi">
              <span class="ops-stat-n" data-testid="kpi-skipped">{{ ov.detail.counts.skippedUnpaid }}</span>
              <span>{{ ov.detail.closed ? 'Đơn giữ lại vì chưa trả tiền' : 'Đơn chưa trả tiền' }}</span>
            </div>
            <div v-if="!ov.detail.closed" class="ops-stat plan-kpi">
              <span class="ops-stat-n" data-testid="kpi-risk">{{ ov.detail.counts.chargeFailed }}</span>
              <span>Đơn đang trừ tiền lỗi (chưa vào lô nếu chưa trả trước giờ chốt)</span>
            </div>
            <div v-if="!ov.detail.closed" class="ops-stat plan-kpi">
              <span class="ops-stat-n">{{ ov.detail.counts.awaitingCharge }}</span>
              <span>Đơn chờ tới mốc trừ tiền</span>
            </div>
            <div v-if="deliveredCount != null" class="ops-stat plan-kpi">
              <span class="ops-stat-n" data-testid="kpi-delivered">{{ deliveredCount }}</span>
              <span>Đơn đã giao xong</span>
            </div>
            <div class="ops-stat plan-kpi">
              <span class="ops-stat-n">{{ ov.skippedTotal }}</span>
              <span>Đơn giữ lại vì chưa trả tiền (mọi ngày đã chốt)</span>
            </div>
          </div>
        </section>

        <section class="ops-card ops-noprint" aria-label="Chốt sổ một chạm" data-testid="cutoff-card">
          <h2 class="plan-h2">Chốt sổ <span class="ops-pill" :class="cs.phase === 'open' ? 'ops-pill-warn' : 'ops-pill-ok'" data-testid="batch-status">{{ phaseLabel }}</span></h2>
          <p class="ops-muted">
            <template v-if="batch && batch.locked_at">Đã chốt lô giao lúc <strong data-testid="locked-at">{{ fmtDeadline(new Date(batch.locked_at)) }}</strong> (giờ chốt thật).</template>
            <template v-else>Giờ chốt sổ dự kiến: <strong data-testid="cutoff-at">{{ fmtDeadline(new Date(ov.detail.cutoffAt)) }}</strong>.</template>
            Chốt sổ khóa các đơn đã trả tiền, bóc BOM ra gram thô chính xác, lập lệnh mua cho nhà máy đối tác KCN Hiệp Phước và chia tuyến. Tiền về sau khi đã chốt không tự vào lô: admin duyệt ở mục Thanh toán muộn ngay trên màn này.
          </p>
          <p v-if="cs.pendingExceptions" class="ops-error" data-testid="pending-exceptions">
            Có {{ cs.pendingExceptions }} khoản thanh toán muộn chờ duyệt. <button class="ops-btn" type="button" data-testid="pending-exceptions-link" @click="scrollToLate">Mở hàng chờ bên dưới</button>
          </p>
          <template v-if="can('batchLock') && cs.canLock">
            <label v-if="cs.needsReason" for="lock-reason">Chưa tới giờ chốt sổ. Lý do chốt sớm (bắt buộc, được ghi nhật ký)</label>
            <input v-if="cs.needsReason" id="lock-reason" v-model="lockReason" class="ops-input" autocomplete="off" data-testid="lock-reason" />
            <div class="ops-actions">
              <button class="ops-btn ops-btn-primary" :disabled="busy" data-testid="lock-batch" @click="lock">{{ cs.needsReason ? 'Chốt sớm' : 'Chốt sổ ngay' }}</button>
            </div>
          </template>
          <div v-if="cs.canStartPrep && can('startPrep')" class="ops-actions">
            <button class="ops-btn ops-btn-primary" :disabled="busy" data-testid="start-prep" @click="startPrep">Bắt đầu sơ chế</button>
          </div>
          <template v-if="can('batchLock') && cs.canRepairLock">
            <p class="ops-muted">Nếu khách đã trả tiền mà trang theo dõi chưa hiện “Đã chốt đơn”, bấm đồng bộ lại để máy chủ chuyển các đơn đã trả còn kẹt theo trạng thái lô. Đơn chưa trả tiền không bị chuyển.</p>
            <div class="ops-actions">
              <button class="ops-btn" :disabled="busy" data-testid="repair-lock" @click="repairLock">Đồng bộ lại trạng thái chốt sổ</button>
            </div>
          </template>
          <div v-if="batch && cs.phase !== 'open'" class="ops-actions">
            <button class="ops-btn" :disabled="busy" data-testid="po-csv" @click="downloadPo">Tải lệnh mua (CSV, kg thô chính xác)</button>
          </div>
          <p v-if="msg" class="ops-ok" role="status" data-testid="cutoff-msg">{{ msg }}</p>
          <p v-if="actionError" class="ops-error" role="alert" data-testid="cutoff-error">{{ actionError }}</p>
        </section>

        <section v-if="isAdmin" class="ops-card ops-noprint" aria-label="Thanh toán muộn">
          <LatePaymentsView />
        </section>

        <p v-if="rescueMsg" class="ops-ok" role="status" data-testid="charge-accept-msg">{{ rescueMsg }}</p>
        <p v-if="rescueError" class="ops-error" role="alert" data-testid="charge-accept-error">{{ rescueError }}</p>

        <section v-if="awaitingWeeks.length" class="ops-card ops-noprint" aria-label="Đơn chờ tới mốc trừ tiền" data-testid="awaiting-weeks">
          <h2 class="plan-h2">Đơn chờ tới mốc trừ tiền ({{ awaitingWeeks.length }})</h2>
          <p class="ops-muted">Các đơn này chưa tới mốc trừ tiền nên chưa phải đơn giữ lại. Hệ thống sẽ tự trừ khi tới mốc; chỉ bấm trừ ngay khi khách đã đủ số dư và cần nhận vào lô sớm.</p>
          <ul class="held-list">
            <li v-for="w in awaitingWeeks" :key="w.weekId" class="held-row" :data-held="w.orderCode || w.weekId">
              <div>
                <strong class="mono">{{ w.orderCode || 'Chưa có mã đơn' }}</strong>
                <span v-if="w.customerName"> · {{ w.customerName }}</span>
                <span class="ops-pill">{{ w.reasonLabel }}</span>
                <div class="ops-muted">
                  Trạng thái: {{ w.statusLabel }}<template v-if="w.chargeAt"> · mốc trừ {{ fmtDeadline(new Date(w.chargeAt)) }}</template>
                </div>
              </div>
              <button
                v-if="can('batchLock')"
                class="ops-btn" type="button"
                :disabled="busyWeek === w.weekId"
                data-testid="charge-and-accept" @click="chargeAndAccept(w)"
              >{{ busyWeek === w.weekId ? 'Đang trừ tiền…' : 'Trừ tiền ngay và nhận vào lô' }}</button>
            </li>
          </ul>
        </section>

        <section v-if="heldOnlyWeeks.length" class="ops-card ops-noprint" aria-label="Đơn giữ lại chưa vào lô" data-testid="held-weeks">
          <h2 class="plan-h2">Đơn giữ lại chưa vào lô ({{ heldOnlyWeeks.length }})</h2>
          <p v-if="!batchFinished" class="ops-muted">Đơn chưa trừ được tiền nên chưa vào lô. Khi khách đã đủ số dư / thẻ dùng được, bấm “Trừ tiền và nhận vào lô” để máy chủ thử trừ ngay và nhận đơn vào lô (chỉ khi lô chưa bắt đầu sơ chế). Kết quả thành công hay thất bại luôn hiện thành chữ ngay trên màn này.</p>
          <p v-else class="ops-muted" data-testid="held-finished-note">Lô này đã kết thúc nên không còn nút nhận đơn vào lô. Xử lý tiếp theo hướng dẫn ở từng đơn bên dưới.</p>
          <ul class="held-list">
            <li v-for="w in heldOnlyWeeks" :key="w.weekId" class="held-row" :data-held="w.orderCode || w.weekId">
              <div>
                <strong class="mono">{{ w.orderCode || 'Chưa có mã đơn' }}</strong>
                <span v-if="w.customerName"> · {{ w.customerName }}</span>
                <span class="ops-pill ops-pill-warn">{{ w.reasonLabel }}</span>
                <div class="ops-muted">
                  Trạng thái: {{ w.statusLabel }}<template v-if="w.amountNeededVnd != null"> · cần nạp thêm {{ fmt(w.amountNeededVnd) }}</template><template v-if="w.chargeAt"> · mốc trừ {{ fmtDeadline(new Date(w.chargeAt)) }}</template>
                </div>
                <p v-if="batchFinished" class="ops-muted" data-testid="held-finished-guidance">{{ finishedBatchGuidance(w) }}
                  <button class="ops-btn" type="button" data-testid="held-finished-link" @click="scrollToLate">Mở Thanh toán muộn bên dưới để xử lý đơn này</button>
                  (chính sách chuyển tuần hay hoàn tiền chờ chủ dự án chốt — chưa tự áp dụng).</p>
              </div>
              <button
                v-if="can('batchLock')"
                class="ops-btn ops-btn-primary" type="button"
                :disabled="busyWeek === w.weekId"
                data-testid="charge-and-accept" @click="chargeAndAccept(w)"
              >{{ busyWeek === w.weekId ? 'Đang trừ tiền…' : 'Trừ tiền và nhận vào lô' }}</button>
            </li>
          </ul>
          <p v-if="cs.phase === 'prepping'" class="ops-muted">Lô đã bắt đầu sơ chế nên không nhận thêm đơn vào lô này được nữa. Xử lý tiếp: chuyển sang tuần giao kế tiếp hoặc hoàn tiền theo chính sách.</p>
        </section>

        <section class="ops-card ops-noprint" aria-label="Nhu cầu theo SKU">
          <h2 class="plan-h2">
            Nhu cầu theo SKU
            <span class="ops-pill" :class="ov.detail.closed ? 'ops-pill-ok' : 'ops-pill-warn'">{{ ov.detail.closed ? 'ĐÃ CHỐT' : 'DỰ KIẾN' }}</span>
          </h2>
          <div class="ops-table-wrap">
            <table class="ops-table" data-testid="sku-table">
              <thead><tr><th>Nguyên liệu</th><th class="r">Túi chuẩn</th><th class="r">kg</th></tr></thead>
              <tbody>
                <tr v-for="r in skuRows" :key="r.key">
                  <td>
                    <strong>{{ r.name }}</strong> <span class="mono ops-muted">{{ r.key }}</span>
                    <StickerTag :temp="r.temp" />
                  </td>
                  <td class="r">{{ r.bags }} × {{ r.bagGrams }}g</td>
                  <td class="r"><strong>{{ kg(r.kg) }}</strong></td>
                </tr>
                <tr v-for="r in ov.detail.hub" :key="r.key">
                  <td><strong>{{ r.name }}</strong> <span class="mono ops-muted">{{ r.key }}</span> <span class="ops-pill">Điểm tập kết ghép</span></td>
                  <td class="r">—</td><td class="r"><strong>{{ kg(r.kg) }}</strong></td>
                </tr>
                <tr v-for="r in sauceRows" :key="r.key">
                  <td><strong>{{ r.name }}</strong> <span class="mono ops-muted">{{ r.key }}</span> <StickerTag temp="chill" /></td>
                  <td class="r">{{ r.bags }} × {{ r.bagGrams }}g</td><td class="r">{{ kg((r.bags * r.bagGrams) / 1000) }}</td>
                </tr>
                <tr v-if="!skuRows.length"><td colspan="3" class="ops-muted">Chưa có đơn cho ngày này.</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="ops-card ops-noprint" aria-label="Phiếu sản xuất">
          <h2 class="plan-h2">Phiếu sản xuất</h2>
          <p class="ops-muted">Theo mẫu BATCH-TEST của nhà máy: 3 bảng (nguyên liệu nhà máy đối tác KCN Hiệp Phước, xốt, hải sản điểm tập kết).
            {{ ov.sheet.status === 'closed' ? 'Số liệu đã chốt, in gửi quản đốc.' : 'Chưa chốt sổ nên đây là bản nháp dự kiến.' }}</p>
          <div class="ops-actions">
            <button class="ops-btn ops-btn-primary" data-testid="open-sheet" @click="showSheet = !showSheet">{{ showSheet ? 'Ẩn phiếu' : 'Xem phiếu sản xuất' }}</button>
            <button class="ops-btn" data-testid="print-sheet" @click="printSheet">In phiếu sản xuất</button>
          </div>
        </section>
        <section v-if="showSheet" class="ops-card ops-print-block sheet-card">
          <ProductionSheet :sheet="ov.sheet" />
        </section>
      </template>

      <section class="ops-card ops-noprint" aria-label="Dự kiến 4 tuần">
        <h2 class="plan-h2">Dự kiến 4 tuần <span class="ops-pill ops-pill-warn">DỰ KIẾN</span></h2>
        <p class="ops-muted">Cộng từ các gói đang chạy (kg nguyên liệu sơ chế). Phần ngày đã chốt sổ ghi riêng. Cột cuối là năng lực xưởng đã xác nhận cho tuần sau.</p>
        <div class="ops-table-wrap">
          <table class="ops-table week-table" data-testid="week-table">
            <thead>
              <tr>
                <th class="sticky">Nguyên liệu</th>
                <th v-for="(w, i) in ov.weeks" :key="w.start" class="r">
                  Tuần {{ i + 1 }}<small>{{ dm(w.start) }}–{{ dm(w.end) }}</small><small>{{ w.boxes }} thùng</small>
                </th>
                <th>Xưởng báo (tuần 2)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in ov.weekRows" :key="r.key">
                <td class="sticky"><strong>{{ r.name }}</strong> <StickerTag :temp="r.temp" /><span v-if="r.hub" class="ops-pill">Điểm tập kết</span></td>
                <td v-for="(v, i) in r.kg" :key="i" class="r">
                  <strong>{{ kg(v) }}</strong>
                  <small v-if="r.closedKg[i] > 0" class="ops-muted">chốt {{ kg(r.closedKg[i]) }}</small>
                </td>
                <td>
                  <template v-if="r.hub">—</template>
                  <template v-else>
                    <span v-if="cap(r.key) && cap(r.key).status === 'ok'" class="ops-pill ops-pill-ok">Đủ năng lực</span>
                    <span v-else-if="cap(r.key)" class="ops-pill ops-pill-bad">Thiếu {{ cap(r.key).shortBags }} túi</span>
                    <span v-else class="ops-muted">Chưa báo</span>
                  </template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <h3 class="plan-h3">Gói xốt (số túi)</h3>
        <div class="ops-table-wrap">
          <table class="ops-table week-table">
            <thead><tr><th class="sticky">Mã xốt</th><th v-for="(w, i) in ov.weeks" :key="w.start" class="r">Tuần {{ i + 1 }}</th></tr></thead>
            <tbody>
              <tr v-for="r in ov.weekSauces" :key="r.key">
                <td class="sticky"><strong>{{ r.name }}</strong> <span class="mono ops-muted">{{ r.key }}</span></td>
                <td v-for="(v, i) in r.bags" :key="i" class="r">{{ v }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../../shared/api';
import { fmtDay, fmtDeadline, serverNow } from '../../shared/utils/time';
import { can, ctx, session } from '../session';
import { useLive } from '../useLive';
import { downloadText, poCsvName, withBom } from '../download';
import { cutoffState, lockErrorMessage, lockRequest, lockSummary, repairLockRequest } from '../planning/cutoff';
import { batchPhaseOf, chargeAcceptError, chargeAcceptSummary, deliveredWeeksCount, normalizeHeldWeeks, splitHeldWeeks } from '../planning/heldWeeks';
import { finishedBatchGuidance, isFinishedPhase } from '../improve';
import { fmt } from '../../shared/utils/formatters';
import { dm, kg, shortDay } from '../format';
const fullDay = (key) => { const [y, m, d] = String(key).split('-'); return `${d}/${m}/${y}`; };
import StickerTag from '../components/StickerTag.vue';
import ProductionSheet from '../components/ProductionSheet.vue';
import LatePaymentsView from './LatePaymentsView.vue';

const route = useRoute();
const isAdmin = computed(() => session.value?.role === 'admin');
const scrollToLate = () => document.getElementById('thanh-toan-muon')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
onMounted(() => { if (route.query.section === 'thanh-toan-muon') nextTick(scrollToLate); });
const ov = ref(null);
const error = ref('');
const showSheet = ref(false);
let day = null;

const batch = ref(null);
const batchDetail = ref(null);
const busyWeek = ref(null);
// Kết quả cứu đơn giữ ở cấp màn hình: đơn thành công sẽ rời danh sách giữ
// lại sau khi tải lại, nên thông báo theo từng dòng sẽ biến mất (lỗi cũ).
const rescueMsg = ref('');
const rescueError = ref('');
const lockReason = ref('');
const busy = ref(false);
const msg = ref('');
const actionError = ref('');

async function load(d = day) {
  let stage = 'Kế hoạch & chốt sổ';
  try {
    const o = await api.ops.planning.overview(ctx.value, d);
    ov.value = o;
    day = o.day;
    // Lô của ngày đang xem (trạng thái chốt sổ thật nằm ở máy chủ); chưa có lô = chưa ai chốt
    stage = 'danh sách lô giao';
    const list = await api.ops.batches.list(ctx.value);
    batch.value = list.find((b) => b.delivery_date === o.day) || null;
    // Chi tiết lô (tuần tạm hoãn / đã giao / phase) nếu backend có; backend cũ lỗi thì ẩn khối, không vỡ trang.
    try {
      batchDetail.value = batch.value ? await api.ops.batches.get(ctx.value, o.day) : null;
    } catch {
      batchDetail.value = null;
      error.value = 'Chưa tải được chi tiết lô (đơn giữ/đã giao có thể chưa đủ) — số kế hoạch vẫn hiện, hãy tải lại sau ít phút.';
      return;
    }
    error.value = '';
  } catch (e) {
    const diag = [e?.code, e?.status ? `HTTP ${e.status}` : '', e?.details?.stage ? `bước ${e.details.stage}` : '', e?.details?.error_code ? `mã gốc ${e.details.error_code}` : ''].filter(Boolean).join(' · ');
    error.value = `Chưa tải được ${stage}: ${e.message}${diag ? ` (${diag})` : ''}`;
  }
}

const cs = computed(() => cutoffState({
  batch: batch.value,
  cutoffAt: ov.value && ov.value.detail ? ov.value.detail.cutoffAt : null,
  now: serverNow(),
  phase: batchPhaseOf(ov.value && ov.value.detail, batchDetail.value, batch.value)
}));
const heldWeeks = computed(() => normalizeHeldWeeks(ov.value && ov.value.detail, batchDetail.value, batch.value));
const awaitingWeeks = computed(() => splitHeldWeeks(heldWeeks.value).awaiting);
const heldOnlyWeeks = computed(() => splitHeldWeeks(heldWeeks.value).held);
const batchFinished = computed(() => isFinishedPhase(cs.value.phase));
const deliveredCount = computed(() => deliveredWeeksCount(ov.value && ov.value.detail, batchDetail.value, batch.value));
const phaseLabel = computed(() => ({ open: 'CHƯA CHỐT', locked: 'ĐÃ CHỐT', prepping: 'ĐANG SƠ CHẾ', delivered: 'ĐÃ GIAO HẾT', closed: 'ĐÃ ĐÓNG' })[cs.value.phase]);

async function run(fn, okText) {
  busy.value = true;
  msg.value = '';
  actionError.value = '';
  try {
    const r = await fn();
    msg.value = typeof okText === 'function' ? okText(r) : okText;
    await load();
  } catch (e) {
    actionError.value = lockErrorMessage(e);
  } finally {
    busy.value = false;
  }
}

const lock = () => {
  let body;
  try {
    body = lockRequest({ date: day, early: cs.value.early, reason: lockReason.value });
  } catch (e) {
    actionError.value = e.message;
    return;
  }
  return run(() => api.ops.batches.lock(ctx.value, body), (r) => lockSummary(r));
};
const startPrep = () => run(() => api.ops.batches.startPrep(ctx.value, day), 'Đã bắt đầu sơ chế.');
const repairLock = () => run(() => api.ops.batches.lock(ctx.value, repairLockRequest({ date: day })), (r) => lockSummary(r));

async function chargeAndAccept(w) {
  const label = w.orderCode || w.customerName || 'đơn chưa có mã';
  // Không bao giờ im lặng: lô đã sơ chế/kết thúc thì giải thích ngay tại màn
  // này và chỉ đường xử lý, thay vì nút bị disable bấm không phản hồi.
  if (batchFinished.value || cs.value.phase === 'prepping') {
    rescueMsg.value = '';
    rescueError.value = `Đơn ${label}: lô ngày ${day} ${batchFinished.value ? 'đã kết thúc' : 'đã bắt đầu sơ chế'} nên không trừ tiền và nhận vào lô này được nữa. Xử lý tiếp ở mục Thanh toán muộn (chuyển sang tuần giao kế tiếp hoặc hoàn tiền theo chính sách chờ chủ dự án chốt).`;
    return;
  }
  const ok = typeof window === 'undefined' || !window.confirm
    || window.confirm(`Trừ tiền ngay cho đơn ${label} (${w.reasonLabel}) và nhận vào lô ngày ${day}? Chỉ bấm khi khách đã đủ số dư / thẻ dùng được.`);
  if (!ok) {
    rescueError.value = '';
    rescueMsg.value = `Đơn ${label}: đã hủy thao tác, chưa trừ tiền và chưa thay đổi trạng thái đơn.`;
    return;
  }
  busyWeek.value = w.weekId;
  rescueMsg.value = '';
  rescueError.value = '';
  try {
    const r = await api.ops.batches.chargeAndAccept(ctx.value, { date: day, weekId: w.weekId });
    const summary = chargeAcceptSummary(r, w.orderCode);
    // Thất bại dạng payload (không ném lỗi) cũng phải hiện như lỗi rõ ràng.
    if (/thất bại|không có phản hồi/.test(summary)) rescueError.value = summary;
    else rescueMsg.value = summary;
    try {
      await load();
    } catch {
      const note = ' (Chưa tải lại được danh sách — bấm tải lại trang để kiểm tra trạng thái mới nhất.)';
      if (rescueMsg.value) rescueMsg.value += note;
      else rescueError.value += note;
    }
  } catch (e) {
    rescueError.value = chargeAcceptError(e, w.orderCode);
  } finally {
    busyWeek.value = null;
  }
}

async function downloadPo() {
  busy.value = true;
  actionError.value = '';
  try {
    downloadText(poCsvName(day), withBom(await api.ops.batches.purchaseOrdersCsv(ctx.value, day)));
  } catch (e) {
    actionError.value = lockErrorMessage(e);
  } finally {
    busy.value = false;
  }
}

const skuRows = computed(() => (ov.value && ov.value.detail ? ov.value.detail.items.filter((i) => i.type === 'sku') : []));
const sauceRows = computed(() => (ov.value && ov.value.detail ? ov.value.detail.items.filter((i) => i.type === 'sauce') : []));
const cap = (key) => {
  const w = ov.value && ov.value.weeks[1];
  return w && ov.value.capacity[w.start] ? ov.value.capacity[w.start][key] : null;
};

async function printSheet() {
  showSheet.value = true;
  await nextTick();
  window.print();
}

useLive(() => load(), { every: 6000 });
</script>

<style scoped>
.held-list { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
.held-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-start; justify-content: space-between; }
</style>

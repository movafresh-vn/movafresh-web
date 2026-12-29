<template>
  <div class="qo-orders-box" data-testid="quick-orders-list-panel">
    <div class="qo-orders-head">
      <div>
        <h3>Danh sách đơn Đặt nhanh &amp; Xuất CSV Vận hành</h3>
        <p class="ops-muted">
          Lệnh Bếp &amp; Giao hàng khóa cứng chỉ xuất đơn Đã thanh toán khớp 100% (chặn tuyệt đối đơn chờ hoặc lệch tiền 3388).
        </p>
      </div>
      <div class="qo-export-actions">
        <button
          type="button"
          class="ops-btn ops-btn-primary qo-btn-compact"
          data-testid="qo-export-kitchen-btn"
          :disabled="counts.paid === 0 || loading || exportingScope !== ''"
          @click="exportKitchenCsv"
        >
          {{ exportingScope === 'kitchen' ? 'Đang xuất CSV Bếp…' : 'Xuất CSV Bếp & Giao (chỉ Paid)' }}
        </button>
        <button
          type="button"
          class="ops-btn qo-btn-compact"
          data-testid="qo-export-reconcile-btn"
          :disabled="loading || exportingScope !== ''"
          @click="exportReconcileCsv"
        >
          {{ exportingScope === 'reconcile' ? 'Đang xuất Đối soát…' : 'Xuất CSV Đối soát' }}
        </button>
      </div>
    </div>

    <!-- THANH THỐNG KÊ NHANH -->
    <div class="qo-summary-bar num" data-testid="qo-orders-summary">
      <div class="qo-stat-pill">
        <span>Tổng đơn</span>
        <b>{{ counts.total }}</b>
      </div>
      <div class="qo-stat-pill is-paid">
        <span>Đã thanh toán (Paid)</span>
        <b>{{ counts.paid }} · {{ fmt(counts.paid_amount_vnd) }}</b>
      </div>
      <div class="qo-stat-pill" :class="{ 'is-danger': counts.mismatch > 0 }">
        <span>Lệch tiền (Mismatch)</span>
        <b>{{ counts.mismatch }}</b>
      </div>
      <div class="qo-stat-pill is-pending">
        <span>Chờ thanh toán</span>
        <b>{{ counts.pending_payment }}</b>
      </div>
    </div>

    <!-- BỘ LỌC -->
    <form class="qo-filter-bar" @submit.prevent="loadOrders">
      <label class="qo-filter-field">
        <span>Trạng thái</span>
        <select v-model="statusFilter" class="qo-ctl" @change="loadOrders">
          <option value="">Tất cả trạng thái</option>
          <option value="paid">Đã thanh toán (paid)</option>
          <option value="mismatch">Lệch tiền (mismatch)</option>
          <option value="pending_payment">Chờ thanh toán (pending_payment)</option>
          <option value="cancelled">Đã hủy (cancelled)</option>
          <option value="expired">Hết hạn (expired)</option>
        </select>
      </label>

      <label class="qo-filter-field">
        <span>Ngày giao</span>
        <input v-model="deliveryDate" type="date" class="qo-ctl" @change="loadOrders" />
      </label>

      <label class="qo-filter-field">
        <span>Mã SKU</span>
        <select v-model="skuCode" class="qo-ctl" @change="loadOrders">
          <option value="">Tất cả Set</option>
          <option v-for="s in skuOptions" :key="s.code" :value="s.code">
            {{ s.code }} — {{ s.name_vi }}
          </option>
        </select>
      </label>

      <label class="qo-filter-field qo-filter-search">
        <span>Tìm kiếm nhanh</span>
        <input
          v-model.trim="searchQuery"
          type="search"
          class="qo-ctl"
          placeholder="Tên, SĐT, mã chuyển khoản PayOS…"
        />
      </label>

      <div class="qo-filter-btns">
        <button type="submit" class="ops-btn qo-btn-compact" :disabled="loading">
          {{ loading ? 'Đang tải…' : 'Lọc / Tải lại' }}
        </button>
        <button
          v-if="hasActiveFilter"
          type="button"
          class="ops-btn ops-btn-ghost qo-btn-compact"
          :disabled="loading"
          @click="resetFilters"
        >
          Xóa lọc
        </button>
      </div>
    </form>

    <!-- BANNER LỖI -->
    <div v-if="errorMsg" class="ops-alert ops-alert-err" role="alert" data-testid="qo-orders-error">
      {{ errorMsg }}
    </div>

    <!-- BẢNG DANH SÁCH ĐƠN -->
    <div
      v-if="orders.length > 0"
      class="qo-list-table-wrap"
      tabindex="0"
      role="region"
      aria-label="Danh sách đơn đặt nhanh Mova Fresh"
    >
      <table class="qo-list-table" data-testid="qo-orders-table">
        <thead>
          <tr>
            <th scope="col">Mã CK / Kênh</th>
            <th scope="col">Ngày giao</th>
            <th scope="col">Set đặt nhanh</th>
            <th scope="col">Người nhận &amp; Giao hàng</th>
            <th scope="col">Số tiền (VND)</th>
            <th scope="col">Trạng thái</th>
            <th scope="col">Thời gian TT</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="o in orders"
            :key="o.id"
            :class="{ 'is-mismatch-row': isMismatchOrder(o) }"
          >
            <td class="num">
              <div class="qo-code-main">{{ o.transfer_description || '—' }}</div>
              <div class="qo-sub-meta">
                <span v-if="o.provider_order_code">#{{ o.provider_order_code }}</span>
                <span class="qo-chan-pill">{{ o.channel === 'zmp' ? 'Zalo Mini App' : 'Web' }}</span>
              </div>
            </td>
            <td class="num">
              <b>{{ o.delivery_date }}</b>
            </td>
            <td>
              <div><b>{{ o.sku_name_vi }}</b></div>
              <div class="qo-sub-meta">
                <code>{{ o.sku_code }}</code>
                <span>{{ o.people_count }} người · {{ o.servings_count }} suất</span>
              </div>
            </td>
            <td>
              <div><b>{{ o.recipient_name }}</b> · <span class="num">{{ formatPhoneDisplay(o.phone) }}</span></div>
              <div class="qo-addr-line">{{ o.address }}</div>
              <div v-if="o.note" class="qo-note-line">Ghi chú: {{ o.note }}</div>
              <div v-if="o.b2b_invoice?.tax_code || o.b2b_invoice?.company_name" class="qo-b2b-badge">
                HĐ B2B: {{ o.b2b_invoice.tax_code || '—' }} · {{ o.b2b_invoice.company_name || '—' }}
              </div>
            </td>
            <td class="num">
              <div>Dự kiến: <b>{{ fmt(o.expected_amount_vnd) }}</b></div>
              <template v-if="isMismatchOrder(o)">
                <div class="qo-mismatch-amt">
                  Thực nhận: <b>{{ fmt(o.received_amount_vnd) }}</b>
                  ({{ formatDiffVnd(o.received_amount_vnd - o.expected_amount_vnd) }})
                </div>
                <div class="qo-mismatch-hint">Cần đối soát treo 3388 ở bảng trên</div>
              </template>
              <div v-else-if="o.received_amount_vnd > 0" class="qo-sub-meta">
                Thực nhận: {{ fmt(o.received_amount_vnd) }}
              </div>
            </td>
            <td>
              <span class="qo-status-badge" :class="`tone-${statusTone(o)}`">
                {{ statusLabel(o.status) }}
              </span>
              <div v-if="o.intent_status && o.intent_status !== o.status" class="qo-sub-meta">
                PayOS: {{ o.intent_status }}
              </div>
            </td>
            <td class="num">
              <div>{{ o.paid_at ? formatTime(o.paid_at) : '—' }}</div>
              <div class="qo-sub-meta">Tạo: {{ formatTime(o.created_at) }}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else-if="!loading && !errorMsg" class="qo-empty-state" role="status" data-testid="qo-orders-empty">
      Chưa có đơn đặt nhanh nào khớp bộ lọc hiện tại.
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { formatPhoneDisplay } from '../../shared/utils/phone';
import { exportOpsQuickOrdersCsv, getOpsQuickOrders } from '../../shared/api/quickOrderApi.js';
import { fmt } from '../../shared/utils/formatters.js';
import { downloadText, withBom } from '../download.js';
import { financeError } from '../financeUi.js';

const props = defineProps({
  skus: {
    type: Array,
    default: () => []
  }
});

const loading = ref(false);
const exportingScope = ref('');
const errorMsg = ref('');
const statusFilter = ref('');
const deliveryDate = ref('');
const skuCode = ref('');
const searchQuery = ref('');
const orders = ref([]);
const counts = ref({
  total: 0,
  paid: 0,
  mismatch: 0,
  pending_payment: 0,
  cancelled: 0,
  expired: 0,
  paid_amount_vnd: 0
});

const skuOptions = computed(() => (Array.isArray(props.skus) ? props.skus : []));
const hasActiveFilter = computed(() =>
  Boolean(statusFilter.value || deliveryDate.value || skuCode.value || searchQuery.value)
);

const STATUS_LABELS = {
  paid: 'Đã thanh toán',
  mismatch: 'Lệch tiền (3388)',
  pending_payment: 'Chờ thanh toán',
  cancelled: 'Đã hủy',
  expired: 'Hết hạn'
};

function statusLabel(st) {
  return STATUS_LABELS[st] || st || '—';
}

function isMismatchOrder(o) {
  return o?.status === 'mismatch' || o?.intent_status === 'mismatch';
}

function statusTone(o) {
  if (isMismatchOrder(o)) return 'danger';
  if (o?.status === 'paid' && o?.intent_status === 'paid') return 'ok';
  if (o?.status === 'pending_payment') return 'warn';
  return 'muted';
}

function formatDiffVnd(diff) {
  const n = Number(diff || 0);
  if (n === 0) return '0đ';
  return `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
}

function formatTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return `${d.toLocaleDateString('vi-VN')} ${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
}

async function loadOrders() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await getOpsQuickOrders({
      status: statusFilter.value,
      delivery_date: deliveryDate.value,
      sku_code: skuCode.value,
      search: searchQuery.value
    });
    orders.value = Array.isArray(res?.orders) ? res.orders : [];
    if (res?.counts) {
      counts.value = {
        total: Number(res.counts.total ?? 0),
        paid: Number(res.counts.paid ?? 0),
        mismatch: Number(res.counts.mismatch ?? 0),
        pending_payment: Number(res.counts.pending_payment ?? 0),
        cancelled: Number(res.counts.cancelled ?? 0),
        expired: Number(res.counts.expired ?? 0),
        paid_amount_vnd: Number(res.counts.paid_amount_vnd ?? 0)
      };
    }
  } catch (e) {
    errorMsg.value = financeError(e);
  } finally {
    loading.value = false;
  }
}

async function resetFilters() {
  statusFilter.value = '';
  deliveryDate.value = '';
  skuCode.value = '';
  searchQuery.value = '';
  await loadOrders();
}

async function exportKitchenCsv() {
  exportingScope.value = 'kitchen';
  errorMsg.value = '';
  try {
    const res = await exportOpsQuickOrdersCsv({
      scope: 'kitchen',
      delivery_date: deliveryDate.value,
      sku_code: skuCode.value,
      search: searchQuery.value
    });
    downloadText(`quick-orders-kitchen-${deliveryDate.value || 'all'}.csv`, withBom(res.text));
  } catch (e) {
    errorMsg.value = financeError(e);
  } finally {
    exportingScope.value = '';
  }
}

async function exportReconcileCsv() {
  exportingScope.value = 'reconcile';
  errorMsg.value = '';
  try {
    const res = await exportOpsQuickOrdersCsv({
      scope: 'reconcile',
      status: statusFilter.value,
      delivery_date: deliveryDate.value,
      sku_code: skuCode.value,
      search: searchQuery.value
    });
    downloadText(`quick-orders-reconcile-${deliveryDate.value || 'all'}.csv`, withBom(res.text));
  } catch (e) {
    errorMsg.value = financeError(e);
  } finally {
    exportingScope.value = '';
  }
}

defineExpose({
  reload: loadOrders
});

onMounted(() => {
  void loadOrders();
});
</script>

<style scoped>
.qo-orders-box {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  display: grid;
  gap: 12px;
}

.qo-orders-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.qo-orders-head h3 {
  margin: 0 0 4px;
  font-size: 16px;
}

.qo-export-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.qo-btn-compact {
  min-height: 44px;
  padding: 0 16px;
  font-size: 14px;
}

.qo-summary-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
}

.qo-stat-pill {
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--surface, var(--cream));
  border: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.qo-stat-pill span {
  font-size: 12px;
  color: var(--muted);
}

.qo-stat-pill b {
  font-size: 16px;
  color: var(--ink);
}

.qo-stat-pill.is-paid {
  background: var(--green-soft);
  border-color: var(--green);
}

.qo-stat-pill.is-paid b {
  color: var(--green-d);
}

.qo-stat-pill.is-pending {
  background: var(--amber-soft, var(--cream-warm));
}

.qo-stat-pill.is-danger {
  background: var(--red-soft, var(--cream-warm));
  border-color: var(--red);
}

.qo-stat-pill.is-danger b {
  color: var(--red);
}

.qo-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
}

.qo-filter-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
}

.qo-filter-search {
  flex: 1 1 220px;
}

.qo-ctl {
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--line-strong, var(--line));
  border-radius: 10px;
  background: var(--white);
  color: var(--ink);
  font-family: var(--font);
  font-size: 14px;
}

.qo-filter-btns {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-list-table-wrap {
  overflow: auto;
  max-inline-size: 100%;
  max-block-size: min(540px, 75vh);
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--white);
}

.qo-list-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
}

.qo-list-table thead {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
  background: var(--surface, var(--cream));
}

.qo-list-table th,
.qo-list-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--line-2, var(--line));
  text-align: left;
  vertical-align: top;
}

.qo-list-table th {
  font-weight: 700;
  white-space: nowrap;
}

.is-mismatch-row {
  background: var(--red-soft, rgba(196, 58, 20, 0.08));
}

.qo-code-main {
  font-weight: 700;
}

.qo-sub-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted);
}

.qo-chan-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--surface, var(--cream));
  border: 1px solid var(--line);
  font-size: 11px;
  font-weight: 600;
}

.qo-addr-line {
  margin-top: 2px;
  color: var(--ink);
}

.qo-note-line {
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted);
}

.qo-b2b-badge {
  display: inline-flex;
  align-items: center;
  margin-top: 4px;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--amber-soft, var(--cream-warm));
  color: var(--ink);
  font-size: 11px;
  font-weight: 600;
}

.qo-mismatch-amt {
  margin-top: 2px;
  color: var(--red);
  font-weight: 700;
}

.qo-mismatch-hint {
  margin-top: 2px;
  font-size: 11px;
  font-weight: 600;
  color: var(--red);
}

.qo-status-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.qo-status-badge.tone-ok {
  background: var(--green-soft);
  color: var(--green-d);
}

.qo-status-badge.tone-danger {
  background: var(--red-soft, rgba(196, 58, 20, 0.14));
  color: var(--red);
}

.qo-status-badge.tone-warn {
  background: var(--amber-soft, var(--cream-warm));
  color: var(--amber-ink, var(--ink));
}

.qo-status-badge.tone-muted {
  background: var(--surface, var(--cream));
  color: var(--muted);
}

.qo-empty-state {
  padding: 16px;
  border-radius: 12px;
  background: var(--surface, var(--cream));
  color: var(--muted);
  font-size: 14px;
  text-align: center;
}
</style>

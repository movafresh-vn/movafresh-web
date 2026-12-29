<template>
  <section v-if="loading && !sum" class="pl-card bal" aria-busy="true" aria-live="polite">
    <p class="pl-note">{{ t('account.creditTab.loading') }}</p>
  </section>

  <section v-else-if="error && !sum" class="pl-card bal" role="alert">
    <p class="pl-error">{{ error }}</p>
    <button type="button" class="pl-btn outline sm" @click="load()">{{ t('account.creditTab.retryBtn') }}</button>
  </section>

  <div v-else-if="sum" class="credit">
    <PayOsQrPanel
      v-if="returnIntent"
      :intent="returnIntent"
      :verifying-return="true"
      @paid="onReturnIntentPaid"
      @cancelled="returnIntent = null"
    />
    <section class="pl-card bal">
      <h2 class="pl-h2">{{ t('account.creditTab.title') }}</h2>
      <p class="total num">{{ fmt(sum.balance.total_vnd) }}</p>
      <div class="split">
        <div class="part">
          <small>{{ t('account.creditTab.realTitle') }}</small>
          <b class="num">{{ fmt(sum.balance.real_vnd) }}</b>
          <span v-if="sum.balance.held_real_vnd > 0" class="num">{{ t('account.creditTab.heldNote', { amount: fmt(sum.balance.held_real_vnd) }) }}</span>
          <span>{{ t('account.creditTab.realDesc') }}</span>
        </div>
        <div class="part promo">
          <small>{{ t('account.creditTab.promoTitle') }}</small>
          <b class="num">{{ fmt(sum.balance.promo_vnd) }}</b>
          <span v-if="sum.balance.held_promo_vnd > 0" class="num">{{ t('account.creditTab.heldNote', { amount: fmt(sum.balance.held_promo_vnd) }) }}</span>
          <span>{{ t('account.creditTab.promoDesc') }}</span>
        </div>
      </div>
      <p
        v-if="sum.reconciliation?.manual_reconciliation_required && (sum.reconciliation.unallocated_real_vnd || 0) > 0"
        class="pl-panel warn recon-warn"
      >
        <span>{{ t('account.creditTab.reconWarnPre', { amount: fmt(sum.reconciliation.unallocated_real_vnd) }) }} <b>{{ t('account.creditTab.reconTag') }}</b>.</span>
      </p>
      <p v-if="sum.spend_order" class="pl-note">{{ t('account.creditTab.spendOrderNote', { order: spendOrderText }) }}</p>
      <p v-else class="pl-note">{{ t('account.creditTab.spendOrderUnavailable') }}</p>
      <button class="pl-btn primary" type="button" @click="store.openModal('topup')">{{ t('account.creditTab.buyPackBtn') }}</button>
    </section>

    <p v-if="devClockBanner" class="pl-panel note" role="status" data-testid="dev-clock-banner">{{ devClockBanner }}</p>
    <section v-if="effectiveAlert" class="pl-panel warn" role="alert" data-testid="credit-shortfall-alert">
      <b>{{ t('account.creditTab.alertTitle', { week: (effectiveAlert.week_index ?? 0) + 1 }) }}</b>
      <p class="num">{{ shortfallLabelVi(effectiveAlert, fmt) || t('account.creditTab.alertBody', { need: fmt(topupExplain(effectiveAlert).need_vnd), shortfall: fmt(topupExplain(effectiveAlert).shortfall_vnd) }) }} <b>{{ effectiveAlert.charge_label }}</b></p>
      <button class="pl-btn orange sm" type="button" data-testid="credit-topup-btn" @click="store.openModal('topup')">
        <template v-if="effectiveAlert.suggested_topup">{{ t('account.creditTab.alertTopupBtn', { amount: fmt(topupExplain(effectiveAlert).pay_vnd) }) }} · còn thiếu {{ fmt(topupExplain(effectiveAlert).shortfall_vnd) }}</template>
        <template v-else>{{ effectiveAlert.action_label_vi || 'Mua thêm Gói Fresh Credit' }} · còn thiếu {{ fmt(topupExplain(effectiveAlert).shortfall_vnd) }}</template>
      </button>
      <p v-if="topupNote" class="pl-note" data-testid="topup-explain">{{ topupNote }}</p>
    </section>
    <p v-if="sum.alert_unavailable" class="pl-error" role="alert">{{ t('account.creditTab.alertUnavailable') }}</p>

    <section v-if="weekFlows.length" class="pl-card flows">
      <h2 class="pl-h2">{{ t('account.creditTab.flowsTitle') }}</h2>
      <ul>
        <li v-for="w in weekFlows" :key="w.week_id">
          <div>
            <b>{{ t('account.creditTab.flowWeek', { n: w.week_index }) }}<template v-if="w.order_code"> · {{ w.order_code }}</template></b>
            <small>{{ t('account.creditTab.flowDeliveryMeta', { date: w.delivery_date ? fmtDay(w.delivery_date) : '', state: holdLabel(w.hold_state) }) }}</small>
            <small class="num">
              <template v-if="w.held_real_vnd || w.held_promo_vnd">{{ t('account.creditTab.flowHeld', { real: fmt(w.held_real_vnd), promo: fmt(w.held_promo_vnd) }) }} · </template>
              <template v-if="w.captured_real_vnd || w.captured_promo_vnd">{{ t('account.creditTab.flowCaptured', { real: fmt(w.captured_real_vnd), promo: fmt(w.captured_promo_vnd) }) }} · </template>
              <template v-if="w.refunded_real_vnd || w.refunded_promo_vnd">{{ t('account.creditTab.flowRefunded', { real: fmt(w.refunded_real_vnd), promo: fmt(w.refunded_promo_vnd) }) }} · </template>
              <template v-if="w.external_paid_vnd">{{ t('account.creditTab.flowExternal', { amount: fmt(w.external_paid_vnd) }) }}</template>
            </small>
            <small v-if="w.manual_reconciliation_required" class="warn-tag">{{ t('account.creditTab.reconTag') }}</small>
          </div>
          <span class="amt num">{{ fmt(w.payable_vnd) }}</span>
        </li>
      </ul>
    </section>

    <section class="pl-card hist">
      <h2 class="pl-h2">{{ t('account.paymentBreakdown.historyTitle') }}</h2>
      <p class="pl-note">{{ t('account.paymentBreakdown.historyNote') }}</p>
      <p v-if="paymentError" class="pl-error" role="alert">{{ paymentError }}</p>
      <p v-else-if="!payments.length" class="pl-note">{{ t('account.paymentBreakdown.historyEmpty') }}</p>
      <details v-for="payment in payments" :key="payment.id">
        <summary>
          {{ payment.kind === 'week' ? t('account.paymentBreakdown.historyWeek', { n: payment.week_index }) : t(payment.kind === 'pack' ? 'account.paymentBreakdown.historyPack' : 'account.paymentBreakdown.historyChange') }}
          · {{ fmtDeadline(new Date(payment.created_at)) }}<template v-if="payment.breakdown.paid_vnd != null"> · {{ fmt(payment.breakdown.paid_vnd) }}</template>
        </summary>
        <PaymentBreakdown :kind="payment.kind" :data="payment.breakdown" />
      </details>
      <button v-if="paymentCursor" class="pl-btn sm" type="button" :disabled="paymentLoading" @click="loadPayments(paymentCursor)">{{ t('account.creditTab.loadMoreBtn') }}</button>
    </section>

    <section class="pl-card hist">
      <h2 class="pl-h2">{{ t('account.creditTab.historyTitle') }}</h2>
      <form class="search" @submit.prevent="search">
        <label for="credit-order">{{ t('account.creditTab.searchLabel') }}</label>
        <input id="credit-order" v-model.trim="orderInput" class="pl-input" maxlength="80" />
        <button class="pl-btn sm" type="submit" :disabled="loading">{{ t('account.creditTab.searchBtn') }}</button>
        <button v-if="orderCode" class="pl-btn sm" type="button" :disabled="loading" @click="clearSearch">{{ t('account.creditTab.viewAllBtn') }}</button>
      </form>
      <p v-if="!sum.history.length" class="pl-note">{{ hasDirectPaid ? 'Chưa có giao dịch Fresh Credit — đơn đã thanh toán trực tiếp nên không phát sinh bút Fresh Credit; xem mục lịch sử thanh toán ở trên.' : t('account.creditTab.noHistory') }}</p>
      <ul v-else>
        <li v-for="h in sum.history" :key="h.id">
          <div>
            <b>{{ h.label }}</b>
            <small class="num">{{ fmtDeadline(new Date(h.at)) }}</small>
            <small class="num">{{ h.compartment === 'real' ? t('account.creditTab.compReal') : t('account.creditTab.compPromo') }}: {{ fmt(h.before_vnd) }} → {{ fmt(h.after_vnd) }}</small>
            <small v-for="(alloc, ai) in h.source_allocations || []" :key="ai" class="num">{{ allocationText(alloc) }}</small>
            <small v-if="showDeliveryFee(h)" class="num">{{ t('account.creditTab.deliveryFeeIncluded', { amount: fmt(h.delivery_fee_charged_vnd) }) }}</small>
            <small v-if="h.order_code">{{ t('account.creditTab.orderCodeMeta', { code: h.order_code }) }}</small>
            <small v-else-if="h.ref_id">{{ t('account.creditTab.refMeta', { id: h.ref_id }) }}</small>
            <small v-if="h.manual_reconciliation_required" class="warn-tag">{{ t('account.creditTab.reconTag') }}</small>
          </div>
          <span class="amt num" :class="{ minus: h.amount_vnd < 0 }">{{ signed(h.amount_vnd) }}</span>
        </li>
      </ul>
      <button v-if="sum.next_cursor" class="pl-btn sm" type="button" :disabled="loading" @click="loadMore">{{ t('account.creditTab.loadMoreBtn') }}</button>
    </section>
  </div>
  <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { api } from '../../shared/api';
import { parsePayosReturnParams } from '../../shared/domain/payosPolling';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { fmtDay, fmtDeadline } from '../../shared/utils/time';
import { useMovaStore } from '../../stores/useMovaStore';
import { clockBannerText, derivePaymentShortfall, shortfallLabelVi, topupExplain } from '../../shared/domain/chargeLabels';
import { adaptAlert } from '../../shared/api/adapters/account';
import PayOsQrPanel from '../common/PayOsQrPanel.vue';
import PaymentBreakdown from '../shared/PaymentBreakdown.vue';

const { t } = useI18n();
const store = useMovaStore();
const sum = ref(null);
const returnIntent = ref(null);
const weekFlows = ref([]);
const cashflowShortfall = ref(null);
const payments = ref([]);
const paymentCursor = ref(null);
const paymentError = ref('');
const paymentLoading = ref(false);
const error = ref('');
const loading = ref(false);
const orderInput = ref('');
const orderCode = ref('');
let sequence = 0;
const spendOrderText = computed(() => sum.value.spend_order.map((b) => (b === 'real' ? t('account.creditTab.spendReal') : t('account.creditTab.spendPromo'))).join(t('account.creditTab.spendJoin')));
const holdLabel = (s) => {
  const map = t('account.creditTab.holdLabels') || {};
  return map[s] || s;
};
const hasDirectPaid = computed(() => weekFlows.value.some((w) => w.hold_state === 'direct_paid' || w.external_paid_vnd > 0));
// Đồng bộ Dashboard/WeekCard/CreditTab: ưu tiên payment_shortfall backend
// (overview hoặc week-cashflow); thiếu hẳn mới suy một chỗ bằng
// derivePaymentShortfall(credit + tuần chưa trừ).
const devClockBanner = computed(() => clockBannerText(sum.value?.clock, (iso) => fmtDeadline(new Date(iso))));
const effectiveAlert = computed(() => {
  if (sum.value?.alert) return sum.value.alert;
  if (sum.value?.payment_shortfall?.needs_topup) return adaptAlert(sum.value.payment_shortfall);
  const sup = sum.value?.supplementary_payment;
  if (sup?.payment_shortfall?.needs_topup) return adaptAlert(sup.payment_shortfall);
  if (cashflowShortfall.value?.needs_topup) return adaptAlert(cashflowShortfall.value);
  const flowShortfall = weekFlows.value.find((w) => w.payment_shortfall?.needs_topup)?.payment_shortfall;
  if (flowShortfall) return adaptAlert(flowShortfall);
  const derived = derivePaymentShortfall({
    balanceVnd: sum.value?.balance?.total_vnd ?? null,
    weeks: weekFlows.value
  });
  return derived ? adaptAlert(derived) : null;
});

const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v))}`;
// Nút bổ sung là giá GÓI cố định, không phải số thiếu: nói rõ cả ba số.
const topupNote = computed(() => {
  const a = effectiveAlert.value;
  if (!a) return '';
  if (!a.suggested_topup) return `${shortfallLabelVi(a, fmt)} Máy chủ chưa gợi ý gói cụ thể; chọn gói trong hộp mua gói.`;
  const x = topupExplain(a);
  const parts = [];
  if (x.need_vnd != null) parts.push(`${x.unpaid_week_count ?? ''} tuần còn lại cần ${fmt(x.total_unpaid_vnd ?? x.need_vnd)}`);
  if (x.balance_vnd != null) parts.push(`số dư hiện có ${fmt(x.balance_vnd)}`);
  if (x.shortfall_vnd != null) parts.push(`còn thiếu ${fmt(x.shortfall_vnd)}`);
  parts.push(`số trên nút ${fmt(x.pay_vnd)} là giá gói trả trước cố định (không phải số thiếu)`);
  if (x.credit_received_vnd != null) parts.push(`gói cộng ${fmt(x.credit_received_vnd)} Fresh Credit${x.bonus_vnd ? ` (gồm ưu đãi ${fmt(x.bonus_vnd)})` : ''}`);
  if (x.remaining_shortfall_vnd > 0) parts.push(`mua gói này xong vẫn còn thiếu ${fmt(x.remaining_shortfall_vnd)}`);
  else if (x.surplus_vnd > 0) parts.push(`sau khi trừ các tuần còn lại còn dư ${fmt(x.surplus_vnd)} cho tuần sau`);
  return `${parts.join(' · ')}.`;
});
// Phí giao trong bút chỉ hiện khi hợp lý: không lớn hơn số tiền của bút và
// không bằng toàn bộ bút khuyến mãi (khuyến mãi 150k không thành phí giao).
const showDeliveryFee = (h) => h.delivery_fee_charged_vnd > 0
  && h.delivery_fee_charged_vnd <= Math.abs(h.amount_vnd)
  && !(h.compartment === 'promo' && h.delivery_fee_charged_vnd >= Math.abs(h.amount_vnd));
const allocationText = (alloc) => {
  const kind = String(alloc?.source_type || alloc?.type || alloc?.kind || '').toLowerCase();
  const amount = alloc?.amount_vnd ?? alloc?.value_vnd;
  const label = /promo|promotion|khuyến|gift|voucher|bonus/.test(kind) ? 'Nguồn khuyến mãi'
    : /real|cash|bank|paid/.test(kind) ? 'Nguồn tiền thật' : 'Nguồn thanh toán';
  return amount != null ? `${label}: ${fmt(Math.abs(amount))}` : label;
};

async function loadPayments(cursor = null) {
  const seq = sequence;
  const ownerId = store.customerId;
  paymentLoading.value = true;
  paymentError.value = '';
  try {
    const r = await api.customer.paymentHistory({ cursor, order_code: orderCode.value });
    if (seq !== sequence || ownerId !== store.customerId) return;
    if (r.status === 'error') {
      paymentError.value = r.error.message;
      return;
    }
    payments.value = cursor ? [...payments.value, ...r.data.payments] : r.data.payments;
    paymentCursor.value = r.data.next_cursor;
  } catch {
    if (seq === sequence) paymentError.value = t('account.paymentBreakdown.historyUnavailable');
  } finally {
    if (seq === sequence) paymentLoading.value = false;
  }
}

async function load(cursor = null) {
  const seq = ++sequence;
  const ownerId = store.customerId;
  paymentLoading.value = false;
  loading.value = true;
  error.value = '';
  try {
    const r = await api.customer.creditSummary({ cursor, order_code: orderCode.value });
    if (seq !== sequence || ownerId !== store.customerId) return;
    if (r.status === 'error') {
      error.value = r.error.message;
      return;
    }
    if (cursor && sum.value) r.data.history = [...sum.value.history, ...r.data.history];
    sum.value = r.data;
    if (!cursor) {
      await loadPayments();
      const wf = await api.customer.weekCashflow(orderCode.value ? { order_code: orderCode.value } : {});
      if (seq === sequence && ownerId === store.customerId && wf.status === 'success') {
        weekFlows.value = wf.data.weeks || [];
        cashflowShortfall.value = wf.data.payment_shortfall || null;
      }
    }
  } catch {
    if (seq === sequence) error.value = t('account.creditTab.loadErr');
  } finally {
    if (seq === sequence) loading.value = false;
  }
}
function search() { orderCode.value = orderInput.value; sum.value = null; load(); }
function clearSearch() { orderInput.value = ''; search(); }
function loadMore() { if (sum.value?.next_cursor) load(sum.value.next_cursor); }
let returnClearTimer = null;
async function onReturnIntentPaid() {
  const prevVersion = store.version;
  if (typeof store.refresh === 'function') await store.refresh();
  if (store.version === prevVersion) await load();
  store.toast(t('payment.topupPaidToast'));
  if (returnClearTimer !== null) clearTimeout(returnClearTimer);
  returnClearTimer = setTimeout(() => {
    returnIntent.value = null;
    returnClearTimer = null;
  }, 1500);
}
onUnmounted(() => {
  if (returnClearTimer !== null) {
    clearTimeout(returnClearTimer);
    returnClearTimer = null;
  }
});
onMounted(async () => {
  if (typeof window === 'undefined') return;
  const ret = parsePayosReturnParams(window.location.search);
  if (ret.isReturn && ret.intentId) {
    const r = await api.customer.getPaymentIntent(ret.intentId, { sync: true });
    if (r.status === 'success' && r.data) {
      returnIntent.value = r.data;
      if (r.data.status === 'paid') await onReturnIntentPaid();
    }
  }
});
load();
watch(() => store.version, () => load());
// Đổi tài khoản A→B: xoá lịch sử/số dư A ngay, tải lại của B, không chờ refresh.
watch(() => store.customerId, (next, prev) => {
  if (next === prev) return;
  sequence += 1;
  sum.value = null;
  weekFlows.value = [];
  cashflowShortfall.value = null;
  payments.value = [];
  paymentCursor.value = null;
  returnIntent.value = null;
  if (next) void load();
});
</script>

<style scoped>
.credit { display: grid; gap: 16px; max-width: 760px; }
.bal { display: grid; gap: 12px; }
.total { font-size: 36px; font-weight: 800; color: var(--green-d); }
.split { display: grid; gap: 10px; grid-template-columns: 1fr 1fr; }
.part { background: var(--green-soft); border-radius: 14px; padding: 12px 14px; display: grid; gap: 2px; align-content: start; }
.part.promo { background: var(--butter); }
.part small { font-size: 15px; font-weight: 700; }
.part b { font-size: 20px; }
.part span { font-size: 14px; color: var(--muted); }
.hist ul,
.flows ul { list-style: none; margin: 10px 0 0; padding: 0; display: grid; }
.hist li,
.flows li { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line-2); align-items: flex-start; }
.hist li:last-child,
.flows li:last-child { border-bottom: 0; padding-bottom: 0; }
.hist li > div,
.flows li > div { display: grid; gap: 4px; min-width: 0; }
.hist b,
.flows b { font-size: 16px; color: var(--ink-dark); }
.hist small,
.flows small { font-size: 14px; color: var(--muted); line-height: 1.45; }
.search { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; }
.amt { font-weight: 800; font-size: 17px; color: var(--green-d); white-space: nowrap; }
.amt.minus { color: var(--ink); }
@media (max-width: 520px) { .split { grid-template-columns: 1fr; } .total { font-size: 32px; } }
</style>

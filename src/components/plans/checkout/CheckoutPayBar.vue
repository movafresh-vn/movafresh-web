<template>
  <!-- Cảnh báo trùng chu kỳ D + 28 + nút chuyển nhanh -->
  <section v-if="cycleConflictDate" class="pl-card pl-panel warn cycle-conflict" role="alert" data-testid="cycle-conflict-banner">
    <b>{{ t('plans.checkout.payBar.conflictTitle') }}</b>
    <p class="pl-note">{{ t('plans.checkout.payBar.conflictBodyPre') }} <b>{{ formatDdMmYyyy(cycleConflictDate) }}</b> ({{ fmtDay(cycleConflictDate) }}) {{ t('plans.checkout.payBar.conflictBodyPost') }}</p>
    <button type="button" class="pl-btn primary sm-btn" :disabled="loadingDates" data-testid="jump-next-cycle" @click="emit('jump-next-cycle')">
      {{ t('plans.checkout.payBar.jumpBtn', { date: formatDdMm(cycleConflictDate) }) }}
    </button>
  </section>

  <!-- Nút trả tiền -->
  <section class="pay-bar">
    <div v-if="preview" class="pay-breakdown" data-testid="pay-breakdown">
      <div v-if="otherDiscountVnd > 0" class="pay-line green">
        <span>{{ t('plans.checkout.payBar.otherDiscountLbl') }}</span>
        <b class="num">-{{ fmt(otherDiscountVnd) }}</b>
      </div>
      <div v-if="referralDiscountVnd > 0" class="pay-line green">
        <span>{{ t('plans.checkout.payBar.referralDiscountLbl', { code: activeRefCode }) }}</span>
        <b class="num">-{{ fmt(referralDiscountVnd) }}</b>
      </div>
      <div v-if="checkout.lockMenu" class="pay-line green" data-testid="lock-menu-line">
        <span>{{ t('plans.checkout.payBar.lockMenuLine') }}</span>
      </div>
      <!-- Phí giao hàng: số máy chủ khi preview đã có trường phí (backend mới);
           ước tính client-side khi backend cũ chưa trả trường phí (fallback tạm thời) -->
      <div v-if="deliveryFee.known" class="pay-line" data-testid="delivery-fee-line">
        <span>{{ deliveryFeeLabel }}</span>
        <b class="num">+{{ fmt(deliveryFee.totalFeeVnd) }}</b>
      </div>
      <div v-else class="pay-line" data-testid="delivery-fee-line">
        <span>{{ t('plans.checkout.payBar.deliveryFeeUnknownLbl') }}</span>
        <b class="num">{{ t('plans.checkout.payBar.deliveryFeeUnknown') }}</b>
      </div>
      <p class="pl-note fee-note">{{ t('plans.checkout.payBar.deliveryFeeNote') }}</p>
      <div class="pay-sum">
        <small v-if="payInfo.kind === 'activate'">{{ t('plans.checkout.payBar.fcTodayLabel') }} <span class="rate-note">{{ t('plans.checkout.payBar.rateInline', { serving: fmt(servingPayToday), meal: fmt(mealPayToday) }) }}</span></small>
        <small v-else-if="payInfo.kind === 'buy_pack'">{{ t('plans.checkout.payBar.buyPackTodayLabel') }}</small>
        <small v-else>{{ t('plans.checkout.payBar.payTodayLabel') }} <span class="rate-note">{{ t('plans.checkout.payBar.rateInline', { serving: fmt(servingPayToday), meal: fmt(mealPayToday) }) }}</span></small>
        <b class="num">{{ fmt(totalWithFee) }}</b>
      </div>
    </div>
    <p v-if="problems.length" class="pl-note need">{{ t('plans.checkout.payBar.missingPrefix', { items: problems.join(', ') }) }}</p>
    <p v-if="message" class="pl-error" role="alert">{{ message }}</p>
    <button class="pl-btn orange" type="button" :disabled="problems.length > 0 || busy || loadingDates" @click="emit('pay', payInfo.kind)">{{ payLabel }}</button>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { payTodayInfo } from '../../../shared/api/adapters/checkout';
import { useI18n } from '../../../shared/i18n';
import { fmt } from '../../../shared/utils/formatters';
import { fmtDay } from '../../../shared/utils/time';
import { computeMealRates, deliveryFeeForCheckout, formatDdMmYyyy } from './checkoutLogic';

const { t } = useI18n();

const props = defineProps({
  checkout: { type: Object, required: true },
  preview: { type: Object, default: null },
  packPayVnd: { type: Number, default: 0 },
  mealsCount: { type: Number, default: 5 },
  householdSize: { type: Number, default: 2 },
  activeRefCode: { type: String, default: '' },
  cycleConflictDate: { type: String, default: null },
  loadingDates: { type: Boolean, default: false },
  problems: { type: Array, default: () => [] },
  message: { type: String, default: '' },
  busy: { type: Boolean, default: false }
});

const emit = defineEmits(['jump-next-cycle', 'pay']);

const referralDiscountVnd = computed(() => (props.preview && props.preview.referral ? props.preview.referral.referee_bonus_vnd : 0));
const otherDiscountVnd = computed(() => (props.preview ? Math.max(0, props.preview.gift_total_vnd - referralDiscountVnd.value) : 0));

// Số tiền phải trả hôm nay: toàn bộ do máy chủ tính. Fresh Credit đủ tuần 1 thì là số trừ từ credit ("Kích hoạt gói"),
// thiếu thì là giá gói trả trước nhỏ nhất đủ phần thiếu; chuyển khoản là cả gói; thẻ/ví là tuần 1.
const payInfo = computed(() =>
  payTodayInfo(props.preview, props.checkout.method, {
    packPayVnd: props.preview ? props.packPayVnd : 0,
    fmtVnd: fmt
  })
);
const payToday = computed(() => payInfo.value.amount_vnd);
const payLabel = computed(() => payInfo.value.label);

// Phí giao hàng ở checkout — ƯU TIÊN SỐ MÁY CHỦ (preview 2.3.1+). Khi máy chủ
// đã tính phí thì phí ĐÃ nằm trong tổng trả hôm nay (payAll / week1_payable_vnd /
// charge_now_vnd) nên không cộng thêm — trừ trường hợp mua gói trả trước
// (buy_pack), giá gói không gồm phí. Khi backend cũ chưa trả trường phí thì
// dùng ước tính client-side và cộng thêm như trước (fallback tạm thời).
const deliveryFee = computed(() =>
  deliveryFeeForCheckout({
    preview: props.preview,
    street: props.checkout.street,
    ward: props.checkout.ward,
    district: props.checkout.district,
    payKind: payInfo.value.kind
  })
);
const deliveryFeeLabel = computed(() =>
  deliveryFee.value.source === 'server'
    ? t('plans.checkout.payBar.deliveryFeeServerLbl', { zone: deliveryFee.value.zone.id, fee: fmt(deliveryFee.value.feePerWeekVnd) })
    : t('plans.checkout.payBar.deliveryFeeLbl', { zone: deliveryFee.value.zone.id, fee: fmt(deliveryFee.value.feePerWeekVnd) })
);
const totalWithFee = computed(() => payToday.value + (deliveryFee.value.known && !deliveryFee.value.includedInPayToday ? deliveryFee.value.totalFeeVnd : 0));

const mealRates = computed(() =>
  computeMealRates(payInfo.value, {
    mealsCount: props.mealsCount,
    householdSize: props.householdSize
  })
);
const mealPayToday = computed(() => mealRates.value.mealPayToday);
const servingPayToday = computed(() => mealRates.value.servingPayToday);

const formatDdMm = (iso) => (iso ? iso.split('-').slice(1).reverse().join('/') : '');
</script>

<style scoped>
.sm-btn { padding: 8px 12px; font-size: 14px; white-space: nowrap; }
.rate-note { font-size: 13px; font-weight: 600; color: var(--green-d); margin-left: 4px; }
.pay-bar { position: sticky; bottom: 0; background: rgba(249, 247, 236, .97); backdrop-filter: blur(8px); border-top: 1px solid var(--line); margin: 0 -20px; padding: 12px 20px max(12px, var(--zmp-safe-bottom, env(safe-area-inset-bottom, 0px))); display: grid; gap: 8px; z-index: 15; }
.pay-breakdown { display: grid; gap: 4px; }
.pay-line { display: flex; justify-content: space-between; font-size: 14px; }
.pay-line.green { color: var(--green-d); font-weight: 600; }
.fee-note { font-size: 12.5px; margin: 0; }
.pay-sum { display: flex; justify-content: space-between; align-items: baseline; }
.pay-sum small { font-size: 15px; color: var(--muted); }
.pay-sum b { font-size: 24px; }
.need { color: var(--orange-ink); }

@media (max-width: 768px) {
  .pay-line, .pay-sum { flex-wrap: wrap; gap: 4px 10px; }
  .pay-bar { margin: 0 -16px; padding: 10px 16px max(12px, var(--zmp-safe-bottom, env(safe-area-inset-bottom, 0px))); }
  .pay-bar .pl-btn { width: 100%; }
}
</style>

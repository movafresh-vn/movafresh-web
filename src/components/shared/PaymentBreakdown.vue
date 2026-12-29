<template>
  <div class="breakdown">
    <p v-if="data.reconciled === false" role="status">{{ t('account.paymentBreakdown.unreconciled') }}</p>
    <template v-else-if="kind === 'week'">
      <div v-for="(item, index) in data.items || []" :key="`${item.meal_index}-${item.dish_id}-${index}`" class="line">
        <span>{{ dishName(item) }} · {{ t('account.paymentBreakdown.meal', { n: item.meal_index }) }}
          ({{ item.servings }} × {{ fmt(item.unit_price_vnd) }}<template v-if="item.portion_factor != null && item.portion_factor !== 1"> × {{ item.portion_factor }}</template>)
        </span>
        <b>{{ fmt(item.amount_vnd) }}</b>
      </div>
      <div class="line"><span>{{ t('account.paymentBreakdown.gross') }}</span><b>{{ fmt(data.gross_vnd) }}</b></div>
      <div v-for="(discount, index) in data.discounts || []" :key="index" class="line">
        <span>{{ discountLabel(discount) }}<template v-if="discount.code"> ({{ discount.code }})</template><small v-if="discountSource(discount)" class="discount-source">{{ discountSource(discount) }}</small></span>
        <b>−{{ fmt(discount.amount_vnd) }}</b>
      </div>
      <div class="line"><span>{{ t('account.paymentBreakdown.delivery') }}</span><b>{{ fmt(data.delivery_fee_vnd) }}</b></div>
      <p v-if="feeAnomaly" class="pl-error" role="alert">{{ feeAnomaly }}</p>
      <div v-if="data.delivery_discount_vnd > 0" class="line"><span>{{ t('account.paymentBreakdown.deliveryDiscount') }}</span><b>−{{ fmt(data.delivery_discount_vnd) }}</b></div>
    </template>
    <template v-else-if="kind === 'pack'">
      <div class="line"><span>{{ t('account.paymentBreakdown.packPrice') }}</span><b>{{ fmt(data.paid_vnd) }}</b></div>
      <div class="line"><span>{{ t('account.paymentBreakdown.bonusCredit') }}</span><b>+{{ fmt(data.bonus_credit_vnd) }}</b></div>
      <div class="line"><span>{{ t('account.paymentBreakdown.creditReceived') }}</span><b>{{ fmt(data.credit_received_vnd) }}</b></div>
      <small>{{ t('account.paymentBreakdown.bonusNote') }}</small>
    </template>
    <template v-else-if="kind === 'meal_change'">
      <template v-if="data.from && data.to">
        <div class="line"><span>{{ t('account.paymentBreakdown.previousDish') }}: {{ dishName(data.from) }}</span><b>{{ fmt(data.from.amount_vnd) }}</b></div>
        <div class="line"><span>{{ t('account.paymentBreakdown.newDish') }}: {{ dishName(data.to) }}</span><b>{{ fmt(data.to.amount_vnd) }}</b></div>
      </template>
      <template v-if="data.old_items && data.new_items">
        <details>
          <summary>{{ t('account.paymentBreakdown.previousItems') }}</summary>
          <div v-for="(item, i) in data.old_items" :key="i" class="line"><span>{{ dishName(item) }}</span><b>{{ fmt(item.amount_vnd) }}</b></div>
          <div class="line"><span>{{ t('account.paymentBreakdown.gross') }}</span><b>{{ fmt(data.old_gross_vnd) }}</b></div>
          <div v-for="(discount, i) in data.old_discounts || []" :key="`old-${i}`" class="line">
            <span>{{ discountLabel(discount) }}<template v-if="discount.code"> ({{ discount.code }})</template><small v-if="discountSource(discount)" class="discount-source">{{ discountSource(discount) }}</small></span><b>−{{ fmt(discount.amount_vnd) }}</b>
          </div>
        </details>
        <details>
          <summary>{{ t('account.paymentBreakdown.newItems') }}</summary>
          <div v-for="(item, i) in data.new_items" :key="i" class="line"><span>{{ dishName(item) }}</span><b>{{ fmt(item.amount_vnd) }}</b></div>
          <div class="line"><span>{{ t('account.paymentBreakdown.gross') }}</span><b>{{ fmt(data.new_gross_vnd) }}</b></div>
          <div v-for="(discount, i) in data.new_discounts || []" :key="`new-${i}`" class="line">
            <span>{{ discountLabel(discount) }}<template v-if="discount.code"> ({{ discount.code }})</template><small v-if="discountSource(discount)" class="discount-source">{{ discountSource(discount) }}</small></span><b>−{{ fmt(discount.amount_vnd) }}</b>
          </div>
        </details>
        <div class="line"><span>{{ t('account.paymentBreakdown.deliveryUnchanged') }}</span><b>{{ fmt(data.original_delivery_fee_vnd) }}</b></div>
      </template>
      <div class="line"><span>{{ t('account.paymentBreakdown.previousTotal') }}</span><b>{{ fmt(data.previous_payable_vnd) }}</b></div>
      <div class="line"><span>{{ t('account.paymentBreakdown.newTotal') }}</span><b>{{ fmt(data.new_payable_vnd) }}</b></div>
    </template>
    <div v-if="data.paid_vnd != null" class="line total">
      <span>{{ t(estimate ? 'account.paymentBreakdown.due' : 'account.paymentBreakdown.paid') }}</span><b>{{ fmt(data.paid_vnd) }}</b>
    </div>
    <template v-if="data.funding">
      <div class="line"><span>{{ t('account.paymentBreakdown.creditReal') }}</span><b>{{ fmt(data.funding.real_vnd) }}</b></div>
      <div class="line"><span>{{ t('account.paymentBreakdown.creditPromo') }}</span><b>{{ fmt(data.funding.promo_vnd) }}</b></div>
    </template>
  </div>
</template>

<script setup>
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { computed } from 'vue';
import { deliveryFeeAnomalyText } from '../../shared/domain/chargeLabels';

const props = defineProps({
  data: { type: Object, required: true },
  kind: { type: String, required: true },
  estimate: { type: Boolean, default: false }
});
const { t, dishName } = useI18n();
const KNOWN_DISCOUNTS = ['voucher', 'green_slot', 'lock_menu', 'referral', 'unclassified', 'gift_card', 'gift'];
function discountLabel(discount) {
  const kind = String(discount?.kind || '').toLowerCase();
  if (kind === 'gift_card' || kind === 'gift') return t('account.paymentBreakdown.discounts.voucher');
  return KNOWN_DISCOUNTS.includes(kind)
    ? t(`account.paymentBreakdown.discounts.${kind}`)
    : t('account.paymentBreakdown.discounts.unclassified');
}
// Nguồn/cách tính ưu đãi chỉ hiện khi API trả (source/label/reason/calculation/note).
function discountSource(discount) {
  const parts = [discount?.source, discount?.calculation, discount?.reason, discount?.note]
    .map((v) => (typeof v === 'string' ? v.trim() : '')).filter(Boolean);
  return [...new Set(parts)].join(' · ');
}
const feeAnomaly = computed(() => deliveryFeeAnomalyText(props.data?.delivery_fee_vnd, props.data?.delivery_fee_zone, props.data?.delivery_distance_km));
</script>

<style scoped>
.breakdown { display: grid; gap: 5px; font-size: 14px; }
.line { display: flex; justify-content: space-between; gap: 12px; }
.line span { min-width: 0; }
.discount-source { display: block; color: var(--muted); overflow-wrap: anywhere; }
.line b { white-space: nowrap; }
.total { border-top: 1px solid var(--line); padding-top: 6px; font-weight: 700; }
</style>

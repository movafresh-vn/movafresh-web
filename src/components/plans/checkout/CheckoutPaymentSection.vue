<template>
  <!-- 3. Thanh toán -->
  <section class="pl-card sec">
    <h2 class="pl-h2">{{ t('plans.checkout.payment.title') }}</h2>
    <p v-if="phoneNotVerified" class="pl-panel warn" role="alert" data-testid="phone-not-verified">{{ phoneNotVerifiedMsg }}</p>
    <div v-if="needsAuth" class="pl-panel warn needs-auth-box" role="status" data-testid="needs-auth">
      <p>
        {{ inMiniApp ? t('plans.checkout.payment.zmpNeedsAuth') : t('plans.checkout.payment.webNeedsAuth') }}
      </p>
      <button
        v-if="inMiniApp"
        type="button"
        class="pl-btn zalo-btn sm-btn"
        data-testid="checkout-zalo-signin"
        :disabled="zaloAuthBusy"
        @click="emit('login-zalo')"
      >
        {{ zaloAuthBusy ? t('plans.checkout.payment.zaloAuthBusy') : t('plans.checkout.payment.zaloContinueBtn') }}
      </button>
    </div>
    <p v-else-if="!preview && storeError" class="pl-error" role="alert">{{ storeError }}</p>
    <p v-else-if="!preview" class="pl-note">{{ t('plans.checkout.payment.pickDateNote') }}</p>

    <div class="methods" role="radiogroup" :aria-label="t('plans.checkout.payment.methodsAria')">
      <!-- a. Fresh Credit -->
      <div class="method" :class="{ on: c.method === 'fresh_credit' }">
        <button type="button" role="radio" :aria-checked="c.method === 'fresh_credit'" class="m-head" @click="emit('set-method', 'fresh_credit')">
          <span class="radio" :class="{ on: c.method === 'fresh_credit' }"></span>
          <span class="m-title">{{ t('plans.checkout.payment.fcTitle') }} <span class="pl-pill">{{ t('plans.checkout.payment.fcBadge') }}</span></span>
        </button>
        <div v-if="preview && c.method === 'fresh_credit'" class="m-body">
          <div v-if="fc.covered" class="pl-panel good fc-summary-box" data-testid="credit-covered">
            <div class="fc-summary-rows">
              <div class="fc-summary-row">
                <span>{{ t('plans.checkout.payment.fcBalRow') }}</span>
                <b class="num">{{ fmt(fc.balance_vnd) }}</b>
              </div>
              <div class="fc-summary-row">
                <span>{{ t('plans.checkout.payment.fcWeek1NeedRow') }}</span>
                <b class="num">{{ fmt(fc.week1_payable_vnd) }}</b>
              </div>
            </div>
            <div class="fc-summary-badge-row">
              <span class="fc-enough-badge"><Check :size="14" aria-hidden="true" /> {{ t('plans.checkout.payment.fcEnoughBadge') }}</span>
            </div>
          </div>
          <div v-else class="offers" role="radiogroup" :aria-label="t('plans.checkout.payment.fcPacksAria')">
            <p class="pl-note" data-testid="credit-shortfall">
              {{ t('plans.checkout.payment.fcShortPre', { balance: fmt(fc.balance_vnd), need: fmt(fc.week1_payable_vnd) }) }} <b class="num">{{ fmt(fc.shortfall_vnd) }}</b>.
              <template v-if="fc.pack_id">{{ t('plans.checkout.payment.fcSmallestPack', { label: fc.pack_label || exactLabel, pay: fmt(fc.pay_vnd), credit: fmt(fc.credit_received_vnd) }) }}</template>
            </p>
            <button v-if="fc.pack_id" type="button" role="radio" :aria-checked="c.packId === 'exact'" class="offer" :class="{ on: c.packId === 'exact' }" @click="emit('set-pack', 'exact')">
              <span class="offer-n">{{ exactLabel }}</span>
              <span class="offer-get num">{{ t('plans.checkout.payment.receivePrefix', { amount: fmt(fc.credit_received_vnd) }) }}</span>
              <span class="offer-pay num">{{ t('plans.checkout.payment.payPrefix', { amount: fmt(fc.pay_vnd) }) }}</span>
            </button>
            <button v-for="p in fc.packs" :key="p.pack_id" type="button" role="radio" :aria-checked="c.packId === p.pack_id" class="offer" :class="{ on: c.packId === p.pack_id }" @click="emit('set-pack', p.pack_id)">
              <span class="offer-n">{{ p.label }}</span>
              <span class="offer-get num">{{ t('plans.checkout.payment.receivePrefix', { amount: fmt(p.credit_received_vnd) }) }}</span>
              <span class="offer-pay num">{{ t('plans.checkout.payment.payPrefix', { amount: fmt(p.pay_vnd) }) }}</span>
            </button>
            <p v-if="!fc.pack_id" class="pl-error" role="alert">{{ t('plans.checkout.payment.noSuitablePack') }}</p>
          </div>
          <p class="pl-note">
            {{ t('plans.checkout.payment.fcLegalPre') }}
            <template v-if="fc.covered">{{ t('plans.checkout.payment.fcLegalCovered', { hours: chargeHours }) }}</template>
            <template v-else>{{ t('plans.checkout.payment.fcLegalShort', { hours: chargeHours }) }}</template>
          </p>
          <PayOsQrPanel
            v-if="packIntent"
            :intent="packIntent"
            @paid="emit('pack-paid', $event)"
            @cancelled="emit('pack-cancelled')"
            @regenerate="emit('pack-regenerate')"
          />
          <div v-else-if="packOrder" class="pl-panel warn" role="status" data-testid="pack-order">
            <b>{{ t('plans.checkout.payment.packOrderTitle') }}</b>
            <p>{{ t('plans.checkout.payment.packOrderBodyPre') }} <b class="num">{{ fmt(packOrder.pay_vnd) }}</b> {{ t('plans.checkout.payment.packOrderBodyMid') }} <b class="ref">{{ packOrder.transfer_content }}</b>{{ t('plans.checkout.payment.packOrderBodyPost', { amount: fmt(packOrder.credit_received_vnd) }) }}</p>
          </div>
        </div>
      </div>

      <!-- b. Chuyển khoản -->
      <div class="method" :class="{ on: c.method === 'bank_transfer_4w' }">
        <button type="button" role="radio" :aria-checked="c.method === 'bank_transfer_4w'" class="m-head" @click="emit('set-method', 'bank_transfer_4w')">
          <span class="radio" :class="{ on: c.method === 'bank_transfer_4w' }"></span>
          <span class="m-title">{{ t('plans.checkout.payment.bankTitle') }}<span v-if="preview">&nbsp;{{ t('plans.checkout.payment.bankWeeks', { weeks: preview.cycle_weeks.length }) }}</span></span>
        </button>
        <div v-if="checkoutIntent && c.method === 'bank_transfer_4w'" class="m-body">
          <PayOsQrPanel
            :intent="checkoutIntent"
            :verifying-return="verifyingReturn"
            @paid="emit('checkout-paid', $event)"
            @cancelled="emit('checkout-cancelled')"
            @regenerate="emit('checkout-regenerate')"
          />
        </div>
        <div v-if="preview && c.method === 'bank_transfer_4w'" class="m-body bank">
          <template v-if="!checkoutIntent">
            <div class="bank-info">
              <p class="bank-amount-row">{{ t('plans.checkout.payment.bankNeedAmount') }} <b class="num big">{{ fmt(preview.bank_transfer_4w.pay_vnd) }}</b></p>
              <div class="bank-sample-card">
                <div><span>{{ t('plans.checkout.payment.bankNameLbl') }}</span><b>{{ bank.bankName }}</b></div>
                <div><span>{{ t('plans.checkout.payment.bankAccLbl') }}</span><b class="num">{{ bank.accountNo }}</b></div>
                <div><span>{{ t('plans.checkout.payment.bankOwnerLbl') }}</span><b>{{ bank.accountName }}</b></div>
                <div><span>{{ t('plans.checkout.payment.bankContentLbl') }}</span><b class="ref">{{ bankPreviewContent }}</b></div>
              </div>
              <p class="pl-note">{{ t('plans.checkout.payment.bankContentNote') }}</p>
            </div>
            <VietQrPreview :amount="preview.bank_transfer_4w.pay_vnd" :transfer-content="bankPreviewContent" />
          </template>
        </div>
      </div>

      <!-- c. Liên kết thẻ (ẩn mặc định Phase 1 theo ENABLE_CARD_PAYMENT) -->
      <div v-if="ENABLE_CARD_PAYMENT" class="method" :class="{ on: c.method === 'card' }">
        <button type="button" role="radio" :aria-checked="c.method === 'card'" class="m-head" @click="emit('set-method', 'card')">
          <span class="radio" :class="{ on: c.method === 'card' }"></span>
          <span class="m-title">{{ t('plans.checkout.payment.cardTitle') }}</span>
        </button>
        <div v-if="c.method === 'card'" class="m-body">
          <div class="partners-strip" :aria-label="t('plans.checkout.payment.partnersAria')">
            <span class="partner-pill">MoMo</span>
            <span class="partner-pill">ZaloPay</span>
            <span class="partner-pill">VNPAY</span>
            <span class="partner-pill">{{ t('plans.checkout.payment.intlCard') }}</span>
          </div>
          <div class="unlink-commitment">
            <span class="c-shield" aria-hidden="true"><ShieldCheck :size="20" :stroke-width="2" /></span>
            <div>
              <b>{{ t('plans.checkout.payment.transparentPrefix') }}</b> {{ t('plans.checkout.payment.transparentBody', { hours: chargeHours }) }}
            </div>
          </div>
          <div v-if="cardLinkNeeded" class="card-link-callout" data-testid="card-link-needed" role="status">
            <p class="card-callout-text" data-testid="card-state">
              {{ t('plans.checkout.payment.cardNotLinked') }}
            </p>
            <button class="pl-btn primary sm-btn" type="button" data-testid="link-card-open" @click="emit('open-link-card')">{{ t('plans.checkout.payment.linkCardNowBtn') }}</button>
          </div>
          <div v-else class="card-linked-bar">
            <p v-if="preview" class="pl-note" data-testid="card-state">
              <span class="inline-status"><Check :size="14" aria-hidden="true" /> {{ t('plans.checkout.payment.cardLinkedOk') }}</span>
            </p>
            <button class="pl-btn outline sm-btn" type="button" data-testid="link-card-open" @click="emit('open-link-card')">{{ preview ? t('plans.checkout.payment.manageCardBtn') : t('plans.checkout.payment.linkOrManageBtn') }}</button>
          </div>
          <ul v-if="preview" class="charges">
            <li v-for="(ch, i) in preview.card.charges" :key="i">
              <span>{{ ch.now ? t('plans.checkout.payment.todayWord') : fmtDeadline(new Date(ch.charge_at)) }}<small class="muted"> {{ t('plans.checkout.payment.weekPrefix', { n: ch.week_index + 1 }) }}</small></span>
              <b class="num">{{ fmt(ch.amount_vnd) }}</b>
            </li>
          </ul>
          <p class="pl-note">{{ t('plans.checkout.payment.cardFailNote') }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { ENABLE_CARD_PAYMENT } from '../../../shared/featureFlags.js';
import { Check, ShieldCheck } from 'lucide-vue-next';
import PayOsQrPanel from '../../common/PayOsQrPanel.vue';
import VietQrPreview from '../VietQrPreview.vue';
import { BUSINESS } from '../../../shared/config/business';
import { checkoutErrorMessage } from '../../../shared/domain/checkoutError';
import { useI18n } from '../../../shared/i18n';
import { fmt } from '../../../shared/utils/formatters';
import { fmtDeadline } from '../../../shared/utils/time';

const { t } = useI18n();

const props = defineProps({
  checkout: { type: Object, required: true },
  preview: { type: Object, default: null },
  storeError: { type: String, default: '' },
  cardLinkNeeded: { type: Boolean, default: false },
  inMiniApp: { type: Boolean, default: false },
  needsAuth: { type: Boolean, default: false },
  zaloAuthBusy: { type: Boolean, default: false },
  phoneNotVerified: { type: Boolean, default: false },
  phoneValue: { type: String, default: null },
  topupCode: { type: String, default: '' },
  packOrder: { type: Object, default: null },
  packIntent: { type: Object, default: null },
  checkoutIntent: { type: Object, default: null },
  verifyingReturn: { type: Boolean, default: false },
  mealsCount: { type: Number, default: 5 },
  householdSize: { type: Number, default: 2 }
});

const emit = defineEmits([
  'set-method',
  'set-pack',
  'open-link-card',
  'login-zalo',
  'pack-paid',
  'pack-cancelled',
  'pack-regenerate',
  'checkout-paid',
  'checkout-cancelled',
  'checkout-regenerate'
]);

const c = props.checkout;
const chargeHours = BUSINESS.timings.chargeBeforeDeliveryHours;
const bank = BUSINESS.finance.bank;

const fc = computed(() => props.preview.fresh_credit);
const exactLabel = computed(() => t('plans.checkout.payment.exactPackLabel', {
  weeks: BUSINESS.subscription.defaultWeeks,
  meals: (props.mealsCount || 5) * 4,
  servings: (props.mealsCount || 5) * 4 * (props.householdSize || 2)
}));
const phoneNotVerifiedMsg = computed(() =>
  props.inMiniApp
    ? t('plans.checkout.payment.zmpPhoneNotVerified')
    : checkoutErrorMessage('PHONE_NOT_VERIFIED')
);
const bankPreviewContent = computed(() => {
  if (props.topupCode) return `${props.topupCode} MFS...`;
  const digits = String(props.phoneValue || c.phone || 'XXXXXX').replace(/\D/g, '').slice(-6) || 'XXXXXX';
  return `MOVA-${digits} MFS...`;
});
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }

.sm-btn { padding: 8px 12px; font-size: 14px; white-space: nowrap; }
.zalo-btn { background: var(--pay-zalo); border-color: var(--pay-zalo); color: var(--text-on-primary); }
.zalo-btn:hover:not(:disabled) { background: var(--pay-zalo-d); border-color: var(--pay-zalo-d); }
.needs-auth-box { display: grid; gap: 8px; justify-items: start; }
.inline-status { display: inline-flex; align-items: center; gap: 6px; color: var(--green-d); font-weight: 600; }
.inline-status :deep(svg),
.fc-enough-badge :deep(svg) { flex-shrink: 0; display: block; }

.methods { display: grid; gap: 12px; }
.method { border: 1.5px solid var(--line); border-radius: 16px; overflow: hidden; }
.method.on { border-color: var(--green); }
.m-head { width: 100%; min-height: 60px; display: flex; align-items: center; gap: 12px; background: var(--card); border: 0; padding: 12px 16px; text-align: left; font-size: 17px; font-weight: 700; cursor: pointer; }
.m-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.radio { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--line); flex-shrink: 0; position: relative; }
.radio.on { border-color: var(--green); }
.radio.on::after { content: ''; position: absolute; inset: 4px; border-radius: 50%; background: var(--green); }
.m-body { padding: 4px 16px 16px; display: grid; gap: 12px; }
.offers { display: grid; gap: 8px; }
.offer { display: grid; grid-template-columns: 1fr auto; column-gap: 12px; text-align: left; min-height: 64px; border: 1.5px solid var(--line); background: var(--card); border-radius: 14px; padding: 10px 14px; }
.offer.on { border-color: var(--green); background: var(--green-soft); }
.offer-n { grid-column: 1 / -1; font-size: 15px; color: var(--muted); }
.offer-get { font-size: 20px; font-weight: 800; }
.offer-pay { font-size: 16px; font-weight: 700; color: var(--orange-ink); align-self: end; }
.fc-summary-box { display: grid; gap: 10px; }
.fc-summary-rows { display: grid; gap: 6px; }
.fc-summary-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 15px; flex-wrap: wrap; }
.fc-summary-row span { color: var(--ink-2); }
.fc-summary-row b { font-size: 16px; color: var(--green-dd); }
.fc-summary-badge-row { display: flex; justify-content: flex-start; }
.fc-enough-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--green-d);
  background: var(--white);
  border: 1px solid var(--green-line);
  padding: 4px 10px;
  border-radius: 999px;
}

.bank { grid-template-columns: minmax(0, 1fr) 210px; gap: 18px; align-items: start; }
.bank-info { display: grid; gap: 10px; font-size: 15.5px; min-width: 0; }
.bank-amount-row { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; }
.bank-info .big { font-size: 22px; color: var(--green-d); }
.bank-sample-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 12px;
  display: grid;
  gap: 6px;
  font-size: 14px;
}
.bank-sample-card > div { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.bank-sample-card span { color: var(--muted); }
.ref { background: var(--butter); padding: 2px 8px; border-radius: 8px; letter-spacing: .04em; }
.partners-strip { display: flex; flex-wrap: wrap; gap: 6px; }
.partner-pill {
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-2);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 4px 10px;
}
.card-link-callout {
  background: var(--amber-soft);
  border: 1px solid var(--amber-line);
  border-radius: 12px;
  padding: 12px 14px;
  display: grid;
  gap: 10px;
  justify-items: start;
}
.card-callout-text { margin: 0; font-size: 14.5px; color: var(--ink); line-height: 1.45; }
.card-linked-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
.charges { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.charges li { display: flex; justify-content: space-between; gap: 10px; min-height: 44px; align-items: center; border-bottom: 1px dashed var(--line); font-size: 16px; }

.unlink-commitment {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--green-soft);
  color: var(--green-d);
  padding: 10px 14px;
  border-radius: 12px;
  margin-bottom: 10px;
  font-size: 14px;
}
.c-shield { display: inline-flex; align-items: center; justify-content: center; color: var(--green-d); flex-shrink: 0; }
.pl-panel.good { background: var(--green-soft); }

@media (max-width: 768px) {
  .charges li { flex-wrap: wrap; }
  .bank { grid-template-columns: 1fr; justify-items: stretch; }
}
</style>

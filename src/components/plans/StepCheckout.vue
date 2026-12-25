<template>
  <div class="co">
    <header>
      <h1 class="pl-h1">{{ t('plans.checkout.title') }}</h1>
      <p class="pl-lead">{{ t('plans.checkout.lead') }}</p>
    </header>

    <!-- 1. Giao hàng -->
    <CheckoutDeliverySection
      :checkout="c"
      :options="options"
      v-bind="dates.deliveryProps.value"
      @save="save"
      @change-start-date="dates.changeStartDate"
      @pick-quick-date="dates.pickQuickDate"
      @pick-available-date="dates.pickAvailableDate"
      @pick-option="dates.pickOption"
      @pick-slot="dates.pickSlot"
    />

    <!-- Giao nhanh 24-36 giờ (tự ẩn khi tắt) -->
    <ExpressPanel />

    <!-- 2. Người nhận -->
    <CheckoutRecipientSection
      ref="recipientRef"
      :checkout="c"
      :options="options"
      :in-mini-app="inMiniApp"
      :phone-value="phoneValue"
      v-bind="otp.otpProps.value"
      @save="save"
      @phone-change="otp.onPhoneChange"
      @request-otp="otp.requestInlineOtp"
      @resend-otp="otp.resendInlineOtp"
      @verify-otp="otp.verifyOtp"
      @update:otp-input="otp.otpInput.value = $event"
      @link-zalo-phone="otp.linkZaloPhone"
    />

    <!-- 3. Thanh toán -->
    <CheckoutPaymentSection
      :checkout="c"
      :preview="preview"
      :store-error="store.error"
      :card-link-needed="store.cardLinkNeeded"
      :in-mini-app="inMiniApp"
      :needs-auth="needsAuth"
      :zalo-auth-busy="otp.zaloAuthBusy.value"
      :phone-not-verified="phoneNotVerified"
      :phone-value="phoneValue"
      :topup-code="account.account?.customer?.topup_code || ''"
      :pack-order="packOrder"
      v-bind="payos.paymentProps.value"
      :meals-count="mealsCount"
      :household-size="householdSize"
      @set-method="setMethod"
      @set-pack="setPack"
      @open-link-card="linkOpen = true"
      @login-zalo="otp.loginZaloInCheckout"
      @pack-paid="payos.onPackIntentPaid"
      @pack-cancelled="payos.packIntent.value = null"
      @pack-regenerate="payos.createPackIntent"
      @checkout-paid="payos.onCheckoutIntentPaid"
      @checkout-cancelled="payos.checkoutIntent.value = null"
      @checkout-regenerate="payos.regenerateCheckoutIntent"
    />

    <!-- Voucher / Mã ưu đãi -->
    <CheckoutVoucherCard
      v-if="preview"
      :voucher-input="voucher.voucherInput.value"
      :applied-voucher="voucher.appliedVoucher.value"
      :voucher-msg="voucher.voucherMsg.value"
      @update:voucher-input="voucher.voucherInput.value = $event"
      @apply="voucher.applyVoucher"
      @remove="voucher.removeVoucher"
    />

    <section v-if="preview?.quote_hash" class="pl-card review" data-testid="payment-review">
      <h2 class="pl-h2">{{ t('plans.checkout.payBar.reviewTitle') }}</h2>
      <p class="pl-note">{{ t('plans.checkout.payBar.reviewNote') }}</p>
      <p v-if="c.method === 'fresh_credit' && !preview.fresh_credit.covered" class="pl-note">{{ t('plans.checkout.payBar.packNote') }}</p>
      <details v-for="(w, index) in preview.deliveries" :key="index">
        <summary>{{ t('plans.checkout.payBar.reviewWeek', { n: w.week_index + 1, date: w.delivery_date }) }} · {{ fmt(w.amount_vnd) }}</summary>
        <PaymentBreakdown kind="week" :estimate="true" :data="{
          items: w.items, discounts: w.discounts, gross_vnd: w.list_price_vnd,
          delivery_fee_vnd: w.delivery_fee_vnd, delivery_discount_vnd: w.delivery_discount_vnd,
          paid_vnd: w.amount_vnd
        }" />
      </details>
      <label class="review-consent">
        <input v-model="reviewed" type="checkbox" />
        {{ t('plans.checkout.payBar.reviewConsent') }}
      </label>
    </section>

    <!-- 4. Cam kết & Điều khoản giao dịch từ xa -->
    <CheckoutTermsSection
      :checkout="c"
      :preview="preview"
      :in-mini-app="inMiniApp"
      @save="save"
    />

    <!-- 5. Câu hỏi thường gặp theo ngữ cảnh trước khi thanh toán -->
    <CheckoutFaqSection />

    <!-- Cảnh báo trùng chu kỳ + Thanh thanh toán dính đáy -->
    <CheckoutPayBar
      :checkout="c"
      :preview="preview"
      :pack-pay-vnd="preview ? store.selectedTopupPay() : 0"
      :meals-count="mealsCount"
      :household-size="householdSize"
      :active-ref-code="activeRefCode"
      :cycle-conflict-date="dates.cycleConflictDate.value"
      :loading-dates="dates.loadingDates.value"
      :problems="problems"
      :message="message"
      :busy="busy || !reviewed || !preview?.quote_hash"
      @jump-next-cycle="dates.jumpToEarliestDate"
      @pay="pay"
    />

    <LinkCardSheet v-if="ENABLE_CARD_PAYMENT && linkOpen" :linked="Boolean(preview) && !store.cardLinkNeeded && c.method === 'card'" @close="linkOpen = false" @linked="onCardLinked" @unlinked="onCardUnlinked" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import ExpressPanel from './ExpressPanel.vue';
import LinkCardSheet from '../dashboard/LinkCardSheet.vue';
import { ENABLE_CARD_PAYMENT } from '../../shared/featureFlags.js';
import CheckoutDeliverySection from './checkout/CheckoutDeliverySection.vue';
import CheckoutFaqSection from './checkout/CheckoutFaqSection.vue';
import CheckoutPayBar from './checkout/CheckoutPayBar.vue';
import CheckoutPaymentSection from './checkout/CheckoutPaymentSection.vue';
import CheckoutRecipientSection from './checkout/CheckoutRecipientSection.vue';
import CheckoutTermsSection from './checkout/CheckoutTermsSection.vue';
import CheckoutVoucherCard from './checkout/CheckoutVoucherCard.vue';
import PaymentBreakdown from '../shared/PaymentBreakdown.vue';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import { useMovaStore } from '../../stores/useMovaStore';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { normalizeContact } from '../../shared/domain/leads';
import {
  computeCheckoutProblems,
  executeCheckoutPay,
  hydrateCheckoutOnMount,
  useCheckoutAddressPreview,
  useCheckoutVoucher
} from './checkout/checkoutLogic';
import { useCheckoutOtp } from './checkout/useCheckoutOtp';
import { useCheckoutDates } from './checkout/useCheckoutDates';
import { useCheckoutPayos } from './checkout/useCheckoutPayos';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';

const { t } = useI18n();
const emit = defineEmits(['done']);
const store = usePlanFlowStore();
const account = useMovaStore();
const inMiniApp = isZaloMiniApp();
const c = store.checkout;
if (!ENABLE_CARD_PAYMENT && c.method === 'card') {
  c.method = 'bank_transfer_4w';
}
const options = computed(() => store.options);
const preview = computed(() => store.preview);
const busy = ref(false);
const reviewed = ref(false);
watch([preview, () => c.method, () => c.packId], () => { reviewed.value = false; });
const message = ref('');

const recipientRef = ref(null);
const packOrder = ref(null);
const linkOpen = ref(false);
const phoneNotVerified = ref(false);

const voucher = useCheckoutVoucher({ store });
const householdSize = computed(() => store.plan?.household_size || 2);
const mealsCount = computed(() => store.plan?.quote?.meals_per_week || 5);
const activeRefCode = computed(() => store.refCode || (voucher.appliedVoucher.value?.code?.startsWith('MOVA-') ? voucher.appliedVoucher.value.code : ''));
const needsAuth = computed(() => !account.authUser && store.errorCode === 'AUTH_REQUIRED');

// Số người nhận đã chuẩn hóa (0xxxxxxxxx cho số Việt Nam, E.164 cho số quốc tế); null nếu chưa hợp lệ.
const phoneValue = computed(() => {
  const n = normalizeContact(c.phone, { dial: c.phoneDial });
  return n && n.type === 'phone' ? n.value : null;
});

function save() {
  store.persist();
}

async function refresh() {
  await Promise.all([store.loadPreview(), store.loadCapacity()]);
  store.persist();
}

const otp = useCheckoutOtp({
  checkout: c,
  account,
  phoneValue,
  phoneNotVerified,
  message,
  save,
  onAuthSynced: (force) => dates.reconcileDatesAfterAuthChange(force),
  onFocusOtp: () => recipientRef.value?.focusOtpInput?.()
});

const dates = useCheckoutDates({
  store,
  account,
  phoneValue,
  phoneNotVerified,
  syncCustomerFieldsFromAccount: otp.syncCustomerFieldsFromAccount,
  save,
  refresh
});

const problems = computed(() =>
  computeCheckoutProblems({
    checkout: c,
    cycleConflictDate: dates.cycleConflictDate.value,
    hasFullDate: dates.hasFullDate.value,
    phoneValue: phoneValue.value,
    cardLinkNeeded: store.cardLinkNeeded,
    ready: dates.mountReady.value
  })
);

async function setMethod(m) {
  c.method = !ENABLE_CARD_PAYMENT && m === 'card' ? 'bank_transfer_4w' : m;
  await refresh();
}

function setPack(id) {
  c.packId = id;
  packOrder.value = null;
  save();
}

async function onCardLinked() {
  linkOpen.value = false;
  store.cardLinkNeeded = false;
  c.method = 'card';
  await refresh();
}

async function onCardUnlinked() {
  linkOpen.value = false;
  store.cardLinkNeeded = true;
  c.method = 'card';
  await refresh();
}

const payos = useCheckoutPayos({ store, account, preview, message, refresh, onDone: () => emit('done') });

async function pay(payKind) {
  if (busy.value) return;
  message.value = ''; packOrder.value = null; payos.packIntent.value = null; phoneNotVerified.value = false; busy.value = true;
  try {
    if (payKind === 'buy_pack' && (await payos.createPackIntent())) return;
    const isBank = c.method === 'bank_transfer_4w' && payKind !== 'buy_pack';
    const res = await executeCheckoutPay({ store, payKind, onDone: isBank ? null : () => emit('done'), autoPick: dates.autoPick, refresh });
    if (res.done) await account.refresh();
    if (res.done && isBank && store.result?.subscription_id) {
      const pi = await payos.createPlanCheckoutIntent(store.result.subscription_id);
      if (!pi || pi.status === 'paid') emit('done');
      return;
    }
    if (!res.done) { packOrder.value = res.packOrder; message.value = res.message; phoneNotVerified.value = res.phoneNotVerified; }
  } catch (e) {
    message.value = (e && e.message) || t('payment.regenerateError');
    await account.refresh();
  } finally {
    busy.value = false;
  }
}

onMounted(async () => {
  try {
  const hadDraftStartDate = Boolean(c.startDate);
  await store.loadOptions();
  await hydrateCheckoutOnMount({ store, account, phoneValue, syncCustomerFieldsFromAccount: otp.syncCustomerFieldsFromAccount, applyVoucher: voucher.applyVoucher, voucherInput: voucher.voucherInput });
  await dates.loadAvailableDates();
  await dates.syncInitialEarliestDate(hadDraftStartDate);
  await refresh();
  dates.lastReconciledUserId.value = account.authUser?.id || '';
  await payos.verifyReturnFromUrl();
  } finally {
    dates.mountReady.value = true;
  }
});

watch(() => c.packId, save);
useCheckoutAddressPreview(store);
</script>

<style scoped>
.co { display: grid; gap: 16px; max-width: 760px; margin: 0 auto; width: 100%; min-width: 0; }
.review { display: grid; gap: 10px; }
.review summary { cursor: pointer; font-weight: 700; }
.review-consent { display: flex; align-items: flex-start; gap: 8px; }
</style>

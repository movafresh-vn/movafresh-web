import { computed, ref } from 'vue';
import { api } from '../../../shared/api';
import { parsePayosReturnParams } from '../../../shared/domain/payosPolling';
import { t } from '../../../shared/i18n';

export function useCheckoutPayos({ store, account, preview, message, refresh, onDone }) {
  const c = store.checkout;
  const packIntent = ref(null);
  const checkoutIntent = ref(null);
  const verifyingReturn = ref(false);

  async function createPackIntent() {
    packIntent.value = null;
    const fc = preview.value?.fresh_credit;
    const packId = c.packId === 'exact' ? fc?.pack_id : c.packId;
    if (!packId) return false;
    const pi = await api.customer.createPaymentIntent({
      purpose: 'prepaid_topup',
      pack_id: packId,
      return_path: '/plans?step=3',
      cancel_path: '/plans?step=3'
    });
    if (pi.status === 'success' && pi.data) {
      packIntent.value = pi.data;
      return true;
    }
    return false;
  }

  async function createPlanCheckoutIntent(subscriptionId) {
    if (!subscriptionId) return null;
    const pi = await api.customer.createPaymentIntent({
      purpose: 'plan_checkout',
      subscription_id: subscriptionId,
      return_path: '/plans?step=3',
      cancel_path: '/plans?step=3'
    });
    if (pi.status === 'success' && pi.data) {
      checkoutIntent.value = pi.data;
      return pi.data;
    }
    return null;
  }

  async function onPackIntentPaid() {
    packIntent.value = null;
    if (typeof account.refresh === 'function') await account.refresh();
    await refresh();
    message.value = '';
  }

  async function regenerateCheckoutIntent() {
    const subId = store.result?.subscription_id || checkoutIntent.value?.subscription_id;
    const data = await createPlanCheckoutIntent(subId);
    if (!data) message.value = t('payment.regenerateError');
  }

  function onCheckoutIntentPaid() {
    verifyingReturn.value = false;
    if (typeof account.refresh === 'function') void account.refresh();
    setTimeout(() => onDone(), 800);
  }

  async function verifyReturnFromUrl() {
    if (typeof window === 'undefined') return;
    const ret = parsePayosReturnParams(window.location.search);
    if (!ret.isReturn || !ret.intentId) return;
    verifyingReturn.value = true;
    try {
      const pi = await api.customer.getPaymentIntent(ret.intentId, { sync: true });
      if (pi.status === 'success' && pi.data) {
        // Intent nạp gói trả về /plans?step=3 phải do CreditTab/TopupModal xử lý,
        // không gán vào checkoutIntent của gói 4 tuần.
        if (pi.data.purpose === 'prepaid_topup') { checkoutIntent.value = null; return; }
        c.method = 'bank_transfer_4w';
        checkoutIntent.value = pi.data;
        if (pi.data.status === 'paid') onCheckoutIntentPaid();
        else if (pi.data.status === 'pending') message.value = t('payment.checkNotYet');
      } else {
        message.value = pi.error?.message || t('payment.checkNotYet');
      }
    } catch {
      message.value = t('payment.checkNotYet');
    } finally {
      // Không kẹt banner "đang xác nhận" khi tiền chưa về / lỗi / intent nạp gói.
      verifyingReturn.value = false;
    }
  }

  const paymentProps = computed(() => ({
    packIntent: packIntent.value,
    checkoutIntent: checkoutIntent.value,
    verifyingReturn: verifyingReturn.value
  }));

  return {
    packIntent,
    checkoutIntent,
    verifyingReturn,
    paymentProps,
    createPackIntent,
    createPlanCheckoutIntent,
    onPackIntentPaid,
    regenerateCheckoutIntent,
    onCheckoutIntentPaid,
    verifyReturnFromUrl
  };
}

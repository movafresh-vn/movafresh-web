import { computed, getCurrentInstance, nextTick, onUnmounted, ref } from 'vue';
import { normalizeContact, splitPhone } from '../../../shared/domain/leads';

export function useCheckoutOtp({
  checkout,
  account,
  phoneValue,
  phoneNotVerified,
  message,
  save,
  onAuthSynced,
  onFocusOtp,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
  nextTickFn = nextTick,
  getWindow = () => (typeof window !== 'undefined' ? window : undefined),
  getNavigator = () => (typeof navigator !== 'undefined' ? navigator : undefined),
  createAbortController = () => new AbortController(),
  registerCleanup = true
}) {
  const showOtpInline = ref(false);
  const otpInput = ref('');
  const otpInputRef = ref(null);
  const otpError = ref('');
  const otpBusy = ref(false);
  const otpResendLeft = ref(0);
  const zaloAuthBusy = ref(false);
  const zaloPhoneBusy = ref(false);
  const phoneErr = ref('');

  let otpCountdownTimer = null;
  let otpAbortController = null;
  let disposed = false;
  let otpReqSeq = 0;

  function stopOtpTimer() {
    if (otpCountdownTimer) {
      clearIntervalFn(otpCountdownTimer);
      otpCountdownTimer = null;
    }
    otpResendLeft.value = 0;
  }

  function startOtpCountdown(seconds = 45) {
    stopOtpTimer();
    otpResendLeft.value = seconds;
    otpCountdownTimer = setIntervalFn(() => {
      if (otpResendLeft.value <= 1) {
        stopOtpTimer();
      } else {
        otpResendLeft.value -= 1;
      }
    }, 1000);
  }

  function stopSmsOtpListener() {
    if (otpAbortController) {
      otpAbortController.abort();
      otpAbortController = null;
    }
  }

  async function startSmsOtpListener() {
    const win = getWindow();
    const nav = getNavigator();
    if (!win || !('OTPCredential' in win) || !nav?.credentials?.get) return;
    stopSmsOtpListener();
    const ac = createAbortController();
    otpAbortController = ac;
    try {
      const otp = await nav.credentials.get({
        otp: { transport: ['sms'] },
        signal: ac.signal
      });
      if (!otp?.code) return;
      otpInput.value = otp.code;
      await verifyOtp();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  function onPhoneChange() {
    otpReqSeq += 1;
    otpBusy.value = false;
    checkout.phoneVerified = false;
    phoneNotVerified.value = false;
    phoneErr.value = '';
    showOtpInline.value = false;
    otpInput.value = '';
    otpError.value = '';
    stopOtpTimer();
    stopSmsOtpListener();
    save();
  }

  async function dispatchOtpRequest(cleanPhone) {
    const reqSeq = ++otpReqSeq;
    otpInput.value = '';
    otpError.value = '';
    otpBusy.value = true;
    let err = '';
    try {
      err = account.authUser
        ? await account.requestPhoneLink(cleanPhone)
        : await account.requestOtp(cleanPhone);
    } catch (e) {
      err = e instanceof Error ? e.message : 'Không kết nối được máy chủ Mova Fresh. Bạn thử lại nhé.';
    } finally {
      if (reqSeq === otpReqSeq) otpBusy.value = false;
    }
    if (disposed || reqSeq !== otpReqSeq) return false;
    if (err) {
      if (showOtpInline.value) otpError.value = err;
      else phoneErr.value = err;
      return false;
    }
    showOtpInline.value = true;
    startOtpCountdown(45);
    await nextTickFn();
    if (disposed || reqSeq !== otpReqSeq) return false;
    if (onFocusOtp) onFocusOtp();
    else otpInputRef.value?.focus?.();
    void startSmsOtpListener();
    return true;
  }

  async function requestInlineOtp() {
    phoneErr.value = '';
    const cleanPhone = phoneValue.value;
    if (!cleanPhone) {
      phoneErr.value = 'Vui lòng nhập số điện thoại hợp lệ (chọn đúng mã vùng, hoặc gõ đủ dạng +81 90 5678 9012) trước khi xác thực OTP';
      return false;
    }
    return dispatchOtpRequest(cleanPhone);
  }

  async function resendInlineOtp() {
    if (otpBusy.value || otpResendLeft.value > 0) return false;
    const cleanPhone = phoneValue.value;
    if (!cleanPhone) {
      otpError.value = 'Số điện thoại không hợp lệ.';
      return false;
    }
    return dispatchOtpRequest(cleanPhone);
  }

  async function verifyOtp() {
    if (otpBusy.value) return false;
    stopSmsOtpListener();
    otpBusy.value = true;
    otpError.value = '';
    const targetPhone = phoneValue.value || checkout.phone;
    let err = '';
    try {
      err = account.authUser
        ? await account.verifyPhoneLink(targetPhone, otpInput.value)
        : await account.verifyOtp(targetPhone, otpInput.value);
    } catch (e) {
      err = e instanceof Error ? e.message : 'Không kết nối được máy chủ Mova Fresh. Bạn thử lại nhé.';
    } finally {
      otpBusy.value = false;
    }
    if (err) {
      otpError.value = err;
      return false;
    }
    checkout.phoneVerified = true;
    phoneNotVerified.value = false;
    showOtpInline.value = false;
    otpInput.value = '';
    stopOtpTimer();
    save();
    if (onAuthSynced) await onAuthSynced(true);
    return true;
  }

  function syncCustomerFieldsFromAccount({ preserveExistingPhone = false } = {}) {
    const cust = account.account?.customer;
    if (cust) {
      if (!checkout.name && cust.name) checkout.name = cust.name;
      if (!checkout.street && cust.address) checkout.street = cust.address;
      if (!checkout.district && cust.district) checkout.district = cust.district;
      if (cust.phone && (!preserveExistingPhone || !checkout.phone)) {
        const norm = normalizeContact(cust.phone);
        if (norm && norm.type === 'phone') {
          const sp = splitPhone(norm.value);
          checkout.phoneDial = sp.dial;
          checkout.phone = sp.national;
        }
      }
    }
  }

  async function loginZaloInCheckout() {
    if (zaloAuthBusy.value) return false;
    zaloAuthBusy.value = true;
    message.value = '';
    try {
      const res = await account.loginWithZaloMiniApp();
      if (!res.ok) {
        message.value = res.message || 'Chưa đăng nhập được bằng Zalo.';
        return false;
      }
      syncCustomerFieldsFromAccount();
      if (res.data?.user?.phone_verified) {
        checkout.phoneVerified = true;
        phoneNotVerified.value = false;
      }
      save();
      if (onAuthSynced) await onAuthSynced(true);
      return true;
    } finally {
      zaloAuthBusy.value = false;
    }
  }

  async function linkZaloPhone() {
    if (zaloPhoneBusy.value) return false;
    zaloPhoneBusy.value = true;
    phoneErr.value = '';
    message.value = '';
    try {
      const res = await account.linkPhoneViaZaloMiniApp();
      if (!res.ok) {
        phoneErr.value = res.message || 'Chưa liên kết được số điện thoại Zalo.';
        return false;
      }
      const rawPhone = res.data?.user?.phone_local || res.data?.user?.phone || account.account?.customer?.phone || '';
      if (rawPhone) {
        const norm = normalizeContact(rawPhone);
        if (norm && norm.type === 'phone') {
          const sp = splitPhone(norm.value);
          checkout.phoneDial = sp.dial;
          checkout.phone = sp.national;
        }
      }
      syncCustomerFieldsFromAccount();
      checkout.phoneVerified = true;
      phoneNotVerified.value = false;
      save();
      if (onAuthSynced) await onAuthSynced(true);
      return true;
    } finally {
      zaloPhoneBusy.value = false;
    }
  }

  function cleanup() {
    stopOtpTimer();
    stopSmsOtpListener();
  }

  if (registerCleanup && getCurrentInstance()) {
    onUnmounted(() => {
      disposed = true;
      cleanup();
    });
  }

  const otpProps = computed(() => ({
    showOtpInline: showOtpInline.value,
    otpInput: otpInput.value,
    otpError: otpError.value,
    otpBusy: otpBusy.value,
    otpResendLeft: otpResendLeft.value,
    zaloPhoneBusy: zaloPhoneBusy.value,
    phoneErr: phoneErr.value
  }));

  return {
    showOtpInline,
    otpInput,
    otpInputRef,
    otpError,
    otpBusy,
    otpResendLeft,
    zaloAuthBusy,
    zaloPhoneBusy,
    phoneErr,
    otpProps,
    stopOtpTimer,
    startOtpCountdown,
    stopSmsOtpListener,
    startSmsOtpListener,
    onPhoneChange,
    dispatchOtpRequest,
    requestInlineOtp,
    resendInlineOtp,
    verifyOtp,
    syncCustomerFieldsFromAccount,
    loginZaloInCheckout,
    linkZaloPhone,
    cleanup
  };
}

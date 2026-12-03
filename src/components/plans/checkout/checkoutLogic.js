import { ref } from 'vue';
import { BUSINESS } from '../../../shared/config/business';
import { normalizeContact, splitPhone } from '../../../shared/domain/leads';
import { fmt } from '../../../shared/utils/formatters';

export function formatDdMmYyyy(iso) {
  return iso ? iso.split('-').reverse().join('/') : '';
}

export function computeMealRates(payInfo, { mealsCount = 5, householdSize = 2 } = {}) {
  const payToday = payInfo?.amount_vnd || 0;
  if (!payToday) return { mealPayToday: 0, servingPayToday: 0 };
  const weeks = ['card', 'activate'].includes(payInfo.kind) ? 1 : 4;
  const count = (mealsCount || 5) * weeks;
  const mealPayToday = Math.round(payToday / count);
  const servingPayToday = Math.round(mealPayToday / (householdSize || 1));
  return { mealPayToday, servingPayToday };
}

export function computeCheckoutProblems({
  checkout,
  cycleConflictDate = null,
  hasFullDate = false,
  phoneValue,
  cardLinkNeeded = false
}) {
  let resolvedPhone = phoneValue;
  if (resolvedPhone === undefined) {
    const n = normalizeContact(checkout.phone, { dial: checkout.phoneDial });
    resolvedPhone = n && n.type === 'phone' ? n.value : null;
  }
  const list = [];
  if (cycleConflictDate) list.push(`ngày bắt đầu từ ${formatDdMmYyyy(cycleConflictDate)} trở đi`);
  if (!checkout.slotId) list.push('ngày và khung giờ giao');
  if (hasFullDate) list.push('ngày giao còn chỗ');
  if (checkout.name.trim().length < 2) list.push('tên người nhận');
  if (!resolvedPhone) {
    list.push('số điện thoại người nhận hợp lệ');
  } else if (!checkout.phoneVerified) {
    list.push('xác thực OTP số điện thoại');
  }
  if (checkout.street.trim().length < 4) list.push('địa chỉ');
  if (checkout.method === 'card' && cardLinkNeeded) list.push('liên kết thẻ/ví đối tác');
  if (!checkout.agree) list.push('đồng ý với điều khoản dịch vụ');
  return list;
}

export function useCheckoutVoucher({ store, fmtVnd = fmt }) {
  const c = store.checkout;
  const voucherInput = ref('');
  const voucherMsg = ref('');
  const appliedVoucher = ref(null);

  async function applyVoucher() {
    voucherMsg.value = '';
    const code = voucherInput.value.trim().toUpperCase();
    if (!code) {
      voucherMsg.value = 'Vui lòng nhập mã ưu đãi';
      return;
    }
    if (code === BUSINESS.incentives.giftCardCode) {
      appliedVoucher.value = { code, name: 'Thẻ quà tặng MOVA Fresh (trải đều 4 tuần)' };
      c.voucherCode = code;
      voucherMsg.value = 'Đã kích hoạt thẻ quà tặng 4 tuần!';
      store.persist();
      return;
    }
    if (!code.startsWith('MOVA-')) {
      voucherMsg.value = 'Mã ưu đãi không hợp lệ hoặc đã hết hạn';
      return;
    }
    // Mã giới thiệu do máy chủ kiểm tra (mã sai, tự giới thiệu, khách không còn là khách mới) khi tính lại giá.
    const prevRef = store.refCode;
    const prevCode = c.voucherCode;
    store.setRef(code);
    c.voucherCode = code;
    await store.loadPreview();
    if (store.errorCode === 'REFERRAL_INVALID' || store.errorCode === 'REFERRAL_NOT_ELIGIBLE') {
      voucherMsg.value = store.error;
      store.setRef(prevRef);
      c.voucherCode = prevCode;
      await store.loadPreview();
      return;
    }
    appliedVoucher.value = { code, name: `Ưu đãi người quen giới thiệu (${code})` };
    voucherMsg.value = store.preview && store.preview.referral
      ? `Đã áp dụng mã giới thiệu ${code}: giảm ${fmtVnd(store.preview.referral.referee_bonus_vnd)} vào đơn đầu`
      : `Đã ghi nhận mã giới thiệu ${code}`;
    store.persist();
  }

  function removeVoucher() {
    if (appliedVoucher.value?.code?.startsWith('MOVA-')) {
      store.setRef('');
    }
    appliedVoucher.value = null;
    c.voucherCode = '';
    voucherInput.value = '';
    voucherMsg.value = '';
    store.persist();
  }

  return {
    voucherInput,
    voucherMsg,
    appliedVoucher,
    applyVoucher,
    removeVoucher
  };
}

export async function executeCheckoutBuyPack(store) {
  const o = await store.orderSelectedPack();
  if (o.ok) {
    return {
      packOrder: o.order,
      message: 'Chuyển khoản mua gói bên dưới để đủ tiền tuần 1. Khi tiền về, bạn quay lại bấm "Kích hoạt gói".',
      phoneNotVerified: false
    };
  }
  return { packOrder: null, message: o.message, phoneNotVerified: false };
}

export async function executeCheckoutPay({ store, payKind, onDone, autoPick, refresh }) {
  // Fresh Credit chưa đủ tuần 1: mua gói trả trước nhỏ nhất đủ phần thiếu trước (chuyển khoản), chưa kích hoạt gói.
  if (payKind === 'buy_pack') {
    return { done: false, ...(await executeCheckoutBuyPack(store)) };
  }
  const r = await store.submitOrder();
  if (r.ok) {
    if (onDone) onDone();
    return { done: true, packOrder: null, message: '', phoneNotVerified: false };
  }
  let message = '';
  let packOrder = null;
  let phoneNotVerified = false;
  if (['SLOT_FULL', 'CYCLE_FULL', 'SLOT_NOT_AVAILABLE', 'DAY_NOT_AVAILABLE'].includes(r.kind)) {
    store.checkout.slotId = '';
    await store.loadOptions();
    if (autoPick) autoPick();
    if (refresh) await refresh();
    message = r.kind === 'CYCLE_FULL'
      ? 'Năng lực giao của một ngày trong gói vừa hết. Mời chọn ngày hoặc khung giờ khác.'
      : 'Khung giờ bạn chọn vừa kín chỗ. Mời chọn khung giờ khác.';
  } else if (r.kind === 'INSUFFICIENT_CREDIT') {
    // Fresh Credit chưa đủ: tạo lệnh mua Gói Suất ăn trả trước để khách chuyển khoản.
    const o = await store.orderSelectedPack();
    if (o.ok) {
      packOrder = o.order;
      message = 'Fresh Credit chưa đủ cho tuần đầu. Hãy chuyển khoản mua gói bên dưới, khi tiền về bạn bấm kích hoạt lại.';
    } else {
      message = o.message;
    }
  } else if (r.kind === 'AUTH_REQUIRED') {
    message = 'Hãy xác thực số điện thoại trước khi trả tiền.';
  } else if (r.kind === 'PHONE_NOT_VERIFIED') {
    // Tài khoản đăng nhập bằng Google chưa có số điện thoại đã xác thực: chỉ dẫn rõ ở mục 2
    phoneNotVerified = true;
    store.checkout.phoneVerified = false;
    message = r.message;
  } else if (r.kind === 'PAYMENT_TOKEN_REQUIRED') {
    store.cardLinkNeeded = true;
    if (refresh) await refresh();
    message = '';
  } else {
    message = r.message;
  }
  return { done: false, packOrder, message, phoneNotVerified };
}

export async function hydrateCheckoutOnMount({
  store,
  account,
  phoneValue,
  syncCustomerFieldsFromAccount,
  applyVoucher,
  voucherInput
}) {
  const c = store.checkout;
  const cust = account.account?.customer;
  syncCustomerFieldsFromAccount({ preserveExistingPhone: true });
  const contact = normalizeContact(store.contact);
  if (!c.phone && contact && contact.type === 'phone') {
    const sp = splitPhone(contact.value);
    c.phoneDial = sp.dial;
    c.phone = sp.national;
  }
  // Đã xác thực SĐT ở tài khoản (OTP hoặc Zalo Mini App) với đúng số này thì không bắt xác thực lại
  const rawAuthPhone = account.authUser?.phone || (cust?.phone_verified ? cust.phone : '') || '';
  const authNorm = rawAuthPhone
    ? normalizeContact(rawAuthPhone.startsWith('+') || rawAuthPhone.startsWith('0') ? rawAuthPhone : `+${rawAuthPhone}`)
    : null;
  if (authNorm && phoneValue.value && authNorm.value === phoneValue.value && (account.authUser?.phone_confirmed_at || cust?.phone_verified)) {
    c.phoneVerified = true;
  }
  if (c.voucherCode) {
    voucherInput.value = c.voucherCode;
    await applyVoucher();
  } else if (store.refCode) {
    voucherInput.value = store.refCode;
    await applyVoucher();
  }
}

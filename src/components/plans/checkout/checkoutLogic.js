import { ref } from 'vue';
import { BUSINESS } from '../../../shared/config/business';
import { findFeeZoneForAddress } from '../../../shared/data/logistics';
import { normalizeContact, splitPhone } from '../../../shared/domain/leads';
import { t } from '../../../shared/i18n';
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

/**
 * Phí giao hàng theo địa chỉ giao (phường + đường + quận) của khách, tính theo
 * vùng phí cự ly của phương án logistics HCM (src/shared/data/logistics.js).
 * Trả về { known, zone, feePerWeekVnd, totalFeeVnd, weeks }.
 * - known=false khi địa chỉ chưa xác định được vùng: hiển thị
 *   "chưa xác định — liên hệ", không đoán vùng, không cộng 0đ.
 * - totalFeeVnd = phí/tuần × số tuần mà khoản trả hôm nay bao phủ (1 tuần với
 *   thẻ/kích hoạt Fresh Credit, 4 tuần với gói chuyển khoản/mua gói) — cùng
 *   quy ước số tuần như computeMealRates.
 * Đây là ƯỚC TÍNH client-side, chỉ dùng làm fallback tạm thời khi preview chưa
 * có trường phí giao (backend cũ, chưa deploy phí giao 2.3.1+) — xem
 * deliveryFeeForCheckout. Khi preview đã có số máy chủ thì KHÔNG dùng hàm này
 * để hiển thị hay tính tiền.
 */
export function computeDeliveryFee({ street = '', ward = '', district = '', payKind = 'none' } = {}) {
  const zone = findFeeZoneForAddress({ street, ward, district });
  if (!zone) return { known: false, zone: null, feePerWeekVnd: null, totalFeeVnd: 0, weeks: 0 };
  const weeks = ['card', 'activate'].includes(payKind) ? 1 : 4;
  return { known: true, zone, feePerWeekVnd: zone.feeVnd, totalFeeVnd: zone.feeVnd * weeks, weeks };
}

/**
 * Phí giao hàng ở checkout — ƯU TIÊN SỐ MÁY CHỦ (preview 2.3.1+).
 * - preview có trường phí (has_server_delivery_fee): lấy phí/tuần + vùng từ máy
 *   chủ, KHÔNG tự tra bảng client nữa. totalFeeVnd = phí phải trả hôm nay theo
 *   máy chủ (delivery_fee_due_today_vnd: 1 tuần với Fresh Credit/thẻ, cả chu kỳ
 *   với chuyển khoản) — số này ĐÃ nằm trong payToday (payAll / week1_payable_vnd /
 *   charge_now_vnd) nên CheckoutPayBar không cộng thêm, TRỪ trường hợp mua gói
 *   trả trước (buy_pack): giá gói không gồm phí nên phí hiện cộng thêm trên tổng
 *   hiển thị như trước. known=false khi máy chủ trả null (chưa xác định được
 *   vùng): hiển thị "chưa xác định — liên hệ", không cộng phí.
 * - preview chưa có trường phí (backend cũ, chưa deploy): fallback sang ước tính
 *   client-side computeDeliveryFee, ghi rõ source='estimate'. Fallback này chỉ
 *   tồn tại tới khi backend mới chạy live — xóa sau khi deploy.
 * Trả về { source: 'server' | 'estimate', known, zone, feePerWeekVnd, totalFeeVnd, weeks, includedInPayToday }.
 */
export function deliveryFeeForCheckout({ preview = null, street = '', ward = '', district = '', payKind = 'none' } = {}) {
  if (preview && preview.has_server_delivery_fee) {
    const feePerWeek = Number.isFinite(preview.delivery_fee_per_week_vnd) ? preview.delivery_fee_per_week_vnd : null;
    const zoneId = Number.isFinite(preview.delivery_fee_zone) ? preview.delivery_fee_zone : null;
    const known = feePerWeek !== null && zoneId !== null;
    const weeks = ['card', 'activate'].includes(payKind) ? 1 : 4;
    const dueToday = Number.isFinite(preview.delivery_fee_due_today_vnd) ? preview.delivery_fee_due_today_vnd : null;
    const totalFeeVnd = known ? (dueToday !== null ? dueToday : feePerWeek * weeks) : 0;
    return {
      source: 'server',
      known,
      zone: known ? { id: zoneId } : null,
      feePerWeekVnd: known ? feePerWeek : null,
      totalFeeVnd,
      weeks,
      includedInPayToday: payKind !== 'buy_pack'
    };
  }
  const est = computeDeliveryFee({ street, ward, district, payKind });
  return { ...est, source: 'estimate', includedInPayToday: false };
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
  if (cycleConflictDate) list.push(t('plans.checkout.payBar.problems.cycleDate', { date: formatDdMmYyyy(cycleConflictDate) }));
  if (!checkout.slotId) list.push(t('plans.checkout.payBar.problems.slot'));
  if (hasFullDate) list.push(t('plans.checkout.payBar.problems.openDate'));
  if (checkout.name.trim().length < 2) list.push(t('plans.checkout.payBar.problems.name'));
  if (!resolvedPhone) {
    list.push(t('plans.checkout.payBar.problems.phone'));
  } else if (!checkout.phoneVerified) {
    list.push(t('plans.checkout.payBar.problems.phoneOtp'));
  }
  if (checkout.street.trim().length < 4) list.push(t('plans.checkout.payBar.problems.street'));
  if (checkout.method === 'card' && cardLinkNeeded) list.push(t('plans.checkout.payBar.problems.linkCard'));
  if (!checkout.agree) list.push(t('plans.checkout.payBar.problems.agreeTerms'));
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
      voucherMsg.value = t('plans.checkout.voucher.emptyErr');
      return;
    }
    if (code === BUSINESS.incentives.giftCardCode) {
      appliedVoucher.value = { code, name: t('plans.checkout.voucher.giftName') };
      c.voucherCode = code;
      voucherMsg.value = t('plans.checkout.voucher.giftSuccess');
      store.persist();
      return;
    }
    if (!code.startsWith('MOVA-')) {
      voucherMsg.value = t('plans.checkout.voucher.invalidErr');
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
    appliedVoucher.value = { code, name: t('plans.checkout.voucher.refName', { code }) };
    voucherMsg.value = store.preview && store.preview.referral
      ? t('plans.checkout.voucher.refApplied', { code, amount: fmtVnd(store.preview.referral.referee_bonus_vnd) })
      : t('plans.checkout.voucher.refSaved', { code });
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
      message: t('plans.checkout.payBar.buyPackMsg'),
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
      ? t('plans.checkout.payBar.cycleFullMsg')
      : t('plans.checkout.payBar.slotFullMsg');
  } else if (r.kind === 'INSUFFICIENT_CREDIT') {
    // Fresh Credit chưa đủ: tạo lệnh mua Gói Suất ăn trả trước để khách chuyển khoản.
    const o = await store.orderSelectedPack();
    if (o.ok) {
      packOrder = o.order;
      message = t('plans.checkout.payBar.insufficientMsg');
    } else {
      message = o.message;
    }
  } else if (r.kind === 'AUTH_REQUIRED') {
    message = t('plans.checkout.payBar.authRequiredMsg');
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

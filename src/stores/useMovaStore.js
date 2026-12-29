import { defineStore } from 'pinia';
import { api } from '../shared/api';
import { otpIdentity } from '../shared/domain/leads';
import { fmt } from '../shared/utils/formatters';
import {
  getAccessToken,
  refreshAuthSession,
  requestOtp,
  requestPhoneLinkOtp,
  resolveGoogleRedirectTo,
  signInWithGoogle,
  signOut,
  verifyMagicLinkToken,
  verifyOtp,
  verifyPhoneLinkOtp
} from '../services/supabase';
import { getMiniAppAccessToken, getMiniAppPhoneToken } from '../services/zaloMiniApp';
import { localizeAuthError } from '../shared/domain/authError';
import { t } from '../shared/i18n';

// Store của phần tài khoản (/account) và các thành phần dùng chung toàn app (toast, modal, ngăn thông báo).
// Danh tính khách là phiên Supabase (đăng nhập bằng mã OTP gửi về số điện thoại). Mọi dữ liệu tài khoản đến từ backend thật qua
// api.customer; web không giữ dữ liệu tài khoản nào ngoài bản sao để hiển thị. Mỗi lần gọi đều chờ (await) kết quả.
const POLL_MS = 20000;
let activeRefreshPromise = null;
let activeRefreshOwner = undefined;
let authGeneration = 0;

export const useMovaStore = defineStore('mova', {
  state: () => ({
    customerId: null, // mã người dùng của phiên đăng nhập (chỉ để giao diện biết "đã đăng nhập"; máy chủ tự biết khách là ai từ token)
    account: null, // kết quả api.customer.getAccount
    authUser: null,
    notifications: [],
    loaded: false,
    refreshing: false,
    version: 0, // tăng mỗi lần dữ liệu tải lại; các tab theo dõi để tự cập nhật

    // Trạng thái giao diện tạm thời
    toastMessage: '',
    toastKey: '',
    toastParams: null,
    toastVisible: false,
    toastTimer: null,
    notifDrawerOpen: false,
    activeModal: null, // 'login' | 'topup'
    topupSuggest: null, // { pay_vnd } gợi ý mức nạp khi mở từ cảnh báo
    pendingPhoneLink: null // { phone, mode, savedSession } cho luồng liên kết SĐT tài khoản OAuth
  }),

  getters: {
    isLoggedIn: (s) => Boolean(s.customerId && s.account),
    hasMovaSession: (s) => Boolean((s.customerId && s.account) || s.authUser),
    isAuthenticated: (s) => Boolean((s.customerId && s.account) || s.authUser),
    hasVerifiedPhone: (s) => Boolean(s.account?.customer?.phone_verified || s.authUser?.phone_confirmed_at),
    needsPhoneLink: (s) => Boolean(((s.customerId && s.account) || s.authUser) && !(s.account?.customer?.phone_verified || s.authUser?.phone_confirmed_at)),
    userName: (s) => (s.account ? s.account.customer.name : ''),
    unreadNotifsCount: (s) => s.notifications.filter((n) => !n.read).length,
    balance: (s) => (s.account ? s.account.credit : { real_vnd: 0, promo_vnd: 0, total_vnd: 0 }),
    alertCount: (s) => (s.account && s.account.alert ? 1 : 0) + (s.account && s.account.renewal && s.account.renewal.due ? 1 : 0),
    hasActivePlan: (s) => Boolean(s.account && s.account.subscription && s.account.subscription.status === 'active')
  },

  actions: {
    setAuthUser(user) {
      const nextId = user ? user.id : null;
      if (nextId !== this.customerId) {
        // Đổi phiên A→B (kể cả đăng xuất): xoá dữ liệu A NGAY và vô hiệu
        // mọi refresh đang bay của A — root cause rò Lan→Minh, Hà→Bảo là
        // refresh cũ dùng chung promise rồi ghi đè account sau khi B vào.
        authGeneration += 1;
        activeRefreshPromise = null;
        activeRefreshOwner = undefined;
        api.customer.reset();
        this.account = null;
        this.notifications = [];
        this.loaded = false;
        this.topupSuggest = null;
        this.pendingPhoneLink = null;
        this.version += 1;
      }
      this.authUser = user;
      this.customerId = nextId;
    },

    toast(msg, i18n = null) {
      this.toastMessage = msg;
      this.toastKey = i18n?.key || '';
      this.toastParams = i18n?.params || null;
      this.toastVisible = true;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastVisible = false;
      }, 3200);
    },

    openModal(name, payload = null) {
      this.activeModal = name;
      if (name === 'topup') this.topupSuggest = payload;
    },

    closeModal() {
      this.activeModal = null;
    },

    /** Tải lại tổng quan và thông báo. Trả false nếu chưa đăng nhập hoặc phiên đã hết hạn. */
    async refresh() {
      const ownerId = this.customerId;
      const generation = authGeneration;
      if (activeRefreshPromise && activeRefreshOwner === ownerId) return activeRefreshPromise;
      this.refreshing = true;
      const promise = (async () => {
        try {
          const token = await getAccessToken().catch(() => null);
          if (generation !== authGeneration || ownerId !== this.customerId) return false;
          if (!token) {
            this.account = null;
            this.notifications = [];
            this.loaded = true;
            return false;
          }
          const res = await api.customer.getAccount();
          if (generation !== authGeneration || ownerId !== this.customerId) return false;
          if (res.status === 'error') {
            const st = res.error?.status;
            const code = res.error?.code;
            const isAuthExpired = st === 401 || ['UNAUTHORIZED', 'AUTH_REQUIRED'].includes(code);
            if (isAuthExpired) {
              await this.logout(true);
              this.account = null;
              this.notifications = [];
            } else if (st === 404 || code === 'NOT_FOUND') {
              // 404: tài khoản mới chưa có hồ sơ
              this.account = null;
              this.notifications = [];
            }
            // Lỗi mạng (status 0 / NETWORK_ERROR) hoặc 5xx tạm thời: giữ nguyên dữ liệu Dashboard hiện có
            this.loaded = true;
            return false;
          }
          const wasLoaded = this.loaded;
          const notifications = await api.customer.notifications();
          if (generation !== authGeneration || ownerId !== this.customerId) return false;
          this.account = res.data;
          this.notifications = notifications;
          this.loaded = true;
          if (wasLoaded) this.version += 1;
          return true;
        } catch {
          // Lỗi mạng / JSON bất ngờ: giữ nguyên dữ liệu Dashboard hiện có
          this.loaded = true;
          return false;
        } finally {
          if (activeRefreshPromise === promise) {
            this.refreshing = false;
            activeRefreshPromise = null;
            activeRefreshOwner = undefined;
          }
        }
      })();
      activeRefreshPromise = promise;
      activeRefreshOwner = ownerId;
      return promise;
    },

    startPolling() {
      this.stopPolling();
      this._poll = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        void this.refresh();
      }, POLL_MS);
    },

    stopPolling() {
      if (this._poll) clearInterval(this._poll);
      this._poll = null;
    },

    /** Gửi mã OTP về số điện thoại / email. Trả '' nếu gửi được, nếu không trả lời nhắc cho khách. */
    async requestOtp(contact, opts) {
      const id = otpIdentity(contact, opts);
      if (!id) return t('common.otpContactInvalid');
      try {
        await requestOtp(id);
        return '';
      } catch (e) {
        return localizeAuthError(e, t('common.otpSendFail'));
      }
    },

    /** Xác thực mã OTP, vào tài khoản và tải dữ liệu. Trả '' nếu thành công. */
    async verifyOtp(contact, code, opts) {
      const id = otpIdentity(contact, opts);
      if (!id) return t('common.otpInvalidContact');
      try {
        const user = await verifyOtp(id, String(code || '').trim());
        this.setAuthUser(user);
      } catch (e) {
        return localizeAuthError(e, t('common.otpWrongCode'));
      }
      await this.refresh();
      this.toast(this.userName ? t('common.enteredAccount', { name: this.userName }) : t('common.loginSuccess'));
      this.closeModal();
      return '';
    },

    /** Gửi mã OTP để liên kết SĐT vào chính tài khoản Google/Zalo đang đăng nhập (không làm mất phiên OAuth). */
    async requestPhoneLink(phone, opts) {
      const id = otpIdentity(phone, opts);
      if (!id || id.includes('@')) return t('common.phoneLinkInvalid');
      try {
        const state = await requestPhoneLinkOtp(id);
        this.pendingPhoneLink = { phone: id, ...state };
        return '';
      } catch (e) {
        return localizeAuthError(e, t('common.phoneLinkSendFail'));
      }
    },

    /** Xác thực OTP gắn SĐT, đồng bộ user_profiles.phone và hợp nhất số dư Fresh Credit nếu SĐT đã từng có tài khoản cũ. */
    async verifyPhoneLink(phone, code, opts) {
      const id = otpIdentity(phone, opts);
      if (!id || id.includes('@')) return t('common.phoneLinkShortInvalid');
      const pending = this.pendingPhoneLink || { phone: id, mode: 'phone_change', savedSession: null };
      let verified;
      try {
        verified = await verifyPhoneLinkOtp(id, String(code || '').trim(), pending);
      } catch (e) {
        return localizeAuthError(e, t('common.otpWrongCode'));
      }
      if (verified.user) this.setAuthUser(verified.user);

      const mergeBody = verified.mode === 'merge_existing'
        ? { phone_access_token: verified.phoneAccessToken, phone: id }
        : { phone: id };
      let res;
      try {
        res = await api.customer.mergePhoneAccount(mergeBody);
      } catch (e) {
        return localizeAuthError(e, t('common.phoneSyncConnectFail'));
      }
      if (res.status === 'error') {
        return res.error.message || t('common.phoneSyncFail');
      }
      this.pendingPhoneLink = null;
      const refreshedUser = await refreshAuthSession();
      if (refreshedUser) this.setAuthUser(refreshedUser);
      await this.refresh();

      const transferred = Number(res.data?.transferred_real_vnd || 0) + Number(res.data?.transferred_promo_vnd || 0);
      if (res.data?.merged && transferred > 0) {
        this.toast(t('common.phoneMergedBalance', { amount: fmt(transferred) }));
      } else if (res.data?.merged) {
        this.toast(t('common.phoneMergedHistory'));
      } else {
        this.toast(t('common.phoneVerified'));
      }
      return '';
    },

    /** Đăng nhập bằng Google OAuth, luôn chuẩn hóa redirectTo (tránh quay về /auth/*). */
    async loginWithGoogle(redirectTo) {
      return signInWithGoogle(resolveGoogleRedirectTo(redirectTo));
    },

    /** Đăng nhập / hợp nhất tài khoản từ Zalo Mini App (zmp-sdk). Chỉ gửi phone_token khi người dùng bấm xác nhận chia sẻ SĐT. */
    async loginWithZaloMiniApp(opts = {}) {
      try {
        const accessToken = opts.accessToken || (await getMiniAppAccessToken());
        const phoneToken = opts.phoneToken || undefined;
        const res = await api.customer.zaloMiniApp({
          access_token: accessToken,
          ...(phoneToken ? { phone_token: phoneToken } : {})
        });
        if (res.status === 'error') {
          return { ok: false, message: res.error?.message || t('login.zmpErr') };
        }
        const user = await verifyMagicLinkToken(res.data.token_hash);
        this.setAuthUser(user);
        await this.refresh();

        const transferred = Number(res.data?.transferred_real_vnd || 0) + Number(res.data?.transferred_promo_vnd || 0);
        if (res.data?.merged && transferred > 0) {
          this.toast(t('common.phoneMergedBalance', { amount: fmt(transferred) }));
        } else if (res.data?.merged) {
          this.toast(t('common.phoneMergedHistory'));
        } else if (phoneToken) {
          this.toast(t('common.zaloPhoneSynced'));
        } else {
          this.toast(this.userName ? t('common.enteredAccount', { name: this.userName }) : t('common.zaloLoginSuccess'));
        }
        return { ok: true, data: res.data };
      } catch (e) {
        return { ok: false, message: localizeAuthError(e, t('login.zmpErr')) };
      }
    },

    /** Chỉ gọi khi người dùng bấm nút xác nhận liên kết SĐT / đặt gói (xin getPhoneNumber từ zmp-sdk). */
    async linkPhoneViaZaloMiniApp() {
      try {
        const accessToken = await getMiniAppAccessToken();
        const phoneToken = await getMiniAppPhoneToken();
        return await this.loginWithZaloMiniApp({ accessToken, phoneToken });
      } catch (e) {
        return { ok: false, message: localizeAuthError(e, t('common.zmpPhoneError')) };
      }
    },

    async logout(silent = false) {
      this.stopPolling();
      // Xoá dữ liệu phiên cũ TRƯỚC khi chờ máy chủ: trang tracking phía sau
      // hộp đăng nhập không còn hiện mã đơn/địa chỉ của khách vừa đăng xuất.
      api.customer.reset();
      this.setAuthUser(null);
      try {
        await signOut();
      } catch {
        // đăng xuất phía máy chủ lỗi: dữ liệu ở máy này đã xóa ở trên
      }
      this.loaded = true;
      if (!silent) this.toast(t('common.signedOutShort'), { key: 'common.signedOutShort' });
    },

    async markAllNotifsRead() {
      if (!this.customerId) return;
      await api.customer.markNotificationsRead();
      this.notifications = await api.customer.notifications();
      await this.refresh();
    }
  }
});

<template>
  <footer class="site-footer" :class="{ 'is-warm-home': isHomeRoute, 'is-commerce': isCommerceRoute }">
    <!-- Dải sổ tay công thức Đầu bếp Mova Fresh -->
    <div ref="newsletterRef" class="newsletter-strip">
      <div class="wrap newsletter-inner">
        <div class="newsletter-left">
          <span class="nl-icon" aria-hidden="true">
            <ChefHat :size="24" :stroke-width="1.8" />
          </span>
          <div class="nl-texts">
            <h3 class="nl-title">{{ isHomeRoute ? 'Sổ tay công thức tuần từ Đầu bếp Mova Fresh' : 'Sổ tay công thức tuần từ Đầu bếp MOVA' }}</h3>
            <p class="nl-desc">
              {{
                isHomeRoute
                  ? 'Mỗi sáng thứ Năm, nhận một ghi chú nhỏ về cách phối món, sơ chế rau củ tươi sạch và mẹo nấu mâm cơm 15 phút.'
                  : 'Mỗi sáng thứ Năm, nhận một ghi chú nhỏ về cách phối món, sơ chế rau củ cao nguyên và mẹo nấu mâm cơm 15 phút.'
              }}
            </p>
          </div>
        </div>

        <form class="newsletter-form" @submit.prevent="submitNewsletter">
          <label class="sr" for="footer-nl-email">Email nhận công thức nấu ăn</label>
          <input
            id="footer-nl-email"
            v-model="emailInput"
            type="email"
            class="nl-input"
            placeholder="Nhập email của bạn..."
            required
            :disabled="subscribed"
          />
          <button type="submit" class="nl-btn" :disabled="subscribed">
            <Check v-if="subscribed" :size="16" aria-hidden="true" />
            <span>{{ subscribed ? 'Đã đăng ký' : 'Nhận sổ tay' }}</span>
          </button>
        </form>
      </div>
      <div v-if="subscribed" class="wrap nl-success-msg">
        <Check :size="16" aria-hidden="true" />
        <span>Cảm ơn bạn! {{ isHomeRoute ? 'Đầu bếp Mova Fresh' : 'Đầu bếp MOVA' }} đã ghi nhận email <b>{{ emailInput }}</b> cho sổ tay công thức thứ Năm.</span>
      </div>
    </div>

    <!-- Thân Footer: 3 cột biên tập sạch trên /, mở rộng cột thanh toán ở các trang đặt gói / tài khoản -->
    <div class="wrap footer-main-body">
      <div class="footer-grid" :class="{ 'four-cols': isCommerceRoute }">
        <!-- Cột 1: MOVA FRESH -->
        <div class="f-col col-brand">
          <router-link to="/" class="f-logo" aria-label="MOVA FRESH">
            <BrandLogo :variant="isHomeRoute ? 'onBlack' : 'onWhite'" :width="104" />
            <span class="f-city-tag">TP.HCM</span>
          </router-link>
          <p class="f-tagline">
            {{ isHomeRoute ? 'Bữa cơm gia đình chuẩn vị, sơ chế sạch, giao lạnh tận bếp' : BRAND_TAGLINE }}
          </p>
          <p class="f-brand-desc">
            {{
              isHomeRoute
                ? 'Nguyên liệu tươi ngon tuyển chọn và hải sản Vũng Tàu sơ chế sạch 100%, giữ lạnh 0–4°C xuyên suốt tới gian bếp TP.HCM — nấu gọn 1 chảo trong 15 phút.'
                : 'Nông sản sơ chế sạch từ cao nguyên Đắk Lắk và hải sản Vũng Tàu, giữ lạnh 0–4°C xuyên đêm tới gian bếp TP.HCM — nấu gọn 1 chảo trong 15 phút.'
            }}
          </p>
          <nav class="f-links" aria-label="Liên kết chính">
            <router-link to="/">Trang chủ</router-link>
            <router-link to="/menus">Thực đơn tuần</router-link>
            <router-link to="/plans">Thiết kế khẩu phần</router-link>
            <router-link to="/account">Tài khoản</router-link>
          </nav>
        </div>

        <!-- Cột 2: Hỗ trợ & Pháp lý (luôn giữ nguyên 4 tuyến pháp lý bắt buộc) -->
        <div class="f-col">
          <h4 class="f-col-title">Hỗ trợ &amp; Pháp lý</h4>
          <nav class="f-links" aria-label="Chính sách và pháp lý">
            <router-link to="/faq">Trung tâm Hỏi đáp (FAQs)</router-link>
            <router-link to="/terms">Điều khoản dịch vụ</router-link>
            <router-link to="/refund-policy">Chính sách hoàn &amp; dừng gói</router-link>
            <router-link to="/privacy">Chính sách bảo mật</router-link>
            <router-link to="/q/demo">Tra cứu nguồn gốc lô hàng</router-link>
          </nav>
        </div>

        <!-- Cột 3 (chỉ hiện tại các trang đặt gói / tài khoản): Phương thức thanh toán -->
        <div v-if="isCommerceRoute" class="f-col col-payment">
          <h4 class="f-col-title">Thanh toán trả trước</h4>
          <p class="f-pay-desc">
            Thanh toán không dùng tiền mặt (Zero COD), hóa đơn điện tử xuất theo từng chuyến giao, tuân thủ NĐ 52/2024/NĐ-CP.
          </p>

          <div class="payment-badges-grid" aria-label="Các phương thức thanh toán hỗ trợ">
            <div class="pay-badge" title="Chuyển khoản VietQR động">
              <span class="pay-txt vietqr">Viet<b>QR</b></span>
            </div>
            <div class="pay-badge" title="Ví đối tác MoMo">
              <span class="pay-txt momo">mo<b>mo</b></span>
            </div>
            <div class="pay-badge" title="Ví đối tác ZaloPay">
              <span class="pay-txt zalopay">Zalo<b>Pay</b></span>
            </div>
            <div class="pay-badge" title="Cổng thanh toán VNPAY-QR">
              <span class="pay-txt vnpay">VN<b>PAY</b></span>
            </div>
            <div class="pay-badge" title="Thẻ quốc tế Visa">
              <span class="pay-txt visa">VISA</span>
            </div>
            <div class="pay-badge" title="Thẻ quốc tế Mastercard">
              <span class="pay-txt mc">mastercard</span>
            </div>
          </div>

          <p class="f-sec-note">
            <Lock :size="14" aria-hidden="true" class="f-sec-ico" />
            <span>Bảo mật SSL/TLS 256-bit · Dừng gói một chạm bất kỳ lúc nào.</span>
          </p>
        </div>

        <!-- Cột Cuối: Xưởng bếp & Liên hệ -->
        <div class="f-col col-contact">
          <h4 class="f-col-title">Xưởng bếp &amp; Liên hệ</h4>
          <div class="f-contact-items">
            <div class="contact-item">
              <span class="c-ico" aria-hidden="true"><Store :size="16" /></span>
              <div>
                <b>{{ isHomeRoute ? 'Xưởng sơ chế chuẩn sạch' : 'Xưởng sơ chế Đắk Lắk' }}</b>
                <span>{{ isHomeRoute ? 'Làm sạch ba nước &amp; hút chân không chuẩn bữa' : 'Xã Hòa Thắng, TP. Buôn Ma Thuột, Đắk Lắk' }}</span>
              </div>
            </div>

            <div class="contact-item">
              <span class="c-ico" aria-hidden="true"><Snowflake :size="16" /></span>
              <div>
                <b>Kho lạnh phân phối TP.HCM</b>
                <span>Phường Tân Phong, Quận 7, TP. Hồ Chí Minh</span>
              </div>
            </div>

            <div class="contact-item">
              <span class="c-ico" aria-hidden="true"><Phone :size="16" /></span>
              <div>
                <b>Hỗ trợ bếp (06:00 – 21:00)</b>
                <a href="tel:19008899" class="hotline-link num" @click="openHotline">1900 8899</a>
              </div>
            </div>

            <div class="contact-item">
              <span class="c-ico" aria-hidden="true"><MessageCircle :size="16" /></span>
              <div>
                <b>Zalo Official Account</b>
                <span>MOVA FRESH Official</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Chân Footer -->
    <div class="footer-bottom">
      <div class="wrap footer-bottom-inner">
        <p class="copyright-line">
          <template v-if="isCommerceRoute">
            © 2026 MOVA FRESH Việt Nam. Tuân thủ NĐ 52/2024/NĐ-CP &amp; Thông tư 99/2025/TT-BTC.
          </template>
          <template v-else-if="isHomeRoute">
            © 2026 Mova Fresh Việt Nam. Bữa cơm gia đình chuẩn vị từ nguyên liệu tuyển chọn.
          </template>
          <template v-else>
            © 2026 MOVA FRESH Việt Nam. Bữa cơm gia đình từ nông sản cao nguyên Đắk Lắk.
          </template>
        </p>
        <div class="bottom-quick-links">
          <router-link to="/terms">Điều khoản</router-link>
          <span aria-hidden="true">·</span>
          <router-link to="/privacy">Bảo mật</router-link>
          <span aria-hidden="true">·</span>
          <router-link to="/refund-policy">Hoàn &amp; dừng gói</router-link>
          <span aria-hidden="true">·</span>
          <router-link to="/faq">Hỏi đáp</router-link>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Check, ChefHat, Lock, MessageCircle, Phone, Snowflake, Store } from 'lucide-vue-next';
import BrandLogo from './BrandLogo.vue';
import { BRAND_TAGLINE } from '../../shared/config/brandLogo';
import { isZaloMiniApp, openExternalUrl } from '../../services/zaloMiniApp';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';

const route = useRoute();
const inMiniApp = isZaloMiniApp();
const isHomeRoute = computed(() => route?.path === '/');
const isCommerceRoute = computed(() => route.path.startsWith('/plans') || route.path.startsWith('/account'));
const newsletterRef = ref(null);
useObserveChapterTheme(newsletterRef, 'cream', 'footer-nl');

const emailInput = ref('');
const subscribed = ref(false);

function openHotline(event) {
  if (!inMiniApp) return;
  event.preventDefault();
  void openExternalUrl('tel:19008899');
}

function submitNewsletter() {
  if (!emailInput.value || !emailInput.value.includes('@')) return;
  subscribed.value = true;
}
</script>

<style scoped>
.site-footer {
  background: var(--footer-bg);
  border-top: 1px solid var(--line);
  color: var(--ink-dark);
  font-size: var(--text-meta);
}

/* Sổ tay công thức — nền kem sáng chia chỉ mảnh, hòa nhịp trang chủ */
.newsletter-strip {
  background: var(--surface-tint);
  border-bottom: 1px solid var(--line);
  padding: 36px 0;
}

.newsletter-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 28px;
  flex-wrap: wrap;
}

.newsletter-left {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  max-width: 560px;
}

.nl-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--cream-warm);
  color: var(--green-d);
  flex-shrink: 0;
}

.nl-icon :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.nl-texts {
  display: grid;
  gap: 6px;
}

.nl-title {
  font-family: var(--font-display);
  font-variant-numeric: lining-nums;
  font-size: var(--text-h3);
  font-weight: 600;
  line-height: 1.28;
  letter-spacing: -0.01em;
  color: var(--ink-dark);
  margin: 0;
}

.nl-desc {
  font-size: var(--text-meta);
  color: var(--muted);
  margin: 0;
  line-height: 1.55;
  max-width: 52ch;
}

.newsletter-form {
  display: flex;
  gap: 10px;
  flex: 1;
  max-width: 460px;
}

.nl-input {
  flex: 1;
  min-width: 0;
  min-height: 46px;
  padding: 0 18px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  font-size: var(--text-body);
  color: var(--ink-dark);
  background: var(--white);
  outline: none;
}

.nl-input:focus {
  border-color: var(--green-d);
}

.nl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 22px;
  background: var(--ink-forest);
  color: var(--cream-warm);
  border: none;
  border-radius: 999px;
  font-weight: 600;
  font-size: var(--text-meta);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.16s ease;
}

.nl-btn:hover:not(:disabled) {
  background: var(--ink-dark);
}

.nl-btn:disabled {
  background: var(--green-d);
  color: var(--text-on-primary);
  cursor: default;
}

.nl-success-msg {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  font-size: var(--text-meta);
  color: var(--green-d);
  font-weight: 600;
}

.nl-btn :deep(svg),
.nl-success-msg :deep(svg) {
  flex-shrink: 0;
  display: block;
}

/* Main Footer Grid */
.footer-main-body {
  padding-block: 44px 36px;
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.45fr 1fr 1.25fr;
  gap: 40px;
}

.footer-grid.four-cols {
  grid-template-columns: 1.3fr 0.9fr 1.1fr 1.3fr;
  gap: 32px;
}

@media (max-width: 960px) {
  .footer-grid,
  .footer-grid.four-cols {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px;
  }
}

@media (max-width: 640px) {
  .newsletter-form {
    flex-direction: column;
    width: 100%;
    max-width: 100%;
  }
  .nl-btn {
    width: 100%;
  }
}

@media (max-width: 560px) {
  .footer-grid,
  .footer-grid.four-cols {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
  }
}

.f-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.f-col-title {
  font-size: var(--text-meta);
  font-weight: 700;
  color: var(--ink-dark);
  margin: 0;
  letter-spacing: 0.02em;
}

.f-logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  text-decoration: none;
  width: fit-content;
}

.f-tagline {
  margin: 0;
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--green-d);
}

.f-city-tag {
  font-size: var(--text-micro);
  font-weight: 700;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 2px 8px;
  border-radius: 999px;
  line-height: 1.4;
}

.f-brand-desc {
  font-size: var(--text-meta);
  color: var(--muted);
  line-height: 1.55;
  margin: 0;
  max-width: 44ch;
}

.f-links {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.f-links a {
  color: var(--ink-2);
  text-decoration: none;
  font-size: var(--text-meta);
  font-weight: 500;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  width: fit-content;
  transition: color 0.15s ease;
}

.f-links a:hover {
  color: var(--red-orange-d);
}

.f-pay-desc {
  font-size: var(--text-meta);
  color: var(--muted);
  line-height: 1.5;
  margin: 0;
}

.payment-badges-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.pay-badge {
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: 10px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}

.pay-txt {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: -0.01em;
}

.pay-txt.vietqr { color: var(--pay-vietqr); }
.pay-txt.momo { color: var(--pay-momo); }
.pay-txt.zalopay { color: var(--pay-zalo); }
.pay-txt.vnpay { color: var(--blue); }
.pay-txt.visa { color: var(--pay-visa); font-weight: 700; font-style: italic; }
.pay-txt.mc { color: var(--pay-mc); text-transform: lowercase; }

.f-sec-note {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-micro);
  color: var(--muted);
  margin: 0;
  line-height: 1.45;
}

.f-sec-ico {
  flex-shrink: 0;
  display: block;
  color: var(--green-d);
}

.f-contact-items {
  display: grid;
  gap: 12px;
}

.contact-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: var(--text-meta);
  line-height: 1.45;
}

.c-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
  margin-top: 2px;
}

.c-ico :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.contact-item b {
  display: block;
  color: var(--ink-dark);
  font-size: var(--text-meta);
  font-weight: 600;
}

.contact-item span {
  color: var(--muted);
  font-size: var(--text-meta);
}

.hotline-link {
  color: var(--red-orange-d);
  font-weight: 700;
  font-size: var(--text-body);
  text-decoration: none;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
}

.footer-bottom {
  border-top: 1px solid var(--line);
  padding: 16px 0;
  font-size: var(--text-micro);
  color: var(--muted);
}

.footer-bottom-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.copyright-line {
  margin: 0;
}

.bottom-quick-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.bottom-quick-links a {
  color: var(--muted);
  text-decoration: none;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
}

.bottom-quick-links a:hover {
  color: var(--red-orange-d);
}

@media (max-width: 768px) {
  .site-footer .wrap {
    padding-inline: 20px;
  }
  .footer-main-body {
    padding-block: 36px 28px;
  }
  .footer-bottom {
    padding-block: 16px 84px;
  }
}

/* Warm Storytelling Footer trên / (Cream -> Ink) */
.site-footer.is-warm-home {
  background: var(--warm-ink, #18201B);
  border-top: 1px solid rgba(24, 32, 27, 0.14);
  color: var(--warm-cream, #F9F7EC);
}

.site-footer.is-warm-home .newsletter-strip {
  background: var(--warm-cream, #F9F7EC);
  border-bottom: 1px solid rgba(24, 32, 27, 0.14);
}

.site-footer.is-warm-home .nl-icon {
  background: var(--warm-ink, #18201B);
  border-color: var(--warm-ink, #18201B);
  color: var(--warm-orange, #F89122);
}

.site-footer.is-warm-home .nl-title {
  color: var(--warm-ink, #18201B);
}

.site-footer.is-warm-home .nl-desc {
  color: var(--warm-brown, #543F18);
}

.site-footer.is-warm-home .nl-input {
  background: #FFFFFF;
  border-color: rgba(24, 32, 27, 0.24);
  color: var(--warm-ink, #18201B);
}

.site-footer.is-warm-home .nl-input:focus {
  border-color: var(--warm-carrot, #F25A29);
}

.site-footer.is-warm-home .nl-btn {
  background: var(--warm-carrot, #F25A29);
  color: var(--warm-cream, #F9F7EC);
  font-weight: 700;
}

.site-footer.is-warm-home .nl-btn:hover:not(:disabled) {
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
}

.site-footer.is-warm-home .nl-btn:disabled {
  background: var(--warm-green, #0B9C63);
  color: var(--warm-cream, #F9F7EC);
}

.site-footer.is-warm-home .nl-success-msg {
  color: var(--warm-ink, #18201B);
}

.site-footer.is-warm-home .f-col-title,
.site-footer.is-warm-home .contact-item b,
.site-footer.is-warm-home .f-links a {
  color: var(--warm-cream, #F9F7EC);
}

.site-footer.is-warm-home .f-brand-desc,
.site-footer.is-warm-home .contact-item span,
.site-footer.is-warm-home .footer-bottom,
.site-footer.is-warm-home .bottom-quick-links a {
  color: rgba(249, 247, 236, 0.78);
}

.site-footer.is-warm-home .f-tagline,
.site-footer.is-warm-home .c-ico,
.site-footer.is-warm-home .hotline-link {
  color: var(--warm-orange, #F89122);
}

.site-footer.is-warm-home .f-city-tag {
  background: var(--warm-green, #0B9C63);
  color: var(--warm-ink, #18201B);
}

.site-footer.is-warm-home .f-links a:hover,
.site-footer.is-warm-home .bottom-quick-links a:hover {
  color: var(--warm-orange, #F89122);
}

.site-footer.is-warm-home .footer-bottom {
  border-top: 1px solid rgba(249, 247, 236, 0.16);
}

.site-footer.is-warm-home .footer-bottom-inner {
  padding-right: 148px;
}

@media (max-width: 768px) {
  .site-footer.is-warm-home .footer-bottom-inner {
    padding-right: 0;
  }
}
</style>

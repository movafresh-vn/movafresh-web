<template>
  <!-- 3. Thanh toán -->
  <section class="pl-card sec">
    <h2 class="pl-h2">3. Thanh toán</h2>
    <p v-if="phoneNotVerified" class="pl-panel warn" role="alert" data-testid="phone-not-verified">{{ phoneNotVerifiedMsg }}</p>
    <div v-if="needsAuth" class="pl-panel warn needs-auth-box" role="status" data-testid="needs-auth">
      <p>
        {{
          inMiniApp
            ? 'Đăng nhập Zalo hoặc xác nhận số điện thoại ở mục 2 để Mova Fresh tính số tiền chính xác và bảo toàn số dư Fresh Credit của bạn.'
            : 'Xác thực số điện thoại ở mục 2 để Mova Fresh tính số tiền chính xác cho bạn (giá, ưu đãi và lịch trừ tiền do hệ thống tính, không ước lượng).'
        }}
      </p>
      <button
        v-if="inMiniApp"
        type="button"
        class="pl-btn zalo-btn sm-btn"
        data-testid="checkout-zalo-signin"
        :disabled="zaloAuthBusy"
        @click="emit('login-zalo')"
      >
        {{ zaloAuthBusy ? 'Đang đăng nhập Zalo…' : 'Tiếp tục với Zalo' }}
      </button>
    </div>
    <p v-else-if="!preview && storeError" class="pl-error" role="alert">{{ storeError }}</p>
    <p v-else-if="!preview" class="pl-note">Chọn ngày và khung giờ giao để xem số tiền chi tiết.</p>

    <div class="methods" role="radiogroup" aria-label="Hình thức thanh toán">
      <!-- a. Fresh Credit -->
      <div class="method" :class="{ on: c.method === 'fresh_credit' }">
        <button type="button" role="radio" :aria-checked="c.method === 'fresh_credit'" class="m-head" @click="emit('set-method', 'fresh_credit')">
          <span class="radio" :class="{ on: c.method === 'fresh_credit' }"></span>
          <span class="m-title">Gói Suất ăn trả trước (Fresh Credit) <span class="pl-pill">Ưu đãi chiết khấu khi mua gói</span></span>
        </button>
        <div v-if="preview && c.method === 'fresh_credit'" class="m-body">
          <div v-if="fc.covered" class="pl-panel good fc-summary-box" data-testid="credit-covered">
            <div class="fc-summary-rows">
              <div class="fc-summary-row">
                <span>Số dư Fresh Credit hiện có</span>
                <b class="num">{{ fmt(fc.balance_vnd) }}</b>
              </div>
              <div class="fc-summary-row">
                <span>Cần thanh toán Tuần 1</span>
                <b class="num">{{ fmt(fc.week1_payable_vnd) }}</b>
              </div>
            </div>
            <div class="fc-summary-badge-row">
              <span class="fc-enough-badge"><Check :size="14" aria-hidden="true" /> Đủ số dư — Không cần nạp thêm</span>
            </div>
          </div>
          <div v-else class="offers" role="radiogroup" aria-label="Gói suất ăn trả trước">
            <p class="pl-note" data-testid="credit-shortfall">
              Fresh Credit hiện có {{ fmt(fc.balance_vnd) }}, tuần 1 cần {{ fmt(fc.week1_payable_vnd) }}: còn thiếu <b class="num">{{ fmt(fc.shortfall_vnd) }}</b>.
              <template v-if="fc.pack_id">Gói nhỏ nhất đủ phần thiếu là <b>{{ fc.pack_label || exactLabel }}</b> (trả {{ fmt(fc.pay_vnd) }}, nhận {{ fmt(fc.credit_received_vnd) }}).</template>
            </p>
            <button v-if="fc.pack_id" type="button" role="radio" :aria-checked="c.packId === 'exact'" class="offer" :class="{ on: c.packId === 'exact' }" @click="emit('set-pack', 'exact')">
              <span class="offer-n">{{ exactLabel }}</span>
              <span class="offer-get num">Nhận {{ fmt(fc.credit_received_vnd) }}</span>
              <span class="offer-pay num">Trả {{ fmt(fc.pay_vnd) }}</span>
            </button>
            <button v-for="p in fc.packs" :key="p.pack_id" type="button" role="radio" :aria-checked="c.packId === p.pack_id" class="offer" :class="{ on: c.packId === p.pack_id }" @click="emit('set-pack', p.pack_id)">
              <span class="offer-n">{{ p.label }}</span>
              <span class="offer-get num">Nhận {{ fmt(p.credit_received_vnd) }}</span>
              <span class="offer-pay num">Trả {{ fmt(p.pay_vnd) }}</span>
            </button>
            <p v-if="!fc.pack_id" class="pl-error" role="alert">Chưa có Gói Suất ăn trả trước đủ giá trị cho phần thiếu. Hãy chọn cách trả khác.</p>
          </div>
          <p class="pl-note">
            Fresh Credit là điểm bữa ăn trả trước, chỉ dùng để đổi suất ăn tại Mova Fresh; không rút tiền mặt trực tiếp và không chuyển nhượng.
            <template v-if="fc.covered">Tuần 1 trừ ngay từ Fresh Credit, các tuần sau tự trừ trước giờ giao {{ chargeHours }} giờ (72 tiếng).</template>
            <template v-else>Tuần 1 sẽ được trừ khi Fresh Credit đủ; các tuần sau tự trừ trước giờ giao {{ chargeHours }} giờ (72 tiếng).</template>
          </p>
          <div v-if="packOrder" class="pl-panel warn" role="status" data-testid="pack-order">
            <b>Chuyển khoản để mua gói</b>
            <p>Chuyển đúng <b class="num">{{ fmt(packOrder.pay_vnd) }}</b> với nội dung <b class="ref">{{ packOrder.transfer_content }}</b>. Khi tiền về, Mova Fresh cộng {{ fmt(packOrder.credit_received_vnd) }} vào Fresh Credit, rồi bạn bấm kích hoạt gói lại.</p>
          </div>
        </div>
      </div>

      <!-- b. Chuyển khoản -->
      <div class="method" :class="{ on: c.method === 'bank_transfer_4w' }">
        <button type="button" role="radio" :aria-checked="c.method === 'bank_transfer_4w'" class="m-head" @click="emit('set-method', 'bank_transfer_4w')">
          <span class="radio" :class="{ on: c.method === 'bank_transfer_4w' }"></span>
          <span class="m-title">Chuyển khoản VietQR một lần cho cả chu kỳ<span v-if="preview">&nbsp;{{ preview.cycle_weeks.length }} tuần</span></span>
        </button>
        <div v-if="preview && c.method === 'bank_transfer_4w'" class="m-body bank">
          <div class="bank-info">
            <p class="bank-amount-row">Số tiền cần chuyển: <b class="num big">{{ fmt(preview.bank_transfer_4w.pay_vnd) }}</b></p>
            <div class="bank-sample-card">
              <div><span>Ngân hàng:</span><b>{{ bank.bankName }}</b></div>
              <div><span>Số tài khoản:</span><b class="num">{{ bank.accountNo }}</b></div>
              <div><span>Chủ tài khoản:</span><b>{{ bank.accountName }}</b></div>
              <div><span>Nội dung dự kiến:</span><b class="ref">{{ bankPreviewContent }}</b></div>
            </div>
            <p class="pl-note">Giữ đúng nội dung chuyển khoản khi xác nhận để hệ thống tự đối soát và bắt đầu sơ chế ngay khi tiền về.</p>
          </div>
          <VietQrPreview :amount="preview.bank_transfer_4w.pay_vnd" :transfer-content="bankPreviewContent" />
        </div>
      </div>

      <!-- c. Liên kết thẻ -->
      <div class="method" :class="{ on: c.method === 'card' }">
        <button type="button" role="radio" :aria-checked="c.method === 'card'" class="m-head" @click="emit('set-method', 'card')">
          <span class="radio" :class="{ on: c.method === 'card' }"></span>
          <span class="m-title">Trừ tiền định kỳ qua Thẻ / Ví đối tác (MoMo, ZaloPay, VNPAY, Thẻ quốc tế)</span>
        </button>
        <div v-if="c.method === 'card'" class="m-body">
          <div class="partners-strip" aria-label="Đối tác hỗ trợ">
            <span class="partner-pill">MoMo</span>
            <span class="partner-pill">ZaloPay</span>
            <span class="partner-pill">VNPAY</span>
            <span class="partner-pill">Thẻ quốc tế</span>
          </div>
          <div class="unlink-commitment">
            <span class="c-shield" aria-hidden="true"><ShieldCheck :size="20" :stroke-width="2" /></span>
            <div>
              <b>Cam kết minh bạch:</b> Tự động trừ từng tuần trước giờ giao {{ chargeHours }} giờ (72 tiếng). Bạn có thể hủy liên kết thẻ/ví đối tác bất kỳ lúc nào chỉ với 1 chạm.
            </div>
          </div>
          <div v-if="cardLinkNeeded" class="card-link-callout" data-testid="card-link-needed" role="status">
            <p class="card-callout-text" data-testid="card-state">
              Chưa liên kết thẻ hoặc ví đối tác. Hãy liên kết để kích hoạt trừ tiền tự động trước mỗi tuần giao.
            </p>
            <button class="pl-btn primary sm-btn" type="button" data-testid="link-card-open" @click="emit('open-link-card')">Liên kết Thẻ / Ví đối tác ngay</button>
          </div>
          <div v-else class="card-linked-bar">
            <p v-if="preview" class="pl-note" data-testid="card-state">
              <span class="inline-status"><Check :size="14" aria-hidden="true" /> Đã liên kết thẻ/ví đối tác.</span>
            </p>
            <button class="pl-btn outline sm-btn" type="button" data-testid="link-card-open" @click="emit('open-link-card')">{{ preview ? 'Quản lý liên kết thẻ/ví' : 'Liên kết hoặc quản lý thẻ/ví' }}</button>
          </div>
          <ul v-if="preview" class="charges">
            <li v-for="(ch, i) in preview.card.charges" :key="i">
              <span>{{ ch.now ? 'Hôm nay' : fmtDeadline(new Date(ch.charge_at)) }}<small class="muted"> · tuần {{ ch.week_index + 1 }}</small></span>
              <b class="num">{{ fmt(ch.amount_vnd) }}</b>
            </li>
          </ul>
          <p class="pl-note">Thẻ/ví không trừ được thì Mova Fresh báo ngay để bạn cập nhật trước hạn đổi món.</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { Check, ShieldCheck } from 'lucide-vue-next';
import VietQrPreview from '../VietQrPreview.vue';
import { BUSINESS } from '../../../shared/config/business';
import { checkoutErrorMessage } from '../../../shared/domain/checkoutError';
import { fmt } from '../../../shared/utils/formatters';
import { fmtDeadline } from '../../../shared/utils/time';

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
  mealsCount: { type: Number, default: 5 },
  householdSize: { type: Number, default: 2 }
});

const emit = defineEmits(['set-method', 'set-pack', 'open-link-card', 'login-zalo']);

const c = props.checkout;
const chargeHours = BUSINESS.timings.chargeBeforeDeliveryHours;
const bank = BUSINESS.finance.bank;

const fc = computed(() => props.preview.fresh_credit);
const exactLabel = computed(() => `Gói ${BUSINESS.subscription.defaultWeeks} tuần phù hợp (${(props.mealsCount || 5) * 4} bữa ~ ${(props.mealsCount || 5) * 4 * (props.householdSize || 2)} suất)`);
const phoneNotVerifiedMsg = computed(() =>
  props.inMiniApp
    ? 'Số điện thoại của bạn chưa được xác thực. Vui lòng bấm xác nhận liên kết SĐT với Zalo hoặc xác thực mã OTP ở mục 2 (Nơi nhận hàng) trước khi thanh toán.'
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

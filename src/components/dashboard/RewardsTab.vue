<template>
  <section v-if="loading && !data" class="pl-card fc-card" aria-busy="true" aria-live="polite">
    <p class="pl-note">Đang tải ưu đãi và link giới thiệu…</p>
  </section>

  <section v-else-if="loadError && !data" class="pl-card fc-card" role="alert">
    <p class="pl-error">{{ loadError }}</p>
    <button type="button" class="pl-btn outline sm" @click="load">Thử tải lại</button>
  </section>

  <div v-else-if="data" class="rewards">
    <!-- Bảng số dư Fresh Credit đa năng -->
    <section v-if="creditSum?.balance" class="pl-card fc-card">
      <p v-if="creditSum.alert_unavailable" class="pl-error" role="alert">Không tải được cảnh báo số dư cho tuần giao. Vui lòng thử lại.</p>
      <div class="fc-head">
        <div>
          <span class="account-tier-badge">TÀI KHOẢN SUẤT ĂN TRẢ TRƯỚC</span>
          <h2 class="pl-h2">Số dư Fresh Credit của bạn</h2>
        </div>
        <p class="total-amt num">{{ fmt(creditSum.balance.total_vnd) }}</p>
      </div>

      <div class="fc-split">
        <div class="fc-part">
          <small>Tiền mua gói trả trước</small>
          <b class="num">{{ fmt(creditSum.balance.real_vnd) }}</b>
          <span>Tiền mua gói suất ăn trực tiếp, được hoàn lại 100% các bữa chưa giao khi dừng gói (trong 7 ngày làm việc).</span>
        </div>
        <div class="fc-part promo">
          <small>Điểm ưu đãi bữa ăn tặng kèm</small>
          <b class="num">{{ fmt(creditSum.balance.promo_vnd) }}</b>
          <span>Ưu đãi gói trả trước, mời bạn bè (100k), bản tin (15k), chia sẻ (20k).</span>
        </div>
      </div>

      <div class="fc-note">
        <p class="fc-note-line">
          <Sparkles :size="16" aria-hidden="true" class="fc-note-ico" />
          <span><b>Cơ chế hoạt động linh hoạt:</b> Dù bạn chọn thanh toán định kỳ bằng <b>VietQR</b> hay <b>Thẻ tín dụng / Ví đối tác (MoMo, ZaloPay, VNPAY)</b>, tài khoản <b>Fresh Credit</b> vẫn luôn hoạt động để tích lũy điểm ưu đãi giới thiệu, quà thành viên và tự động khấu trừ làm giảm số tiền khi đổi món hoặc gia hạn chu kỳ tiếp theo.</span>
        </p>
      </div>
    </section>

    <section class="pl-card">
      <h2 class="pl-h2">Mời bạn bè</h2>
      <p class="pl-lead">
        Bạn của bạn đăng ký qua link mời được giảm ngay <b class="num">{{ fmt(r.referral.referee_vnd) }} Fresh Credit</b> vào đơn đầu tiên; sau khi bạn của bạn thanh toán gói đầu, bạn nhận ngay <b class="num">+{{ fmt(r.referral.referrer_vnd) }} Fresh Credit</b> vào tài khoản.
      </p>
      <label class="pl-label" for="invite-link">Link mời riêng của bạn</label>
      <input id="invite-link" class="pl-input link" type="text" readonly :value="inviteUrl" @focus="$event.target.select()" />
      <div class="btns">
        <button class="pl-btn primary" type="button" @click="shareInvite">{{ copiedInvite ? 'Đã sao chép liên kết' : 'Gửi link mời' }}</button>
      </div>
      <ul v-if="r.referral.invited.length" class="invited">
        <li v-for="i in r.referral.invited" :key="i.id"><span>{{ i.name }} đã đăng ký</span><b class="num">+{{ fmt(i.reward_vnd) }}</b></li>
      </ul>
      <p v-else class="pl-note">Chưa có bạn nào đăng ký qua link của bạn.</p>
    </section>

    <section class="pl-card">
      <h2 class="pl-h2">Hoàn thiện hồ sơ thành viên</h2>
      <p class="pl-lead">Nhận <b class="num">{{ fmt(r.profile.reward_vnd) }}</b> Fresh Credit khi điền đủ thông tin và lưu ý ăn uống của cả nhà.</p>
      <template v-if="r.profile.claimed"><span class="pl-pill">Đã nhận thưởng</span></template>
      <template v-else>
        <p class="pl-note">Đã xong {{ r.profile.progress.done }} trên {{ r.profile.progress.total }} mục<template v-if="r.profile.progress.missing.length">. Còn thiếu: {{ r.profile.progress.missing.join(', ') }}</template>.</p>
        <button class="pl-btn" type="button" @click="$emit('tab', 'profile')">Mở hồ sơ</button>
      </template>
    </section>

    <section class="pl-card">
      <h2 class="pl-h2">Chia sẻ nhận thưởng</h2>
      <p class="pl-lead">Mỗi lần chia sẻ nhận <b class="num">{{ fmt(r.share.reward_vnd) }}</b> Fresh Credit, tối đa {{ r.share.max_per_week }} lần mỗi tuần. Tuần này bạn đã nhận {{ r.share.used_this_week }} lần.</p>
      <div class="btns">
        <button class="pl-btn" type="button" :disabled="busy" @click="shareMenu">Chia sẻ thực đơn tuần này</button>
        <label class="pl-btn file" :class="{ disabled: busy }">
          Gửi ảnh món đã nấu
          <input type="file" accept="image/*" class="sr" :disabled="busy" @change="sharePhoto" />
        </label>
      </div>
      <p v-if="message" class="pl-note" role="status">{{ message }}</p>
      <p class="pl-note">Ảnh món đã nấu sẽ được xác nhận cộng thưởng ngay. Gắn #MovaFresh #ComNha15Phut khi đăng lên mạng xã hội.</p>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';

defineEmits(['tab']);
const store = useMovaStore();
const data = ref(null);
const creditSum = ref(null);
const loading = ref(true);
const loadError = ref('');
const copiedInvite = ref(false);
const message = ref('');
const busy = ref(false);

const r = computed(() => data.value.rewards);
const inviteUrl = computed(() => `${location.origin}${data.value.invite_path}`);

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    const [res, cRes] = await Promise.all([api.customer.rewards(), api.customer.creditSummary()]);
    if (res.status === 'success') data.value = res.data;
    else loadError.value = res.error?.message || 'Không tải được dữ liệu ưu đãi. Vui lòng thử lại.';
    if (cRes.status === 'success') creditSum.value = cRes.data;
  } catch {
    loadError.value = 'Kết nối tạm gián đoạn. Vui lòng thử tải lại.';
  } finally {
    loading.value = false;
  }
}
load();
watch(() => store.version, load);

async function send(text, url, title = 'Mova Fresh') {
  try {
    if (navigator.share) await navigator.share({ title, text, url });
    else await navigator.clipboard.writeText(`${text} ${url}`);
    return true;
  } catch (e) {
    // Khách đóng hộp chia sẻ thì không tính là đã chia sẻ; trình duyệt chặn sao chép thì báo để khách tự làm
    if (!e || e.name !== 'AbortError') message.value = 'Trình duyệt không cho sao chép tự động. Bạn hãy chép nội dung này và gửi thủ công: ' + text + ' ' + url;
    return false;
  }
}

async function shareInvite() {
  const done = await send('Mình nấu cơm nhà 15 phút với Mova Fresh: nguyên liệu sơ chế sẵn, sạch chuẩn từng gram. Đăng ký qua link này nhé:', inviteUrl.value);
  if (done && !navigator.share) copiedInvite.value = true;
}

async function claim(req) {
  const res = await api.customer.claimShare({ ...req });
  if (res.status === 'error') {
    message.value = res.error.message;
    return;
  }
  message.value = `Đã cộng ${fmt(res.data.reward_vnd)} vào Fresh Credit (phần khuyến mãi).`;
  await store.refresh();
}

async function shareMenu() {
  busy.value = true;
  message.value = '';
  const weeks = await api.customer.myWeeks();
  const w = weeks.status === 'success' ? weeks.data.weeks.find((x) => x.editable) || weeks.data.weeks[0] : null;
  if (!w) {
    message.value = 'Bạn chưa có thực đơn để chia sẻ.';
    busy.value = false;
    return;
  }
  const names = w.meals.map((m) => m.dishes[0].name).slice(0, 4).join(', ');
  const done = await send(`Thực đơn tuần này của nhà mình với Mova Fresh: ${names}.`, `${location.origin}/`);
  if (done) await claim({ kind: 'menu', ref: `week-${w.week_index}` });
  busy.value = false;
}

async function sharePhoto(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  message.value = '';
  await claim({ kind: 'photo', ref: `photo:${file.name}:${file.size}`, photo_name: file.name });
}
</script>

<style scoped>
.rewards { display: grid; gap: 16px; max-width: 760px; }
.rewards > section { display: grid; gap: 12px; }
.fc-card {
  background: var(--white);
  border: 1px solid var(--line-2);
  border-radius: 16px;
  padding: 20px;
  box-shadow: var(--shadow-1);
}
.fc-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.account-tier-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 3px 8px;
  border-radius: 6px;
  margin-bottom: 4px;
}
.total-amt {
  font-size: 32px;
  font-weight: 800;
  color: var(--green-d);
}
.fc-split {
  display: grid;
  gap: 12px;
  grid-template-columns: 1fr 1fr;
  margin-top: 14px;
}
@media (max-width: 540px) {
  .fc-split { grid-template-columns: 1fr; }
  .total-amt { font-size: 28px; }
}
.fc-part {
  background: var(--green-soft);
  border-radius: 12px;
  padding: 12px 14px;
  display: grid;
  gap: 4px;
}
.fc-part.promo {
  background: var(--butter);
}
.fc-part small {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
}
.fc-part b {
  font-size: 20px;
}
.fc-part span {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.4;
}
.fc-note {
  margin-top: 14px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-2);
}
.fc-note p {
  margin: 0;
}
.fc-note-line {
  display: flex;
  align-items: center;
  gap: 8px;
}
.fc-note-ico {
  flex-shrink: 0;
  display: block;
  color: var(--green-d);
}
.link { font-size: 15px; }
.btns { display: grid; gap: 10px; }
@media (min-width: 641px) { .btns { grid-auto-flow: column; justify-content: start; } }
.invited { list-style: none; margin: 0; padding: 0; display: grid; }
.invited li { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--line-2); font-size: 16px; }
.invited b { color: var(--green-d); }
.file { cursor: pointer; position: relative; }
.file.disabled { opacity: .45; pointer-events: none; }
.pl-pill { justify-self: start; }
</style>

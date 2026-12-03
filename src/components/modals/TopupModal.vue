<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="topup-title" @click.self="store.closeModal">
    <div class="mbox box">
      <button class="mclose" type="button" @click="store.closeModal" aria-label="Đóng"><X :size="18" aria-hidden="true" /></button>
      <h2 id="topup-title" class="pl-h2">Mua Gói Suất ăn trả trước</h2>

      <p v-if="loading" class="pl-note" role="status">Đang tải các gói…</p>
      <p v-else-if="!sum" class="pl-error" role="alert">{{ error || 'Không tải được danh sách gói. Bạn thử lại sau nhé.' }}</p>

      <template v-else-if="!showPaymentMethods">
        <p v-if="sum.alert_unavailable" class="pl-error" role="alert">Không tải được cảnh báo số dư cho tuần giao. Vui lòng thử lại.</p>
        <p v-if="alert" class="pl-panel warn" role="status">
          Tuần {{ alert.week_index + 1 }} cần <b class="num">{{ fmt(alert.amount_vnd) }}</b>, bạn đang có <b class="num">{{ fmt(alert.balance_vnd) }}</b>.
          Bổ sung trước <b>{{ alert.charge_label }}</b> để Mova Fresh trừ được điểm bữa ăn.
        </p>
        <p v-else class="pl-note">Số dư hiện tại <b class="num">{{ fmt(store.balance.total_vnd) }}</b>. Chọn Gói Suất ăn trả trước cố định để nhận ưu đãi chiết khấu khoảng {{ Math.round(sum.bonus_pct * 100) }}% điểm tặng thêm.</p>

        <div class="pl-chips col opts" role="radiogroup" aria-label="Gói suất ăn trả trước">
          <button v-if="alert && alert.suggested_topup" type="button" class="pl-chip big" :class="{ on: choice === 'need' }" role="radio" :aria-checked="choice === 'need'" @click="choice = 'need'">
            <b class="num">Bổ sung vừa đủ: {{ fmt(alert.suggested_topup.pay_vnd) }}</b>
            <small class="num">Nhận {{ fmt(alert.suggested_topup.credit_received_vnd) }} (gồm ưu đãi {{ fmt(alert.suggested_topup.bonus_vnd) }})</small>
          </button>
          <button v-for="p in sum.packs" :key="p.pack_id" type="button" class="pl-chip big" :class="{ on: choice === p.pack_id }" role="radio" :aria-checked="choice === p.pack_id" @click="choice = p.pack_id">
            <b class="num">{{ p.label }}: {{ fmt(p.pay_vnd) }}</b>
            <small class="num">Nhận {{ fmt(p.credit_received_vnd) }} (gồm ưu đãi chiết khấu {{ fmt(p.bonus_vnd) }})</small>
          </button>
        </div>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <button class="pl-btn primary" type="button" :disabled="!choice" @click="showPaymentMethods = true">Xem phương thức thanh toán</button>
      </template>

      <template v-else>
        <p class="pl-error" role="status">Thanh toán Gói Suất ăn trả trước chưa sẵn sàng. Vui lòng liên hệ MOVA Fresh để được hỗ trợ; bạn chưa cần chuyển tiền.</p>
        <button class="pl-btn ghost" type="button" @click="showPaymentMethods = false">Chọn gói khác</button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { X } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';

const store = useMovaStore();
const sum = ref(null);
const loading = ref(true);
const choice = ref('');
const showPaymentMethods = ref(false);
const error = ref('');
const alert = computed(() => (sum.value ? sum.value.alert : null));

onMounted(async () => {
  const r = await api.customer.creditSummary();
  loading.value = false;
  if (r.status === 'error') {
    error.value = r.error.message;
    return;
  }
  sum.value = r.data;
  choice.value = alert.value && alert.value.suggested_topup ? 'need' : r.data.packs[0] ? r.data.packs[0].pack_id : '';
});

</script>

<style scoped>
.box { max-width: 480px; padding: 26px 22px; display: grid; gap: 14px; }
.opts { margin-top: 2px; }
</style>

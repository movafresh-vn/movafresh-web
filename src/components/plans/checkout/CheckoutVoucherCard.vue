<template>
  <!-- Voucher / Mã ưu đãi -->
  <section class="pl-card sec voucher-card">
    <h2 class="pl-h2">{{ t('plans.checkout.voucher.title') }}</h2>
    <div class="voucher-box">
      <input
        :value="voucherInput"
        class="pl-input num voucher-input"
        type="text"
        :placeholder="t('plans.checkout.voucher.placeholder')"
        style="text-transform: uppercase;"
        :disabled="Boolean(appliedVoucher)"
        @input="emit('update:voucherInput', $event.target.value)"
        @keyup.enter="emit('apply')"
      />
      <button
        v-if="!appliedVoucher"
        class="pl-btn outline"
        type="button"
        @click="emit('apply')"
      >
        {{ t('plans.checkout.voucher.applyBtn') }}
      </button>
      <button
        v-else
        class="pl-btn ghost"
        type="button"
        @click="emit('remove')"
      >
        {{ t('plans.checkout.voucher.removeBtn') }}
      </button>
    </div>
    <div v-if="appliedVoucher" class="applied-voucher">
      <span class="v-tag"><Check :size="15" aria-hidden="true" /> {{ appliedVoucher.name }}</span>
      <span v-if="appliedVoucher.discountVnd > 0" class="v-amt num">-{{ fmt(appliedVoucher.discountVnd) }}</span>
    </div>
    <p v-if="voucherMsg" :class="appliedVoucher ? 'v-success' : 'pl-error'" style="margin: 0; font-size: 14px;">
      {{ voucherMsg }}
    </p>
  </section>
</template>

<script setup>
import { Check } from 'lucide-vue-next';
import { useI18n } from '../../../shared/i18n';
import { fmt } from '../../../shared/utils/formatters';

const { t } = useI18n();

defineProps({
  voucherInput: {
    type: String,
    default: ''
  },
  appliedVoucher: {
    type: Object,
    default: null
  },
  voucherMsg: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:voucherInput', 'apply', 'remove']);
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }
.voucher-card { padding: 16px; }
.voucher-box { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.voucher-input { flex: 1; min-width: 150px; }
.applied-voucher { display: flex; justify-content: space-between; align-items: center; background: var(--green-soft); color: var(--green-d); padding: 8px 12px; border-radius: 8px; font-size: 15px; font-weight: 700; }
.v-tag { display: inline-flex; align-items: center; gap: 6px; }
.v-tag :deep(svg) { flex-shrink: 0; display: block; }
.v-amt { font-size: 16px; }
.v-success { color: var(--green-d); font-weight: 600; }
</style>

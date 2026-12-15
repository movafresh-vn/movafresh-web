<template>
  <div class="qr-svg-wrapper">
    <svg
      v-if="qr"
      :viewBox="`0 0 ${qr.viewSize} ${qr.viewSize}`"
      shape-rendering="crispEdges"
      role="img"
      :aria-label="ariaLabel"
      class="qr-svg"
    >
      <rect :width="qr.viewSize" :height="qr.viewSize" fill="#FFFFFF" />
      <path :d="qr.d" fill="#18201B" />
    </svg>
    <p v-else class="qr-fallback" role="alert" data-testid="qr-unavailable">Không tạo được mã QR — hãy chuyển khoản tay theo thông tin bên cạnh.</p>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { BUSINESS } from '../../shared/config/business';
import { encodeQr, qrPath } from '../../shared/utils/qr';
import { buildVietQrPayload } from '../../shared/utils/vietqr';

const props = defineProps({
  amount: { type: Number, default: 0 },
  transferContent: { type: String, default: '' },
  bankBin: { type: String, default: '' },
  accountNo: { type: String, default: '' },
  payload: { type: String, default: '' },
  seed: { type: Number, default: 0 },
  ariaLabel: { type: String, default: 'Mã VietQR chuyển khoản Mova Fresh' }
});

const bank = BUSINESS.finance.bank;

const qr = computed(() => {
  const rawPayload =
    props.payload ||
    buildVietQrPayload({
      bankBin: props.bankBin || bank.bankBin,
      accountNo: props.accountNo || bank.accountNo,
      amount: props.amount || props.seed || 0,
      addInfo: props.transferContent
    });

  let mat = null;
  try {
    mat = encodeQr(rawPayload, 'M');
  } catch {
    try {
      mat = encodeQr(rawPayload, 'L');
    } catch {
      return null;
    }
  }
  const quiet = 2;
  return {
    viewSize: mat.size + quiet * 2,
    d: qrPath(mat.modules, quiet)
  };
});
</script>

<style scoped>
.qr-svg-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.qr-svg {
  display: block;
  width: 100%;
  height: 100%;
}
</style>

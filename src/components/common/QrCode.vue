<template>
  <svg v-if="path" class="qr-code" :viewBox="`0 0 ${box} ${box}`" shape-rendering="crispEdges" role="img" :aria-label="label">
    <rect :width="box" :height="box" fill="#fff" />
    <path :d="path" fill="#000" />
  </svg>
  <p v-else class="qr-fallback" role="alert" data-testid="qr-unavailable">{{ fallbackText }}</p>
</template>

<script setup>
import { computed } from 'vue';
import { encodeQr, qrPath } from '../../shared/utils/qr';

const props = defineProps({
  value: { type: String, required: true },
  quiet: { type: Number, default: 2 },
  label: { type: String, default: 'Mã QR' },
  fallbackText: { type: String, default: 'Không tạo được mã QR — dùng thông tin chữ bên cạnh.' }
});

const qr = computed(() => {
  try {
    return encodeQr(props.value, 'M');
  } catch {
    try {
      // Chuỗi VietQR EMVCo từ PayOS có thể dài >213 byte: hạ mức sửa lỗi sang L (tối đa 271 byte) để không mất mã QR.
      return encodeQr(props.value, 'L');
    } catch {
      return null;
    }
  }
});
const box = computed(() => (qr.value ? qr.value.size + props.quiet * 2 : 0));
const path = computed(() => (qr.value ? qrPath(qr.value.modules, props.quiet) : ''));
</script>

<style scoped>
.qr-code { display: block; width: 100%; height: 100%; }
</style>

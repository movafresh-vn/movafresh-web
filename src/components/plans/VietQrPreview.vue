<template>
  <div class="vietqr-box" data-testid="vietqr-preview">
    <div class="vietqr-head">
      <span class="vietqr-brand">VietQR</span>
      <span class="vietqr-badge">NAPAS 24/7</span>
    </div>
    <div class="vietqr-frame" aria-label="Mã QR chuyển khoản xem trước">
      <svg class="vietqr-svg" viewBox="0 0 148 148" width="148" height="148" role="img" aria-label="QR chuyển khoản VietQR mẫu">
        <rect width="148" height="148" rx="8" fill="#FFFFFF" />
        <!-- 3 finder squares -->
        <rect x="8" y="8" width="36" height="36" rx="4" fill="#18201B" />
        <rect x="13" y="13" width="26" height="26" rx="2" fill="#FFFFFF" />
        <rect x="18" y="18" width="16" height="16" rx="2" fill="#18201B" />

        <rect x="104" y="8" width="36" height="36" rx="4" fill="#18201B" />
        <rect x="109" y="13" width="26" height="26" rx="2" fill="#FFFFFF" />
        <rect x="114" y="18" width="16" height="16" rx="2" fill="#18201B" />

        <rect x="8" y="104" width="36" height="36" rx="4" fill="#18201B" />
        <rect x="13" y="109" width="26" height="26" rx="2" fill="#FFFFFF" />
        <rect x="18" y="114" width="16" height="16" rx="2" fill="#18201B" />

        <!-- Deterministic QR data modules -->
        <g fill="#18201B">
          <rect x="52" y="10" width="6" height="6" />
          <rect x="64" y="10" width="12" height="6" />
          <rect x="84" y="10" width="6" height="12" />
          <rect x="94" y="16" width="6" height="6" />
          <rect x="52" y="22" width="12" height="6" />
          <rect x="72" y="22" width="6" height="12" />
          <rect x="52" y="34" width="6" height="6" />
          <rect x="64" y="34" width="18" height="6" />
          <rect x="90" y="34" width="8" height="6" />

          <rect x="10" y="52" width="12" height="6" />
          <rect x="30" y="52" width="6" height="12" />
          <rect x="44" y="52" width="12" height="6" />
          <rect x="92" y="52" width="12" height="6" />
          <rect x="114" y="52" width="6" height="12" />
          <rect x="128" y="52" width="12" height="6" />

          <rect x="10" y="64" width="6" height="14" />
          <rect x="22" y="70" width="14" height="6" />
          <rect x="44" y="66" width="8" height="14" />
          <rect x="96" y="64" width="10" height="8" />
          <rect x="122" y="68" width="16" height="6" />

          <rect x="10" y="84" width="14" height="6" />
          <rect x="30" y="84" width="8" height="12" />
          <rect x="46" y="86" width="10" height="8" />
          <rect x="92" y="84" width="12" height="6" />
          <rect x="110" y="82" width="8" height="12" />
          <rect x="126" y="84" width="12" height="6" />

          <rect x="52" y="96" width="6" height="12" />
          <rect x="66" y="96" width="14" height="6" />
          <rect x="88" y="96" width="6" height="14" />
          <rect x="102" y="102" width="14" height="6" />
          <rect x="124" y="102" width="14" height="10" />

          <rect x="52" y="116" width="12" height="6" />
          <rect x="70" y="114" width="8" height="12" />
          <rect x="84" y="118" width="12" height="6" />
          <rect x="104" y="118" width="6" height="14" />
          <rect x="118" y="120" width="8" height="8" />
          <rect x="132" y="118" width="8" height="16" />

          <rect x="52" y="130" width="18" height="8" />
          <rect x="78" y="132" width="14" height="6" />
          <rect x="98" y="132" width="18" height="6" />
        </g>

        <!-- Center MOVA mark -->
        <rect x="60" y="60" width="28" height="28" rx="6" fill="#FFFFFF" stroke="#0B9C63" stroke-width="2" />
        <circle cx="74" cy="74" r="7" fill="#0B9C63" />
      </svg>
    </div>
    <p class="vietqr-cap">
      Mã QR xem trước<span v-if="amount"> · {{ fmt(amount) }}</span> — mã giao dịch kèm số đơn chính thức sẽ kích hoạt sau khi bạn bấm xác nhận.
    </p>
  </div>
</template>

<script setup>
import { fmt } from '../../shared/utils/formatters';

defineProps({
  amount: { type: Number, default: 0 }
});
</script>

<style scoped>
.vietqr-box {
  background: var(--white);
  border: 1.5px solid var(--green-line);
  border-radius: 16px;
  padding: 12px;
  display: grid;
  justify-items: center;
  gap: 8px;
  text-align: center;
}
.vietqr-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.vietqr-brand {
  font-size: 13px;
  font-weight: 800;
  color: var(--red-orange-d);
  letter-spacing: 0.02em;
}
.vietqr-badge {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 2px 7px;
  border-radius: 999px;
}
.vietqr-frame {
  padding: 6px;
  border: 1px solid var(--line-2);
  border-radius: 12px;
  background: var(--white);
  display: grid;
  place-items: center;
}
.vietqr-svg {
  display: block;
  width: 148px;
  height: 148px;
}
.vietqr-cap {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
}
</style>

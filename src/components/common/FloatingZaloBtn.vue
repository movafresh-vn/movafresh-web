<template>
  <button
    v-if="!inMiniApp && !isCheckoutStep"
    type="button"
    class="float-help"
    :class="{ 'is-warm-home': isHomeRoute }"
    @click="openZaloHelp"
    :aria-label="t('zaloFloat.aria')"
    :title="t('zaloFloat.aria')"
  >
    <MessageCircle v-if="isHomeRoute" :size="18" :stroke-width="1.9" aria-hidden="true" />
    <svg v-else viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.03 2 11c0 2.75 1.38 5.21 3.55 6.86L4.5 22l4.46-1.78C9.92 20.47 10.94 20.6 12 20.6c5.52 0 10-4.03 10-9.6S17.52 2 12 2zm1 13H7.5v-1.8l3.78-4.6H7.8V7h5.2v1.8l-3.78 4.6H13V15zm4.5 0h-2V7h2v8z"/>
    </svg>
    <span class="float-help-label">{{ t('zaloFloat.label') }}</span>
  </button>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { MessageCircle } from 'lucide-vue-next';
import { useMovaStore } from '../../stores/useMovaStore';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useI18n } from '../../shared/i18n';

const store = useMovaStore();
const route = useRoute();
const { t } = useI18n();
const inMiniApp = isZaloMiniApp();
const isHomeRoute = computed(() => route?.path === '/');

// Ẩn nút Zalo trên Zalo Mini App (dùng mục Zalo OA ở Tài khoản/FAQ) và trên bước chọn món/thanh toán /plans
const isCheckoutStep = computed(() => {
  if (!route || route.path !== '/plans') return false;
  const step = Number(route.query.step) || 1;
  return step >= 2;
});

const openZaloHelp = () => {
  store.toast(t('zaloFloat.toast'));
};
</script>

<style scoped>
.float-help {
  position: fixed;
  right: 20px;
  bottom: 24px;
  z-index: 32;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  background: var(--pay-zalo);
  color: var(--white);
  border-radius: 999px;
  padding: 10px 18px;
  font-size: var(--text-meta);
  font-weight: 700;
  border: 0;
  box-shadow: 0 8px 20px rgba(0, 104, 255, .3);
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.float-help:hover {
  background: var(--blue);
}

.float-help svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: block;
}

/* Nút gọn Botanical Forest + Mint đồng bộ bảng màu trên / */
.float-help.is-warm-home {
  background: var(--editorial-forest, #173628);
  color: var(--warm-cream, #F9F7EC);
  border: 1px solid rgba(110, 231, 183, 0.28);
  box-shadow: 0 12px 28px rgba(17, 38, 28, 0.28);
  font-weight: 600;
  transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.float-help.is-warm-home svg {
  color: var(--editorial-mint-glow, #6EE7B7);
}

.float-help.is-warm-home:hover {
  background: var(--editorial-emerald, #087A4D);
  border-color: var(--editorial-mint-glow, #6EE7B7);
  transform: translateY(-2px);
}

@media (prefers-reduced-motion: reduce) {
  .float-help.is-warm-home {
    transition: none;
  }
  .float-help.is-warm-home:hover {
    transform: none;
  }
}

@media (max-width: 980px) {
  .float-help {
    bottom: max(16px, env(safe-area-inset-bottom, 0px));
    right: 14px;
    padding: 8px 13px;
    font-size: var(--text-meta);
  }
}

@media (max-width: 640px) {
  .float-help {
    width: 46px;
    height: 46px;
    min-width: 46px;
    min-height: 46px;
    padding: 0;
    justify-content: center;
    border-radius: 50%;
    right: 14px;
    bottom: max(18px, env(safe-area-inset-bottom, 0px));
    box-shadow: 0 6px 16px rgba(0, 104, 255, .34);
  }
  .float-help.is-warm-home {
    box-shadow: 0 10px 22px rgba(24, 32, 27, 0.34);
  }
  .float-help svg {
    width: 22px;
    height: 22px;
  }
  .float-help-label {
    display: none;
  }
}
</style>

<template>
  <div id="mova-app" :class="{ 'home-warm-3d': isHomeRoute, 'zmp-env': inMiniApp, 'has-zmp-nav': hasZmpNav }">
    <!-- Thanh ưu đãi thẻ quà tặng (ẩn trên trang chủ / và Zalo Mini App, chỉ hiện ở phễu /plans) -->
    <PromoBar v-if="route.path.startsWith('/plans') && !inMiniApp" />

    <!-- Header dính đỉnh -->
    <AppHeader />

    <!-- Nội dung theo View -->
    <main id="top">
      <router-view />
    </main>

    <!-- Footer thông tin -->
    <AppFooter />

    <!-- Thanh điều hướng đáy cho Zalo Mini App -->
    <ZmpBottomNav />

    <!-- Ngăn kéo thông báo bên phải -->
    <NotificationDrawer />

    <!-- Nút nổi chat Zalo hỗ trợ (chỉ hiện trên Web, tự ẩn ở bước thanh toán & Zalo Mini App) -->
    <FloatingZaloBtn />

    <!-- Thông báo Toast toàn cục -->
    <ToastMessage />

    <!-- Các modal của phần tài khoản -->
    <LoginModal v-if="store.activeModal === 'login'" />
    <TopupModal v-if="store.activeModal === 'topup' && store.isLoggedIn" />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import PromoBar from './components/common/PromoBar.vue';
import AppHeader from './components/common/AppHeader.vue';
import AppFooter from './components/common/AppFooter.vue';
import ZmpBottomNav from './components/common/ZmpBottomNav.vue';
import NotificationDrawer from './components/common/NotificationDrawer.vue';
import FloatingZaloBtn from './components/common/FloatingZaloBtn.vue';
import ToastMessage from './components/common/ToastMessage.vue';

// Modals
import LoginModal from './components/modals/LoginModal.vue';
import TopupModal from './components/modals/TopupModal.vue';

import { useMovaStore } from './stores/useMovaStore';
import { isZaloMiniApp } from './services/zaloMiniApp';
import { resetHomeChapterTheme } from './composables/useHomeChapterTheme';

const store = useMovaStore();
const route = useRoute();
const inMiniApp = isZaloMiniApp();
const isHomeRoute = computed(() => route?.path === '/');

watch(
  isHomeRoute,
  (isHome) => {
    if (!isHome) resetHomeChapterTheme();
  },
  { immediate: true },
);

const hasZmpNav = computed(() => {
  if (!inMiniApp) return false;
  if (store.activeModal || store.notifDrawerOpen) return false;
  if (route?.path === '/plans' && (Number(route.query.step) || 1) >= 2) return false;
  return true;
});

const handleKeydown = (e) => {
  if (e.key === 'Escape') {
    if (store.activeModal) {
      store.closeModal();
    }
    if (store.notifDrawerOpen) {
      store.notifDrawerOpen = false;
    }
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  void store.refresh();
  store.startPolling();
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  store.stopPolling();
});
</script>

<style scoped>
#mova-app.home-warm-3d {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  min-height: 100vh;
}

#mova-app.home-warm-3d :deep(.zmp-bnav) {
  background: rgba(249, 247, 236, 0.96);
  border-top: 1px solid rgba(24, 32, 27, 0.14);
  backdrop-filter: blur(12px);
}

#mova-app.home-warm-3d :deep(.zmp-bnav a),
#mova-app.home-warm-3d :deep(.zmp-bnav button),
#mova-app.home-warm-3d :deep(.zmp-bnav .bnav-item) {
  color: #543F18;
  background: transparent;
}

#mova-app.home-warm-3d :deep(.zmp-bnav .router-link-active),
#mova-app.home-warm-3d :deep(.zmp-bnav .active) {
  color: #18201B;
  background: rgba(248, 145, 34, 0.22);
}
</style>

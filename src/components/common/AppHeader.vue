<template>
  <header
    class="hdr"
    :class="[
      { 'is-warm-home': isHomeRoute, 'zmp-hdr': inMiniApp },
      isHomeRoute ? `warm-theme-${chapterTheme}` : '',
    ]"
    :data-zmp="inMiniApp ? 'true' : undefined"
  >
    <div class="wrap hdr-wrap">
      <!-- Logo + Nhãn khu vực -->
      <router-link to="/" class="logo" :aria-label="t('nav.logoAria')">
        <BrandLogo :variant="logoVariantName" :width="inMiniApp ? 62 : 96" />
        <span v-if="!inMiniApp" class="city-tag">{{ t('brand.cityTag') }}</span>
      </router-link>

      <!-- Điều hướng biên tập tối giản (Desktop Web) -->
      <nav v-if="!inMiniApp" class="nav-views" :aria-label="t('nav.mainAria')">
        <router-link
          to="/"
          class="nav-link"
          :class="{ active: route.path === '/' }"
        >
          {{ t('nav.home') }}
        </router-link>
        <router-link
          to="/menus"
          class="nav-link"
          :class="{ active: route.path === '/menus' }"
        >
          {{ t('nav.menus') }}
        </router-link>
        <router-link
          to="/plans"
          class="nav-link"
          :class="{ active: route.path === '/plans' }"
        >
          {{ t('nav.plans') }}
        </router-link>
        <router-link
          to="/account"
          class="nav-link"
          :class="{ active: route.path === '/account' }"
        >
          <span>{{ t('nav.account') }}</span>
          <span v-if="store.alertCount" class="badge-dot" :title="t('nav.alertDotTitle')"></span>
        </router-link>
      </nav>

      <!-- Cụm phải: Ngôn ngữ + Thông báo + Tài khoản + CTA -->
      <div class="hdr-r">
        <LangSwitcher :compact="inMiniApp" :warm-home="isHomeRoute" />

        <button
          type="button"
          class="icon-btn"
          @click="store.notifDrawerOpen = true"
          :aria-label="t('nav.notifAria')"
        >
          <Bell :size="18" :stroke-width="1.9" aria-hidden="true" />
          <span v-if="store.unreadNotifsCount > 0" class="badge-num num">
            {{ store.unreadNotifsCount }}
          </span>
        </button>

        <button
          v-if="!isBottomNavActive"
          type="button"
          class="icon-btn acct-icon"
          :aria-label="t('nav.accountAria')"
          @click="openAccount"
        >
          <User :size="17" :stroke-width="1.9" aria-hidden="true" />
        </button>

        <button
          v-if="!store.hasMovaSession"
          type="button"
          class="login-hdr-btn"
          @click="store.openModal('login')"
        >
          {{ t('nav.login') }}
        </button>

        <button
          v-else
          type="button"
          class="user-btn"
          @click="store.openModal('login')"
          :aria-label="isHomeRoute ? t('nav.accountAria') : t('nav.accountCreditAria')"
        >
          <span class="avatar">{{ userAvatar }}</span>
          <span class="uname-line">{{ userLineText }}</span>
        </button>

        <router-link :to="isHomeRoute ? '/menus' : '/plans'" class="cartbtn">
          <span class="long">{{ isHomeRoute ? t('nav.exploreMenus') : t('nav.plans') }}</span>
          <span class="short">{{ inMiniApp ? t('nav.shortMenu') : isHomeRoute ? t('nav.shortMenu') : t('nav.shortStart') }}</span>
        </router-link>
      </div>
    </div>

    <!-- Thanh tiến độ cuộn siêu mảnh 2px dọc sát mép dưới Header (chỉ trên / Web) -->
    <span
      v-if="isHomeRoute && !inMiniApp"
      ref="scrollBarRef"
      class="home-scroll-progress"
      aria-hidden="true"
    ></span>
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { formatPhoneDisplay } from '../../shared/utils/phone';
import { useRoute, useRouter } from 'vue-router';
import { Bell, User } from 'lucide-vue-next';
import { useMovaStore } from '../../stores/useMovaStore';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useHomeChapterTheme } from '../../composables/useHomeChapterTheme';
import { useI18n } from '../../shared/i18n';
import BrandLogo from './BrandLogo.vue';
import LangSwitcher from './LangSwitcher.vue';

const { t } = useI18n();

const store = useMovaStore();
const route = useRoute();
const router = useRouter();
const inMiniApp = isZaloMiniApp();
const isHomeRoute = computed(() => route.path === '/');
const isBottomNavActive = computed(() => {
  if (!inMiniApp) return false;
  if (route.path === '/plans' && (Number(route.query.step) || 1) >= 2) return false;
  return true;
});
const { chapterTheme } = useHomeChapterTheme();
const scrollBarRef = ref(null);
let scrollTriggerCleanup = null;

async function syncFallbackScrollBar() {
  scrollTriggerCleanup?.();
  scrollTriggerCleanup = null;
  if (!isHomeRoute.value || inMiniApp || typeof window === 'undefined') return;
  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  const nativeSupported = typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'scroll()');
  if (reduced || nativeSupported) return;

  try {
    const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    if (!scrollBarRef.value || !isHomeRoute.value) return;
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      scrub: true,
      onUpdate: (self) => {
        if (scrollBarRef.value) {
          scrollBarRef.value.style.transform = `scaleX(${self.progress.toFixed(4)})`;
        }
      },
    });
    scrollTriggerCleanup = () => st.kill();
  } catch {
    // Tắt thanh tiến độ nếu trình duyệt cũ không hỗ trợ
  }
}

onMounted(() => {
  void syncFallbackScrollBar();
});

watch(isHomeRoute, () => {
  void syncFallbackScrollBar();
});

onBeforeUnmount(() => {
  scrollTriggerCleanup?.();
});

const logoVariantName = computed(() => 'onWhite');

const openAccount = () => {
  if (store.hasMovaSession) router.push('/account');
  else store.openModal('login');
};

const displayName = computed(() => store.userName || store.authUser?.email || formatPhoneDisplay(store.authUser?.phone) || 'Mova Fresh');
const userAvatar = computed(() => {
  const d = displayName.value.trim();
  const token = d.split(/\s+/).pop() || '';
  const clean = token.replace(/^\+/, '');
  return (clean.charAt(0) || d.charAt(0) || 'M').toUpperCase();
});

const userLineText = computed(() => {
  if (!store.isLoggedIn) return displayName.value;
  const given = store.userName.trim().split(/\s+/).pop();
  if (isHomeRoute.value) return given || t('nav.account');
  return `${given} • ${Math.round(store.balance.total_vnd / 1000)}k`;
});
</script>

<style scoped>
.hdr {
  position: sticky;
  top: 0;
  z-index: 30;
  background: rgba(246, 241, 231, 0.96);
  backdrop-filter: saturate(1.15) blur(8px);
  -webkit-backdrop-filter: saturate(1.15) blur(8px);
  border-bottom: 1px solid var(--line);
}

.hdr-wrap {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 68px;
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  text-decoration: none;
  flex-shrink: 0;
}

.logo .brand-logo {
  width: 96px;
  height: auto;
  display: block;
}

.city-tag {
  font-size: var(--text-micro);
  font-weight: 700;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
  line-height: 1.4;
}

/* Editorial navigation links with single-underline indicator */
.nav-views {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.nav-link {
  position: relative;
  min-height: 44px;
  padding: 0 12px;
  font-size: var(--text-meta);
  font-weight: 500;
  color: var(--muted);
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  transition: color 0.16s ease;
}

.nav-link:hover {
  color: var(--ink-dark);
}

.nav-link.active {
  color: var(--ink-dark);
  font-weight: 600;
}

.nav-link.active::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 8px;
  border-bottom: 2px solid var(--red-orange-d);
}

.badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--red-orange-d);
  flex-shrink: 0;
}

.hdr-r {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.icon-btn {
  position: relative;
  width: 44px;
  height: 44px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface-tint);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-dark);
  flex-shrink: 0;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.icon-btn :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.icon-btn:hover {
  background: var(--sand);
  border-color: var(--line-strong);
}

.badge-num {
  position: absolute;
  top: -2px;
  right: -2px;
  background: var(--red-orange-d);
  color: var(--text-on-accent);
  font-size: var(--text-micro);
  font-weight: 700;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  border: 2px solid var(--cream-warm);
  line-height: 1;
}

.login-hdr-btn {
  min-height: 44px;
  padding: 0 16px;
  font-size: var(--text-meta);
  font-weight: 600;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: transparent;
  color: var(--ink-dark);
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.login-hdr-btn:hover {
  background: var(--surface-tint);
  border-color: var(--ink-dark);
}

.user-btn {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--line);
  background: var(--surface-tint);
  color: var(--ink-dark);
  border-radius: 999px;
  padding: 4px 14px 4px 6px;
  font-size: var(--text-meta);
  font-weight: 600;
  white-space: nowrap;
}

.user-btn:hover {
  background: var(--sand);
}

.user-btn .avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--green-soft);
  color: var(--green-d);
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: var(--text-micro);
  flex-shrink: 0;
}

.uname-line {
  white-space: nowrap;
  font-size: var(--text-meta);
}

.cartbtn {
  text-decoration: none;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  background: var(--red-orange-d);
  color: var(--text-on-accent);
  border-radius: 999px;
  padding: 0 18px;
  font-weight: 600;
  font-size: var(--text-meta);
  white-space: nowrap;
  transition: background-color 0.16s ease;
}

.cartbtn:hover {
  background: var(--red-orange-dd);
}

.cartbtn .short {
  display: none;
}

.acct-icon {
  display: none;
}

@media (max-width: 1120px) {
  .hdr-wrap {
    gap: 10px;
  }
  .nav-link {
    padding: 0 8px;
  }
  .nav-link.active::after {
    left: 8px;
    right: 8px;
  }
  .cartbtn {
    padding: 0 14px;
  }
  .cartbtn .long {
    display: none;
  }
  .cartbtn .short {
    display: inline;
  }
}

/* Mobile Web (<= 768px) */
@media (max-width: 768px) {
  .hdr-wrap {
    min-height: 58px;
    padding-inline: 16px;
    gap: 12px;
  }
  .nav-views,
  .login-hdr-btn,
  .user-btn,
  .city-tag {
    display: none;
  }
  .hdr-r {
    gap: 8px;
  }
  .icon-btn {
    width: 32px;
    height: 32px;
  }
  .acct-icon {
    display: inline-flex;
  }
  .cartbtn {
    min-height: 36px;
    padding: 0 13px;
    font-size: 13px;
  }
  .logo .brand-logo {
    width: 76px;
  }
}

/* Zalo Mini App: 1 hàng gọn duy nhất + vùng an toàn cho capsule (... | X) & notch */
.hdr.zmp-hdr {
  padding-top: var(--zaui-safe-area-inset-top, var(--zaui-safe-area-top, env(safe-area-inset-top, 10px)));
}

.hdr.zmp-hdr .hdr-wrap {
  min-height: 54px;
  height: 54px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-left: 14px;
  padding-right: 112px;
  gap: 10px;
}

.hdr.zmp-hdr .logo .brand-logo {
  width: 58px;
}

.hdr.zmp-hdr .hdr-r {
  gap: 8px;
}

.hdr.zmp-hdr .icon-btn {
  width: 32px;
  height: 32px;
}

.hdr.zmp-hdr .acct-icon {
  display: inline-flex;
}

.hdr.zmp-hdr .login-hdr-btn,
.hdr.zmp-hdr .user-btn {
  display: none;
}

.hdr.zmp-hdr .cartbtn {
  min-height: 34px;
  padding: 0 12px;
  font-size: 12px;
  letter-spacing: -0.01em;
}

.hdr.zmp-hdr .cartbtn .long {
  display: none;
}

.hdr.zmp-hdr .cartbtn .short {
  display: inline;
}

/* Unified Warm Cream Header (nhất quán 1 tông nền cố định khi cuộn trên /) */
.hdr.is-warm-home {
  position: sticky;
  background: rgba(249, 247, 236, 0.94);
  backdrop-filter: saturate(1.15) blur(12px);
  -webkit-backdrop-filter: saturate(1.15) blur(12px);
  border-bottom: 1px solid rgba(24, 32, 27, 0.14);
  box-shadow: 0 2px 12px rgba(84, 63, 24, 0.05);
}

.hdr.is-warm-home .city-tag {
  background: var(--editorial-forest, #173628);
  color: var(--warm-cream, #F9F7EC);
}

.hdr.is-warm-home .nav-link {
  color: var(--warm-ink, #18201B);
  opacity: 0.84;
}

.hdr.is-warm-home .nav-link:hover,
.hdr.is-warm-home .nav-link.active {
  opacity: 1;
  color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home .nav-link.active::after {
  border-bottom-color: var(--editorial-emerald, #087A4D);
}

.hdr.is-warm-home .icon-btn,
.hdr.is-warm-home .user-btn {
  background: var(--cream-card, #FFFDF8);
  border-color: rgba(24, 32, 27, 0.16);
  color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home .icon-btn:hover,
.hdr.is-warm-home .user-btn:hover {
  background: var(--editorial-mint-soft, #E6F4EC);
  border-color: var(--editorial-forest, #173628);
}

.hdr.is-warm-home .login-hdr-btn {
  color: var(--warm-ink, #18201B);
  border-color: rgba(24, 32, 27, 0.24);
  background: var(--cream-card, #FFFDF8);
}

.hdr.is-warm-home .login-hdr-btn:hover {
  background: var(--editorial-mint-soft, #E6F4EC);
  border-color: var(--editorial-forest, #173628);
}

.hdr.is-warm-home .badge-dot {
  background: var(--editorial-emerald, #087A4D);
}

.hdr.is-warm-home .badge-num {
  background: var(--editorial-emerald, #087A4D);
  color: var(--warm-cream, #F9F7EC);
  border-color: var(--warm-cream, #F9F7EC);
}

.hdr.is-warm-home .cartbtn {
  background: var(--editorial-emerald, #087A4D);
  color: var(--warm-cream, #F9F7EC);
  font-weight: 700;
  transition: background-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.hdr.is-warm-home .cartbtn:hover {
  background: var(--editorial-forest, #173628);
  color: var(--warm-cream, #F9F7EC);
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(23, 54, 40, 0.2);
}

.home-scroll-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: linear-gradient(
    90deg,
    var(--editorial-forest, #173628) 0%,
    var(--editorial-emerald-bright, #0B9C63) 55%,
    var(--editorial-mint, #34D399) 100%
  );
  transform-origin: 0 50%;
  transform: scaleX(0);
  pointer-events: none;
  z-index: 2;
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) {
    @keyframes homeScrollProgressGrow {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }
    .home-scroll-progress {
      animation: homeScrollProgressGrow auto linear;
      animation-timeline: scroll(root block);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-scroll-progress {
    display: none;
  }
  .hdr.is-warm-home .cartbtn {
    transition: none;
  }
  .hdr.is-warm-home .cartbtn:hover {
    transform: none;
  }
}
</style>

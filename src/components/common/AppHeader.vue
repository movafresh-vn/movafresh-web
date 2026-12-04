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
          type="button"
          class="icon-btn acct-icon"
          :aria-label="t('nav.accountAria')"
          @click="openAccount"
        >
          <User :size="18" :stroke-width="1.9" aria-hidden="true" />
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

const logoVariantName = computed(() => {
  if (!isHomeRoute.value) return 'onWhite';
  if (chapterTheme.value === 'brown') return 'onBrown';
  if (chapterTheme.value === 'ink') return 'onBlack';
  return 'onWhite';
});

const openAccount = () => {
  if (store.hasMovaSession) router.push('/account');
  else store.openModal('login');
};

const displayName = computed(() => store.userName || store.authUser?.email || store.authUser?.phone || 'Mova Fresh');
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
    min-height: 60px;
    padding-inline: 16px;
    gap: 10px;
  }
  .nav-views,
  .login-hdr-btn,
  .user-btn,
  .city-tag {
    display: none;
  }
  .acct-icon {
    display: inline-flex;
  }
  .cartbtn {
    padding: 0 16px;
    font-size: var(--text-meta);
  }
  .logo .brand-logo {
    width: 82px;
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
  padding-left: 12px;
  padding-right: 112px;
  gap: 6px;
}

.hdr.zmp-hdr .logo .brand-logo {
  width: 54px;
}

.hdr.zmp-hdr .hdr-r {
  gap: 3px;
}

.hdr.zmp-hdr .icon-btn {
  width: 34px;
  height: 44px;
}

.hdr.zmp-hdr .acct-icon {
  display: inline-flex;
}

.hdr.zmp-hdr .login-hdr-btn,
.hdr.zmp-hdr .user-btn {
  display: none;
}

.hdr.zmp-hdr .cartbtn {
  min-height: 44px;
  padding: 0 9px;
  font-size: 12px;
  letter-spacing: -0.01em;
}

.hdr.zmp-hdr .cartbtn .long {
  display: none;
}

.hdr.zmp-hdr .cartbtn .short {
  display: inline;
}

/* Warm Adaptive Glass Header (chỉ kích hoạt trên /) */
.hdr.is-warm-home {
  position: sticky;
  background: rgba(249, 247, 236, 0.86);
  backdrop-filter: saturate(1.15) blur(14px);
  -webkit-backdrop-filter: saturate(1.15) blur(14px);
  border-bottom: 1px solid rgba(24, 32, 27, 0.1);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.hdr.is-warm-home.warm-theme-cream {
  background: rgba(249, 247, 236, 0.96);
  border-bottom-color: rgba(24, 32, 27, 0.08);
}

.hdr.is-warm-home.warm-theme-carrot {
  background: rgba(242, 90, 41, 0.88);
  border-bottom-color: rgba(24, 32, 27, 0.16);
}

.hdr.is-warm-home.warm-theme-green {
  background: rgba(11, 156, 99, 0.88);
  border-bottom-color: rgba(24, 32, 27, 0.16);
}

.hdr.is-warm-home.warm-theme-orange {
  background: rgba(248, 145, 34, 0.88);
  border-bottom-color: rgba(24, 32, 27, 0.16);
}

.hdr.is-warm-home.warm-theme-brown {
  background: rgba(84, 63, 24, 0.88);
  border-bottom-color: rgba(249, 247, 236, 0.2);
}

.hdr.is-warm-home.warm-theme-ink {
  background: rgba(24, 32, 27, 0.86);
  border-bottom-color: rgba(249, 247, 236, 0.18);
}

.hdr.is-warm-home.warm-theme-carrot .logo,
.hdr.is-warm-home.warm-theme-green .logo,
.hdr.is-warm-home.warm-theme-orange .logo {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(249, 247, 236, 0.94);
}

.hdr.is-warm-home .city-tag {
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
}

.hdr.is-warm-home .nav-link {
  color: var(--warm-ink, #18201B);
  opacity: 0.82;
}

.hdr.is-warm-home .nav-link:hover,
.hdr.is-warm-home .nav-link.active {
  opacity: 1;
  color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home .nav-link.active::after {
  border-bottom-color: var(--warm-carrot, #F25A29);
}

.hdr.is-warm-home.warm-theme-carrot .nav-link.active::after,
.hdr.is-warm-home.warm-theme-green .nav-link.active::after,
.hdr.is-warm-home.warm-theme-orange .nav-link.active::after {
  border-bottom-color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home .icon-btn,
.hdr.is-warm-home .user-btn {
  background: rgba(249, 247, 236, 0.78);
  border-color: rgba(24, 32, 27, 0.2);
  color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home .icon-btn:hover,
.hdr.is-warm-home .user-btn:hover {
  background: var(--warm-cream, #F9F7EC);
  border-color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home .login-hdr-btn {
  color: var(--warm-ink, #18201B);
  border-color: rgba(24, 32, 27, 0.28);
  background: rgba(249, 247, 236, 0.88);
}

.hdr.is-warm-home .login-hdr-btn:hover {
  background: var(--warm-cream, #F9F7EC);
  border-color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home .badge-num {
  background: var(--warm-carrot, #F25A29);
  color: var(--warm-cream, #F9F7EC);
  border-color: var(--warm-cream, #F9F7EC);
}

.hdr.is-warm-home .cartbtn {
  background: var(--warm-carrot, #F25A29);
  color: var(--warm-cream, #F9F7EC);
  font-weight: 700;
}

.hdr.is-warm-home .cartbtn:hover {
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
}

/* Nền tối ấm (Earth Brown / Ink): chữ Cream sắc nét */
.hdr.is-warm-home.warm-theme-brown .nav-link,
.hdr.is-warm-home.warm-theme-ink .nav-link {
  color: var(--warm-cream, #F9F7EC);
}

.hdr.is-warm-home.warm-theme-brown .nav-link.active::after,
.hdr.is-warm-home.warm-theme-ink .nav-link.active::after {
  border-bottom-color: var(--warm-orange, #F89122);
}

.hdr.is-warm-home.warm-theme-brown .login-hdr-btn,
.hdr.is-warm-home.warm-theme-ink .login-hdr-btn {
  background: rgba(24, 32, 27, 0.42);
  color: var(--warm-cream, #F9F7EC);
  border-color: rgba(249, 247, 236, 0.36);
}

.hdr.is-warm-home.warm-theme-brown .login-hdr-btn:hover,
.hdr.is-warm-home.warm-theme-ink .login-hdr-btn:hover {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home.warm-theme-carrot .cartbtn,
.hdr.is-warm-home.warm-theme-green .cartbtn,
.hdr.is-warm-home.warm-theme-orange .cartbtn {
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
}

.hdr.is-warm-home.warm-theme-carrot .cartbtn:hover,
.hdr.is-warm-home.warm-theme-green .cartbtn:hover,
.hdr.is-warm-home.warm-theme-orange .cartbtn:hover {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home.warm-theme-brown .cartbtn,
.hdr.is-warm-home.warm-theme-ink .cartbtn {
  background: var(--warm-orange, #F89122);
  color: var(--warm-ink, #18201B);
}

.hdr.is-warm-home.warm-theme-brown .cartbtn:hover,
.hdr.is-warm-home.warm-theme-ink .cartbtn:hover {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
}

.home-scroll-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: linear-gradient(90deg, var(--warm-orange, #F89122) 0%, var(--warm-carrot, #F25A29) 100%);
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
}
</style>

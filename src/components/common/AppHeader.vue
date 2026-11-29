<template>
  <header
    class="hdr"
    :class="{ 'is-cinema': isHomeRoute, 'zmp-hdr': inMiniApp }"
    :data-zmp="inMiniApp ? 'true' : undefined"
  >
    <div class="wrap hdr-wrap">
      <!-- Logo + Nhãn TP.HCM -->
      <router-link to="/" class="logo" aria-label="MOVA FRESH, về đầu trang">
        <BrandLogo :variant="isHomeRoute ? 'onBlack' : 'onWhite'" :width="inMiniApp ? 68 : 96" />
        <span v-if="!inMiniApp" class="city-tag">TP.HCM</span>
      </router-link>

      <!-- Điều hướng biên tập tối giản (Desktop Web) -->
      <nav v-if="!inMiniApp" class="nav-views" aria-label="Điều hướng chính">
        <router-link
          to="/"
          class="nav-link"
          :class="{ active: route.path === '/' }"
        >
          Trang chủ
        </router-link>
        <router-link
          to="/menus"
          class="nav-link"
          :class="{ active: route.path === '/menus' }"
        >
          Thực đơn tuần
        </router-link>
        <router-link
          to="/plans"
          class="nav-link"
          :class="{ active: route.path === '/plans' }"
        >
          Thiết kế thực đơn
        </router-link>
        <router-link
          to="/account"
          class="nav-link"
          :class="{ active: route.path === '/account' }"
        >
          <span>Tài khoản</span>
          <span v-if="store.alertCount" class="badge-dot" title="Cần bạn xem"></span>
        </router-link>
      </nav>

      <!-- Cụm phải: Thông báo + Tài khoản + CTA -->
      <div class="hdr-r">
        <button
          type="button"
          class="icon-btn"
          @click="store.notifDrawerOpen = true"
          aria-label="Thông báo thời gian thực"
        >
          <Bell :size="18" :stroke-width="1.9" aria-hidden="true" />
          <span v-if="store.unreadNotifsCount > 0" class="badge-num num">
            {{ store.unreadNotifsCount }}
          </span>
        </button>

        <button
          type="button"
          class="icon-btn acct-icon"
          aria-label="Tài khoản của tôi"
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
          Đăng nhập
        </button>

        <button
          v-else
          type="button"
          class="user-btn"
          @click="store.openModal('login')"
          :aria-label="isHomeRoute ? 'Tài khoản của tôi' : 'Thông tin tài khoản và Fresh Credit'"
        >
          <span class="avatar">{{ userAvatar }}</span>
          <span class="uname-line">{{ userLineText }}</span>
        </button>

        <router-link :to="isHomeRoute ? '/menus' : '/plans'" class="cartbtn">
          <span class="long">{{ isHomeRoute ? 'Khám phá thực đơn' : 'Thiết kế thực đơn' }}</span>
          <span class="short">{{ inMiniApp ? 'Đặt gói' : isHomeRoute ? 'Thực đơn' : 'Bắt đầu' }}</span>
        </router-link>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Bell, User } from 'lucide-vue-next';
import { useMovaStore } from '../../stores/useMovaStore';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import BrandLogo from './BrandLogo.vue';

const store = useMovaStore();
const route = useRoute();
const router = useRouter();
const inMiniApp = isZaloMiniApp();
const isHomeRoute = computed(() => route.path === '/');

const openAccount = () => {
  if (store.hasMovaSession) router.push('/account');
  else store.openModal('login');
};

const displayName = computed(() => store.userName || store.authUser?.email || store.authUser?.phone || 'MOVA');
const userAvatar = computed(() => {
  const d = displayName.value.trim();
  const token = d.split(/\s+/).pop() || '';
  const clean = token.replace(/^\+/, '');
  return (clean.charAt(0) || d.charAt(0) || 'M').toUpperCase();
});

const userLineText = computed(() => {
  if (!store.isLoggedIn) return displayName.value;
  const given = store.userName.trim().split(/\s+/).pop();
  if (isHomeRoute.value) return given || 'Tài khoản';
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

@media (max-width: 1020px) {
  .nav-link {
    padding: 0 8px;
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
  width: 66px;
}

.hdr.zmp-hdr .hdr-r {
  gap: 6px;
}

.hdr.zmp-hdr .icon-btn {
  width: 44px;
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
  padding: 0 12px;
  font-size: var(--text-meta);
}

.hdr.zmp-hdr .cartbtn .long {
  display: none;
}

.hdr.zmp-hdr .cartbtn .short {
  display: inline;
}

/* Dark Luxury Glass Header (chỉ bật khi ở route /) */
.hdr.is-cinema {
  position: sticky;
  background: rgba(10, 14, 12, 0.72);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(243, 237, 226, 0.12);
}

.hdr.is-cinema .city-tag {
  background: rgba(216, 183, 126, 0.12);
  color: var(--cinema-gold);
  border: 1px solid rgba(216, 183, 126, 0.32);
}

.hdr.is-cinema .nav-link {
  color: var(--cinema-muted);
}

.hdr.is-cinema .nav-link:hover,
.hdr.is-cinema .nav-link.active {
  color: var(--cinema-ink);
}

.hdr.is-cinema .nav-link.active::after {
  border-bottom-color: var(--cinema-gold);
}

.hdr.is-cinema .icon-btn {
  background: var(--cinema-surface);
  border-color: rgba(243, 237, 226, 0.16);
  color: var(--cinema-ink);
}

.hdr.is-cinema .icon-btn:hover {
  background: var(--cinema-surface-2);
  border-color: rgba(216, 183, 126, 0.45);
}

.hdr.is-cinema .badge-num {
  background: var(--cinema-ember);
  border-color: var(--cinema-bg);
}

.hdr.is-cinema .login-hdr-btn {
  color: var(--cinema-ink);
  border-color: rgba(243, 237, 226, 0.22);
}

.hdr.is-cinema .login-hdr-btn:hover {
  background: var(--cinema-surface-2);
  border-color: var(--cinema-gold);
}

.hdr.is-cinema .user-btn {
  background: var(--cinema-surface);
  border-color: rgba(243, 237, 226, 0.18);
  color: var(--cinema-ink);
}

.hdr.is-cinema .user-btn .avatar {
  background: rgba(216, 183, 126, 0.18);
  color: var(--cinema-gold);
}

.hdr.is-cinema .cartbtn {
  background: var(--cinema-ember);
  color: #FFFFFF;
}

.hdr.is-cinema .cartbtn:hover {
  background: var(--cinema-ember-hover);
}
</style>

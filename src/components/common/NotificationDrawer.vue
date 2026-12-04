<template>
  <div>
    <aside class="drawer" :class="{ open: store.notifDrawerOpen }" :aria-label="t('notif.aria')" :aria-hidden="!store.notifDrawerOpen">
      <div class="drawer-hdr">
        <h3>{{ t('notif.title') }}</h3>
        <button class="sheet-x" type="button" @click="store.notifDrawerOpen = false" :aria-label="t('notif.closeAria')"><X :size="20" aria-hidden="true" /></button>
      </div>
      <div class="drawer-body">
        <div v-if="!store.hasMovaSession" class="empty">
          <p>{{ t('notif.loginPrompt') }}</p>
          <button class="pl-btn primary sm" type="button" @click="login">{{ t('nav.login') }}</button>
        </div>
        <p v-else-if="!items.length" class="empty">{{ t('notif.empty') }}</p>
        <article v-for="n in items" :key="n.id" class="notif-item" :class="[n.tone, { unread: !n.read }]">
          <span class="kind">{{ n.label }}</span>
          <b>{{ n.title }}</b>
          <p>{{ n.body }}</p>
          <img v-if="n.photo" class="photo" :src="n.photo" :alt="t('notif.photoAlt')" loading="lazy" />
          <button v-if="n.action" class="pl-btn sm act" type="button" @click="run(n.action)">{{ n.action.label }}</button>
          <small>{{ n.time }}</small>
        </article>
      </div>
      <div v-if="store.isLoggedIn" class="drawer-ftr">
        <button class="pl-btn sm" type="button" @click="store.markAllNotifsRead">{{ t('notif.markAllRead') }}</button>
      </div>
    </aside>
    <div class="scrim" :class="{ open: store.notifDrawerOpen }" @click="store.notifDrawerOpen = false"></div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { X } from 'lucide-vue-next';
import { useMovaStore } from '../../stores/useMovaStore';
import { fmtDeadline } from '../../shared/utils/time';
import { useI18n } from '../../shared/i18n';

const store = useMovaStore();
const router = useRouter();
const { t } = useI18n();

// Loại thông báo → nhãn và màu. Trạng thái giao đến từ app vận hành (api.ops.setOrderStatus).
function describe(n) {
  const st = n.meta && n.meta.status;
  switch (n.type) {
    case 'charge_upcoming': return { label: t('notif.types.chargeUpcoming'), tone: 'money', action: { label: t('notif.types.viewThisWeek'), go: '/account' } };
    case 'low_credit': return { label: t('notif.types.lowCredit'), tone: 'warn', action: { label: t('notif.types.buyPack'), topup: true } };
    case 'payment_failed': return { label: t('notif.types.paymentFailed'), tone: 'warn', action: { label: t('notif.types.buyPack'), topup: true } };
    case 'delivery_reminder': return { label: t('notif.types.deliveryReminder'), tone: 'info' };
    case 'delivery_status':
      if (st === 'shipped') return { label: t('notif.types.shipped'), tone: 'info' };
      if (st === 'delivered') return { label: t('notif.types.delivered'), tone: 'good', action: { label: t('notif.types.rateDishes'), go: '/account#danh-gia' } };
      if (st === 'redelivery') return { label: t('notif.types.redelivery'), tone: 'warn' };
      if (st === 'failed') return { label: t('notif.types.failed'), tone: 'warn' };
      if (st === 'held') return { label: t('notif.types.held'), tone: 'warn' };
      if (st === 'compensated') return { label: t('notif.types.compensated'), tone: 'good', action: { label: t('notif.types.viewCredit'), go: '/account' } };
      return { label: t('notif.types.delivery'), tone: 'info' };
    case 'substitution': return { label: t('notif.types.substitution'), tone: 'warn', action: { label: t('notif.types.viewWeeks'), go: '/account' } };
    case 'week_postponed':
    case 'week_skipped': return { label: t('notif.types.postponed'), tone: 'info', action: { label: t('notif.types.viewSchedule'), go: '/account' } };
    case 'plan_cancelled': return { label: t('notif.types.cancelled'), tone: 'info' };
    case 'plan_renewed': return { label: t('notif.types.renewed'), tone: 'good' };
    case 'reward': return { label: t('notif.types.reward'), tone: 'good' };
    case 'recall': return { label: n.meta && n.meta.kind === 'compensation' ? t('notif.types.compensated') : t('notif.types.recall'), tone: 'warn', action: { label: t('notif.types.viewCredit'), go: '/account' } };
    default: return { label: t('notif.types.default'), tone: 'info' };
  }
}

const items = computed(() =>
  store.notifications.map((n) => ({
    ...n,
    ...describe(n),
    photo: n.meta && n.meta.photoUrl ? n.meta.photoUrl : null,
    time: fmtDeadline(new Date(n.created_at))
  }))
);

function login() {
  store.notifDrawerOpen = false;
  store.openModal('login');
}

function run(action) {
  store.notifDrawerOpen = false;
  if (action.topup) store.openModal('topup');
  else if (action.go) router.push(action.go);
}
</script>

<style scoped>
.drawer {
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  width: min(420px, 94vw);
  background: var(--card);
  z-index: 65;
  box-shadow: -10px 0 30px rgba(20, 15, 10, .15);
  display: flex;
  flex-direction: column;
  transform: translateX(100%);
  transition: transform .28s ease;
  visibility: hidden;
}

.drawer.open {
  transform: none;
  visibility: visible;
}

.drawer-hdr {
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.zmp-env .drawer-hdr {
  padding-top: calc(var(--zmp-safe-top, 12px) + 48px);
}

.drawer-hdr h3 { font-size: var(--text-md); font-weight: 800; }
.sheet-x { display: inline-flex !important; width: 44px; height: 44px; font-size: var(--text-lg); flex-shrink: 0; }
.sheet-x :deep(svg) { flex-shrink: 0; display: block; }

.drawer-body {
  padding: 14px;
  overflow-y: auto;
  flex: 1;
  display: grid;
  gap: 10px;
  align-content: start;
}

.empty { color: var(--ink-muted); font-size: var(--text-base); display: grid; gap: 12px; padding: 8px 4px; }

.notif-item {
  border: 1px solid var(--border);
  border-left: 5px solid var(--line-strong);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  background: var(--bg);
  font-size: var(--text-sm);
  display: grid;
  gap: 4px;
}

.notif-item.unread { background: var(--white); box-shadow: 0 1px 6px rgba(84, 63, 24, .08); }
.notif-item.money { border-left-color: var(--blue); }
.notif-item.warn { border-left-color: var(--orange); }
.notif-item.good { border-left-color: var(--green); }
.notif-item.info { border-left-color: var(--muted); }

.kind { font-size: 13px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .03em; }
.notif-item b { font-size: 16px; line-height: 1.3; }
.notif-item p { color: var(--ink); }
.notif-item small { color: var(--muted); font-size: 14px; }
.photo { width: 100%; max-height: 180px; object-fit: cover; border-radius: 10px; margin-top: 4px; background: var(--line-2); }
.act { justify-self: start; margin-top: 4px; }

.drawer-ftr { padding: 12px 16px; border-top: 1px solid var(--line); text-align: center; }
.zmp-env .drawer-ftr { padding-bottom: max(12px, var(--zmp-safe-bottom, 0px)); }

.scrim { display: none; }
.scrim.open { display: block; position: fixed; inset: 0; background: rgba(84, 63, 24, .4); z-index: 64; }
</style>

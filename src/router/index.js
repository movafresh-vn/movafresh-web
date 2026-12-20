import { createRouter, createWebHistory, createWebHashHistory, createMemoryHistory } from 'vue-router';
import { isZaloMiniApp } from '../services/zaloMiniApp';
import { setRouteTitleKey } from '../shared/i18n';
import HomeView from '../views/HomeView.vue';

const DashboardView = () => import('../views/DashboardView.vue');
const PlansView = () => import('../views/PlansView.vue');
const QrTraceView = () => import('../views/QrTraceView.vue');
const MenusView = () => import('../views/MenusView.vue');
const TermsView = () => import('../views/TermsView.vue');
const RefundPolicyView = () => import('../views/RefundPolicyView.vue');
const PrivacyView = () => import('../views/PrivacyView.vue');
const FaqView = () => import('../views/FaqView.vue');
const ZaloCallbackView = () => import('../views/ZaloCallbackView.vue');
const OrderTrackingView = () => import('../views/OrderTrackingView.vue');

export const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/menus',
    name: 'menus',
    component: MenusView
  },
  {
    path: '/plans',
    name: 'plans',
    component: PlansView
  },
  {
    path: '/terms',
    name: 'terms',
    component: TermsView
  },
  {
    path: '/refund-policy',
    name: 'refund-policy',
    component: RefundPolicyView
  },
  {
    path: '/privacy',
    name: 'privacy',
    component: PrivacyView
  },
  {
    path: '/faq',
    name: 'faq',
    component: FaqView
  },
  {
    path: '/account',
    name: 'account',
    component: DashboardView
  },
  {
    path: '/dashboard',
    redirect: '/account'
  },
  {
    path: '/auth/zalo/callback',
    name: 'zalo-callback',
    component: ZaloCallbackView
  },
  {
    // Theo dõi đơn hàng của tuần: /don-hang/:week_id/theo-doi (week_id = số tuần theo API, đánh từ 1).
    path: '/don-hang/:week_id/theo-doi',
    name: 'order-tracking',
    component: OrderTrackingView
  },
  {
    // Trang mở khi quét QR trên hộp. Không cần đăng nhập.
    path: '/q/:code',
    name: 'trace',
    component: QrTraceView
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

// Trang tài liệu design system: chỉ đăng ký ở bản dev (VITE_DEV_TOOLS=true), không bao giờ ở production.
if (import.meta.env?.VITE_DEV_TOOLS === 'true') {
  routes.splice(routes.length - 1, 0, {
    path: '/design-system',
    name: 'design-system',
    component: () => import('../views/DesignSystemView.vue')
  });
}

const router = createRouter({
  history: typeof window === 'undefined'
    ? createMemoryHistory(import.meta.env?.BASE_URL || '/')
    : isZaloMiniApp()
      ? createWebHashHistory()
      : createWebHistory(import.meta.env?.BASE_URL || '/'),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    if (to.hash) {
      return {
        el: to.hash,
        behavior: 'smooth'
      };
    }
    return { top: 0, behavior: 'smooth' };
  }
});

const ROUTE_TITLE_MAP = {
  home: 'home',
  menus: 'menus',
  plans: 'plans',
  terms: 'terms',
  'refund-policy': 'refund',
  privacy: 'privacy',
  faq: 'faq',
  account: 'account',
  'zalo-callback': 'zaloCallback',
  'order-tracking': 'account',
  trace: 'trace'
};

router.afterEach((to) => {
  const key = ROUTE_TITLE_MAP[String(to?.name || '')] || 'home';
  setRouteTitleKey(key);
});

export default router;

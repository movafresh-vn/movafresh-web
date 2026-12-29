import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useMovaStore } from './stores/useMovaStore';
import { supabase } from './services/supabase';
import { api } from './shared/api';
import { t } from './shared/i18n';
import './assets/styles/tokens.css';
import { BUILD_ID } from './shared/buildInfo';
import './assets/styles/main.css';
import './assets/styles/plans.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);

if (supabase) {
  const store = useMovaStore(pinia);
  supabase.auth.onAuthStateChange((_event, session) => {
    store.setAuthUser(session?.user ?? null);
    if (session?.user) void store.refresh();
  });
  void supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      store.toast(t('common.sessionLoadError'));
      return;
    }
    store.setAuthUser(data.session?.user ?? null);
  }).catch(() => store.toast(t('common.sessionLoadError')));
}

// Danh mục món và giá từ máy chủ (trang vẫn chạy với danh mục có sẵn nếu chưa tải được)
void api.customer.loadDishes().catch(() => null);

app.mount('#app');

if (typeof document !== 'undefined') document.documentElement.dataset.buildId = BUILD_ID;

<template>
  <div class="zalo-cb-view">
    <div class="wrap">
      <section class="pl-card box">
        <h1 class="pl-h2">{{ t('legal.zaloCallback.title') }}</h1>
        <p v-if="!error" class="pl-lead">{{ statusText }}</p>
        <template v-else>
          <p class="pl-error" role="alert">{{ error }}</p>
          <div class="actions">
            <router-link to="/account" class="pl-btn primary">{{ t('legal.zaloCallback.backAccountBtn') }}</router-link>
            <router-link to="/" class="pl-btn">{{ t('legal.zaloCallback.backHomeBtn') }}</router-link>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../shared/api';
import { getAccessToken, verifyMagicLinkToken } from '../services/supabase';
import { consumeZaloPkce } from '../services/zaloAuth';
import { localizeAuthError } from '../shared/domain/authError';
import { useI18n } from '../shared/i18n';
import { useMovaStore } from '../stores/useMovaStore';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const store = useMovaStore();

const statusText = ref(t('legal.zaloCallback.completing'));
const error = ref('');

onMounted(async () => {
  const errParam = route.query.error || route.query.error_description;
  if (errParam) {
    error.value = t('legal.zaloCallback.cancelledErr');
    return;
  }

  const code = typeof route.query.code === 'string' ? route.query.code : '';
  const state = typeof route.query.state === 'string' ? route.query.state : '';
  if (!code) {
    const token = await getAccessToken().catch(() => null);
    if (store.isAuthenticated || store.hasMovaSession || store.isLoggedIn || token) {
      await router.replace('/dashboard');
      return;
    }
    error.value = t('legal.zaloCallback.missingCodeErr');
    return;
  }

  const pkce = consumeZaloPkce(state);
  if (!pkce || !pkce.code_verifier) {
    error.value = t('legal.zaloCallback.expiredSessionErr');
    return;
  }

  try {
    const res = await api.customer.zaloCallback({
      code,
      code_verifier: pkce.code_verifier,
      ...(pkce.redirect_uri ? { redirect_uri: pkce.redirect_uri } : {})
    });
    if (res.status === 'error') {
      error.value = res.error.message || t('legal.zaloCallback.loginFailErr');
      return;
    }
    const tokenHash = res.data?.token_hash;
    if (!tokenHash) {
      error.value = t('legal.zaloCallback.invalidTokenErr');
      return;
    }
    const user = await verifyMagicLinkToken(tokenHash);
    store.setAuthUser(user);
    await store.refresh();
    store.toast(store.userName ? t('legal.zaloCallback.enteredToast', { name: store.userName }) : t('legal.zaloCallback.successToast'));
    const target = typeof pkce.return_to === 'string' && pkce.return_to.startsWith('/') && !pkce.return_to.startsWith('/auth/zalo/callback')
      ? pkce.return_to
      : '/account';
    await router.replace(target);
  } catch (e) {
    error.value = localizeAuthError(e, t('legal.zaloCallback.incompleteErr'));
  }
});
</script>

<style scoped>
.zalo-cb-view { padding: 48px 0 80px; min-height: 60vh; }
.box { max-width: 480px; margin: 0 auto; display: grid; gap: 12px; }
.actions { display: flex; gap: 10px; flex-wrap: wrap; }
</style>

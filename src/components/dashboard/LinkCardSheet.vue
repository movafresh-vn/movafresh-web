<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="link-title" @click.self="$emit('close')">
    <div class="mbox box">
      <button class="mclose" type="button" @click="$emit('close')" :aria-label="t('account.linkCard.closeAria')"><X :size="18" aria-hidden="true" /></button>
      <h2 id="link-title" class="pl-h2">{{ t('account.linkCard.title') }}</h2>

      <p class="state" :class="linked ? 'on' : 'off'" data-testid="link-state">
        <Check v-if="linked" :size="16" aria-hidden="true" class="state-ico" />
        <span>{{ linked ? t('account.linkCard.linkedState') : t('account.linkCard.unlinkedState') }}</span>
      </p>

      <template v-if="!linked">
        <p class="pl-lead">{{ t('account.linkCard.lead') }}</p>
        <p class="pl-note">{{ t('account.linkCard.note') }}</p>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <div class="btns">
          <button class="pl-btn primary" type="button" :disabled="busy" @click="start">{{ busy ? t('account.linkCard.linkingBtn') : t('account.linkCard.linkBtn') }}</button>
          <button v-if="opened" class="pl-btn" type="button" @click="$emit('linked')">{{ t('account.linkCard.doneLinkedBtn') }}</button>
        </div>
      </template>

      <template v-else>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <div class="btns">
          <button class="pl-btn" type="button" :disabled="busy" @click="unlink">{{ t('account.linkCard.unlinkBtn') }}</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { Check, X } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { useI18n } from '../../shared/i18n';
import { isZaloMiniApp, openExternalUrl } from '../../services/zaloMiniApp';

const { t } = useI18n();

// Sheet liên kết thẻ/ví đối tác. `linked` do nơi mở truyền vào (backend chưa có đường riêng đọc trạng thái liên kết:
// gói đang trả bằng thẻ, hoặc xem trước giá bằng thẻ không báo PAYMENT_TOKEN_REQUIRED, nghĩa là đã liên kết).
defineProps({ linked: { type: Boolean, default: false } });
const emit = defineEmits(['close', 'linked', 'unlinked']);

const busy = ref(false);
const error = ref('');
const opened = ref(false);

async function start() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    const inMiniApp = isZaloMiniApp();
    const returnOrigin = inMiniApp && location.origin.startsWith('zbrowser://') ? 'https://h5.zdn.vn' : location.origin;
    const res = await api.customer.linkCard(`${returnOrigin}${location.pathname}`);
    if (res.status === 'error') {
      error.value = res.error?.message || t('account.linkCard.startErr');
      return;
    }
    opened.value = true;
    // Trong WebView Zalo Mini App mở qua zmp-sdk openWebview; trên Web thường giữ redirect cùng tab.
    await openExternalUrl(res.data.url, { sameTab: true, style: 'normal', leftButton: 'back' });
  } catch (e) {
    error.value = e && e.message ? e.message : t('account.linkCard.networkErr');
  } finally {
    busy.value = false;
  }
}

async function unlink() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    const res = await api.customer.unlinkCard();
    if (res.status === 'error') {
      error.value = res.error?.message || t('account.linkCard.unlinkErr');
      return;
    }
    emit('unlinked', res.data);
  } catch (e) {
    error.value = e && e.message ? e.message : t('account.linkCard.networkErr');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.box { max-width: 480px; padding: 26px 20px; display: grid; gap: 14px; }
.state { display: flex; align-items: center; gap: 8px; margin: 0; padding: 10px 14px; border-radius: 12px; font-size: 15px; font-weight: 600; }
.state-ico { flex-shrink: 0; display: block; }
.state.on { background: var(--green-soft); color: var(--green-d); }
.state.off { background: var(--butter); color: var(--ink); }
.btns { display: grid; gap: 10px; }
</style>

<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="season-title" @click.self="$emit('close')">
    <div class="mbox box">
      <button class="mclose" type="button" @click="$emit('close')" :aria-label="t('seasonal.closeAria')"><X :size="18" aria-hidden="true" /></button>
      <h2 id="season-title" class="pl-h2">{{ localizedOffer.title }}</h2>

      <template v-if="picks.length">
        <p class="pl-lead">{{ t('seasonal.picksLead') }}</p>
        <ul class="picks" data-testid="seasonal-picks">
          <li v-for="p in picks" :key="p.dish.id">
            <b>{{ dishName(p.dish) }}</b>
            <small class="muted">{{ t('seasonal.ingredientLabel', { ingredient: p.ingredient }) }}</small>
          </li>
        </ul>
      </template>

      <p class="pl-note">{{ localizedOffer.body }}</p>

      <div class="btns">
        <button class="pl-btn primary" type="button" data-testid="lock-menu-accept" @click="$emit('accept')">{{ localizedOffer.accept }}</button>
        <button class="pl-btn" type="button" @click="$emit('decline')">{{ localizedOffer.decline }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { X } from 'lucide-vue-next';
import { LOCK_MENU_OFFER } from '../../shared/domain/campaign';
import { useI18n } from '../../shared/i18n';

const { t, dishName } = useI18n();

// Popup chiến dịch: chỉ được mở khi chiến dịch đang chạy (cha kiểm campaignActive). Chấp nhận = gửi lock_menu khi tạo gói.
const props = defineProps({
  picks: { type: Array, default: () => [] }, // [{ dish, ingredient }] từ seasonalDishes()
  offer: { type: Object, default: null }
});
defineEmits(['accept', 'decline', 'close']);

const localizedOffer = computed(() => {
  if (props.offer) return props.offer;
  return {
    title: t('seasonal.title') || LOCK_MENU_OFFER.title,
    body: t('seasonal.body') || LOCK_MENU_OFFER.body,
    accept: t('seasonal.accept') || LOCK_MENU_OFFER.accept,
    decline: t('seasonal.decline') || LOCK_MENU_OFFER.decline
  };
});
</script>

<style scoped>
.box { max-width: 500px; padding: 26px 20px; display: grid; gap: 14px; }
.picks { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.picks li { display: grid; gap: 2px; padding: 10px 14px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--green-soft); }
.btns { display: grid; gap: 10px; }
</style>

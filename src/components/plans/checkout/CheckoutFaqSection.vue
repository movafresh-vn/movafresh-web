<template>
  <!-- 5. Câu hỏi thường gặp theo ngữ cảnh trước khi thanh toán -->
  <section class="pl-card sec checkout-faqs-section">
    <h2 class="pl-h2" style="margin-bottom: 2px;">{{ t('plans.checkout.faq.title') }}</h2>
    <p class="pl-note" style="margin-top: 0; margin-bottom: 12px;">{{ t('plans.checkout.faq.sub') }}</p>

    <div class="faq-accordion-list">
      <div v-for="faq in checkoutFaqs" :key="faq.id" class="faq-acc-item" :class="{ open: openFaqId === faq.id }">
        <button type="button" class="faq-acc-header" @click="toggleFaq(faq.id)">
          <span class="faq-acc-q">{{ faq.q }}</span>
          <span class="faq-acc-icon" aria-hidden="true">
            <Minus v-if="openFaqId === faq.id" :size="17" />
            <Plus v-else :size="17" />
          </span>
        </button>
        <div v-show="openFaqId === faq.id" class="faq-acc-body">
          <p>{{ faq.a }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Minus, Plus } from 'lucide-vue-next';
import { useI18n } from '../../../shared/i18n';

const { t } = useI18n();
const openFaqId = ref('faq1');

const checkoutFaqs = computed(() => t('plans.checkout.faq.items') || []);

function toggleFaq(id) {
  openFaqId.value = openFaqId.value === id ? '' : id;
}
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }
.checkout-faqs-section {
  padding: 18px 20px;
}
.faq-accordion-list {
  display: grid;
  gap: 8px;
}
.faq-acc-item {
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg);
}
.faq-acc-item.open {
  border-color: var(--green);
  background: var(--white);
}
.faq-acc-header {
  width: 100%;
  min-height: 48px;
  padding: 12px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
}
.faq-acc-q {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}
.faq-acc-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.faq-acc-body {
  padding: 0 14px 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-2);
  border-top: 1px dashed var(--line-2);
}
.faq-acc-body p {
  margin: 6px 0 0;
}
</style>

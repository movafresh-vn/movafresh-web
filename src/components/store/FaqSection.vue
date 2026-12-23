<template>
  <section ref="sectionRef" class="faq-warm" id="hoi-dap" aria-labelledby="faq-heading">
    <div class="wrap faq-wrap">
      <div class="sec-h">
        <p class="faq-index">{{ t('home.faq.eyebrow') }}</p>
        <h2 id="faq-heading" class="font-display">{{ t('home.faq.title') }}</h2>
      </div>
      <div class="faq-list">
        <article v-for="(f, idx) in faqs" :key="f.q" class="faq-item" :class="{ 'is-open': isFaqOpen(idx) }">
          <h3 class="faq-item-head">
            <button
              type="button"
              class="faq-trigger"
              :aria-expanded="isFaqOpen(idx) ? 'true' : 'false'"
              :aria-controls="`faq-answer-${idx}`"
              @click="toggleFaq(idx)"
            >
              <span>{{ f.q }}</span>
              <ChevronDown :size="18" :stroke-width="2" class="faq-chev" aria-hidden="true" />
            </button>
          </h3>
          <div
            :id="`faq-answer-${idx}`"
            class="faq-answer-grid"
            :class="{ 'is-open': isFaqOpen(idx) }"
            :aria-hidden="isFaqOpen(idx) ? 'false' : 'true'"
          >
            <div class="faq-answer-inner">
              <p>{{ f.a }}</p>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { BUSINESS } from '../../shared/config/business';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();
const sectionRef = ref(null);
useObserveChapterTheme(sectionRef, 'cream', 'faq');
const pad = (n) => String(n).padStart(2, '0');
const arrivalHour = `${pad(BUSINESS.timings.hubArrivalHour)}:00`;

const openMap = ref({});
const isFaqOpen = (idx) => Boolean(openMap.value[idx]);
const toggleFaq = (idx) => {
  openMap.value = { ...openMap.value, [idx]: !openMap.value[idx] };
};

const faqs = computed(() => {
  const raw = t('home.faq.items');
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => ({
    q: item.q,
    a: String(item.a || '').replace('{hour}', arrivalHour)
  }));
});
</script>

<style scoped>
.faq-warm {
  padding: clamp(48px, 7vw, 92px) 0;
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
}

.faq-wrap {
  max-width: 820px;
}

.sec-h {
  margin-bottom: 28px;
}

.faq-index {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--editorial-emerald, #087A4D);
  margin: 0 0 12px;
}

.sec-h h2 {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--warm-ink, #18201B);
  text-wrap: balance;
}

.faq-list {
  border-top: 1px solid rgba(24, 32, 27, 0.16);
}

.faq-item {
  border-bottom: 1px solid rgba(24, 32, 27, 0.16);
}

.faq-item-head {
  margin: 0;
  font-size: inherit;
  font-weight: inherit;
}

.faq-trigger {
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  padding: 20px 0;
  min-height: 56px;
  font-weight: 600;
  font-size: var(--text-body);
  line-height: 1.45;
  color: var(--warm-ink, #18201B);
  text-wrap: pretty;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  transition: color 0.18s ease;
}

.faq-trigger:hover {
  color: var(--editorial-emerald, #087A4D);
}

.faq-trigger:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: 2px;
  border-radius: 6px;
}

.faq-chev {
  color: var(--editorial-sage, #3E5247);
  flex-shrink: 0;
  display: block;
}

.faq-item.is-open .faq-chev {
  transform: rotate(180deg);
  color: var(--editorial-emerald, #087A4D);
}

.faq-answer-grid {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  visibility: hidden;
}

.faq-answer-grid.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
  visibility: visible;
}

.faq-answer-inner {
  overflow: hidden;
  min-height: 0;
}

.faq-answer-inner p {
  margin: 0;
  padding: 0 28px 22px 0;
  color: var(--editorial-sage, #3E5247);
  max-width: 66ch;
  font-size: var(--text-body);
  line-height: 1.65;
  text-wrap: pretty;
}

@media (prefers-reduced-motion: no-preference) {
  .faq-chev {
    transition: transform 0.36s cubic-bezier(0.34, 1.56, 0.64, 1), color 0.2s ease;
  }
  .faq-answer-grid {
    transition:
      grid-template-rows 0.34s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.26s ease,
      visibility 0s linear 0.34s;
  }
  .faq-answer-grid.is-open {
    transition:
      grid-template-rows 0.34s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.26s ease,
      visibility 0s linear 0s;
  }
}

@media (max-width: 768px) {
  .faq-warm {
    padding-bottom: 76px;
  }
}
</style>

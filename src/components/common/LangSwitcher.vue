<template>
  <div
    class="lang-switcher"
    :class="{ compact, 'warm-home': warmHome, 'on-dark': onDark, 'always-editorial': alwaysEditorial }"
    role="group"
    :aria-label="t('lang.switcherLabel')"
    data-testid="lang-switcher"
  >
    <!-- Desktop & Footer: Editorial text toggle VI / EN -->
    <div class="lang-editorial-group">
      <button
        type="button"
        class="lang-btn"
        :class="{ active: locale === 'vi' }"
        :aria-pressed="locale === 'vi' ? 'true' : 'false'"
        :aria-label="t('lang.viFull')"
        data-testid="lang-vi"
        @click="setLocale('vi')"
      >
        {{ t('lang.vi') }}
      </button>
      <span class="lang-sep" aria-hidden="true">/</span>
      <button
        type="button"
        class="lang-btn"
        :class="{ active: locale === 'en' }"
        :aria-pressed="locale === 'en' ? 'true' : 'false'"
        :aria-label="t('lang.enFull')"
        data-testid="lang-en"
        @click="setLocale('en')"
      >
        {{ t('lang.en') }}
      </button>
    </div>

    <!-- Mobile & ZMP: 1 nút tròn 32x32px đồng bộ nút Chuông, bấm 1 chạm đổi ngôn ngữ -->
    <button
      v-if="!alwaysEditorial"
      type="button"
      class="lang-circle-btn"
      :aria-label="locale === 'vi' ? t('lang.enFull') : t('lang.viFull')"
      :title="locale === 'vi' ? t('lang.enFull') : t('lang.viFull')"
      @click="setLocale(locale === 'vi' ? 'en' : 'vi')"
    >
      {{ locale === 'vi' ? t('lang.en') : t('lang.vi') }}
    </button>
  </div>
</template>

<script setup>
import { useI18n } from '../../shared/i18n';

defineProps({
  compact: { type: Boolean, default: false },
  warmHome: { type: Boolean, default: false },
  onDark: { type: Boolean, default: false },
  alwaysEditorial: { type: Boolean, default: false }
});

const { locale, setLocale, t } = useI18n();
</script>

<style scoped>
.lang-switcher {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.lang-editorial-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: 36px;
  padding: 0 4px;
}

.lang-btn {
  position: relative;
  min-height: 32px;
  min-width: 28px;
  padding: 0 5px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted, #5A5344);
  opacity: 0.72;
  font-size: var(--text-micro);
  font-weight: 500;
  letter-spacing: 0.05em;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: color 0.16s ease, opacity 0.16s ease;
}

.lang-btn:hover {
  opacity: 1;
  color: var(--ink-dark, #28251F);
}

.lang-btn.active {
  opacity: 1;
  font-weight: 700;
  color: var(--ink-dark, #28251F);
}

.lang-btn.active::after {
  content: '';
  position: absolute;
  left: 5px;
  right: 5px;
  bottom: 4px;
  height: 2px;
  border-radius: 2px;
  background: var(--red-orange-d, #C43A14);
}

.lang-btn:focus-visible,
.lang-circle-btn:focus-visible {
  outline: 2px solid var(--red-orange-d, #C43A14);
  outline-offset: 2px;
}

.lang-sep {
  font-size: 11px;
  color: var(--line-strong, #857B6B);
  opacity: 0.65;
  user-select: none;
  line-height: 1;
}

/* Warm home editorial green variant */
.lang-switcher.warm-home .lang-btn.active::after {
  background: var(--editorial-emerald, #087A4D);
}

.lang-switcher.warm-home .lang-btn:focus-visible,
.lang-switcher.warm-home .lang-circle-btn:focus-visible {
  outline-color: var(--editorial-emerald, #087A4D);
}

/* Dark footer variant */
.lang-switcher.on-dark .lang-btn {
  color: rgba(249, 247, 236, 0.72);
}

.lang-switcher.on-dark .lang-btn:hover,
.lang-switcher.on-dark .lang-btn.active {
  color: var(--warm-cream, #F9F7EC);
}

.lang-switcher.on-dark .lang-btn.active::after {
  background: var(--editorial-mint, #34D399);
}

.lang-switcher.on-dark .lang-btn:focus-visible,
.lang-switcher.on-dark .lang-circle-btn:focus-visible {
  outline-color: var(--editorial-mint, #34D399);
}

.lang-switcher.on-dark .lang-sep {
  color: rgba(249, 247, 236, 0.42);
}

/* Mobile & ZMP 1-tap circular button (32x32px, đồng bộ nút Chuông) */
.lang-circle-btn {
  display: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--line, rgba(24, 32, 27, 0.16));
  background: var(--cream-card, #FFFDF8);
  color: var(--ink-dark, #28251F);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  line-height: 1;
  cursor: pointer;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.lang-circle-btn:hover {
  background: var(--sand, #EFE8DC);
  border-color: var(--line-strong, #857B6B);
}

.lang-switcher.compact:not(.always-editorial) .lang-editorial-group {
  display: none;
}

.lang-switcher.compact:not(.always-editorial) .lang-circle-btn {
  display: inline-flex;
}

@media (max-width: 768px) {
  .lang-switcher:not(.always-editorial) .lang-editorial-group {
    display: none;
  }
  .lang-switcher:not(.always-editorial) .lang-circle-btn {
    display: inline-flex;
  }
}
</style>

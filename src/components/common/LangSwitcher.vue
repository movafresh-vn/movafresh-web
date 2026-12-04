<template>
  <div
    class="lang-switcher"
    :class="{ compact, 'warm-home': warmHome }"
    role="group"
    :aria-label="t('lang.switcherLabel')"
    data-testid="lang-switcher"
  >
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
    <span class="lang-sep" aria-hidden="true">|</span>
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
</template>

<script setup>
import { useI18n } from '../../shared/i18n';

defineProps({
  compact: { type: Boolean, default: false },
  warmHome: { type: Boolean, default: false }
});

const { locale, setLocale, t } = useI18n();
</script>

<style scoped>
.lang-switcher {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface-tint);
  color: var(--ink-dark);
  flex-shrink: 0;
  gap: 2px;
}

.lang-btn {
  min-height: 36px;
  min-width: 30px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.lang-btn:hover {
  color: var(--ink-dark);
}

.lang-btn.active {
  background: var(--green-d);
  color: var(--text-on-primary);
}

.lang-btn:focus-visible {
  outline: 2px solid var(--green-d);
  outline-offset: 1px;
}

.lang-sep {
  font-size: 11px;
  color: var(--line-strong);
  user-select: none;
  line-height: 1;
}

/* Warm Home Header contrast parity */
.lang-switcher.warm-home {
  background: rgba(249, 247, 236, 0.88);
  border-color: rgba(24, 32, 27, 0.22);
}

.lang-switcher.warm-home .lang-btn {
  color: var(--warm-brown, #543F18);
}

.lang-switcher.warm-home .lang-btn.active {
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
}

/* Compact mode (Mobile Web / Zalo Mini App header) */
.lang-switcher.compact {
  min-height: 44px;
  padding: 2px 3px;
  gap: 1px;
}

.lang-switcher.compact .lang-btn {
  min-height: 34px;
  min-width: 24px;
  padding: 0 6px;
  font-size: 11px;
}

.lang-switcher.compact .lang-sep {
  font-size: 10px;
}

@media (max-width: 768px) {
  .lang-btn {
    padding: 0 7px;
    min-width: 26px;
  }
}
</style>

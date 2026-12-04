<template>
  <div class="legal-page">
    <div class="wrap">
      <nav class="breadcrumb" :aria-label="t('legal.terms.breadcrumbAria')">
        <router-link to="/">{{ t('legal.terms.homeLink') }}</router-link>
        <span class="sep">›</span>
        <span>{{ t('legal.privacy.breadcrumbCurrent') }}</span>
      </nav>

      <article class="legal-card pl-card">
        <header class="legal-header">
          <div class="legal-badge-strip">
            <span class="l-badge green">{{ t('legal.privacy.badgeGreen') }}</span>
            <span class="l-badge">{{ t('legal.privacy.badgeLaw') }}</span>
          </div>
          <h1 class="legal-h1">{{ t('legal.privacy.h1') }}</h1>
          <p class="legal-sub">{{ t('legal.privacy.sub') }}</p>
        </header>

        <section class="legal-content">
          <h2>{{ t('legal.privacy.s1Title') }}</h2>
          <p>{{ t('legal.privacy.s1Intro') }}</p>
          <ul>
            <li v-for="(b, idx) in s1Bullets" :key="idx"><b>{{ b.bold }}</b> {{ b.text }}</li>
          </ul>

          <h2>{{ t('legal.privacy.s2Title') }}</h2>
          <p>{{ t('legal.privacy.s2p1') }}</p>
          <p>{{ t('legal.privacy.s2p2') }}</p>

          <h2>{{ t('legal.privacy.s3Title') }}</h2>
          <p>{{ t('legal.privacy.s3p1') }}</p>
          <p>{{ t('legal.privacy.s3p2') }}</p>

          <h2>{{ t('legal.privacy.s4Title') }}</h2>
          <p>{{ t('legal.privacy.s4Intro') }}</p>
          <ul>
            <li v-for="(b, idx) in s4Bullets" :key="idx"><b>{{ b.bold }}</b> {{ b.text }}</li>
          </ul>

          <h2>{{ t('legal.privacy.s5Title') }}</h2>
          <p>{{ t('legal.privacy.s5p1') }}</p>

          <h2>{{ t('legal.privacy.s6Title') }}</h2>
          <div class="contact-box">
            <p><b>{{ t('legal.privacy.dpoTitle') }}</b></p>
            <p class="c-line"><Mail :size="15" aria-hidden="true" /><span>{{ t('legal.privacy.dpoEmail') }}</span></p>
            <p class="c-line"><Phone :size="15" aria-hidden="true" /><span>{{ t('legal.privacy.dpoHotline') }}</span></p>
            <p>{{ t('legal.privacy.dpoSla') }}</p>
          </div>
        </section>

        <footer class="legal-footer">
          <router-link to="/terms" class="pl-btn outline">{{ t('legal.privacy.footerTermsLink') }}</router-link>
          <router-link to="/faq" class="pl-btn primary">{{ t('legal.privacy.footerFaqLink') }}</router-link>
        </footer>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { Mail, Phone } from 'lucide-vue-next';
import { useI18n } from '../shared/i18n';

const { t } = useI18n();
const s1Bullets = computed(() => t('legal.privacy.s1Bullets') || []);
const s4Bullets = computed(() => t('legal.privacy.s4Bullets') || []);
</script>

<style scoped>
.legal-page {
  padding: 30px 0 80px;
  background: var(--bg);
  min-height: 80vh;
}
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 20px;
}
.breadcrumb a {
  color: var(--green-d);
  text-decoration: none;
  font-weight: 600;
}
.breadcrumb .sep {
  color: var(--line);
}

.legal-card {
  max-width: 840px;
  margin: 0 auto;
  padding: 36px 40px;
  border-radius: var(--radius-lg);
}
@media (max-width: 640px) {
  .legal-card {
    padding: 24px 20px;
  }
}

.legal-header {
  border-bottom: 1px solid var(--border);
  padding-bottom: 24px;
  margin-bottom: 24px;
}
.legal-badge-strip {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.l-badge {
  font-size: var(--text-xs);
  font-weight: 700;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  background: var(--line-2);
  color: var(--ink-2);
}
.l-badge.green {
  background: var(--green-soft);
  color: var(--green-d);
}

.legal-h1 {
  font-family: var(--font-display);
  font-variant-numeric: lining-nums;
  font-size: var(--text-display);
  font-weight: var(--fw-bold);
  letter-spacing: -0.015em;
  color: var(--ink);
  margin: 0 0 10px;
  line-height: 1.2;
}
.legal-sub {
  font-size: var(--text-base);
  color: var(--ink-muted);
  line-height: 1.5;
  margin: 0;
}

.legal-content {
  font-size: var(--text-base);
  line-height: 1.65;
  color: var(--ink);
  display: grid;
  gap: 16px;
}
.legal-content h2 {
  font-family: var(--font-display);
  font-variant-numeric: lining-nums;
  font-size: var(--text-lg);
  font-weight: var(--fw-bold);
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: var(--green-d);
  margin: 16px 0 6px;
  border-left: 3.5px solid var(--green-d);
  padding-left: 10px;
}
.legal-content p {
  margin: 0;
}
.legal-content ul {
  margin: 4px 0 0;
  padding-left: 20px;
  display: grid;
  gap: 6px;
}

.contact-box {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 16px 20px;
  display: grid;
  gap: 6px;
  font-size: 13.5px;
}
.contact-box p {
  margin: 0;
}
.contact-box .c-line {
  display: flex;
  align-items: center;
  gap: 8px;
}
.contact-box .c-line :deep(svg) {
  color: var(--green-d);
  flex-shrink: 0;
  display: block;
}

.legal-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-top: 28px;
  margin-top: 24px;
  border-top: 1px solid var(--line-2);
  flex-wrap: wrap;
}
</style>

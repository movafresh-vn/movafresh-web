<template>
  <div class="legal-page">
    <div class="wrap">
      <nav class="breadcrumb" :aria-label="t('legal.terms.breadcrumbAria')">
        <router-link to="/">{{ t('legal.terms.homeLink') }}</router-link>
        <span class="sep">›</span>
        <span>{{ t('legal.terms.breadcrumbCurrent') }}</span>
      </nav>

      <article class="legal-card pl-card">
        <header class="legal-header">
          <div class="legal-badge-strip">
            <span class="l-badge green">{{ t('legal.terms.badgeOfficial') }}</span>
            <span class="l-badge">{{ t('legal.terms.badgeUpdated') }}</span>
          </div>
          <h1 class="legal-h1">{{ t('legal.terms.h1') }}</h1>
          <p class="legal-sub">
            {{ t('legal.terms.subPre') }} <b>Mova Fresh</b>.
          </p>
          <div class="legal-notice-box">
            <b class="notice-head"><Scale :size="15" aria-hidden="true" /> {{ t('legal.terms.legalBasisTitle') }}</b>
            <ul>
              <li v-for="(item, i) in legalBasisItems" :key="i">{{ item }}</li>
            </ul>
          </div>
        </header>

        <section class="legal-content">
          <template v-for="(art, idx) in articles" :key="idx">
            <h2>{{ art.title }}</h2>
            <p v-for="(p, pi) in art.paragraphs" :key="'p' + pi">{{ p }}</p>
            <ul v-if="art.bullets?.length">
              <li v-for="(b, bi) in art.bullets" :key="'b' + bi"><b>{{ b.bold }}</b> {{ b.text }}</li>
            </ul>
          </template>

          <h2>{{ t('legal.terms.contactSectionTitle') }}</h2>
          <p>{{ t('legal.terms.contactIntro') }}</p>
          <div class="contact-box">
            <p><b>{{ t('legal.terms.companyName') }}</b></p>
            <p class="c-line"><MapPin :size="15" aria-hidden="true" /><span>{{ t('legal.terms.factoryAddr') }}</span></p>
            <p class="c-line"><MapPin :size="15" aria-hidden="true" /><span>{{ t('legal.terms.hubAddr') }}</span></p>
            <p class="c-line"><Phone :size="15" aria-hidden="true" /><span>{{ t('legal.terms.hotlineLine') }}</span></p>
            <p class="c-line"><MessageCircle :size="15" aria-hidden="true" /><span>{{ t('legal.terms.zaloOaLine') }}</span></p>
            <p class="c-line"><Mail :size="15" aria-hidden="true" /><span>{{ t('legal.terms.emailLine') }}</span></p>
          </div>
        </section>

        <footer class="legal-footer">
          <router-link to="/refund-policy" class="pl-btn outline">{{ t('legal.terms.footerRefundLink') }}</router-link>
          <router-link to="/plans" class="pl-btn primary">{{ t('legal.terms.footerPlansLink') }}</router-link>
        </footer>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { Mail, MapPin, MessageCircle, Phone, Scale } from 'lucide-vue-next';
import { useI18n } from '../shared/i18n';

const { t } = useI18n();
const legalBasisItems = computed(() => t('legal.terms.legalBasisItems') || []);
const articles = computed(() => t('legal.terms.articles') || []);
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

.legal-notice-box {
  background: var(--green-tint);
  border: 1px solid var(--green-line);
  border-radius: var(--radius-sm);
  padding: 14px 18px;
  margin-top: 16px;
  font-size: var(--text-sm);
  color: var(--green-dd);
}
.legal-notice-box b {
  display: block;
  margin-bottom: 6px;
}
.legal-notice-box ul {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 4px;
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
.legal-notice-box .notice-head {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.contact-box .c-line {
  display: flex;
  align-items: center;
  gap: 8px;
}
.contact-box .c-line :deep(svg),
.legal-notice-box .notice-head :deep(svg) {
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

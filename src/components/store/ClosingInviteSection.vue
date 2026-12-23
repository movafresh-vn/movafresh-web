<template>
  <section ref="sectionRef" class="closing-warm" :class="{ 'is-zmp': inMiniApp }" aria-labelledby="closing-heading">
    <div class="wrap">
      <div class="invite-card">
        <div class="closing-aura" aria-hidden="true"></div>
        <div class="invite-inner" data-reveal>
          <p class="sec-index">{{ t('home.closing.eyebrow') }}</p>
          <h2 id="closing-heading" class="sec-title font-display">
            {{ t('home.closing.title') }}
          </h2>
          <p class="sec-lead">
            {{ t('home.closing.lead') }}
          </p>
          <div class="invite-actions">
            <router-link ref="inviteCtaRef" to="/plans" class="invite-primary">
              <span>{{ t('home.closing.cta') }}</span>
              <ArrowRight :size="18" :stroke-width="2" aria-hidden="true" />
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { ArrowRight } from 'lucide-vue-next';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useMagneticHover } from '../../composables/useMagneticHover';
import { useScrollReveal } from '../../composables/useScrollReveal';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();

const sectionRef = ref(null);
const inviteCtaRef = ref(null);
const inMiniApp = isZaloMiniApp();
useScrollReveal(sectionRef);
useObserveChapterTheme(sectionRef, 'cream', 'closing');
useMagneticHover(inviteCtaRef, 6);
</script>

<style scoped>
.closing-warm {
  position: relative;
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  padding: clamp(48px, 6.5vw, 88px) 0;
  border-bottom: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.invite-card {
  position: relative;
  overflow: hidden;
  background: linear-gradient(145deg, #173628 0%, #11261C 100%);
  color: var(--warm-cream, #F9F7EC);
  border-radius: var(--r-lg, 24px);
  border: 1px solid rgba(110, 231, 183, 0.18);
  padding: clamp(44px, 6.5vw, 84px) clamp(24px, 5vw, 56px);
  box-shadow: 0 24px 56px rgba(17, 38, 28, 0.24);
}

.closing-aura {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at 50% 42%,
    rgba(52, 211, 153, 0.26) 0%,
    rgba(11, 156, 99, 0.08) 42%,
    rgba(23, 54, 40, 0) 70%
  );
  pointer-events: none;
  transform-origin: center 44%;
}

@keyframes closingAuraBreath {
  0%, 100% {
    opacity: 0.78;
    transform: scale3d(0.98, 0.98, 1);
  }
  50% {
    opacity: 1;
    transform: scale3d(1.06, 1.06, 1);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .closing-warm:not(.is-zmp) .closing-aura {
    animation: closingAuraBreath 8s ease-in-out infinite;
  }
}

.invite-inner {
  position: relative;
  z-index: 1;
  max-width: 820px;
  margin: 0 auto;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.09em;
  color: var(--editorial-mint-glow, #6EE7B7);
  margin: 0 0 14px;
}

.sec-title {
  font-size: clamp(2rem, 4.4vw, 3.35rem);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--warm-cream, #F9F7EC);
  margin: 0 0 18px;
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-lead);
  font-weight: 500;
  line-height: 1.58;
  color: rgba(249, 247, 236, 0.86);
  margin: 0 0 32px;
  max-width: 52ch;
  text-wrap: pretty;
}

.invite-actions {
  display: flex;
  justify-content: center;
}

.invite-primary {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 30px;
  border-radius: 999px;
  background: var(--warm-cream, #F9F7EC);
  color: var(--editorial-forest, #173628);
  font-size: var(--text-body);
  font-weight: 700;
  white-space: nowrap;
  text-decoration: none;
  box-shadow: 0 14px 32px rgba(9, 22, 16, 0.32);
  transition: background-color 0.2s ease, color 0.2s ease;
}

.invite-primary::after {
  content: '';
  position: absolute;
  inset: 0 auto 0 -35%;
  width: 34%;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.42) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  transform: translate3d(-160%, 0, 0) skewX(-22deg);
  pointer-events: none;
  opacity: 0;
}

.invite-primary:hover {
  background: var(--editorial-emerald-bright, #0B9C63);
  color: #FFFFFF;
}

@media (prefers-reduced-motion: no-preference) {
  .invite-primary:hover::after {
    opacity: 1;
    animation: inviteSheen 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
}

@keyframes inviteSheen {
  from { transform: translate3d(-160%, 0, 0) skewX(-22deg); }
  to { transform: translate3d(440%, 0, 0) skewX(-22deg); }
}

.invite-primary :deep(svg) {
  display: block;
  flex-shrink: 0;
}

[data-reveal].reveal-pending {
  opacity: 0;
  transform: translate3d(0, 14px, 0);
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
}

[data-reveal].is-revealed {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

@media (max-width: 640px) {
  .closing-warm {
    padding-bottom: 88px;
  }
  .invite-actions,
  .invite-primary {
    width: 100%;
    padding: 0 18px;
    font-size: clamp(14px, 3.8vw, 16px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .invite-primary,
  [data-reveal].reveal-pending {
    transition: none;
    transform: none;
    opacity: 1;
  }
  .invite-primary:hover {
    transform: none;
  }
}
</style>

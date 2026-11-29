<template>
  <section ref="sectionRef" class="closing-invite" aria-labelledby="closing-heading">
    <div class="invite-glow" aria-hidden="true"></div>
    <div class="wrap invite-wrap">
      <div class="invite-inner" data-reveal>
        <p class="sec-index">06 · BẮT ĐẦU TỪ BỮA CƠM NHÀ BẠN</p>
        <h2 id="closing-heading" class="sec-title font-display">
          Để Đầu bếp MOVA thử lên một thực đơn vừa vặn với nhịp sống gia đình bạn.
        </h2>
        <p class="sec-lead">
          Chọn số người ăn, khẩu vị quen thuộc và những nguyên liệu gia đình muốn tránh — xem trọn lịch trình từng bữa ăn trước khi quyết định.
        </p>
        <div class="invite-actions">
          <router-link to="/plans" class="invite-primary">
            <span>Thiết kế thực đơn cho nhà bạn</span>
            <ArrowRight :size="18" :stroke-width="2" aria-hidden="true" />
          </router-link>
          <router-link to="/menus" class="invite-secondary">
            Xem trước thực đơn mẫu
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { ArrowRight } from 'lucide-vue-next';
import { useScrollReveal } from '../../composables/useScrollReveal';

const sectionRef = ref(null);
useScrollReveal(sectionRef);
</script>

<style scoped>
.closing-invite {
  position: relative;
  overflow: hidden;
  background: var(--cinema-bg, #0A0E0C);
  color: var(--cinema-ink, #F3EDE2);
  padding: clamp(52px, 8vw, 108px) 0;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.invite-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 45%, rgba(216, 183, 126, 0.09) 0%, rgba(28, 49, 36, 0.16) 40%, transparent 70%);
  pointer-events: none;
}

.invite-wrap {
  position: relative;
  z-index: 1;
}

.invite-inner {
  max-width: 720px;
  margin: 0 auto;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--cinema-gold, #D8B77E);
  margin: 0 0 14px;
}

.sec-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--cinema-ink, #F3EDE2);
  margin: 0 0 16px;
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-lead);
  line-height: 1.62;
  color: var(--cinema-muted, #A7A092);
  margin: 0 0 32px;
  max-width: 52ch;
  text-wrap: pretty;
}

.invite-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 14px 28px;
}

.invite-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 28px;
  border-radius: 999px;
  background: var(--cinema-ember, #D95326);
  color: #FFFDF8;
  font-size: var(--text-body);
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 12px 28px rgba(217, 83, 38, 0.28);
  transition: background-color 0.18s ease, transform 0.18s ease;
}

.invite-primary:hover {
  background: var(--cinema-ember-hover, #E86335);
  transform: translate3d(0, -1px, 0);
}

.invite-primary :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.invite-secondary {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--cinema-gold, #D8B77E);
  text-decoration: underline;
  text-decoration-color: rgba(216, 183, 126, 0.45);
  text-underline-offset: 4px;
}

.invite-secondary:hover {
  color: var(--cinema-ink, #F3EDE2);
  text-decoration-color: var(--cinema-gold, #D8B77E);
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
  .invite-actions {
    width: 100%;
    flex-direction: column;
    align-items: stretch;
  }
  .invite-primary {
    width: 100%;
  }
  .invite-secondary {
    justify-content: center;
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

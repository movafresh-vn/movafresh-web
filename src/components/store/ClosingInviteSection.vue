<template>
  <section ref="sectionRef" class="closing-invite" aria-labelledby="closing-heading">
    <div class="wrap">
      <div class="invite-inner" data-reveal>
        <p class="sec-index">06 · BẮT ĐẦU TỪ BỮA CƠM NHÀ BẠN</p>
        <h2 id="closing-heading" class="sec-title font-display">
          Để Đầu bếp MOVA thử lên một thực đơn vừa vặn với nhịp sống gia đình bạn.
        </h2>
        <p class="sec-lead">
          Chọn số người ăn, khẩu vị quen thuộc và những nguyên liệu gia đình muốn tránh — bạn xem trọn lịch trình từng bữa ăn trước khi quyết định bất kỳ bước tiếp theo nào.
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
  background: var(--cream-warm);
  color: var(--ink-dark);
  padding: clamp(36px, 6.5vw, 88px) 0;
  border-bottom: 1px solid var(--line);
}

.invite-inner {
  max-width: 720px;
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
  margin: 0 0 12px;
}

.sec-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--ink-dark);
  margin: 0 0 16px;
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-lead);
  line-height: 1.65;
  color: var(--muted);
  margin: 0 0 28px;
  max-width: 56ch;
  text-wrap: pretty;
}

.invite-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
}

.invite-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 24px;
  border-radius: 999px;
  background: var(--red-orange-d);
  color: var(--text-on-accent);
  font-size: var(--text-body);
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.18s ease;
}

.invite-primary:hover {
  background: var(--red-orange-dd);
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
  color: var(--ink-dark);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-underline-offset: 4px;
}

.invite-secondary:hover {
  color: var(--red-orange-d);
  text-decoration-color: var(--red-orange-d);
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
  [data-reveal].reveal-pending {
    transition: none;
    transform: none;
    opacity: 1;
  }
}
</style>

import { onMounted, onUnmounted } from 'vue';
import { isZaloMiniApp } from '../services/zaloMiniApp';

/**
 * Progressive one-shot reveal using IntersectionObserver + scroll safety net
 * so fast flicks or anchor jumps never leave any section trapped at opacity: 0.
 */
export function useScrollReveal(containerRef) {
  let observer = null;
  let onScroll = null;
  let failSafeTimer = null;

  onMounted(() => {
    const root = containerRef?.value;
    if (!root) return;

    const targets = [...root.querySelectorAll('[data-reveal]')];
    if (!targets.length) return;

    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (reduced || isZaloMiniApp() || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const reveal = (el) => {
      el.classList.remove('reveal-pending');
      el.classList.add('is-revealed');
      observer?.unobserve(el);
    };

    const checkVisible = () => {
      const vh = window.innerHeight || 900;
      let pendingCount = 0;
      for (const el of targets) {
        if (el.classList.contains('is-revealed')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 1.05 || rect.bottom <= vh) {
          reveal(el);
        } else {
          pendingCount++;
        }
      }
      if (pendingCount === 0 && onScroll) {
        window.removeEventListener('scroll', onScroll);
        onScroll = null;
      }
    };

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < (window.innerHeight || 900)) {
            reveal(entry.target);
          }
        }
      },
      { threshold: 0, rootMargin: '120px 0px 80px 0px' }
    );

    const vh = window.innerHeight || 900;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh * 1.05 || rect.bottom <= vh) {
        el.classList.add('is-revealed');
      } else {
        el.classList.add('reveal-pending');
        observer.observe(el);
      }
    });

    onScroll = () => checkVisible();
    window.addEventListener('scroll', onScroll, { passive: true });
    failSafeTimer = window.setTimeout(() => {
      targets.forEach(reveal);
    }, 2500);
  });

  onUnmounted(() => {
    observer?.disconnect();
    if (onScroll) window.removeEventListener('scroll', onScroll);
    if (failSafeTimer) window.clearTimeout(failSafeTimer);
  });
}

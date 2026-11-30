import { onBeforeUnmount, onMounted } from 'vue';
import { isZaloMiniApp } from '../services/zaloMiniApp';

/**
 * Hiệu ứng hút nhẹ theo con trỏ chuột (tối đa ±maxOffset px) cho nút CTA trên Desktop Web.
 * Tự động tắt trên Zalo Mini App, thiết bị cảm ứng thô và prefers-reduced-motion.
 */
export function useMagneticHover(elRef, maxOffset = 6) {
  let target = null;
  let rafId = 0;
  let curX = 0;
  let curY = 0;
  let goalX = 0;
  let goalY = 0;

  const getNode = () => {
    const raw = elRef?.value;
    if (!raw) return null;
    if (raw.$el instanceof HTMLElement) return raw.$el;
    return raw instanceof HTMLElement ? raw : null;
  };

  const tick = () => {
    if (!target) {
      rafId = 0;
      return;
    }
    curX += (goalX - curX) * 0.2;
    curY += (goalY - curY) * 0.2;
    const settled = Math.abs(goalX - curX) < 0.05 && Math.abs(goalY - curY) < 0.05;
    if (settled && goalX === 0 && goalY === 0) {
      target.style.transform = '';
      rafId = 0;
      return;
    }
    target.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
    rafId = window.requestAnimationFrame(tick);
  };

  const ensureLoop = () => {
    if (!rafId) rafId = window.requestAnimationFrame(tick);
  };

  const onMove = (e) => {
    if (!target) return;
    const r = target.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    goalX = Math.max(-maxOffset, Math.min(maxOffset, nx * maxOffset));
    goalY = Math.max(-maxOffset, Math.min(maxOffset, ny * maxOffset));
    ensureLoop();
  };

  const onLeave = () => {
    goalX = 0;
    goalY = 0;
    ensureLoop();
  };

  onMounted(() => {
    if (typeof window === 'undefined' || isZaloMiniApp()) return;
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    const fine = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches);
    if (reduced || !fine) return;

    target = getNode();
    if (!target) return;
    target.addEventListener('pointermove', onMove, { passive: true });
    target.addEventListener('pointerleave', onLeave, { passive: true });
  });

  onBeforeUnmount(() => {
    if (rafId) window.cancelAnimationFrame(rafId);
    if (target) {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerleave', onLeave);
      target.style.transform = '';
    }
  });
}

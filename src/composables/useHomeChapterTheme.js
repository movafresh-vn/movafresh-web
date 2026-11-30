import { onBeforeUnmount, onMounted, readonly, ref } from 'vue';

/**
 * Chủ đề màu hiện hành của Header khi người dùng cuộn qua các chương trang chủ `/`.
 * Giá trị: 'cream' | 'carrot' | 'green' | 'orange' | 'brown' | 'ink'
 */
const activeChapterTheme = ref('cream');
const activeChapterSource = ref('scroll');

const trackedBands = new Set();
let listenersBound = false;
let rafPending = false;

function syncThemeAtHeaderProbe() {
  if (typeof window === 'undefined' || !trackedBands.size) return;

  if (window.scrollY <= 8) {
    for (const band of trackedBands) {
      band.active.value = band.source === 'hero';
    }
    activeChapterTheme.value = 'cream';
    activeChapterSource.value = 'hero';
    return;
  }

  const hdr = document.querySelector('header.hdr');
  const hdrBottom = hdr ? hdr.getBoundingClientRect().bottom : 68;
  // Dời điểm dò theme xuống ~110px dưới mép sticky header để chuyển về Cream ngay khi FAQ chiếm khung hình
  const probeY = Math.max(24, Math.min((window.innerHeight || 900) - 20, Math.round(hdrBottom + 110)));

  let winner = null;
  let winnerHeight = Infinity;

  for (const band of trackedBands) {
    const el = band.elRef?.value;
    if (!el || !el.isConnected) continue;
    const rect = el.getBoundingClientRect();
    const hits = rect.top <= probeY && rect.bottom > probeY;
    band.active.value = hits;
    if (hits && rect.height <= winnerHeight) {
      winner = band;
      winnerHeight = rect.height;
    }
  }

  if (winner) {
    activeChapterTheme.value = winner.resolveTheme() || 'cream';
    activeChapterSource.value = winner.source;
  }
}

function scheduleProbe() {
  if (rafPending || typeof window === 'undefined') return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    syncThemeAtHeaderProbe();
  });
}

function bindGlobalListeners() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;
  window.addEventListener('scroll', scheduleProbe, { passive: true });
  window.addEventListener('resize', scheduleProbe, { passive: true });
}

function unbindGlobalListenersIfEmpty() {
  if (!listenersBound || trackedBands.size > 0 || typeof window === 'undefined') return;
  listenersBound = false;
  window.removeEventListener('scroll', scheduleProbe);
  window.removeEventListener('resize', scheduleProbe);
}

export function setHomeChapterTheme(theme, source = 'scroll') {
  activeChapterTheme.value = theme || 'cream';
  activeChapterSource.value = source;
}

export function resetHomeChapterTheme() {
  activeChapterTheme.value = 'cream';
  activeChapterSource.value = 'scroll';
}

export function useHomeChapterTheme() {
  return {
    chapterTheme: readonly(activeChapterTheme),
    chapterSource: readonly(activeChapterSource),
    setHomeChapterTheme,
    resetHomeChapterTheme,
  };
}

/**
 * Đăng ký vùng chương trên `/` để Header đồng bộ màu nền mờ chính xác theo dải dưới thanh Header,
 * kết hợp scroll listener + IntersectionObserver tránh kẹt màu cam khi cuộn tới FAQ/Footer.
 */
export function useObserveChapterTheme(elRef, getTheme, source = 'scroll') {
  let io = null;
  const active = ref(false);
  const resolveTheme = () => (typeof getTheme === 'function' ? getTheme() : getTheme);
  const band = { elRef, resolveTheme, source, active };

  onMounted(() => {
    if (typeof window === 'undefined' || !elRef?.value) return;
    trackedBands.add(band);
    bindGlobalListeners();

    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        () => {
          syncThemeAtHeaderProbe();
        },
        { rootMargin: '-178px 0px -65% 0px', threshold: [0, 0.05] },
      );
      io.observe(elRef.value);
    }
    syncThemeAtHeaderProbe();
  });

  onBeforeUnmount(() => {
    trackedBands.delete(band);
    io?.disconnect();
    io = null;
    unbindGlobalListenersIfEmpty();
  });

  return { isHeaderZoneActive: active };
}

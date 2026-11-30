import { onBeforeUnmount, onMounted, readonly, ref } from 'vue';

/**
 * Chủ đề màu hiện hành của Header khi người dùng cuộn qua các chương trang chủ `/`.
 * Giá trị: 'cream' | 'carrot' | 'green' | 'orange' | 'brown' | 'ink'
 */
const activeChapterTheme = ref('cream');
const activeChapterSource = ref('scroll');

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
 * Gắn IntersectionObserver dải trên (ngay dưới header 68px) để đồng bộ màu header tức thì
 * ngay khi phần tử chạm mép header, thay vì chờ cả section vào giữa khung nhìn.
 */
export function useObserveChapterTheme(elRef, getTheme, source = 'scroll') {
  let io = null;
  const active = ref(false);

  const resolveTheme = () => (typeof getTheme === 'function' ? getTheme() : getTheme);

  onMounted(() => {
    if (typeof IntersectionObserver === 'undefined' || !elRef?.value) return;
    io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        active.value = hit;
        if (hit) {
          setHomeChapterTheme(resolveTheme(), source);
        }
      },
      { rootMargin: '-72px 0px -78% 0px', threshold: 0 },
    );
    io.observe(elRef.value);
  });

  onBeforeUnmount(() => {
    io?.disconnect();
    io = null;
  });

  return { isHeaderZoneActive: active };
}

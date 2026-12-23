<template>
  <div class="home">
    <CulinaryHeroArc @select-set="handleSelectSet" />
    <QuickOrderSection ref="quickOrderRef" />
    <EditorialSetExplorer @select-set="handleSelectSet" />
    <MealAnatomyHotspots />
    <FeaturedDishAccordion @select-set="handleSelectSet" />
    <MealPhilosophySection />
    <HighlandStorySection />
    <BoxInsideSection />
    <ClosingInviteSection />
    <FaqSection />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import CulinaryHeroArc from '../components/editorial/CulinaryHeroArc.vue';
import QuickOrderSection from '../components/quick-order/QuickOrderSection.vue';
import EditorialSetExplorer from '../components/editorial/EditorialSetExplorer.vue';
import MealAnatomyHotspots from '../components/editorial/MealAnatomyHotspots.vue';
import FeaturedDishAccordion from '../components/editorial/FeaturedDishAccordion.vue';
import MealPhilosophySection from '../components/store/MealPhilosophySection.vue';
import HighlandStorySection from '../components/store/HighlandStorySection.vue';
import BoxInsideSection from '../components/store/BoxInsideSection.vue';
import ClosingInviteSection from '../components/store/ClosingInviteSection.vue';
import FaqSection from '../components/store/FaqSection.vue';
import { canUseWebGL } from '../shared/3d/sceneCore.js';
import { resetHomeChapterTheme } from '../composables/useHomeChapterTheme';

const quickOrderRef = ref(null);

function handleSelectSet(payload = {}) {
  if (quickOrderRef.value && typeof quickOrderRef.value.openSkuByCodeOrIndex === 'function') {
    quickOrderRef.value.openSkuByCodeOrIndex(payload);
    return;
  }
  if (typeof document !== 'undefined') {
    const el = document.getElementById('quick-order');
    if (el && typeof el.scrollIntoView === 'function') {
      const reduced =
        typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }
}

let lenisInstance = null;
let tickerCleanup = null;
let isUnmounted = false;

onMounted(async () => {
  resetHomeChapterTheme();
  if (!canUseWebGL()) return;

  try {
    const [{ default: Lenis }, { default: gsap }, { ScrollTrigger }] = await Promise.all([
      import('lenis'),
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    if (isUnmounted) return;

    gsap.registerPlugin(ScrollTrigger);

    lenisInstance = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenisInstance.on('scroll', ScrollTrigger.update);

    const onTick = (time) => {
      lenisInstance?.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    tickerCleanup = () => {
      lenisInstance?.off?.('scroll', ScrollTrigger.update);
      gsap.ticker.remove(onTick);
      ScrollTrigger.refresh();
    };
  } catch {
    // Graceful fallback to native browser scrolling
  }
});

onBeforeUnmount(() => {
  isUnmounted = true;
  resetHomeChapterTheme();
  if (tickerCleanup) {
    tickerCleanup();
    tickerCleanup = null;
  }
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
});
</script>

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createMemoryHistory, createRouter } from 'vue-router';
import { culinaryImg } from '../utils/assets.js';
import {
  ARC_DISH_SLOTS,
  EDITORIAL_SET_SLOTS,
  FEATURED_ACCORDION_SLOTS,
  HERO_BACKDROP_SLOT,
  MEAL_ANATOMY_HOTSPOTS,
  MEAL_ANATOMY_TRAY_SLOT,
  STORY_QUOTE_SLOT,
  resolveCulinarySlotImage
} from '../data/culinaryShowcaseManifest.js';
import { setLocale } from '../i18n';
import CulinaryHeroArc from '../../components/editorial/CulinaryHeroArc.vue';
import EditorialDishModal from '../../components/editorial/EditorialDishModal.vue';
import EditorialSetExplorer from '../../components/editorial/EditorialSetExplorer.vue';
import MealAnatomyHotspots from '../../components/editorial/MealAnatomyHotspots.vue';
import FeaturedDishAccordion from '../../components/editorial/FeaturedDishAccordion.vue';

const ROOT = resolve(process.cwd());
const readRoot = (rel) => readFileSync(resolve(ROOT, rel), 'utf8');

async function renderSsr(Component, props = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }]
  });
  await router.push('/');
  await router.isReady();
  const app = createSSRApp(
    defineComponent({
      render() {
        return h(Component, props);
      }
    })
  );
  app.use(router);
  return renderToString(app);
}

describe('004 Culinary Editorial + Food Storytelling Home UI', () => {
  afterEach(() => {
    setLocale('vi');
  });

  it('culinaryImg() generates matching asset paths for Web (/) and Zalo Mini App (./)', () => {
    expect(culinaryImg('plate-01-ga-teriyaki.webp', '/')).toBe('/images/culinary/plate-01-ga-teriyaki.webp');
    expect(culinaryImg('/plate-02-ca-hoi-bo-chanh.webp', './')).toBe('./images/culinary/plate-02-ca-hoi-bo-chanh.webp');
    expect(culinaryImg('set-01-asia.webp', './')).toBe('./images/culinary/set-01-asia.webp');
  });

  it('culinaryShowcaseManifest defines 7 arc dishes, 3 Tet sets, 5 meal anatomy hotspots, 4 accordion slots and valid fallbackFigma files', () => {
    expect(ARC_DISH_SLOTS).toHaveLength(7);
    expect(EDITORIAL_SET_SLOTS).toHaveLength(3);
    expect(MEAL_ANATOMY_HOTSPOTS).toHaveLength(5);
    expect(FEATURED_ACCORDION_SLOTS).toHaveLength(4);

    // Cover all 3 branches Asia - Viet - West
    const branches = new Set(ARC_DISH_SLOTS.map((d) => d.branch));
    expect(branches).toEqual(new Set(['asia', 'viet', 'west']));

    for (const dish of ARC_DISH_SLOTS) {
      expect(dish.id).toBeTruthy();
      expect(dish.originTag_vi.trim().length).toBeGreaterThan(0);
      expect(dish.originTag_en.trim().length).toBeGreaterThan(0);
      expect(dish.name_vi.trim().length).toBeGreaterThan(0);
      expect(dish.name_en.trim().length).toBeGreaterThan(0);
      expect(dish.story_vi.trim().length).toBeGreaterThan(20);
      expect(dish.story_en.trim().length).toBeGreaterThan(20);
      expect(dish.chefNote_vi.trim().length).toBeGreaterThan(10);
      expect(dish.chefNote_en.trim().length).toBeGreaterThan(10);
      expect(dish.prepMinutes).toBeGreaterThan(0);
      expect(dish.nutrition.calories).toBeGreaterThan(0);
      expect(dish.nutrition.protein_g).toBeGreaterThan(0);
    }

    for (const set of EDITORIAL_SET_SLOTS) {
      expect(set.story_vi.trim().length).toBeGreaterThan(20);
      expect(set.story_en.trim().length).toBeGreaterThan(20);
      expect(set.dishes_vi).toHaveLength(5);
      expect(set.dishes_en).toHaveLength(5);
    }

    for (const spot of MEAL_ANATOMY_HOTSPOTS) {
      expect(spot.number).toMatch(/^0[1-5]$/);
      expect(spot.x).toBeGreaterThan(0);
      expect(spot.y).toBeGreaterThan(0);
      expect(spot.story_vi.trim().length).toBeGreaterThan(20);
      expect(spot.story_en.trim().length).toBeGreaterThan(20);
    }

    for (let i = 0; i < ARC_DISH_SLOTS.length; i += 1) {
      const current = ARC_DISH_SLOTS[i];
      const next = ARC_DISH_SLOTS[(i + 1) % ARC_DISH_SLOTS.length];
      expect(
        current.fallbackFigma,
        `Adjacent arc slots ${current.id} and ${next.id} share duplicate fallbackFigma ${current.fallbackFigma}`
      ).not.toBe(next.fallbackFigma);
    }
    expect(new Set(ARC_DISH_SLOTS.map((d) => d.fallbackFigma)).size).toBe(ARC_DISH_SLOTS.length);

    for (const fav of FEATURED_ACCORDION_SLOTS) {
      expect(ARC_DISH_SLOTS.some((d) => d.id === fav.arcDishId)).toBe(true);
      expect(['#173628', '#234F3A', '#2F6349', '#4A6B46']).toContain(fav.spineColor);
      expect(['#C43A14', '#543F18', '#F25A29', '#F89122']).not.toContain(fav.spineColor);
    }

    const allImageSlots = [
      HERO_BACKDROP_SLOT,
      STORY_QUOTE_SLOT,
      MEAL_ANATOMY_TRAY_SLOT,
      ...ARC_DISH_SLOTS,
      ...EDITORIAL_SET_SLOTS,
      ...FEATURED_ACCORDION_SLOTS
    ];

    for (const slot of allImageSlots) {
      expect(existsSync(resolve(ROOT, 'public/images/figma', slot.fallbackFigma)), `Missing figma fallback ${slot.fallbackFigma}`).toBe(true);
      expect(resolveCulinarySlotImage({ ...slot, ready: false }, '/')).toBe(`/images/figma/${slot.fallbackFigma}`);
      expect(resolveCulinarySlotImage({ ...slot, ready: true }, '/')).toBe(`/images/culinary/${slot.targetFile}`);
      expect(resolveCulinarySlotImage({ ...slot, ready: true }, './')).toBe(`./images/culinary/${slot.targetFile}`);
    }
  });

  it('SSR renders all 5 editorial components cleanly in both VI and EN without Vietnamese leakage in EN mode', async () => {
    const sampleDish = ARC_DISH_SLOTS[0];

    setLocale('vi');
    const heroVi = await renderSsr(CulinaryHeroArc);
    expect(heroVi).toContain('Mova Fresh');
    expect(heroVi).toContain('Gà áp chảo xốt Teriyaki mật ong');
    expect(heroVi).toContain('Chọn đặt nhanh');
    expect(heroVi).toContain('Câu chuyện &amp; Dinh dưỡng');

    const setsVi = await renderSsr(EditorialSetExplorer);
    expect(setsVi).toContain('Khám phá 3 Set Tết (Á – Việt – Âu)');
    expect(setsVi).toContain('Set 1 – Á (Q7)');
    expect(setsVi).toContain('Set 2 – Việt Thanh Vị');
    expect(setsVi).toContain('Set 3 – Âu Cơ Bản');

    const anatomyVi = await renderSsr(MealAnatomyHotspots);
    expect(anatomyVi).toContain('Cấu trúc hòa vị của một bữa ăn Mova Fresh');
    expect(anatomyVi).toContain('Thành phần 01 / 05');
    expect(anatomyVi).toContain('Đạm tuyển chọn sơ chế');
    expect(anatomyVi).toContain('Đang xem');
    expect(anatomyVi).toContain('Chọn');

    const accVi = await renderSsr(FeaturedDishAccordion);
    expect(accVi).toContain('Món được yêu thích');
    expect(accVi).toContain('Cá hồi áp chảo bơ chanh thảo mộc');
    expect(accVi).toContain('01 / 04');

    const modalVi = await renderSsr(EditorialDishModal, { dish: sampleDish });
    expect(modalVi).toContain('Câu chuyện vị giác');
    expect(modalVi).toContain('Thông tin dinh dưỡng');
    expect(modalVi).toContain('540');
    expect(modalVi).toContain('Chọn đặt nhanh (VietQR)');

    // Switch to English
    setLocale('en');
    const heroEn = await renderSsr(CulinaryHeroArc);
    expect(heroEn).toContain('Mova Fresh');
    expect(heroEn).toContain('Honey Teriyaki Pan-Seared Chicken');
    expect(heroEn).toContain('Quick order');
    expect(heroEn).toContain('Story &amp; Nutrition');
    expect(heroEn).not.toContain('Gà áp chảo');
    expect(heroEn).not.toContain('Chọn đặt nhanh');

    const setsEn = await renderSsr(EditorialSetExplorer);
    expect(setsEn).toContain('Explore 3 Signature Sets (Asian – Vietnamese – Western)');
    expect(setsEn).toContain('Set 1 – Asian Fusion (D7)');
    expect(setsEn).toContain('Set 2 – Refined Vietnamese');
    expect(setsEn).toContain('Set 3 – Bistro Western');
    expect(setsEn).not.toContain('Việt Thanh Vị');

    const anatomyEn = await renderSsr(MealAnatomyHotspots);
    expect(anatomyEn).toContain('The Flavor Architecture of a Mova Fresh Meal');
    expect(anatomyEn).toContain('Element 01 / 05');
    expect(anatomyEn).toContain('Portioned Chef Proteins');
    expect(anatomyEn).toContain('Viewing');
    expect(anatomyEn).toContain('Select');
    expect(anatomyEn).not.toContain('Đạm tuyển chọn');

    const accEn = await renderSsr(FeaturedDishAccordion);
    expect(accEn).toContain('Customer Favorites');
    expect(accEn).toContain('Pan-Seared Lemon Herb Salmon');
    expect(accEn).toContain('01 / 04');
    expect(accEn).not.toContain('Món được yêu thích');

    const modalEn = await renderSsr(EditorialDishModal, { dish: sampleDish });
    expect(modalEn).toContain('Flavor Story');
    expect(modalEn).toContain('Nutrition Facts');
    expect(modalEn).toContain('Quick Order (VietQR)');
    expect(modalEn).not.toContain('Thông tin dinh dưỡng');
  });

  it('Static scan: 5 editorial components + manifest have 0 forbidden words, 0 standalone MOVA, 0 setInterval, TDZ-safe declarations and prefers-reduced-motion', () => {
    const editorialVueFiles = [
      'src/components/editorial/CulinaryHeroArc.vue',
      'src/components/editorial/EditorialDishModal.vue',
      'src/components/editorial/EditorialSetExplorer.vue',
      'src/components/editorial/MealAnatomyHotspots.vue',
      'src/components/editorial/FeaturedDishAccordion.vue'
    ];
    const allTargets = [...editorialVueFiles, 'src/shared/data/culinaryShowcaseManifest.js'];

    const forbiddenRe =
      /Đắk Lắk|Đak Lak|Daklak|Cư M'gar|Buôn Đôn|Chư Sê|Krông Búk|Đà Lạt|Tây Nguyên|cao nguyên|HelloFresh|Thổ nhưỡng|\bTerroir\b|Fresh Credit|900\.000|trả trước|4 tuần|Ngăn mát|Ngăn đông|\bCOD\b|\bwallet\b|e-wallet|ví điện tử|nạp tiền tự do|gói xốt công thức|bơ sáp 034|250k|freeship|lãi suất|8 tiếng|leave\s+at\s+(?:the\s+)?door|để\s+trước\s+cửa/i;

    for (const rel of allTargets) {
      const raw = readRoot(rel);
      expect(raw, `${rel} contains setInterval`).not.toMatch(/setInterval\s*\(/);
      expect(raw, `${rel} contains forbidden term`).not.toMatch(forbiddenRe);
      expect(raw, `${rel} contains customer-facing AI`).not.toMatch(/\bAI\b/);

      const strippedComments = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(strippedComments, `${rel} has standalone MOVA without Fresh`).not.toMatch(/\bMOVA\b(?!\s+FRESH)/i);
    }

    for (const rel of editorialVueFiles) {
      const raw = readRoot(rel);
      expect(raw, `${rel} missing prefers-reduced-motion`).toContain('prefers-reduced-motion');
    }

    // Check EditorialDishModal TDZ declaration order & listener cleanup
    const modalRaw = readRoot('src/components/editorial/EditorialDishModal.vue');
    expect(modalRaw).toContain('removeEventListener');
    const modalScript = modalRaw.match(/<script setup>([\s\S]*?)<\/script>/)?.[1] || '';
    expect(modalScript.indexOf('const selectedScale = ref(')).toBeLessThan(modalScript.indexOf('watch('));
  });

  it('005 Botanical Forest & Warm Cream harmony + GPU editorial motion across Home sections and 3D stages', () => {
    const tokensRaw = readRoot('src/assets/styles/tokens.css');
    for (const tokenPair of [
      '--editorial-forest-deep: #11261C',
      '--editorial-forest: #173628',
      '--editorial-pine: #234F3A',
      '--editorial-emerald: #087A4D',
      '--editorial-emerald-bright: #0B9C63',
      '--editorial-mint: #34D399',
      '--editorial-mint-glow: #6EE7B7',
      '--editorial-mint-soft: #E6F4EC',
      '--editorial-sage: #3E5247',
      '--editorial-olive: #4A6B46'
    ]) {
      expect(tokensRaw).toContain(tokenPair);
    }

    // ClosingInviteSection: botanical forest card, zero carrot-red background
    const closingRaw = readRoot('src/components/store/ClosingInviteSection.vue');
    expect(closingRaw).toContain('#173628');
    expect(closingRaw).toContain('#11261C');
    expect(closingRaw).toContain('#6EE7B7');
    expect(closingRaw).not.toMatch(/#F25A29|--warm-carrot/i);

    // HighlandRoute3D & HighlandStorySection: botanical cold-chain terrain, zero brown #423011 / carrot #F25A29
    const route3dRaw = readRoot('src/components/store/HighlandRoute3D.vue');
    expect(route3dRaw).toContain('#0F261C');
    expect(route3dRaw).toContain('#1E4A36');
    expect(route3dRaw).toContain('#34D399');
    expect(route3dRaw).toContain('0x34D399');
    expect(route3dRaw).toContain('0x0B9C63');
    expect(route3dRaw).not.toMatch(/#423011|#543F18|#F25A29|0xF25A29/i);

    const highlandStoryRaw = readRoot('src/components/store/HighlandStorySection.vue');
    expect(highlandStoryRaw).toContain('--editorial-forest-deep');
    expect(highlandStoryRaw).toContain('--editorial-emerald');
    expect(highlandStoryRaw).toContain('#34D399');
    expect(highlandStoryRaw).not.toMatch(/#543F18|#F25A29|#F89122/i);

    // MovaBoxWebGL, MovaBox3D & BoxInsideSection: botanical forest cooler shell + mint accents
    const boxWebglRaw = readRoot('src/components/store/MovaBoxWebGL.vue');
    expect(boxWebglRaw).toContain('#173628');
    expect(boxWebglRaw).toContain('#11261C');
    expect(boxWebglRaw).toContain('#34D399');
    expect(boxWebglRaw).toContain('0x173628');
    expect(boxWebglRaw).not.toMatch(/#F89122|0xF89122|#F25A29|0xF25A29/i);

    const box25dRaw = readRoot('src/components/store/MovaBox3D.vue');
    expect(box25dRaw).toContain('#173628');
    expect(box25dRaw).toContain('#6EE7B7');
    expect(box25dRaw).not.toMatch(/#352A1D|#D9AF08|#F25A29/i);

    const boxInsideRaw = readRoot('src/components/store/BoxInsideSection.vue');
    expect(boxInsideRaw).toContain('--editorial-forest');
    expect(boxInsideRaw).toContain('--editorial-emerald');
    expect(boxInsideRaw).not.toMatch(/#543F18|#F25A29|#F89122/i);

    // MealPhilosophySection, FiveFlavorFlood3D & FaqSection
    const philosophyRaw = readRoot('src/components/store/MealPhilosophySection.vue');
    expect(philosophyRaw).toContain('--editorial-forest');
    expect(philosophyRaw).toContain('0x34D399');
    expect(philosophyRaw).not.toMatch(/#F25A29|#F89122/i);

    const flood3dRaw = readRoot('src/components/store/FiveFlavorFlood3D.vue');
    expect(flood3dRaw).toContain('0x34D399');
    expect(flood3dRaw).toContain('0x173628');

    const faqRaw = readRoot('src/components/store/FaqSection.vue');
    expect(faqRaw).toContain('--editorial-emerald');
    expect(faqRaw).toContain('--editorial-sage');

    // Header (.is-warm-home), LangSwitcher, AppFooter, FloatingZaloBtn, QuickOrderSection
    const headerRaw = readRoot('src/components/common/AppHeader.vue');
    const warmHeaderBlock = headerRaw.slice(headerRaw.indexOf('.hdr.is-warm-home'));
    expect(warmHeaderBlock).toContain('--editorial-forest');
    expect(warmHeaderBlock).toContain('--editorial-emerald');
    expect(warmHeaderBlock).toContain('--editorial-mint');
    expect(warmHeaderBlock).not.toMatch(/#C43A14|#F25A29|#F89122/i);

    const zaloRaw = readRoot('src/components/common/FloatingZaloBtn.vue');
    const warmZaloBlock = zaloRaw.slice(zaloRaw.indexOf('.float-help.is-warm-home'));
    expect(warmZaloBlock).toContain('--editorial-forest');
    expect(warmZaloBlock).toContain('--editorial-emerald');
    expect(warmZaloBlock).toContain('--editorial-mint-glow');
    expect(warmZaloBlock).not.toMatch(/#F89122|#F25A29/i);

    const footerRaw = readRoot('src/components/common/AppFooter.vue');
    const warmFooterBlock = footerRaw.slice(footerRaw.indexOf('.site-footer.is-warm-home'));
    expect(warmFooterBlock).toContain('--editorial-forest-deep');
    expect(warmFooterBlock).toContain('--editorial-mint-glow');
    expect(warmFooterBlock).not.toMatch(/#F89122|#F25A29|#543F18/i);

    const quickOrderRaw = readRoot('src/components/quick-order/QuickOrderSection.vue');
    expect(quickOrderRaw).toContain('--editorial-emerald');
    expect(quickOrderRaw).toContain('--editorial-forest');
    expect(quickOrderRaw).toContain('text-wrap: balance');
    expect(quickOrderRaw).toContain('prefers-reduced-motion');

    // Editorial motion (<Transition>, radar pulse, balanced headings, reduced-motion safety)
    const heroArcRaw = readRoot('src/components/editorial/CulinaryHeroArc.vue');
    const setExplorerRaw = readRoot('src/components/editorial/EditorialSetExplorer.vue');
    const anatomyRaw = readRoot('src/components/editorial/MealAnatomyHotspots.vue');
    const accordionRaw = readRoot('src/components/editorial/FeaturedDishAccordion.vue');
    const dishModalRaw = readRoot('src/components/editorial/EditorialDishModal.vue');

    expect(heroArcRaw).toContain('<Transition name="arc-caption-swap" mode="out-in">');
    expect(heroArcRaw).toContain('arcPlateFloat');
    expect(anatomyRaw).toContain('<Transition name="anatomy-swap" mode="out-in">');
    expect(anatomyRaw).toContain('anatomyPulse');
    expect(anatomyRaw).toContain('max-width: 820px');
    expect(accordionRaw).toContain('<Transition');
    expect(accordionRaw).toContain('name="fda-panel-fade"');
    expect(dishModalRaw).toContain('modalCardPop');

    for (const raw of [heroArcRaw, setExplorerRaw, anatomyRaw, accordionRaw, dishModalRaw]) {
      expect(raw).toContain('text-wrap: balance');
      expect(raw).toContain('prefers-reduced-motion');
    }
  });
});

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cutoutImg, figmaImg, STUDIO_CUTOUTS } from '../utils/assets';

const ROOT = resolve(process.cwd());
const readRoot = (p) => readFileSync(resolve(ROOT, p), 'utf8');

describe('Figma DFL24 Design Tokens, Contrast & Storytelling Home', () => {
  it('tokens.css không có biến tự tham chiếu vòng lặp, đồng bộ Fraunces + Be Vietnam Pro và đủ token tương phản', () => {
    const css = readRoot('src/assets/styles/tokens.css');

    // Chống tuyệt đối lỗi cyclic CSS custom property (--foo: var(--foo))
    const cyclic = [...css.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*var\(\s*\1\s*\)/g)];
    expect(cyclic).toEqual([]);

    expect(css).toContain("'Be Vietnam Pro'");
    expect(css).toContain("'Fraunces'");

    for (const token of [
      '--green-d:',
      '--forest:',
      '--harvest-gold:',
      '--red-orange-d:',
      '--cream:',
      '--cream-warm:',
      '--sand:',
      '--warm-orange: #F89122',
      '--warm-carrot: #F25A29',
      '--warm-green: #0B9C63',
      '--warm-brown: #543F18',
      '--warm-cream: #F9F7EC',
      '--warm-ink: #18201B',
      '--text-on-primary:',
      '--text-on-accent:',
      '--text-on-dark:',
      '--text-on-yellow:',
      '--font:',
      '--font-display:',
      '--text-hero:',
      '--text-h2:',
      '--text-h3:',
      '--text-lead:',
      '--text-body:',
      '--text-meta:',
      '--text-micro:',
      '--shadow-sm:',
      '--shadow-md:',
      '--shadow-lg:'
    ]) {
      expect(css).toContain(token);
    }

    const svgBox = readRoot('public/images/figma/box-coldbox-insulated.svg');
    expect(svgBox).not.toContain('font-family="sans-serif"');
  });

  it('index.html, ops.html và scripts/zmp-build.mjs tải đồng bộ Fraunces + Be Vietnam Pro', () => {
    for (const rel of ['index.html', 'ops.html', 'scripts/zmp-build.mjs']) {
      const text = readRoot(rel);
      expect(text).toContain('Fraunces');
      expect(text).toContain('Be+Vietnam+Pro');
      expect(text).not.toContain('Playfair+Display');
      expect(text).not.toContain('Epilogue');
    }
  });

  it('figmaImg() tạo đúng URL tương thích cả Web (/) và Zalo Mini App (./)', () => {
    expect(figmaImg('meal-mam-com-viet.webp', '/')).toBe('/images/figma/meal-mam-com-viet.webp');
    expect(figmaImg('/produce-basket-cutout.png', './')).toBe('./images/figma/produce-basket-cutout.png');
  });

  it('Mọi file ảnh được tham chiếu trên / và /plans đều tồn tại trong public/images/figma/', () => {
    const filesToCheck = [
      'src/components/store/HeroSection.vue',
      'src/components/store/HighlandStorySection.vue',
      'src/components/store/WeeklyShowcaseSection.vue',
      'src/components/store/MovaBox3D.vue',
      'src/components/plans/StepAbout.vue'
    ];

    for (const rel of filesToCheck) {
      const code = readRoot(rel);
      expect(code).not.toMatch(/unsplash\.com|mixkit\.co/i);
      const refs = [...code.matchAll(/figmaImg\(\s*'([^']+)'\s*\)/g)].map((m) => m[1]);
      expect(refs.length).toBeGreaterThan(0);
      for (const fileName of refs) {
        expect(existsSync(resolve(ROOT, 'public/images/figma', fileName))).toBe(true);
      }
    }
  });

  it('MovaBox3D, use3dTilt, useScrollReveal & HeroSection hỗ trợ an toàn ZMP và prefers-reduced-motion', () => {
    const box = readRoot('src/components/store/MovaBox3D.vue');
    expect(box).toContain('isZaloMiniApp');
    expect(box).toContain('prefers-reduced-motion');
    expect(box).toContain('(animation-timeline: view()) and (animation-range: entry)');
    expect(box).not.toContain('Ngăn mát');
    expect(box).not.toContain('Ngăn đông');

    const tilt = readRoot('src/composables/use3dTilt.js');
    expect(tilt).toContain('isZaloMiniApp');
    expect(tilt).toContain('prefers-reduced-motion');

    const reveal = readRoot('src/composables/useScrollReveal.js');
    expect(reveal).toContain('isZaloMiniApp');
    expect(reveal).toContain('prefers-reduced-motion');

    const hero = readRoot('src/components/store/HeroSection.vue');
    expect(hero).toContain('prefers-reduced-motion');
    expect(hero).toContain('hero-backdrop-display');
    expect(hero).toContain('HeroArtifact3D');
    expect(hero).not.toContain('produce-basket-cutout');
    expect(hero).not.toContain('depth-seal');
  });

  it('Chương 2 (MealPhilosophySection) triển khai đầy đủ tablist 5 màu tràn nền chuẩn ARIA & dữ liệu thật catalog.js', () => {
    const src = readRoot('src/components/store/MealPhilosophySection.vue');
    expect(src).toContain('role="tablist"');
    expect(src).toContain('role="tab"');
    expect(src).toContain('role="tabpanel"');
    expect(src).toContain('aria-selected');
    expect(src).toContain('ArrowRight');
    expect(src).toContain('ArrowLeft');
    expect(src).toContain('Home');
    expect(src).toContain('End');
    for (const id of ['protein', 'veg', 'soup', 'carb', 'dessert']) {
      expect(src).toContain(`id: '${id}'`);
    }
    for (const theme of ['carrot', 'green', 'orange', 'brown', 'cream']) {
      expect(src).toContain(`theme: '${theme}'`);
    }
    expect(src).toContain("from '../../shared/data/catalog'");
    expect(src).toContain('.grams');
    expect(src).not.toContain('.packGrams');

    const showcase = readRoot('src/components/store/WeeklyShowcaseSection.vue');
    expect(showcase).toContain('recipeFor');
    expect(showcase).not.toContain('cook_minutes');
  });

  it('Trang chủ storytelling không chứa từ khóa fintech, AI, HelloFresh, Thổ nhưỡng/Terroir hay hướng dẫn ngăn mát/đông', () => {
    const homeFiles = [
      'src/views/HomeView.vue',
      'src/components/store/HeroSection.vue',
      'src/components/store/HeroArtifact3D.vue',
      'src/components/store/MealPhilosophySection.vue',
      'src/components/store/FiveFlavorFlood3D.vue',
      'src/components/store/HighlandStorySection.vue',
      'src/components/store/BoxInsideSection.vue',
      'src/components/store/MovaBox3D.vue',
      'src/components/store/WeeklyShowcaseSection.vue',
      'src/components/store/ClosingInviteSection.vue',
      'src/components/store/FaqSection.vue'
    ];

    for (const rel of homeFiles) {
      const code = readRoot(rel);
      const visibleTemplate = code.match(/<template>[\s\S]*<\/template>/)?.[0] || '';
      const scriptCopy = code.match(/<script setup>[\s\S]*<\/script>/)?.[0] || '';
      const combined = `${visibleTemplate}\n${scriptCopy}`;

      expect(combined).not.toMatch(/Fresh Credit|900\.000|trả trước|4 tuần|chốt sổ|NĐ 52\/2024|HelloFresh|Thổ nhưỡng|\bTerroir\b|Ngăn mát|Ngăn đông/i);
      expect(visibleTemplate).not.toMatch(/\bAI\b/);
    }

    const showcase = readRoot('src/components/store/WeeklyShowcaseSection.vue');
    const showcaseTemplate = (showcase.match(/<template>[\s\S]*<\/template>/)?.[0] || '').replace(/<!--[\s\S]*?-->/g, '');
    expect(showcase).toContain('DishDetailModal');
    expect(showcase).toContain('dish-tile');
    expect(showcaseTemplate).not.toContain('Chi tiết');
  });

  it('Tông Warm Full-Bleed chỉ khóa ở / thông qua .home-warm-3d; Chương 2 chuẩn chính tả danh từ riêng; Chương 5 khớp ảnh thật 100%', () => {
    const appSrc = readRoot('src/App.vue');
    expect(appSrc).toContain('isHomeRoute');
    expect(appSrc).toContain('home-warm-3d');

    const headerSrc = readRoot('src/components/common/AppHeader.vue');
    expect(headerSrc).toContain('is-warm-home');

    const zaloBtnSrc = readRoot('src/components/common/FloatingZaloBtn.vue');
    expect(zaloBtnSrc).toContain('is-warm-home');

    // Kiểm tra danh từ riêng tiếng Việt không bị .name.toLowerCase() trên trang chủ
    for (const rel of [
      'src/components/store/HeroSection.vue',
      'src/components/store/MealPhilosophySection.vue',
      'src/components/store/HighlandStorySection.vue',
      'src/components/store/BoxInsideSection.vue',
      'src/components/store/WeeklyShowcaseSection.vue',
      'src/components/store/ClosingInviteSection.vue',
      'src/components/store/FaqSection.vue'
    ]) {
      const src = readRoot(rel);
      expect(src).not.toMatch(/\.name\.toLowerCase\(\)/);
      expect(src).not.toMatch(/Đắk Lạt|đắk lạt|đắk lắk|đà lạt|nam bộ|tây nguyên|vũng tàu|chư sê|buôn đôn|cư m'gar/);
    }

    // Chú thích ảnh Hero khớp đúng ảnh thật (qua hệ thống i18n)
    const heroSrc = readRoot('src/components/store/HeroSection.vue');
    const homeViSrc = readRoot('src/shared/i18n/locales/vi/home.js');
    const commonViSrc = readRoot('src/shared/i18n/locales/vi/common.js');
    expect(heroSrc).toContain("t('home.hero.medallionAlt')");
    expect(homeViSrc).toContain('rau củ luộc theo mùa, gỏi trộn đậu phộng');

    // DishDetailModal giữ chữ tối sắc nét khi mở từ trang chủ nền tối
    const modalSrc = readRoot('src/components/modals/DishDetailModal.vue');
    expect(modalSrc).toContain('color: var(--ink-dark');
    expect(modalSrc).not.toContain('brandName.value');

    // Chương 5 tuyệt đối không gắn ảnh cá hồi/hộp salad/nĩa cho món cơm Việt
    const showcase = readRoot('src/components/store/WeeklyShowcaseSection.vue');
    expect(showcase).not.toContain('brand-salmon-plate');
    expect(showcase).not.toContain('brand-chef-bowls');
    expect(showcase).not.toContain('fork-fresh-bite');
    expect(showcase).toContain('meal-mam-com-viet.webp');
    expect(showcase).toContain('meal-ga-nuong-mat-ong.webp');

    // Chương 7 FAQ bỏ dấu '&'
    const faqSrc = readRoot('src/components/store/FaqSection.vue');
    expect(faqSrc).toContain("t('home.faq.title')");
    expect(homeViSrc).toContain('nguyên liệu và cách nấu');

    // Bộ ảnh tách nền studio cutouts tồn tại đủ 16 file WebP <= 150 KB (extras <= 120 KB) & Chương 2 khớp catalog.js
    const allCutouts = Object.values(STUDIO_CUTOUTS);
    expect(allCutouts.length).toBe(16);
    for (const cut of allCutouts) {
      const fullPath = resolve(ROOT, 'public/images/cutouts', cut);
      expect(existsSync(fullPath)).toBe(true);
      expect(statSync(fullPath).size).toBeLessThanOrEqual(150 * 1024);
      expect(cutoutImg(cut, '/')).toBe(`/images/cutouts/${cut}`);
    }
    for (const extraCut of ['mova-sauce-pouch.webp', 'ing-rice-stalks.webp', 'ing-pandan.webp', 'ing-lychee-branch.webp', 'ing-mint.webp']) {
      expect(statSync(resolve(ROOT, 'public/images/cutouts', extraCut)).size).toBeLessThanOrEqual(120 * 1024);
    }
    expect(statSync(resolve(ROOT, 'public/images/cutouts/mova-sauce-pouch.webp')).size).toBeLessThanOrEqual(90 * 1024);

    const hero3dSrc = readRoot('src/components/store/HeroArtifact3D.vue');
    expect(hero3dSrc).not.toContain('buildMovaSaucePouch');
    expect(hero3dSrc).toContain('STUDIO_CUTOUTS.saucePouch');

    const flood3dSrc = readRoot('src/components/store/FiveFlavorFlood3D.vue');
    expect(flood3dSrc).not.toContain('buildMovaSaucePouch');
    expect(flood3dSrc).not.toContain('buildCulinaryAccentMeshes');
    expect(flood3dSrc).toContain('STUDIO_CUTOUTS.riceStalks');
    expect(flood3dSrc).toContain('STUDIO_CUTOUTS.pandan');
    expect(flood3dSrc).toContain('STUDIO_CUTOUTS.lycheeBranch');
    expect(flood3dSrc).toContain('STUDIO_CUTOUTS.mint');

    const floodSrc = readRoot('src/components/store/MealPhilosophySection.vue');
    expect(floodSrc).toContain("t('home.philosophy.parts.soup.sauceLine')");
    expect(homeViSrc).toContain('Sườn non & bí đỏ sơ chế chuẩn bữa');
    expect(floodSrc).not.toContain('Xốt Canh hầm Đắk Lắk');
    expect(floodSrc).not.toContain('Xốt Canh Chua Nam Bộ');
    expect(floodSrc).not.toContain('flood-backdrop-word');

    // ZMP ẩn chất bán gói
    const bnavSrc = readRoot('src/components/common/ZmpBottomNav.vue');
    expect(bnavSrc).toContain("t('nav.plansZmp')");
    expect(commonViSrc).toContain('Thiết kế bữa');
    expect(bnavSrc).not.toContain('Thiết kế gói');
    expect(headerSrc).toContain("t('nav.menus')");
    expect(commonViSrc).toContain('Thực đơn tuần');
    expect(headerSrc).not.toContain('Đặt gói');
  });

  it('Định vị thương hiệu trên /: 0 Đắk Lắk/cao nguyên, 0 MOVA/Mova đứng một mình & đủ Animation chuẩn Awwwards', () => {
    const homeBrandFiles = [
      'src/views/HomeView.vue',
      'src/components/store/HeroSection.vue',
      'src/components/store/HeroArtifact3D.vue',
      'src/components/store/MealPhilosophySection.vue',
      'src/components/store/FiveFlavorFlood3D.vue',
      'src/components/store/HighlandStorySection.vue',
      'src/components/store/HighlandRoute3D.vue',
      'src/components/store/BoxInsideSection.vue',
      'src/components/store/MovaBoxWebGL.vue',
      'src/components/store/MovaBox3D.vue',
      'src/components/store/WeeklyShowcaseSection.vue',
      'src/components/store/ClosingInviteSection.vue',
      'src/components/store/FaqSection.vue',
      'src/components/common/FloatingZaloBtn.vue',
    ];

    for (const rel of homeBrandFiles) {
      const code = readRoot(rel);
      const visibleTemplate = (code.match(/<template>[\s\S]*<\/template>/)?.[0] || '').replace(/<!--[\s\S]*?-->/g, '');
      const scriptBlock = (code.match(/<script setup>[\s\S]*<\/script>/)?.[0] || '')
        .replace(/\/\/.*$/gm, '')
        .replace(/\/\*[\s\S]*?\*\//g, '');

      // 1. 0 xuất hiện của Đắk Lắk / địa danh vùng cao / cao nguyên trên các component /
      const sourceText = `${visibleTemplate}\n${scriptBlock}`;
      expect(sourceText, `${rel} vẫn còn từ khóa cao nguyên/Đắk Lắk`).not.toMatch(
        /Đắk Lắk|Đak Lak|Daklak|Cư M'gar|Buôn Đôn|Chư Sê|Krông Búk|cao nguyên|Tây Nguyên/i,
      );

      // 2. 0 xuất hiện của MOVA / Mova đứng một mình không có Fresh theo sau trong văn bản hiển thị
      const templateUserText = visibleTemplate
        .replace(/<style[\s\S]*?<\/style>/g, '')
        .replace(/\b(?:class|id|ref|key|for|to|href|aria-labelledby|aria-controls|v-[a-z-]+|:[a-zA-Z0-9_-]+|@[a-zA-Z0-9_.-]+)="[^"]*"/g, '');
      const quotedCopyLiterals = [...scriptBlock.matchAll(/'([^'\\\n]+)'|`([^`\\]+)`/g)]
        .map((m) => m[1] || m[2] || '')
        .filter((s) => !s.includes('.webp') && !s.includes('.glb') && !s.startsWith('#') && !s.startsWith('.'));

      const userFacing = [templateUserText, ...quotedCopyLiterals].join('\n');
      expect(userFacing, `${rel} vẫn còn MOVA/Mova đứng lẻ không kèm Fresh`).not.toMatch(
        /\bMOVA\b(?!\s+FRESH)/i,
      );
    }

    // Kiểm tra đúng copywriting chuỗi lạnh & Mova Fresh trên từng điểm chạm chính
    const heroSrc = readRoot('src/components/store/HeroSection.vue');
    const homeViSrc = readRoot('src/shared/i18n/locales/vi/home.js');
    expect(heroSrc).toContain("t('home.hero.eyebrow')");
    expect(heroSrc).toContain("t('home.hero.titleLine1')");
    expect(heroSrc).toContain("t('home.hero.titleLine2')");
    expect(homeViSrc).toContain('TỪ NÔNG TRẠI SẠCH → GIAN BẾP NHÀ BẠN');
    expect(homeViSrc).toContain('CHUẨN VỊ CƠM NHÀ');
    expect(heroSrc).toContain('display-line-inner');
    expect(heroSrc).toContain('useMagneticHover');

    const storySrc = readRoot('src/components/store/HighlandStorySection.vue');
    expect(storySrc).toContain("t('home.story.eyebrow')");
    expect(storySrc).toContain("t('home.story.chefQuoteLabel')");
    expect(homeViSrc).toContain('03 · CHUỖI LẠNH KHÉP KÍN 0–4°C');
    expect(homeViSrc).toContain('BẾP TRƯỞNG MOVA FRESH');
    expect(storySrc).not.toContain('Bếp trưởng MOVA</p>');

    const boxWebGlSrc = readRoot('src/components/store/MovaBoxWebGL.vue');
    expect(boxWebGlSrc).toContain("t('home.box.box3d.frontStamp')");
    expect(boxWebGlSrc).toContain("t('home.box.box3d.webglSauceTag')");
    expect(homeViSrc).toContain('CHUỖI LẠNH TẬN BẾP · 0–4°C');
    expect(homeViSrc).toContain('MOVA FRESH · XỐT CHUẨN VỊ');

    const headerSrc = readRoot('src/components/common/AppHeader.vue');
    expect(headerSrc).toContain('home-scroll-progress');
    expect(headerSrc).toContain('animation-timeline: scroll');

    const faqSrc = readRoot('src/components/store/FaqSection.vue');
    expect(faqSrc).toContain('grid-template-rows: 1fr');
    expect(faqSrc).toContain('cubic-bezier(0.34, 1.56, 0.64, 1)');
  });

  it('Đồng bộ Hệ thống Thiết kế Figma & Thương hiệu Mova Fresh toàn site (tokens, typography, touch >= 44px, 0 Đắk Lắk marketing)', () => {
    // 1. Tokens & Styles toàn site không có biến tự tham chiếu và đủ token 6 màu + 7 bậc chữ + 4 bậc bo góc
    for (const cssPath of ['src/assets/styles/tokens.css', 'src/ops/ops-factory.css', 'src/ops/ops-finance.css']) {
      const css = readRoot(cssPath);
      const cyclic = [...css.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*var\(\s*\1\s*(?:,|\))/g)];
      expect(cyclic, `${cssPath} có biến CSS vòng lặp`).toEqual([]);
    }

    const tokensCss = readRoot('src/assets/styles/tokens.css');
    for (const reqToken of [
      '--bg: #F9F7EC',
      '--ink: #18201B',
      '--brand: #0B9C63',
      '--accent: #F25A29',
      '--border: rgba(24, 32, 27, 0.1)',
      '--text-xs:',
      '--text-sm:',
      '--text-base:',
      '--text-md:',
      '--text-lg:',
      '--text-xl:',
      '--text-display:',
      '--radius-sm: 10px',
      '--radius-md: 16px',
      '--radius-lg: 24px',
      '--radius-pill: 9999px'
    ]) {
      expect(tokensCss).toContain(reqToken);
    }

    const mainCss = readRoot('src/assets/styles/main.css');
    expect(mainCss).toContain('max-width: 1240px');
    expect(mainCss).toContain('clamp(16px, 4vw, 40px)');
    expect(mainCss).toMatch(/\.modal h1[\s\S]*?--font-display/);
    expect(mainCss).toMatch(/\.btn\.sm[\s\S]*?min-height:\s*44px/);
    expect(mainCss).toMatch(/\.stepper button[\s\S]*?min-width:\s*44px[\s\S]*?height:\s*44px/);
    expect(mainCss).toMatch(/\.sheet-x[\s\S]*?width:\s*44px[\s\S]*?height:\s*44px/);

    // 2. HTML titles & pure catalog data đồng bộ Mova Fresh + bỏ định vị vùng núi
    expect(readRoot('index.html')).toContain('<title>Mova Fresh');
    expect(readRoot('ops.html')).toContain('<title>Mova Fresh Vận hành</title>');

    const catalogSrc = readRoot('src/shared/data/catalog.js');
    const dishesSlice = catalogSrc.slice(catalogSrc.indexOf('export const DISHES'));
    expect(dishesSlice).not.toMatch(/Đắk Lắk|Tây Nguyên|cao nguyên|Cư M'gar|Chư Sê|Buôn Đôn|Krông Búk|Ea Kar|Đà Lạt/i);
    expect(readRoot('src/shared/data/recipes.js')).not.toMatch(/Chư Sê|Đắk Lắk|Tây Nguyên|cao nguyên/i);

    // 3. Toàn bộ trang khách, modal, plans, account không còn MOVA/Mova đứng lẻ & không còn định vị vùng cao
    const customerFiles = [
      'src/components/common/AppHeader.vue',
      'src/components/common/AppFooter.vue',
      'src/components/common/NotificationDrawer.vue',
      'src/components/modals/DishDetailModal.vue',
      'src/components/modals/FactoryMenuModal.vue',
      'src/components/modals/LoginModal.vue',
      'src/components/modals/TopupModal.vue',
      'src/components/modals/SeasonalOfferModal.vue',
      'src/views/MenusView.vue',
      'src/views/FaqView.vue',
      'src/views/TermsView.vue',
      'src/views/RefundPolicyView.vue',
      'src/views/PrivacyView.vue',
      'src/views/QrTraceView.vue',
      'src/views/DesignSystemView.vue',
      'src/views/PlansView.vue',
      'src/views/DashboardView.vue',
      'src/components/plans/StepAbout.vue',
      'src/components/plans/StepMenu.vue',
      'src/components/plans/StepCheckout.vue',
      'src/components/plans/checkout/CheckoutDeliverySection.vue',
      'src/components/plans/checkout/CheckoutFaqSection.vue',
      'src/components/plans/checkout/CheckoutPayBar.vue',
      'src/components/plans/checkout/CheckoutPaymentSection.vue',
      'src/components/plans/checkout/CheckoutRecipientSection.vue',
      'src/components/plans/checkout/CheckoutTermsSection.vue',
      'src/components/plans/checkout/CheckoutVoucherCard.vue',
      'src/components/plans/StepDone.vue',
      'src/components/plans/PriceBlock.vue',
      'src/components/plans/MealCard.vue',
      'src/components/plans/ExpressPanel.vue',
      'src/components/store/AiAgentsPanel.vue',
      'src/components/dashboard/CreditTab.vue',
      'src/components/dashboard/RenewCard.vue',
      'src/components/dashboard/RewardsTab.vue',
      'src/components/dashboard/SupportPanel.vue',
      'src/components/dashboard/SkipSheet.vue',
      'src/components/dashboard/WeekCard.vue',
      'src/components/dashboard/WeeksTab.vue',
      'src/components/dashboard/StopPlanSheet.vue',
      'src/components/dashboard/LinkCardSheet.vue',
      'src/components/dashboard/MealChangeSheet.vue',
      'src/components/dashboard/ProfileTab.vue'
    ];

    for (const rel of customerFiles) {
      const code = readRoot(rel);
      const visibleTemplate = (code.match(/<template>[\s\S]*<\/template>/)?.[0] || '').replace(/<!--[\s\S]*?-->/g, '');
      const templateUserText = visibleTemplate
        .replace(/<style[\s\S]*?<\/style>/g, '')
        .replace(/(?:\b(?:class|id|ref|key|for|to|href|placeholder|aria-[a-z-]+|v-[a-z-]+)|[:@][a-zA-Z0-9_.-]+)="[^"]*"/g, '');

      expect(templateUserText, `${rel} template vẫn còn MOVA/Mova đứng lẻ`).not.toMatch(/\bMOVA\b(?!\s+FRESH)/i);
      expect(templateUserText, `${rel} template vẫn còn từ khóa cao nguyên/Tây Nguyên/vùng núi`).not.toMatch(
        /Cư M'gar|Buôn Đôn|Chư Sê|Krông Búk|Ea Kar|cao nguyên|Tây Nguyên|cơm núi|đặc sản Đắk Lắk|nhà máy Đắk Lắk|xưởng Đắk Lắk/i
      );

      // Cho phép địa chỉ xưởng sản xuất thực tế trong khối Liên hệ của TermsView / AppFooter (ngoài /)
      if (rel !== 'src/views/TermsView.vue' && rel !== 'src/components/common/AppFooter.vue' && rel !== 'src/components/modals/DishDetailModal.vue') {
        expect(code, `${rel} vẫn còn nhắc Đắk Lắk`).not.toMatch(/Đắk Lắk|Đak Lak/i);
      }
    }

    // 4. Toàn bộ module trong src/shared/domain/ không còn MOVA/Mova đứng lẻ không kèm Fresh trong thông báo / chuỗi hiển thị
    const domainDir = resolve(ROOT, 'src/shared/domain');
    const domainFiles = readdirSync(domainDir)
      .filter((name) => name.endsWith('.js'))
      .sort()
      .map((name) => `src/shared/domain/${name}`);
    expect(domainFiles.length).toBeGreaterThan(0);

    for (const rel of domainFiles) {
      const code = readRoot(rel)
        .replace(/\/\/.*$/gm, '')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      const literals = [...code.matchAll(/'([^'\\\n]+)'|"([^"\\\n]+)"|`([^`\\]+)`/g)]
        .map((m) => m[1] || m[2] || m[3] || '')
        .filter((s) => !/^mova_[a-z0-9_]+$/i.test(s) && !s.startsWith('MOVA-TRACE-'));
      expect(literals.join('\n'), `${rel} vẫn còn MOVA/Mova đứng lẻ không kèm Fresh`).not.toMatch(/\bMOVA\b(?!\s+FRESH)/i);
    }

    // 5. Mở rộng kiểm tra thương hiệu sang src/stores/, src/shared/api/, và src/ops/
    const walkSourceFiles = (dirRel) => {
      const out = [];
      const stack = [dirRel];
      while (stack.length) {
        const cur = stack.pop();
        for (const ent of readdirSync(resolve(ROOT, cur), { withFileTypes: true })) {
          const child = `${cur}/${ent.name}`;
          if (ent.isDirectory()) {
            if (ent.name !== '__tests__') stack.push(child);
          } else if (ent.name.endsWith('.js') || ent.name.endsWith('.vue')) {
            out.push(child);
          }
        }
      }
      return out.sort();
    };

    for (const dirRel of ['src/stores', 'src/shared/api', 'src/ops']) {
      for (const rel of walkSourceFiles(dirRel)) {
        const raw = readRoot(rel);
        if (rel.endsWith('.vue')) {
          const visibleTemplate = (raw.match(/<template>[\s\S]*<\/template>/)?.[0] || '').replace(/<!--[\s\S]*?-->/g, '');
          const templateText = visibleTemplate
            .replace(/<style[\s\S]*?<\/style>/g, '')
            .replace(/(?:\b(?:class|id|ref|key|for|to|href|placeholder|aria-[a-z-]+|v-[a-z-]+)|[:@][a-zA-Z0-9_.-]+)="[^"]*"/g, '')
            .replace(/\bMOVA-[A-Z0-9…]+/g, '');
          expect(templateText, `${rel} template vẫn còn MOVA/Mova đứng lẻ`).not.toMatch(/\bMOVA\b(?!\s+FRESH)/i);
        }
        const scriptPart = rel.endsWith('.vue') ? raw.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1] || '' : raw;
        const stripped = scriptPart.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const literals = [...stripped.matchAll(/'([^'\\\n]+)'|"([^"\\\n]+)"|`([^`\\]+)`/g)]
          .map((m) => m[1] || m[2] || m[3] || '')
          .filter(
            (s) =>
              s !== 'mova' &&
              !/^mova_[a-z0-9_]+$/i.test(s) &&
              !/^MOVA[0-9]{1,3}$/.test(s) &&
              !s.startsWith('MOVA-') &&
              !s.includes('@movafresh')
          );
        expect(literals.join('\n'), `${rel} vẫn còn MOVA/Mova đứng lẻ không kèm Fresh`).not.toMatch(/\bMOVA\b(?!\s+FRESH)/i);
      }
    }
  });
});

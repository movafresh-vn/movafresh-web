import { existsSync, readFileSync, statSync } from 'node:fs';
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

    // Chú thích ảnh Hero khớp đúng ảnh thật
    const heroSrc = readRoot('src/components/store/HeroSection.vue');
    expect(heroSrc).toContain('rau củ luộc theo mùa, gỏi trộn đậu phộng');

    // DishDetailModal giữ chữ tối sắc nét khi mở từ trang chủ nền tối
    const modalSrc = readRoot('src/components/modals/DishDetailModal.vue');
    expect(modalSrc).toContain('color: var(--ink-dark');

    // Chương 5 tuyệt đối không gắn ảnh cá hồi/hộp salad/nĩa cho món cơm Việt
    const showcase = readRoot('src/components/store/WeeklyShowcaseSection.vue');
    expect(showcase).not.toContain('brand-salmon-plate');
    expect(showcase).not.toContain('brand-chef-bowls');
    expect(showcase).not.toContain('fork-fresh-bite');
    expect(showcase).toContain('meal-mam-com-viet.webp');
    expect(showcase).toContain('meal-ga-nuong-mat-ong.webp');

    // Chương 7 FAQ bỏ dấu '&'
    const faqSrc = readRoot('src/components/store/FaqSection.vue');
    expect(faqSrc).toContain('nguyên liệu và cách nấu');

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
    expect(floodSrc).toContain('Sườn non & bí đỏ sơ chế chuẩn bữa');
    expect(floodSrc).not.toContain('Xốt Canh hầm Đắk Lắk');
    expect(floodSrc).not.toContain('Xốt Canh Chua Nam Bộ');
    expect(floodSrc).not.toContain('flood-backdrop-word');

    // ZMP ẩn chất bán gói
    const bnavSrc = readRoot('src/components/common/ZmpBottomNav.vue');
    expect(bnavSrc).toContain('Thiết kế bữa');
    expect(bnavSrc).not.toContain('Thiết kế gói');
    expect(headerSrc).toContain('Thực đơn tuần');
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
    expect(heroSrc).toContain('TỪ NÔNG TRẠI SẠCH → GIAN BẾP NHÀ BẠN');
    expect(heroSrc).toContain('CHUẨN VỊ CƠM NHÀ');
    expect(heroSrc).toContain('display-line-inner');
    expect(heroSrc).toContain('useMagneticHover');

    const storySrc = readRoot('src/components/store/HighlandStorySection.vue');
    expect(storySrc).toContain('03 · CHUỖI LẠNH KHÉP KÍN 0–4°C');
    expect(storySrc).toContain('BẾP TRƯỞNG MOVA FRESH');
    expect(storySrc).not.toContain('Bếp trưởng MOVA</p>');

    const boxWebGlSrc = readRoot('src/components/store/MovaBoxWebGL.vue');
    expect(boxWebGlSrc).toContain('CHUỖI LẠNH TẬN BẾP · 0–4°C');
    expect(boxWebGlSrc).toContain('MOVA FRESH · XỐT CHUẨN VỊ');

    const headerSrc = readRoot('src/components/common/AppHeader.vue');
    expect(headerSrc).toContain('home-scroll-progress');
    expect(headerSrc).toContain('animation-timeline: scroll');

    const faqSrc = readRoot('src/components/store/FaqSection.vue');
    expect(faqSrc).toContain('grid-template-rows: 1fr');
    expect(faqSrc).toContain('cubic-bezier(0.34, 1.56, 0.64, 1)');
  });
});

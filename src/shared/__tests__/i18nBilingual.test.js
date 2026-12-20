import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compileStyle, parse } from 'vue/compiler-sfc';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createSSRApp, defineComponent, h, onServerPrefetch } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createMemoryHistory, createRouter } from 'vue-router';
import viLocale from '../i18n/locales/vi';
import enLocale from '../i18n/locales/en';
import { EN_DISHES, EN_REGIONS, EN_SAUCES, EN_SKUS } from '../i18n/locales/en/catalog';
import { DISHES, SAUCES, SKUS } from '../data/catalog';
import {
  LOCALE_STORAGE_KEY,
  dishChefTip,
  dishName,
  dishPrepDetail,
  dishProvenance,
  dishSteps,
  formatDeadline,
  formatMoney,
  formatShortWeekday,
  formatWeekdayDate,
  ingredientName,
  locale,
  readStoredLocale,
  regionName,
  sauceDisplayName,
  setLocale,
  t,
  toggleLocale
} from '../i18n';
import { resolveZoneAlias, findZoneForText } from '../domain/delivery';
import { BUSINESS } from '../config/business';

const ZONES = BUSINESS.zones;

const mocks = vi.hoisted(() => ({
  creditSummary: vi.fn(),
  weekCashflow: vi.fn(),
  mealOptions: vi.fn(),
  getExtraMealSuggestions: vi.fn(),
  getAccount: vi.fn(),
  getAccessToken: vi.fn(),
  deliveryOptions: vi.fn()
}));

vi.mock('../api', () => ({
  api: {
    customer: {
      creditSummary: mocks.creditSummary,
      weekCashflow: mocks.weekCashflow,
      mealOptions: mocks.mealOptions,
      getExtraMealSuggestions: mocks.getExtraMealSuggestions,
      getAccount: mocks.getAccount,
      deliveryOptions: mocks.deliveryOptions
    }
  }
}));

vi.mock('../../services/supabase', () => ({
  getAccessToken: mocks.getAccessToken,
  refreshAuthSession: vi.fn(),
  signOut: vi.fn()
}));

import LangSwitcher from '../../components/common/LangSwitcher.vue';
import StepAbout from '../../components/plans/StepAbout.vue';
import WeekCard from '../../components/dashboard/WeekCard.vue';
import MealChangeSheet from '../../components/dashboard/MealChangeSheet.vue';
import CreditTab from '../../components/dashboard/CreditTab.vue';

function collectLeafKeys(obj, prefix = '') {
  const out = [];
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      out.push(...collectLeafKeys(item, `${prefix}[${idx}]`));
    });
    return out;
  }
  if (obj && typeof obj === 'object') {
    for (const key of Object.keys(obj)) {
      const next = prefix ? `${prefix}.${key}` : key;
      out.push(...collectLeafKeys(obj[key], next));
    }
    return out;
  }
  out.push({ path: prefix, value: obj });
  return out;
}

async function renderComp(Component, props = {}, url = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }]
  });
  await router.push(url);
  await router.isReady();
  const Root = defineComponent({
    render() {
      return h(Component, props);
    }
  });
  const app = createSSRApp(Root);
  app.use(createPinia());
  app.use(router);
  return renderToString(app, { modules: new Set() });
}

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };
}

let origLocalStorage;

beforeEach(() => {
  setActivePinia(createPinia());
  origLocalStorage = globalThis.localStorage;
  const mem = createMemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', { value: mem, configurable: true, writable: true });
  setLocale('vi');

  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.getAccessToken.mockResolvedValue(null);
  mocks.getAccount.mockResolvedValue({ status: 'error', error: { status: 401, code: 'UNAUTHORIZED' } });
  mocks.deliveryOptions.mockResolvedValue({
    status: 'success',
    data: {
      zone_id: 'Z1',
      province: 'TP.HCM',
      districts: ZONES.flatMap((z) => z.districts),
      options: []
    }
  });
  mocks.mealOptions.mockResolvedValue({
    status: 'success',
    data: {
      deadline_label: '08:00 02/01/2027',
      options: [
        { dish_id: 'D1', name: 'Ba rọi kho', sauce_name: 'Xốt kho tiêu', price_delta_vnd: 0, current: true },
        { dish_id: 'D2', name: 'Bò lúc lắc', name_en: 'Shaking Beef', sauce_name: 'Xốt tiêu đen', price_delta_vnd: 15000, current: false }
      ]
    }
  });
  mocks.creditSummary.mockResolvedValue({
    status: 'success',
    data: {
      balance: { total_vnd: 1200000, real_vnd: 1000000, promo_vnd: 200000, held_real_vnd: 0, held_promo_vnd: 0 },
      reconciliation: { manual_reconciliation_required: true, unallocated_real_vnd: 0 },
      spend_order: ['real', 'promo'],
      alert: null,
      alert_unavailable: false,
      history: [{ id: 'h1', label: 'Mua gói', at: '2026-12-01T02:00:00Z', compartment: 'real', before_vnd: 0, after_vnd: 1000000, amount_vnd: 1000000 }],
      next_cursor: null
    }
  });
  mocks.weekCashflow.mockResolvedValue({
    status: 'success',
    data: {
      weeks: [
        {
          week_id: 'w1',
          week_index: 1,
          order_code: 'MV-270104-0001',
          delivery_date: '2027-01-04',
          hold_state: 'held',
          held_real_vnd: 400000,
          held_promo_vnd: 50000,
          captured_real_vnd: 0,
          captured_promo_vnd: 0,
          refunded_real_vnd: 0,
          refunded_promo_vnd: 0,
          external_paid_vnd: 0,
          payable_vnd: 450000
        }
      ]
    }
  });
});

afterEach(() => {
  setLocale('vi');
  Object.defineProperty(globalThis, 'localStorage', { value: origLocalStorage, configurable: true, writable: true });
});

describe('i18n Bilingual (VI / EN) Verification', () => {
  it('hiển thị phần phí giao đã bao gồm trong bút trừ, không suy đoán cho bút cũ', async () => {
    mocks.creditSummary.mockResolvedValue({
      status: 'success',
      data: {
        balance: { total_vnd: 4000, real_vnd: 4000, promo_vnd: 0 },
        reconciliation: {}, spend_order: ['promo', 'real'], alert: null,
        history: [
          { id: 'new', label: 'Trừ tuần', at: '2026-12-01T02:00:00Z', compartment: 'real', before_vnd: 20000, after_vnd: 4000, amount_vnd: -16000, delivery_fee_charged_vnd: 16000 },
          { id: 'old', label: 'Bút cũ', at: '2026-11-01T02:00:00Z', compartment: 'real', before_vnd: 10000, after_vnd: 0, amount_vnd: -10000, delivery_fee_charged_vnd: null }
        ],
        next_cursor: null
      }
    });
    const component = {
      ...CreditTab,
      setup(props, context) {
        const result = CreditTab.setup(props, context);
        onServerPrefetch(async () => { await Promise.resolve(); await Promise.resolve(); });
        return result;
      }
    };
    const viText = await renderComp(component);
    expect(viText).toContain('Trong khoản trừ này có phí giao hàng:');
    expect(viText).toContain('16.000');
    expect(viText).toContain('không trừ thêm');
    expect(viText.match(/Trong khoản trừ này có phí giao hàng:/g)).toHaveLength(1);
    setLocale('en');
    expect(await renderComp(component)).toContain('This debit includes a delivery fee');
  });

  it('100% key parity between vi.js and en.js with zero empty values', () => {
    const viEntries = collectLeafKeys(viLocale);
    const enEntries = collectLeafKeys(enLocale);
    const viMap = new Map(viEntries.map((e) => [e.path, e.value]));
    const enMap = new Map(enEntries.map((e) => [e.path, e.value]));

    const missingInEn = [...viMap.keys()].filter((k) => !enMap.has(k));
    const missingInVi = [...enMap.keys()].filter((k) => !viMap.has(k));

    expect(missingInEn, `Keys in vi missing in en: ${missingInEn.join(', ')}`).toEqual([]);
    expect(missingInVi, `Keys in en missing in vi: ${missingInVi.join(', ')}`).toEqual([]);
    expect(viEntries.length).toBeGreaterThan(700);

    for (const [k, v] of viMap.entries()) {
      expect(['string', 'number'].includes(typeof v), `vi.${k} must be string or number`).toBe(true);
      if (typeof v === 'string') expect(v.trim().length, `vi.${k} cannot be empty`).toBeGreaterThan(0);
      else expect(Number.isFinite(v), `vi.${k} must be finite`).toBe(true);
    }
    for (const [k, v] of enMap.entries()) {
      expect(['string', 'number'].includes(typeof v), `en.${k} must be string or number`).toBe(true);
      if (typeof v === 'string') expect(v.trim().length, `en.${k} cannot be empty`).toBeGreaterThan(0);
      else expect(Number.isFinite(v), `en.${k} must be finite`).toBe(true);
    }
  });

  it('Zero forbidden legal/financial/competitor/brand terms in BOTH vi and en dictionaries', () => {
    const allStrings = [...collectLeafKeys(viLocale), ...collectLeafKeys(enLocale)].filter((e) => typeof e.value === 'string');
    const forbiddenPatterns = [
      { name: 'ví điện tử', re: /ví\s+điện\s+tử/i },
      { name: 'e-wallet / wallet', re: /\b(?:e-wallet|digital\s+wallet|wallet)\b/i },
      { name: 'cash on delivery / standalone COD', re: /(?:\bcash\s+on\s+delivery\b|(?<!Zero\s)\bCOD\b)/ },
      { name: 'leave at door / để trước cửa', re: /(?:leave\s+at\s+(?:the\s+)?door|để\s+trước\s+cửa)/i },
      { name: 'HelloFresh', re: /hellofresh/i },
      { name: 'customer-facing AI', re: /\bAI\b/ }
    ];

    for (const { path, value } of allStrings) {
      for (const { name, re } of forbiddenPatterns) {
        expect(value, `Forbidden "${name}" found at ${path}`).not.toMatch(re);
      }
      // Standalone MOVA/Mova without Fresh (allow explicit voucher code MOVA-XXXX, #MovaFresh, @movafresh.vn)
      const cleaned = value
        .replace(/MOVA-(?:XXXX|[A-Z0-9]+)/g, '')
        .replace(/#MovaFresh/g, '')
        .replace(/movafresh\.vn/gi, '');
      expect(cleaned, `Standalone MOVA/Mova without Fresh at ${path}`).not.toMatch(/\bMOVA\b(?!\s+FRESH)/i);
    }
  });

  it('Supports fallback to vi, param interpolation, money/date formatting and natural dish name fallback', () => {
    expect(t('nav.home')).toBe('Trang chủ');
    expect(t('missing.never.existed')).toBe('');
    expect(formatMoney(798000)).toBe('798.000đ');
    expect(formatWeekdayDate('2027-01-04')).toBe('Thứ Hai 04/01/2027');
    expect(formatDeadline('2027-01-02T01:00:00.000Z')).toBe('08:00 Thứ Bảy 02/01/2027');
    expect(formatShortWeekday(1)).toBe('Thứ 2');

    setLocale('en');
    expect(globalThis.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
    expect(readStoredLocale()).toBe('en');
    expect(t('nav.home')).toBe('Home');
    expect(formatMoney(798000)).toBe('798,000₫');
    expect(formatWeekdayDate('2027-01-04')).toBe('Mon, 04/01/2027');
    expect(formatDeadline('2027-01-02T01:00:00.000Z')).toBe('08:00 Sat, 02/01/2027');
    expect(formatShortWeekday('2027-01-04')).toBe('Mon');

    expect(dishName({ name: 'Thịt kho tàu' })).toBe('Thịt kho tàu');
    expect(dishName({ name: 'Thịt kho tàu', name_en: 'Caramelized Pork Belly' })).toBe('Caramelized Pork Belly');

    expect(toggleLocale()).toBe('vi');
    expect(locale.value).toBe('vi');
  });

  it('Maps bilingual Z4 Thủ Đức zone aliases (District 2, D2, District 9, D9, Thao Dien, An Phu, Quận 2, Q2)', () => {
    for (const q of ['District 2', 'D2', 'District 9', 'D9', 'Thao Dien', 'An Phu', 'Quận 2', 'Q2', 'Quận 9']) {
      expect(resolveZoneAlias(q), `Alias "${q}"`).toMatchObject({ zoneId: 'Z4', district: 'Thủ Đức' });
      expect(findZoneForText(q, ZONES), `findZoneForText("${q}")`)?.toMatchObject({ id: 'Z4' });
    }
  });

  it('LangSwitcher, StepAbout, WeekCard, MealChangeSheet and CreditTab render VI by default and switch cleanly to EN and back', async () => {
    const sampleWeek = {
      week_index: 0,
      number: 1,
      subscription_id: 'sub-i18n',
      status: 'editable',
      status_label: 'Có thể đổi món',
      editable: true,
      deadline_label: '08:00 Thứ Bảy 02/01/2027',
      boxes: [{ order_id: 'O1', delivery_label: 'Thứ Hai 04/01/2027', slot_label: '06:00–08:00' }],
      meals: [
        {
          order_id: 'O1',
          meal_index: 1,
          servings: 2,
          price_vnd: 120000,
          dishes: [{ kind: 'protein', dish_id: 'D1', name: 'Ba rọi kho' }]
        }
      ],
      amount_vnd: 120000,
      discount_vnd: 0,
      charge: { state: 'held', at: '2028-01-01T00:00:00.000Z', reason: '' },
      skip: { allowed: true, code: null, reason: '' }
    };
    const swapTarget = { meal: { meal_index: 1, household_size: 2 }, dish: { kind: 'protein', dish_id: 'D1', name: 'Ba rọi kho' } };

    // 1. Default Vietnamese
    const lsVi = await renderComp(LangSwitcher);
    expect(lsVi).toMatch(/class="active lang-btn" aria-pressed="true"[^>]*data-testid="lang-vi"/);

    const aboutVi = await renderComp(StepAbout, {}, '/plans?q=1');
    expect(aboutVi).toContain('Nhà bạn ở quận/huyện nào tại TP.HCM?');
    expect(aboutVi).toContain('Bước 1/6');
    expect(aboutVi).toContain('Chuỗi xe lạnh 0–4°C');

    const weekVi = await renderComp(WeekCard, { week: sampleWeek });
    expect(weekVi).toContain('Tuần 1');
    expect(weekVi).toContain('2 suất');
    expect(weekVi).toContain('Đang giữ tiền, chưa chốt trừ · Chốt trừ lúc');
    expect(weekVi).toContain('Thêm bữa / tăng suất');

    const sheetVi = await renderComp(MealChangeSheet, { week: sampleWeek, target: swapTarget });
    expect(sheetVi).toContain('Đổi món linh hoạt');

    const creditVi = await renderComp(CreditTab);
    expect(creditVi).toContain('Đang tải số dư và lịch sử Fresh Credit');

    // 2. Switch to English
    setLocale('en');
    expect(locale.value).toBe('en');
    expect(globalThis.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');

    const lsEn = await renderComp(LangSwitcher);
    expect(lsEn).toMatch(/class="active lang-btn" aria-pressed="true"[^>]*data-testid="lang-en"/);

    const aboutEn = await renderComp(StepAbout, {}, '/plans?q=1');
    expect(aboutEn).toContain('Which district in Ho Chi Minh City do you live in?');
    expect(aboutEn).toContain('Step 1/6');
    expect(aboutEn).toContain('0–4°C cold-chain');

    const weekEn = await renderComp(WeekCard, { week: sampleWeek });
    expect(weekEn).toContain('Week 1');
    expect(weekEn).toContain('2 servings');
    expect(weekEn).toContain('Held · Auto-charges at');
    expect(weekEn).toContain('Add meal / increase servings');

    const sheetEn = await renderComp(MealChangeSheet, { week: sampleWeek, target: swapTarget });
    expect(sheetEn).toContain('Flexible Dish Swap');

    const creditEn = await renderComp(CreditTab);
    expect(creditEn).toContain('Loading Fresh Credit balance');

    // 3. Switch back to Vietnamese
    setLocale('vi');
    expect(locale.value).toBe('vi');
    const weekBack = await renderComp(WeekCard, { week: sampleWeek });
    expect(weekBack).toContain('Tuần 1');
    expect(weekBack).toContain('2 suất');
  });

  it('Never leaks font-size onto html[lang="en"], :root, body, or :lang(en) in Vue scoped styles or built CSS', () => {
    const ROOT = process.cwd();
    const walk = (dir) => {
      const files = [];
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const full = resolve(dir, ent.name);
        if (ent.isDirectory()) {
          if (ent.name !== '__tests__') files.push(...walk(full));
        } else if (ent.name.endsWith('.vue') || ent.name.endsWith('.css')) {
          files.push(full);
        }
      }
      return files;
    };

    const srcFiles = walk(resolve(ROOT, 'src'));
    for (const file of srcFiles) {
      const raw = readFileSync(file, 'utf8');
      expect(raw, `${file} must not use :lang(en) or :global(html[lang="en"])`).not.toMatch(/:global\(\s*html\[lang|:lang\(\s*['"]?en['"]?\s*\)/i);
      expect(raw, `${file} must not set font-size directly on html/body/:root by lang`).not.toMatch(/(?:html|body|:root)\[lang[^\]]*\]\s*\{[^}]*font-size\s*:/is);

      if (file.endsWith('.vue')) {
        const { descriptor } = parse(raw);
        for (const styleBlock of descriptor.styles) {
          if (!styleBlock.scoped) continue;
          const compiled = compileStyle({
            source: styleBlock.content,
            filename: file,
            id: 'data-v-testcheck',
            scoped: true
          });
          expect(compiled.errors).toEqual([]);
          expect(compiled.code, `${file} compiled scoped CSS must not style bare html[lang=en] or .hdr.zmp-hdr font-size`).not.toMatch(
            /(?:^|\}|\s)(?:html|body|:root)\[lang[^\]]*\]\s*\{[^}]*font-size\s*:/is
          );
          expect(compiled.code, `${file} compiled scoped CSS must not drop child selector on :global(.hdr...)`).not.toMatch(
            /\.hdr\.zmp-hdr\s*\{[^}]*font-size\s*:\s*11px/is
          );
        }
      }
    }

    const distCssDir = resolve(ROOT, 'dist/assets');
    if (existsSync(distCssDir)) {
      for (const name of readdirSync(distCssDir).filter((f) => f.endsWith('.css'))) {
        const css = readFileSync(resolve(distCssDir, name), 'utf8');
        expect(css, `Built ${name} must not set font-size on html[lang=en] or :lang(en)`).not.toMatch(
          /(?:^|\})(?:html|body|:root)?\[lang=['"]?en['"]?\]\s*\{[^}]*font-size\s*:/i
        );
        expect(css, `Built ${name} must not match bare :lang(en)`).not.toMatch(/:lang\(\s*['"]?en['"]?\s*\)\s*\{[^}]*font-size\s*:/i);
      }
    }
  });

  it('Translates 100% of DISHES, SAUCES, SKUS & regions in en/catalog.js with zero forbidden words', () => {
    const enCatalogEntries = [
      ...Object.entries(EN_REGIONS).map(([k, v]) => [`region:${k}`, v]),
      ...Object.entries(EN_SAUCES).flatMap(([k, v]) => [
        [`sauce:${k}.name`, v.name],
        [`sauce:${k}.desc`, v.desc]
      ]),
      ...Object.entries(EN_SKUS).flatMap(([k, v]) => [
        [`sku:${k}.name`, v.name],
        [`sku:${k}.prep`, v.prep]
      ]),
      ...Object.entries(EN_DISHES).flatMap(([k, v]) => [
        [`dish:${k}.name`, v.name],
        [`dish:${k}.terroir_region`, v.terroir_region],
        [`dish:${k}.terroir_story`, v.terroir_story],
        [`dish:${k}.chef_note`, v.chef_note],
        [`dish:${k}.size_detail`, v.size_detail],
        [`dish:${k}.storage_guide`, v.storage_guide],
        ...(v.steps || []).map((st, idx) => [`dish:${k}.steps[${idx}]`, st])
      ])
    ];

    for (const [label, val] of enCatalogEntries) {
      expect(typeof val === 'string' && val.trim().length > 0, `${label} must be non-empty`).toBe(true);
      expect(val, `Vietnamese diacritic leaked in ${label}`).not.toMatch(/[ăâêôơưđáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i);
      expect(val, `Forbidden word in ${label}`).not.toMatch(/\b(?:wallet|e-wallet|HelloFresh|AI)\b/i);
      expect(val, `Forbidden COD in ${label}`).not.toMatch(/(?<!Zero\s)\bCOD\b/);
      expect(val, `Forbidden leave at door in ${label}`).not.toMatch(/leave\s+at\s+(?:the\s+)?door/i);
      expect(val, `Standalone MOVA without Fresh in ${label}`).not.toMatch(/\bMOVA\b(?!\s+FRESH)/i);
    }

    setLocale('en');
    for (const d of Object.values(DISHES)) {
      expect(dishName(d)).toBe(EN_DISHES[d.id].name);
      expect(regionName(d)).toBe(EN_DISHES[d.id].terroir_region);
      expect(dishProvenance(d)).toBe(EN_DISHES[d.id].terroir_story);
      expect(dishChefTip(d)).toBe(EN_DISHES[d.id].chef_note);
      expect(dishPrepDetail(d)).toBe(EN_DISHES[d.id].size_detail);
      expect(dishSteps(d)).toEqual(EN_DISHES[d.id].steps);
    }
    for (const s of Object.values(SAUCES)) {
      expect(sauceDisplayName(s)).toBe(EN_SAUCES[s.id].name);
      expect(sauceDisplayName(s.name)).toBe(EN_SAUCES[s.id].name);
    }
    for (const sku of Object.values(SKUS)) {
      expect(ingredientName(sku)).toBe(EN_SKUS[sku.id].name);
    }

    // Check API *_en priority over catalog lookup
    expect(dishName({ id: 'D-PRT-001', name: 'Ba rọi', name_en: 'API Override Braised Pork' })).toBe('API Override Braised Pork');
    setLocale('vi');
    expect(dishName(DISHES['D-PRT-001'])).toBe('Ba rọi heo thảo mộc kho củ sen');
  });

  it('MealPhilosophySection switches tabs 01 -> 02..05 on click and renders full EN content without VI leakage', async () => {
    setLocale('en');
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: true }),
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
      requestAnimationFrame: (cb) => cb()
    });
    const MealPhilosophySection = (await import('../../components/store/MealPhilosophySection.vue')).default;
    let capturedSetup = null;
    const StatefulWrapper = defineComponent({
      setup(props, ctx) {
        if (!capturedSetup) {
          capturedSetup = MealPhilosophySection.setup(props, { ...ctx, expose: () => {} });
        }
        return capturedSetup;
      },
      ssrRender: MealPhilosophySection.ssrRender
    });

    const renderStateHtml = async () => {
      const app = createSSRApp({ render: () => h(StatefulWrapper) });
      app.use(createPinia());
      app.use(createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }] }));
      return renderToString(app);
    };

    const html01 = await renderStateHtml();
    expect(html01).toContain('01 / 05');
    expect(html01).toContain('Caramelized Herbal Pork Belly with Lotus Root');
    expect(html01).toContain('Lotus Root Caramelized Braise Sauce');

    // Click handler selectTab(1) -> 02 Crisp Greens
    capturedSetup.selectTab(1);
    expect(capturedSetup.activeIndex.value).toBe(1);
    const html02 = await renderStateHtml();
    expect(html02).toContain('02 / 05');
    expect(html02).toContain('Crisp · Greens');
    expect(html02).toContain('Roasted Oyster Sauce Baby Broccoli');
    expect(html02).toContain('Roasted Oyster &amp; Mushroom Sauce (45g)');
    expect(html02).not.toContain('Bông cải xanh');
    expect(html02).not.toContain('Xốt Dầu Hào');
    expect(html02).not.toContain('Xốt Kho Tàu');

    // Keyboard ArrowRight from idx 1 -> idx 2 (Soup)
    capturedSetup.onTabKeydown({ key: 'ArrowRight', preventDefault: () => {} }, 1);
    expect(capturedSetup.activeIndex.value).toBe(2);
    const html03 = await renderStateHtml();
    expect(html03).toContain('03 / 05');
    expect(html03).toContain('Sweet Pumpkin &amp; Pork Spare Rib Soup');
    expect(html03).not.toContain('Canh sườn non');

    // Click 04 (Carbs) and 05 (Dessert)
    capturedSetup.selectTab(3);
    expect(capturedSetup.activeIndex.value).toBe(3);
    const html04 = await renderStateHtml();
    expect(html04).toContain('04 / 05');
    expect(html04).toContain('Organic Soc Trang ST25 Steamed Rice');

    capturedSetup.selectTab(4);
    expect(capturedSetup.activeIndex.value).toBe(4);
    const html05 = await renderStateHtml();
    expect(html05).toContain('05 / 05');
    expect(html05).toContain('IQF Flash-Frozen Orchard Lychees');
  });

  it('MenusView, FactoryMenuModal search, and DishDetailModal render complete EN catalog without VI leakage', async () => {
    setLocale('en');
    const MenusView = (await import('../../views/MenusView.vue')).default;
    const DishDetailModal = (await import('../../components/modals/DishDetailModal.vue')).default;
    const FactoryMenuModal = (await import('../../components/modals/FactoryMenuModal.vue')).default;

    const menusHtml = await renderComp(MenusView, {}, '/menus');
    expect(menusHtml).toContain('Caramelized Herbal Pork Belly with Lotus Root');
    expect(menusHtml).toContain('Lotus Root Caramelized Braise Sauce');
    expect(menusHtml).toContain('Vung Tau Sea');
    expect(menusHtml).toContain('Soc Trang • Mekong Delta');
    expect(menusHtml).not.toContain('Ba rọi heo thảo mộc kho củ sen');
    expect(menusHtml).not.toContain('Xốt Kho Tàu Củ Sen');
    expect(menusHtml).not.toContain('Biển Vũng Tàu');

    const modalHtml = await renderComp(DishDetailModal, {
      dish: DISHES['D-PRT-005'],
      householdSize: 2,
      showSelect: false
    });
    expect(modalHtml).toContain('Claypot Caramelized Vung Tau Sea Cobia');
    expect(modalHtml).toContain('Vung Tau Sea');
    expect(modalHtml).toContain('Vung Tau coastal cobia prized for sweet snowy flesh');
    expect(modalHtml).toContain('Mova Fresh Chef Tip:');
    expect(modalHtml).toContain('Vung Tau Sea Cobia Steak Cut');
    expect(modalHtml).toContain('Southern Claypot Caramelize Sauce');
    expect(modalHtml).toContain('Arrange cobia steaks in a deep pan');
    expect(modalHtml).not.toContain('Cá bớp biển Vũng Tàu kho tộ');
    expect(modalHtml).not.toContain('Biển Vũng Tàu');
    expect(modalHtml).not.toContain('Xốt Kho Tộ');

    const factoryHtml = await renderComp(FactoryMenuModal, {
      currentDishId: 'D-PRT-001',
      currentKind: 'protein',
      householdSize: 2
    });
    expect(factoryHtml).toContain('Shaken Lean Beef Loin with Classic Black Pepper');
    expect(factoryHtml).toContain('Vung Tau Sea');
    expect(factoryHtml).not.toContain('Thăn bò nạc lúc lắc');
    expect(factoryHtml).not.toContain('Biển Vũng Tàu');

    // Bilingual search in FactoryMenuModal matches both EN ("Vung Tau") and VI ("bò lúc lắc")
    let fSetup = null;
    const FWrap = defineComponent({
      props: ['currentDishId', 'currentKind', 'householdSize'],
      setup(props, ctx) {
        if (!fSetup) fSetup = FactoryMenuModal.setup(props, { ...ctx, expose: () => {} });
        return fSetup;
      },
      ssrRender: FactoryMenuModal.ssrRender
    });
    await renderComp(FWrap, { currentDishId: 'D-PRT-001', currentKind: 'protein', householdSize: 2 });
    fSetup.searchQuery.value = 'Shaken Lean Beef';
    expect(fSetup.filteredDishes.value.some((d) => d.id === 'D-PRT-002')).toBe(true);
    fSetup.searchQuery.value = 'thăn bò';
    expect(fSetup.filteredDishes.value.some((d) => d.id === 'D-PRT-002')).toBe(true);
    fSetup.searchQuery.value = 'Vung Tau';
    expect(fSetup.filteredDishes.value.some((d) => d.id === 'D-PRT-005')).toBe(true);
  });
});

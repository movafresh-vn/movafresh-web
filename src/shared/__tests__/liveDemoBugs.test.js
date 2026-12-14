import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { adaptWeeks } from '../api/adapters/account';
import { createCustomerApi } from '../api/customerApi';
import { createPlanDrafts } from '../api/planDraft';
import { resolveZoneAlias } from '../domain/delivery';
import { fakeHttp } from './helpers/fakeHttp';

const mocks = vi.hoisted(() => ({
  addWeekMeals: vi.fn(),
  mealOptions: vi.fn(),
  getExtraMealSuggestions: vi.fn(),
  loadDishes: vi.fn(),
  onboardingProfile: vi.fn(),
  generateMealPlan: vi.fn(),
  getAccount: vi.fn(),
  notifications: vi.fn(),
  getAccessToken: vi.fn(),
  aiGenerateGuestMealPlan: vi.fn(),
  aiGenerateMealPlan: vi.fn()
}));

vi.mock('../api', () => ({
  api: {
    customer: {
      addWeekMeals: mocks.addWeekMeals,
      mealOptions: mocks.mealOptions,
      getExtraMealSuggestions: mocks.getExtraMealSuggestions,
      loadDishes: mocks.loadDishes,
      onboardingProfile: mocks.onboardingProfile,
      generateMealPlan: mocks.generateMealPlan,
      getAccount: mocks.getAccount,
      notifications: mocks.notifications
    }
  }
}));

vi.mock('../../services/supabase', () => ({
  getAccessToken: mocks.getAccessToken,
  refreshAuthSession: vi.fn(),
  requestOtp: vi.fn(),
  requestPhoneLinkOtp: vi.fn(),
  resolveGoogleRedirectTo: vi.fn(),
  signInWithGoogle: vi.fn(),
  signOut: vi.fn(),
  verifyMagicLinkToken: vi.fn(),
  verifyOtp: vi.fn(),
  verifyPhoneLinkOtp: vi.fn()
}));

vi.mock('../../services/aiApi', () => ({
  generateGuestMealPlan: mocks.aiGenerateGuestMealPlan,
  generateMealPlan: mocks.aiGenerateMealPlan,
  getAiConsents: vi.fn(),
  getPersonalizedRecommendations: vi.fn(),
  updateAiConsents: vi.fn(),
  updateAiProfile: vi.fn()
}));

import WeekCard from '../../components/dashboard/WeekCard.vue';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';

async function mountWeekCard(weekOverrides = {}, { showExtra = false } = {}) {
  const week = {
    week_index: 0,
    number: 1,
    subscription_id: '11111111-1111-4111-8111-111111111111',
    status: 'editable',
    status_label: 'Có thể đổi món',
    editable: true,
    deadline_label: '08:00 01/12',
    boxes: [{ order_id: 'W1', delivery_label: 'T3 03/12', slot_label: '06:00–08:00' }],
    meals: [
      {
        order_id: 'W1',
        meal_index: 1,
        price_vnd: 120000,
        dishes: [
          { kind: 'protein', dish_id: 'D-PRT-001', name: 'Ba rọi kho' },
          { kind: 'soup', dish_id: 'D-SUP-001', name: 'Canh bí' }
        ]
      }
    ],
    amount_vnd: 120000,
    discount_vnd: 0,
    charge: { state: 'scheduled', at: '2026-11-30T00:00:00.000Z', reason: '' },
    skip: { allowed: true, code: null, reason: '' },
    ...weekOverrides
  };
  let cardInstance = null;
  const Root = defineComponent({
    render() {
      return h(WeekCard, { week });
    }
  });
  const app = createSSRApp(Root);
  app.use(createPinia());
  app.mixin({
    created() {
      if (this.$.type === WeekCard) {
        cardInstance = this.$;
        if (showExtra) this.$.setupState.showExtra = true;
      }
    }
  });
  const html = await renderToString(app, { modules: new Set() });
  return {
    week,
    html,
    setupState: cardInstance.setupState
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.getAccessToken.mockResolvedValue(null);
  mocks.getAccount.mockResolvedValue({ status: 'error', error: { status: 401, code: 'UNAUTHORIZED' } });
});

describe('Live bug 1: WeekCard gửi subscription_id cho POST /subscription/week-meals', () => {
  it('Tăng suất bữa có sẵn (portion_updates) luôn đính kèm subscription_id', async () => {
    mocks.addWeekMeals.mockResolvedValue({ status: 'success', data: { delta_vnd: 60000 } });
    const { setupState } = await mountWeekCard();
    setupState.extraServings = 4;
    await setupState.submitExtra();

    expect(mocks.addWeekMeals).toHaveBeenCalledTimes(1);
    expect(mocks.addWeekMeals).toHaveBeenCalledWith(
      expect.objectContaining({
        subscription_id: '11111111-1111-4111-8111-111111111111',
        week_index: 1,
        portion_updates: [
          { meal_index: 1, kind: 'protein', servings: 4 },
          { meal_index: 1, kind: 'soup', servings: 4 }
        ]
      })
    );
  });

  it('Thêm bữa mới (add_meals) luôn đính kèm subscription_id', async () => {
    mocks.addWeekMeals.mockResolvedValue({ status: 'success', data: { delta_vnd: 90000 } });
    const { setupState } = await mountWeekCard();
    setupState.addPick.protein = 'D-PRT-001';
    setupState.addServings = 3;
    await setupState.submitAddMeal();

    expect(mocks.addWeekMeals).toHaveBeenCalledTimes(1);
    expect(mocks.addWeekMeals).toHaveBeenCalledWith(
      expect.objectContaining({
        subscription_id: '11111111-1111-4111-8111-111111111111',
        week_index: 1,
        add_meals: [{ dishes: [{ kind: 'protein', dish_id: 'D-PRT-001', servings: 3 }] }]
      })
    );
  });

  it('customerApi.addWeekMeals đưa subscription_id vào body POST /subscription/week-meals', async () => {
    const http = fakeHttp({
      'POST /subscription/week-meals': { delta_vnd: 50000 }
    });
    const memStore = () => {
      let v = { profiles: {}, plans: {} };
      return { read: () => v, write: (x) => { v = x; } };
    };
    const FIXED = new Date('2026-11-23T01:00:00.000Z');
    const customer = createCustomerApi({
      http,
      token: async () => 'tok',
      now: () => FIXED,
      drafts: createPlanDrafts({ storage: memStore(), now: () => FIXED }),
      ai: {}
    });

    const subId = '22222222-2222-4222-8222-222222222222';
    await customer.addWeekMeals({
      subscription_id: subId,
      week_index: 2,
      portion_updates: [{ meal_index: 1, kind: 'protein', servings: 3 }]
    });
    await customer.addWeekMeals({
      subscription_id: subId,
      week_index: 2,
      add_meals: [{ dishes: [{ kind: 'protein', dish_id: 'D-PRT-001', servings: 2 }] }]
    });

    const posts = http.calls.filter((c) => c.verb === 'POST' && c.path === '/subscription/week-meals');
    expect(posts).toHaveLength(2);
    expect(posts[0].body.subscription_id).toBe(subId);
    expect(posts[1].body.subscription_id).toBe(subId);
  });
});

describe('Live bug 2: /plans?step=2 không bắn 3 request POST /ai/guest/generate-meal-plan liên tiếp', () => {
  it('submitProfile và useSuggestedMenu đánh dấu skipAi: true để không gọi AI trước khi khách đồng ý ở Step 2 hoặc lặp lại khi fallback', async () => {
    mocks.loadDishes.mockResolvedValue([]);
    mocks.onboardingProfile.mockResolvedValue({ status: 'success', data: { profile_id: 'prof_1' } });
    mocks.generateMealPlan.mockResolvedValue({
      status: 'success',
      data: { plan_id: 'plan_1', week_number: 1, meals_per_week: 5, household_size: 2, meals: [] }
    });

    const store = usePlanFlowStore();
    store.contact = '0901000001';
    store.answers.district = 'Quận 1';

    expect(await store.submitProfile()).toBe('ok');
    expect(mocks.generateMealPlan).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ profile_id: 'prof_1', week_number: 1, skipAi: true })
    );

    expect(await store.useSuggestedMenu()).toBe(true);
    expect(mocks.generateMealPlan).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ profile_id: 'prof_1', week_number: 1, skipAi: true })
    );
  });

  it('customerApi.generateMealPlan bỏ qua gọi ai.generateGuestMealPlan khi skipAi=true', async () => {
    const http = fakeHttp({
      'GET /delivery/zones': [{ zone_id: 'Z1', name: 'Q1', districts: ['Quận 1'], province: 'TP.HCM', delivery_days: ['tuesday'] }]
    });
    const memStore = () => {
      let v = { profiles: {}, plans: {} };
      return { read: () => v, write: (x) => { v = x; } };
    };
    const FIXED = new Date('2026-11-23T01:00:00.000Z');
    const guestSpy = vi.fn().mockRejectedValue(new Error('should not be called'));
    const customer = createCustomerApi({
      http,
      token: async () => null,
      now: () => FIXED,
      drafts: createPlanDrafts({ storage: memStore(), now: () => FIXED }),
      ai: { generateGuestMealPlan: guestSpy, generateMealPlan: guestSpy }
    });

    const prof = await customer.onboardingProfile({
      user_contact: { phone_or_email: '0901000001' },
      survey_answers: { living_area: 'Quận 1', household_size: 2, weekly_home_meals_count: 5 }
    });
    const res = await customer.generateMealPlan({ profile_id: prof.data.profile_id, week_number: 1, skipAi: true });
    expect(res.status).toBe('success');
    expect(guestSpy).not.toHaveBeenCalled();
  });
});

describe('Hiển thị số suất trên từng bữa ở WeekCard.vue', () => {
  it('adaptWeeks giữ nguyên số suất (servings/portions) trên từng meal và món ăn', () => {
    const adapted = adaptWeeks({
      subscription: { id: 'sub-1', status: 'active', weeks: 4, payment_method: 'fresh_credit', zone_id: 'Z1', zone_name: 'Q1', slot_id: 'early_morning_06_08', skips_used: 0, skips_max: 1 },
      weeks: [
        {
          week_index: 1,
          status: 'editable',
          status_label: 'Có thể đổi món',
          editable: true,
          deadline_at: '2026-12-01T01:00:00.000Z',
          delivery_date: '2026-12-03',
          slot_id: 'early_morning_06_08',
          meals: [
            { meal_index: 1, kind: 'protein', dish_id: 'D-PRT-001', name: 'Ba rọi kho', servings: 2, price_vnd: 90000, editable: true },
            { meal_index: 1, kind: 'soup', dish_id: 'D-SUP-001', name: 'Canh bí', servings: 2, price_vnd: 30000, editable: true },
            { meal_index: 2, kind: 'protein', dish_id: 'D-PRT-001', name: 'Ba rọi kho', portions: 5, price_vnd: 225000, editable: true }
          ],
          list_vnd: 345000,
          discount_vnd: 0,
          amount_vnd: 345000,
          charge: { state: 'scheduled', at: '2026-11-30T00:00:00.000Z', reason: '' },
          skip: { allowed: true, code: null, reason: '' }
        }
      ],
      now: '2026-11-29T00:00:00.000Z'
    });

    expect(adapted.weeks[0].meals[0].servings).toBe(2);
    expect(adapted.weeks[0].meals[0].dishes[0].servings).toBe(2);
    expect(adapted.weeks[0].meals[1].servings).toBe(5);
    expect(adapted.weeks[0].meals[1].dishes[0].servings).toBe(5);
  });

  it('WeekCard render số suất cạnh tiêu đề từng bữa, trong dropdown tăng suất và đồng bộ ô Số suất mới', async () => {
    const meals = [
      {
        order_id: 'W1',
        meal_index: 1,
        servings: 2,
        price_vnd: 120000,
        dishes: [{ kind: 'protein', dish_id: 'D-PRT-001', name: 'Ba rọi kho', servings: 2 }]
      },
      {
        order_id: 'W1',
        meal_index: 2,
        servings: 5,
        price_vnd: 300000,
        dishes: [{ kind: 'protein', dish_id: 'D-PRT-001', name: 'Ba rọi kho', servings: 5 }]
      },
      {
        order_id: 'W1',
        meal_index: 3,
        servings: 10,
        price_vnd: 600000,
        dishes: [{ kind: 'protein', dish_id: 'D-PRT-001', name: 'Ba rọi kho', servings: 10 }]
      }
    ];

    const { html, setupState } = await mountWeekCard({ meals }, { showExtra: true });

    expect(html).toMatch(/data-testid="meal-servings"[^>]*>2 suất</);
    expect(html).toMatch(/data-testid="meal-servings"[^>]*>5 suất</);
    expect(html).toMatch(/data-testid="meal-servings"[^>]*>10 suất</);
    expect(html).toContain('Bữa 1 (hiện tại: 2 suất)');
    expect(html).toContain('Bữa 2 (hiện tại: 5 suất)');
    expect(html).toContain('Bữa 3 (hiện tại: 10 suất)');

    // Mặc định chọn Bữa 1 (2 suất) -> Số suất mới = 3
    expect(setupState.extraServings).toBe(3);

    // Đổi sang Bữa 2 (5 suất) -> Số suất mới = 6
    setupState.extraMealIdx = 2;
    setupState.syncExtraServings(2);
    expect(setupState.extraServings).toBe(6);

    // Đổi sang Bữa 3 (10 suất) -> Số suất mới tối đa = 10
    setupState.extraMealIdx = 3;
    setupState.syncExtraServings(3);
    expect(setupState.extraServings).toBe(10);
  });
});

describe('Hotfix Demo 21h30: Nhận diện Quận 2 / Quận 9 -> Thủ Đức (Z4) & Layout MealChangeSheet', () => {
  it('resolveZoneAlias & checkArea nhận diện Quận 2, Q2, Quận 9, Q9, Thảo Điền, An Phú thuộc Z4 Thủ Đức', async () => {
    for (const input of ['Quận 2', 'Q2', 'q.2', 'Quận 9', 'Q9', 'Thảo Điền', 'thao dien', 'An Phú', 'Phường Thảo Điền, Q2']) {
      expect(resolveZoneAlias(input), `Alias cho "${input}"`).toEqual({
        zoneId: 'Z4',
        zoneName: 'Thủ Đức',
        district: 'Thủ Đức'
      });
    }
    for (const nonMatch of ['Quận 12', 'Tân Phú', 'An Phú Đông, Quận 12', 'Vũng Tàu', 'Quận 20']) {
      expect(resolveZoneAlias(nonMatch), `Không khớp nhầm "${nonMatch}"`).toBeNull();
    }

    const http = fakeHttp({
      'GET /delivery/zones': [
        { zone_id: 'Z4', name: 'Thủ Đức', districts: ['Thủ Đức', 'TP. Thủ Đức'], delivery_days: ['tuesday', 'saturday'] },
        { zone_id: 'Z6', name: 'Gò Vấp – Quận 12', districts: ['Gò Vấp', 'Quận 12'], delivery_days: ['wednesday', 'sunday'] }
      ]
    });
    const customer = createCustomerApi({ http, token: async () => null });
    expect(await customer.checkArea('Quận 2')).toEqual({ served: true, zone_id: 'Z4', zone_name: 'Thủ Đức' });
    expect(await customer.checkArea('Thảo Điền')).toEqual({ served: true, zone_id: 'Z4', zone_name: 'Thủ Đức' });
    expect(await customer.checkArea('Q9')).toEqual({ served: true, zone_id: 'Z4', zone_name: 'Thủ Đức' });
    expect(await customer.checkArea('An Phú')).toEqual({ served: true, zone_id: 'Z4', zone_name: 'Thủ Đức' });
    expect(await customer.checkArea('An Phú Đông, Quận 12')).toEqual({ served: true, zone_id: 'Z6', zone_name: 'Gò Vấp – Quận 12' });
  });

  it('MealChangeSheet.vue và main.css chặn tràn ngang modal ở cả desktop và mobile', () => {
    const sheet = readFileSync(resolve(process.cwd(), 'src/components/dashboard/MealChangeSheet.vue'), 'utf8');
    const styleBlock = sheet.match(/<style scoped>[\s\S]*<\/style>/)?.[0] || '';
    expect(styleBlock).toContain('box-sizing: border-box');
    expect(styleBlock).toContain('min-width: 0');
    expect(styleBlock).toContain('minmax(0, 1fr)');
    expect(styleBlock).not.toContain('white-space: nowrap');

    const mainCss = readFileSync(resolve(process.cwd(), 'src/assets/styles/main.css'), 'utf8');
    expect(mainCss).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(mainCss).toContain('overflow-x: hidden');

    const stepAbout = readFileSync(resolve(process.cwd(), 'src/components/plans/StepAbout.vue'), 'utf8');
    expect(stepAbout).toContain('resolveZoneAlias');
    expect(stepAbout).toContain('matchedZoneAlias');
  });

  it('MealChangeSheet.vue dùng tỷ lệ card món gọn gàng và CreditTab.vue ẩn cảnh báo đối soát 0đ', () => {
    const sheet = readFileSync(resolve(process.cwd(), 'src/components/dashboard/MealChangeSheet.vue'), 'utf8');
    expect(sheet).toContain('font-size: 14px;');
    expect(sheet).toContain('font-size: 12.5px;');
    expect(sheet).toContain('padding: 10px 14px;');
    expect(sheet).toContain('gap: 8px;');

    const creditTab = readFileSync(resolve(process.cwd(), 'src/components/dashboard/CreditTab.vue'), 'utf8');
    const accountVi = readFileSync(resolve(process.cwd(), 'src/shared/i18n/locales/vi/account.js'), 'utf8');
    expect(creditTab).toContain('(sum.reconciliation.unallocated_real_vnd || 0) > 0');
    expect(creditTab).toContain("<span>{{ t('account.creditTab.reconWarnPre'");
    expect(accountVi).toContain('Có số dư lịch sử chưa đủ bằng chứng nguồn thanh toán');
  });

  it('WeekCard.vue hiển thị "Đang giữ tiền, chưa chốt trừ · Chốt trừ lúc" khi paid/held có mốc charge_at ở tương lai và "Đã chốt trừ tiền lúc" khi ở quá khứ', async () => {
    const future = await mountWeekCard({
      charge: { state: 'paid', at: '2027-01-01T00:00:00.000Z', reason: '' }
    });
    expect(future.html).toContain('Đang giữ tiền, chưa chốt trừ · Chốt trừ lúc');
    expect(future.html).not.toContain('Đã chốt trừ tiền lúc');

    const heldFuture = await mountWeekCard({
      charge: { state: 'held', at: '2027-01-01T00:00:00.000Z', reason: '' }
    });
    expect(heldFuture.html).toContain('Đang giữ tiền, chưa chốt trừ · Chốt trừ lúc');

    const past = await mountWeekCard({
      charge: { state: 'paid', at: '2026-11-30T00:00:00.000Z', reason: '' }
    });
    expect(past.html).toContain('Đã chốt trừ tiền lúc');
    expect(past.html).not.toContain('Đang giữ tiền, chưa chốt trừ · Chốt trừ lúc');
  });
});

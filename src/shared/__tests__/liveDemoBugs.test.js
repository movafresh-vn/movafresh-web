import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createCustomerApi } from '../api/customerApi';
import { createPlanDrafts } from '../api/planDraft';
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

async function mountWeekCard(weekOverrides = {}) {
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
      if (this.$.type === WeekCard) cardInstance = this.$;
    }
  });
  await renderToString(app, { modules: new Set() });
  return {
    week,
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

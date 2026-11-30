import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const sb = vi.hoisted(() => ({
  getAccessToken: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  requestPhoneLinkOtp: vi.fn(),
  verifyPhoneLinkOtp: vi.fn(),
  signOut: vi.fn()
}));
vi.mock('../../services/supabase', () => sb);

import { DISHES } from '../data/catalog';
import {
  ALLERGENS,
  AVOIDS,
  SUPPORTED_RESTRICTION_IDS,
  normalizeRestrictionIds,
  surveyAnswersFromProfile
} from '../domain/profilePreferences';
import { allowedDishes, generateMeals } from '../domain/mealPlan';
import { createPlanDrafts } from '../api/planDraft';
import { localizeAuthError } from '../domain/authError';
import { useMovaStore } from '../../stores/useMovaStore';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';

describe('W11: Đồng bộ kiêng cữ 1-1 với catalog, custom free-text & lỗi auth/Step 1', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('ALLERGENS + AVOIDS khớp 1-1 với tags thực tế trong catalog.js và KHÔNG chứa Tôm cua vỏ / Đậu phộng', () => {
    const catalogTags = new Set(Object.values(DISHES).flatMap((d) => d.tags || []));
    const configuredCodes = [...ALLERGENS.map((a) => a.code), ...AVOIDS.map((t) => t.code)];

    expect(configuredCodes.sort()).toEqual([...catalogTags].sort());
    expect(ALLERGENS.some((a) => /shellfish|peanut|egg|soy/i.test(a.code) || /tôm cua vỏ|đậu phộng/i.test(a.label))).toBe(false);
    expect(normalizeRestrictionIds(['no_shellfish', 'no_peanuts', 'no_seafood', 'no_beef'])).toEqual(['no_seafood', 'no_beef']);

    const stepAboutSrc = readFileSync(resolve(process.cwd(), 'src/components/plans/StepAbout.vue'), 'utf8')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(stepAboutSrc).not.toMatch(/\{\s*id:\s*['"]no_shellfish['"]/);
    expect(stepAboutSrc).not.toMatch(/\{\s*id:\s*['"]no_peanuts['"]/);
    expect(stepAboutSrc).not.toMatch(/\{\s*id:\s*['"]no_nuts['"]/);
  });

  it('mọi mục trong SUPPORTED_RESTRICTION_IDS lọc sạch 100% món chứa thành phần tương ứng', () => {
    const mapTag = {
      no_seafood: 'seafood',
      no_gluten: 'gluten',
      no_lactose: 'lactose',
      no_beef: 'beef',
      no_pork: 'pork',
      no_spicy: 'spicy'
    };
    for (const id of SUPPORTED_RESTRICTION_IDS) {
      const meals = generateMeals({
        householdSize: 2,
        restrictions: [id],
        mealsCount: 5,
        rand: () => 0.1,
        westernCount: 1
      });
      for (const m of meals) {
        for (const dishId of Object.values(m.dishes)) {
          expect(DISHES[dishId].tags).not.toContain(mapTag[id]);
        }
      }
    }
  });

  it('từ khóa tự nhập ngoài từ điển lọc theo tên/nguyên liệu món, không chặn lên thực đơn & giữ ghi chú', () => {
    const proteins = allowedDishes('protein', [], { western: true, avoidNote: 'kiêng nấm' });
    expect(proteins.some((d) => d.id === 'D-WST-002')).toBe(false);

    const drafts = createPlanDrafts();
    const { profile } = drafts.createProfile({
      zone: { zone_id: 'Z1', name: 'TP.HCM Trung tâm', province: 'TP.HCM' },
      req: {
        user_contact: { phone_or_email: '0908123456' },
        survey_answers: {
          living_area: 'Quận 1',
          household_size: 2,
          weekly_home_meals_count: 5,
          allergies_and_restrictions: ['no_seafood'],
          avoid_free_text: 'kiêng bột ngọt, nấm rơm'
        }
      }
    });
    expect(profile.avoidNote).toBe('kiêng bột ngọt, nấm rơm');
    expect(profile.survey.avoid_free_text).toBe('kiêng bột ngọt, nấm rơm');
    const gen = drafts.generate({ profileId: profile.id, weekNumber: 1 });
    expect(gen.view?.meals).toHaveLength(5);
  });

  it('surveyAnswersFromProfile tự map shellfish cũ sang no_seafood để không lỗi', () => {
    const ans = surveyAnswersFromProfile({
      district: 'Quận 1',
      safety_profile: { allergen_codes: ['shellfish', 'lactose'], avoid_tags: ['spicy'] }
    });
    expect(ans.avoid).toEqual(['no_seafood', 'no_lactose', 'no_spicy']);
  });

  it('localizeAuthError Việt hóa "User is banned" / "user_banned" trong OTP auth', async () => {
    const bannedMsg = 'Số điện thoại này hiện đang tạm khóa trên hệ thống. Vui lòng dùng số điện thoại khác hoặc liên hệ hỗ trợ Mova Fresh.';
    expect(localizeAuthError(new Error('User is banned'))).toBe(bannedMsg);
    expect(localizeAuthError({ code: 'user_banned', message: 'User is banned' })).toBe(bannedMsg);

    sb.requestOtp.mockRejectedValueOnce(Object.assign(new Error('User is banned'), { code: 'user_banned' }));
    const s = useMovaStore();
    expect(await s.requestOtp('0908123456')).toBe(bannedMsg);
  });

  it('clearCheckoutErrors xóa lỗi Step 3 (AUTH_REQUIRED) khi quay lại Step 1', () => {
    const planFlow = usePlanFlowStore();
    planFlow.error = 'Hãy xác thực số điện thoại để tiếp tục';
    planFlow.errorCode = 'AUTH_REQUIRED';
    planFlow.clearCheckoutErrors();
    expect(planFlow.error).toBe('');
    expect(planFlow.errorCode).toBe('');
  });
});

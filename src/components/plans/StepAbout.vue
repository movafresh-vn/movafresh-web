<template>
  <section class="about-container" aria-live="polite">
    <!-- Màn đầu: q = 0 (Đăng nhập MXH & Liên hệ nhanh) -->
    <div v-if="q === 0" class="pl-card about-welcome">
      <h1 class="pl-h1">{{ t('plans.about.welcomeTitle') }}</h1>
      <p class="pl-lead">
        {{ t('plans.about.welcomeLeadPre') }}
        <b class="num">{{ fmt(giftMax) }}</b>
        {{ t('plans.about.welcomeLeadPost') }}
      </p>

      <form class="pl-stack" @submit.prevent="saveContact">
        <label class="pl-label" for="plContact">{{ t('plans.about.contactLabel') }}</label>
        <input
          id="plContact"
          v-model="contactInput"
          class="pl-input"
          type="text"
          inputmode="email"
          autocomplete="email"
          :placeholder="t('plans.about.contactPlaceholder')"
          required
        />
        <p v-if="store.error" class="pl-error" role="alert">{{ store.error }}</p>
        <button class="pl-btn primary" type="submit">{{ t('plans.about.startBtn') }}</button>
      </form>
    </div>

    <!-- Màn khảo sát Split-Screen: q = 1 đến 6 -->
    <div v-else class="about-split">
      <!-- Cột Trái: Câu hỏi, vùng tương tác & Hộp cam kết ngữ cảnh -->
      <div class="about-left pl-card">
        <div class="q-head">
          <button class="pl-back" type="button" @click="go(q - 1)">{{ t('plans.about.backBtn') }}</button>
          <span class="q-count num">{{ t('plans.about.stepCounter', { q, last: LAST }) }}</span>
        </div>
        <div class="q-bar" aria-hidden="true">
          <i :style="{ width: (Math.min(q, LAST) / LAST * 100) + '%' }"></i>
        </div>

        <!-- 1. Quận / Huyện -->
        <div v-if="q === 1" class="step-body">
          <h2 class="step-title">{{ t('plans.about.q1.title') }}</h2>
          <p class="step-sub">{{ t('plans.about.q1.sub') }}</p>

          <div class="pl-chips">
            <button
              v-for="d in districts"
              :key="d"
              type="button"
              class="pl-chip"
              :class="{ on: store.answers.district === d && !customOpen }"
              :aria-pressed="store.answers.district === d && !customOpen"
              @click="pickDistrict(d)"
            >{{ d }}</button>
            <button
              type="button"
              class="pl-chip"
              :class="{ on: customOpen }"
              :aria-pressed="customOpen"
              @click="customOpen = true"
            >{{ t('plans.about.q1.otherBtn') }}</button>
          </div>

          <div v-if="customOpen" class="pl-stack other-zone-input">
            <label class="pl-label" for="plOther">{{ t('plans.about.q1.otherLabel') }}</label>
            <input
              id="plOther"
              v-model="customText"
              class="pl-input"
              type="text"
              :placeholder="t('plans.about.q1.otherPlaceholder')"
              @input="outOfZone = false"
            />
            <div v-if="matchedZoneAlias" class="pl-panel good zone-alias-hint" role="status">
              <div class="zone-alias-text">
                <MapPin :size="16" aria-hidden="true" />
                <span>
                  {{ t('plans.about.q1.aliasHintPrefix') }} <b>{{ matchedZoneAlias.zoneName }} ({{ matchedZoneAlias.zoneId }})</b>{{ t('plans.about.q1.aliasHintSuffix') }}
                </span>
              </div>
              <button
                type="button"
                class="pl-btn sm primary"
                @click="applyZoneAlias(matchedZoneAlias)"
              >
                <Check :size="15" aria-hidden="true" />
                <span>{{ t('plans.about.q1.chooseDistrictBtn', { district: matchedZoneAlias.district }) }}</span>
              </button>
            </div>
          </div>

          <div v-if="outOfZone" class="pl-panel warn" role="alert">
            <b>{{ t('plans.about.q1.outOfZoneTitle', { district: store.answers.district }) }}</b>
            <p v-if="!store.waitlist">{{ t('plans.about.q1.waitlistPrompt') }}</p>
            <p v-else class="ok-line">{{ t('plans.about.q1.waitlistDone', { contact: store.contact, district: store.waitlist.district }) }}</p>
            <button v-if="!store.waitlist" class="pl-btn orange" type="button" @click="joinWaitlist">{{ t('plans.about.q1.waitlistBtn') }}</button>
            <button class="pl-btn" type="button" @click="chooseOther">{{ t('plans.about.q1.chooseOtherAreaBtn') }}</button>
          </div>
        </div>

        <!-- 2. Quy mô gia đình: Người lớn & Trẻ em (0-12 tuổi) -->
        <div v-else-if="q === 2" class="step-body">
          <h2 class="step-title">{{ t('plans.about.q2.title') }}</h2>
          <p class="step-sub">{{ t('plans.about.q2.sub') }}</p>

          <div class="family-steppers-grid">
            <!-- Stepper Người lớn -->
            <div class="stepper-card">
              <span class="stepper-label"><User :size="16" aria-hidden="true" /> {{ t('plans.about.q2.adultsTitle') }}</span>
              <PeopleStepper
                :model-value="adultsCount"
                :min="1"
                :max="10"
                :label="t('plans.about.q2.adultsLabel')"
                :sublabel="t('plans.about.q2.adultsSub')"
                @update:model-value="updateAdults"
              />
            </div>

            <!-- Stepper Trẻ em (0-12 tuổi) -->
            <div class="stepper-card">
              <span class="stepper-label"><Baby :size="16" aria-hidden="true" /> {{ t('plans.about.q2.childrenTitle') }}</span>
              <PeopleStepper
                :model-value="childrenCount"
                :min="0"
                :max="6"
                :label="t('plans.about.q2.childrenLabel')"
                :sublabel="t('plans.about.q2.childrenSub')"
                @update:model-value="updateChildren"
              />
            </div>
          </div>

          <!-- Huy hiệu tổng số suất & lưu ý trẻ nhỏ -->
          <div class="family-summary-badge">
            <span class="total-head">
              <UtensilsCrossed :size="16" aria-hidden="true" />
              <span>{{ t('plans.about.q2.summaryPrefix') }} <b>{{ t('plans.about.q2.summaryMembers', { count: totalHouseholdSize }) }}</b> {{ t('plans.about.q2.summaryServings', { count: totalHouseholdSize }) }}</span>
            </span>
            <p v-if="childrenCount > 0" class="child-priority-hint">
              <Heart :size="15" aria-hidden="true" class="inline-ico" /> <span><b>{{ t('plans.about.q2.childPriorityPrefix') }}</b> {{ t('plans.about.q2.childPriorityBody') }}</span>
            </p>
          </div>
        </div>

        <!-- 3. Khẩu vị & Nguồn đạm (Thích / Hạn chế) -->
        <div v-else-if="q === 3" class="step-body">
          <h2 class="step-title">{{ t('plans.about.q3.title') }}</h2>
          <p class="step-sub">{{ t('plans.about.q3.sub') }}</p>

          <!-- Nhóm Nguồn Đạm -->
          <div class="pref-section">
            <h3 class="pref-group-title"><Beef :size="17" aria-hidden="true" /> {{ t('plans.about.q3.proteinsTitle') }}</h3>
            <div class="thumbs-grid">
              <div
                v-for="p in PROTEIN_SOURCES"
                :key="p.id"
                class="thumb-item-card"
                :class="{
                  'is-like': getProteinPref(p.id) === 'like',
                  'is-dislike': getProteinPref(p.id) === 'dislike'
                }"
              >
                <div class="item-info">
                  <span class="item-icon" aria-hidden="true"><component :is="p.iconComp" :size="19" :stroke-width="1.9" /></span>
                  <div class="item-texts">
                    <b class="item-name">{{ p.name }}</b>
                    <small class="item-desc">{{ p.desc }}</small>
                  </div>
                </div>

                <div class="thumb-btns" role="group" :aria-label="t('plans.about.q3.choiceAria', { name: p.name })">
                  <button
                    type="button"
                    class="thumb-btn like"
                    :class="{ active: getProteinPref(p.id) === 'like' }"
                    :title="t('plans.about.q3.likeTitle', { name: p.name })"
                    :aria-label="t('plans.about.q3.likeTitle', { name: p.name })"
                    :aria-pressed="getProteinPref(p.id) === 'like'"
                    @click="setProteinPref(p.id, 'like')"
                  >
                    <ThumbsUp :size="16" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="thumb-btn dislike"
                    :class="{ active: getProteinPref(p.id) === 'dislike' }"
                    :title="t('plans.about.q3.dislikeTitle', { name: p.name })"
                    :aria-label="t('plans.about.q3.dislikeTitle', { name: p.name })"
                    :aria-pressed="getProteinPref(p.id) === 'dislike'"
                    @click="setProteinPref(p.id, 'dislike')"
                  >
                    <ThumbsDown :size="16" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Nhóm Phong cách ẩm thực -->
          <div class="pref-section" style="margin-top: 14px;">
            <h3 class="pref-group-title"><Utensils :size="17" aria-hidden="true" /> {{ t('plans.about.q3.cuisinesTitle') }}</h3>
            <div class="thumbs-grid">
              <div
                v-for="c in CUISINE_STYLES"
                :key="c.id"
                class="thumb-item-card"
                :class="{
                  'is-like': getCuisinePref(c.id) === 'like',
                  'is-dislike': getCuisinePref(c.id) === 'dislike'
                }"
              >
                <div class="item-info">
                  <span class="item-icon" aria-hidden="true"><component :is="c.iconComp" :size="19" :stroke-width="1.9" /></span>
                  <div class="item-texts">
                    <b class="item-name">{{ c.name }}</b>
                    <small class="item-desc">{{ c.desc }}</small>
                  </div>
                </div>

                <div class="thumb-btns" role="group" :aria-label="t('plans.about.q3.choiceAria', { name: c.name })">
                  <button
                    type="button"
                    class="thumb-btn like"
                    :class="{ active: getCuisinePref(c.id) === 'like' }"
                    :title="t('plans.about.q3.likeStyleTitle', { name: c.name })"
                    :aria-label="t('plans.about.q3.likeStyleTitle', { name: c.name })"
                    :aria-pressed="getCuisinePref(c.id) === 'like'"
                    @click="setCuisinePref(c.id, 'like')"
                  >
                    <ThumbsUp :size="16" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="thumb-btn dislike"
                    :class="{ active: getCuisinePref(c.id) === 'dislike' }"
                    :title="t('plans.about.q3.dislikeTitle', { name: c.name })"
                    :aria-label="t('plans.about.q3.dislikeTitle', { name: c.name })"
                    :aria-pressed="getCuisinePref(c.id) === 'dislike'"
                    @click="setCuisinePref(c.id, 'dislike')"
                  >
                    <ThumbsDown :size="16" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. Kiêng cữ & Dị ứng (Zero-Tolerance) -->
        <div v-else-if="q === 4" class="step-body">
          <h2 class="step-title">{{ t('plans.about.q4.title') }}</h2>
          <p class="step-sub">{{ t('plans.about.q4.sub') }}</p>

          <!-- Lưới ô vuông kiêng cữ -->
          <div class="allergies-grid">
            <button
              v-for="item in ALLERGY_ITEMS"
              :key="item.id"
              type="button"
              class="allergy-square-btn"
              :class="{ on: isAvoidSelected(item.id) }"
              :aria-pressed="isAvoidSelected(item.id)"
              @click="toggleAvoidItem(item.id)"
            >
              <span class="sq-icon" aria-hidden="true"><component :is="item.iconComp" :size="20" :stroke-width="1.85" /></span>
              <span class="sq-label">{{ item.label }}</span>
              <span v-if="isAvoidSelected(item.id)" class="sq-check" aria-hidden="true"><Check :size="14" :stroke-width="2.6" /></span>
            </button>
          </div>

          <!-- Ô nhập kiêng cữ khác -->
          <div v-if="showCustomAvoidInput" class="custom-input-box">
            <label class="pl-label" for="customAvoid">{{ t('plans.about.q4.customLabel') }}</label>
            <input
              id="customAvoid"
              v-model="customAvoidText"
              class="pl-input"
              type="text"
              :placeholder="t('plans.about.q4.customPlaceholder')"
              @input="analyzeAvoidText"
            />
            <p v-if="avoidAnalysisTags.length" class="auto-tag-hint">
              <Check :size="14" aria-hidden="true" />
              <span>{{ t('plans.about.q4.autoExcluded') }} <b>{{ avoidAnalysisTags.join(', ') }}</b></span>
            </p>
            <p v-else-if="customAvoidText.trim()" class="auto-tag-hint">
              <Check :size="14" aria-hidden="true" />
              <span>{{ t('plans.about.q4.customRecordedPre') }} <b>{{ customAvoidText.trim() }}</b> {{ t('plans.about.q4.customRecordedPost') }}</span>
            </p>
          </div>
        </div>

        <!-- 5. Số bữa nấu tại nhà & Thể trạng gia đình -->
        <div v-else-if="q === 5" class="step-body">
          <h2 class="step-title">{{ t('plans.about.q5.title') }}</h2>
          <p class="step-sub">{{ t('plans.about.q5.sub') }}</p>

          <div class="stepper-wrap" style="padding: 10px 0;">
            <div class="ps" role="group" :aria-label="t('plans.about.q5.mealsGroupAria')">
              <button
                type="button"
                class="ps-btn"
                :disabled="store.answers.meals <= 3"
                :aria-label="t('plans.about.q5.lessMealAria')"
                @click="store.setAnswer('meals', store.answers.meals - 1)"
              >−</button>
              <div class="ps-val num">
                <b>{{ store.answers.meals }}</b>
                <span>{{ t('plans.about.q5.mealsPerWeekUnit') }}</span>
              </div>
              <button
                type="button"
                class="ps-btn"
                :disabled="store.answers.meals >= 21"
                :aria-label="t('plans.about.q5.moreMealAria')"
                @click="store.setAnswer('meals', store.answers.meals + 1)"
              >+</button>
            </div>
          </div>

          <h3 class="pref-group-title" style="margin-top: 16px;">{{ t('plans.about.q5.needsTitle') }}</h3>
          <div class="pl-chips col">
            <button
              v-for="n in HEALTH_NEEDS"
              :key="n.id"
              type="button"
              class="pl-chip"
              :class="{ on: isNeedActive(n.id) }"
              :aria-pressed="isNeedActive(n.id)"
              @click="toggleNeed(n.id)"
            >{{ n.label }}</button>
          </div>

          <div v-if="showCustomNeedInput" class="custom-input-box">
            <label class="pl-label" for="customNeed">{{ t('plans.about.q5.customNeedLabel') }}</label>
            <input
              id="customNeed"
              v-model="customNeedText"
              class="pl-input"
              type="text"
              :placeholder="t('plans.about.q5.customNeedPlaceholder')"
              @input="analyzeNeedText"
            />
            <p v-if="needAnalysisTags.length" class="auto-tag-hint">
              <Check :size="14" aria-hidden="true" /> {{ t('plans.about.q5.autoNeedPrefix') }} <b>{{ needAnalysisTags.join(', ') }}</b>
            </p>
          </div>
        </div>

        <!-- 6. Chi tiêu đi chợ hàng tuần (Trần mềm định hướng) -->
        <div v-else-if="q === 6" class="step-body">
          <h2 class="step-title">{{ t('plans.about.q6.title') }}</h2>
          <p class="step-sub">{{ t('plans.about.q6.sub') }}</p>

          <div class="pl-chips col">
            <button
              v-for="v in budgetChoices"
              :key="v"
              type="button"
              class="pl-chip num"
              :class="{ on: store.answers.budget === v && !isCustomBudget }"
              :aria-pressed="store.answers.budget === v && !isCustomBudget"
              @click="pickStandardBudget(v)"
            >{{ budgetChoiceLabel(v, { mealsPerWeek: store.answers.meals }) }}</button>
            <button
              type="button"
              class="pl-chip"
              :class="{ on: isCustomBudget }"
              :aria-pressed="isCustomBudget"
              @click="toggleCustomBudget"
            >{{ t('plans.about.q6.otherBudgetBtn') }}</button>
          </div>

          <!-- Khung nhập chi tiêu tùy chỉnh -->
          <p v-if="budgetNote" class="budget-explain" data-testid="budget-explain" role="status">{{ budgetNote.text }}</p>

          <div v-if="isCustomBudget" class="custom-budget-box" role="group" :aria-label="t('plans.about.q6.customBoxAria')">
            <label class="pl-label" for="customBudgetInput">{{ t('plans.about.q6.customInputLabel') }}</label>
            <div class="custom-budget-stepper">
              <button
                type="button"
                class="budget-step-btn"
                :disabled="customBudgetValue <= MIN_BUDGET"
                :aria-label="t('plans.about.q6.stepDownAria')"
                @click="stepBudget(-BUDGET_STEP)"
              >−</button>
              <div class="budget-input-wrap">
                <input
                  id="customBudgetInput"
                  v-model="customBudgetText"
                  class="pl-input budget-num-input"
                  type="text"
                  inputmode="numeric"
                  :placeholder="t('plans.about.q6.customPlaceholder')"
                  @input="onBudgetTextInput"
                  @blur="onBudgetTextBlur"
                />
              </div>
              <button
                type="button"
                class="budget-step-btn"
                :disabled="customBudgetValue >= MAX_BUDGET"
                :aria-label="t('plans.about.q6.stepUpAria')"
                @click="stepBudget(BUDGET_STEP)"
              >+</button>
            </div>
            <p class="budget-hint">
              {{ t('plans.about.q6.hint', { min: fmt(MIN_BUDGET), max: fmt(MAX_BUDGET) }) }}
            </p>
          </div>
        </div>

        <!-- HỘP CAM KẾT NGỮ CẢNH -->
        <div class="context-commitment-box" role="note">
          <div class="c-head">
            <span class="c-icon" aria-hidden="true"><component :is="currentCommitment.iconComp" :size="18" :stroke-width="2" /></span>
            <b class="c-title">{{ currentCommitment.title }}</b>
          </div>
          <p class="c-desc">{{ currentCommitment.desc }}</p>
        </div>

        <p v-if="visibleStepError" class="pl-error" role="alert">{{ visibleStepError }}</p>

        <!-- Fixed / compact footer navigation -->
        <div class="q-foot">
          <button v-if="q < LAST" class="pl-btn primary step-next-btn" type="button" :disabled="!canNext" @click="next">
            {{ t('plans.about.continueBtn') }}
          </button>
          <template v-else>
            <button class="pl-btn primary step-next-btn" type="button" @click="finish">
              {{ t('plans.about.finishBtn') }}
            </button>
            <button class="pl-btn ghost" type="button" @click="clearBudgetAndFinish">
              {{ t('plans.about.skipBudgetBtn') }}
            </button>
          </template>
        </div>
      </div>

      <!-- Cột Phải: Khung hình ảnh ẩm thực nguyên bản, không bị che tâm -->
      <aside class="about-right" :aria-label="t('plans.about.visualAria')">
        <div class="visual-card">
          <div class="visual-img-container">
            <img :src="currentSceneImage" :alt="currentSceneTitle" class="visual-photo" loading="eager" decoding="async" />
            <div class="visual-art" :class="'scene-q' + q">
              <div class="art-badge-strip">
                <span class="art-badge">
                  <component :is="currentSceneBadge.iconComp" :size="13" aria-hidden="true" />
                  <span>{{ currentSceneBadge.text }}</span>
                </span>
                <span class="art-badge alt">
                  <Clock :size="13" aria-hidden="true" />
                  <span>{{ t('plans.about.visualTimeBadge') }}</span>
                </span>
              </div>
              <div class="art-caption-box">
                <h4 class="art-caption-title">{{ currentSceneTitle }}</h4>
                <p class="art-caption-sub">{{ currentSceneSubtitle }}</p>
              </div>
            </div>
          </div>

          <!-- Dải 3 ưu điểm cốt lõi chân khung ảnh -->
          <div class="visual-pillars">
            <div class="pillar-item">
              <span class="p-icon" aria-hidden="true"><Leaf :size="17" :stroke-width="1.9" /></span>
              <span>{{ t('plans.about.pillars.0') }}</span>
            </div>
            <div class="pillar-item">
              <span class="p-icon" aria-hidden="true"><Snowflake :size="17" :stroke-width="1.9" /></span>
              <span>{{ t('plans.about.pillars.1') }}</span>
            </div>
            <div class="pillar-item">
              <span class="p-icon" aria-hidden="true"><Sparkles :size="17" :stroke-width="1.9" /></span>
              <span>{{ t('plans.about.pillars.2') }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Baby, Ban, Beef, Check, ChefHat, Clock, Drumstick, Fish, Flame,
  Heart, Leaf, MapPin, Milk, PenLine, Salad, Shell, ShieldCheck,
  Snowflake, Sparkles, Sprout, ThumbsDown, ThumbsUp, Truck, User,
  Users, Utensils, UtensilsCrossed, Wallet, Wheat
} from 'lucide-vue-next';
import PeopleStepper from './PeopleStepper.vue';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import { api } from '../../shared/api';
import { BUSINESS } from '../../shared/config/business';
import { fmt } from '../../shared/utils/formatters';
import { resolveZoneAlias } from '../../shared/domain/delivery';
import { budgetChoiceLabel, budgetExplain } from '../../shared/domain/budgetExplain';
import { figmaImg } from '../../shared/utils/assets';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();
const LAST = 6;

const store = usePlanFlowStore();
const route = useRoute();
const router = useRouter();
store.clearCheckoutErrors();

const STEP1_IGNORED_ERROR_CODES = new Set([
  'AUTH_REQUIRED',
  'PAYMENT_TOKEN_REQUIRED',
  'PHONE_NOT_VERIFIED',
  'CYCLE_BLOCKED',
  'CUTOFF_PASSED',
  'DAY_NOT_AVAILABLE',
  'SLOT_NOT_AVAILABLE'
]);

const visibleStepError = computed(() => {
  if (q.value <= 0 || !store.error) return '';
  if (STEP1_IGNORED_ERROR_CODES.has(store.errorCode) || /xác thực số điện thoại/i.test(store.error)) return '';
  return store.error;
});

const q = computed(() => {
  const n = Number(route.query.q);
  if (route.query.q !== undefined && Number.isInteger(n) && n >= 0 && n <= LAST) return n;
  return store.leadId ? 1 : 0;
});

const contactInput = ref(store.contact);
// Danh sách quận lấy từ cấu hình khu giao trước (hiện ngay), rồi thay bằng danh sách của máy chủ khi tải xong.
const districts = ref(BUSINESS.zones.flatMap((z) => z.districts).filter((d) => d !== 'TP. Thủ Đức'));
onMounted(async () => {
  try {
    const areas = await api.customer.serviceAreas();
    const fromServer = areas.flatMap((z) => z.districts).filter((d) => d !== 'TP. Thủ Đức');
    if (fromServer.length) districts.value = fromServer;
  } catch {
    // mất mạng: giữ danh sách có sẵn
  }
});
const customOpen = ref(false);
const customText = ref('');
const outOfZone = ref(false);

const MIN_BUDGET = 200000;
const MAX_BUDGET = 20000000;
const BUDGET_STEP = 100000;
const DEFAULT_CUSTOM_BUDGET = 1800000;

const budgetChoices = BUSINESS.plan.groceryBudgetChoicesVnd;
// Dòng giải thích Q6: mức tuần đang chọn ≈ bao nhiêu cho gói 4 tuần (ước tính, tiền thật do máy chủ tính)
const budgetNote = computed(() => budgetExplain(store.answers.budget, { mealsPerWeek: store.answers.meals }));
const giftMax = BUSINESS.incentives.giftCardWeeklyVnd.reduce((a, b) => a + b, 0);

// Stepper Người lớn & Trẻ em (0-12 tuổi)
const adultsCount = computed(() => {
  return Number(store.answers.adults != null ? store.answers.adults : (store.answers.size || 2));
});
const childrenCount = computed(() => {
  return Number(store.answers.children != null ? store.answers.children : 0);
});
const totalHouseholdSize = computed(() => {
  return Math.min(10, Math.max(1, adultsCount.value + childrenCount.value));
});

function updateAdults(val) {
  store.setAnswer('adults', val);
}
function updateChildren(val) {
  store.setAnswer('children', val);
}

// Danh mục 6 nhóm đạm tươi sạch
const PROTEIN_SOURCES = computed(() => [
  { id: 'beef', name: t('plans.about.q3.proteins.beef.name'), iconComp: Beef, desc: t('plans.about.q3.proteins.beef.desc') },
  { id: 'pork', name: t('plans.about.q3.proteins.pork.name'), iconComp: Drumstick, desc: t('plans.about.q3.proteins.pork.desc') },
  { id: 'chicken', name: t('plans.about.q3.proteins.chicken.name'), iconComp: UtensilsCrossed, desc: t('plans.about.q3.proteins.chicken.desc') },
  { id: 'fish', name: t('plans.about.q3.proteins.fish.name'), iconComp: Fish, desc: t('plans.about.q3.proteins.fish.desc') },
  { id: 'seafood', name: t('plans.about.q3.proteins.seafood.name'), iconComp: Shell, desc: t('plans.about.q3.proteins.seafood.desc') },
  { id: 'plant', name: t('plans.about.q3.proteins.plant.name'), iconComp: Sprout, desc: t('plans.about.q3.proteins.plant.desc') }
]);

// Danh mục 3 phong cách ẩm thực
const CUISINE_STYLES = computed(() => [
  { id: 'viet', name: t('plans.about.q3.cuisines.viet.name'), iconComp: Salad, desc: t('plans.about.q3.cuisines.viet.desc') },
  { id: 'asian', name: t('plans.about.q3.cuisines.asian.name'), iconComp: Utensils, desc: t('plans.about.q3.cuisines.asian.desc') },
  { id: 'western', name: t('plans.about.q3.cuisines.western.name'), iconComp: ChefHat, desc: t('plans.about.q3.cuisines.western.desc') }
]);

function getProteinPref(id) {
  return store.answers.proteinPrefs?.[id] || 'neutral';
}

function setProteinPref(id, type) {
  const cur = getProteinPref(id);
  const nextVal = cur === type ? 'neutral' : type;
  const prefs = { ...(store.answers.proteinPrefs || {}), [id]: nextVal };
  store.setAnswer('proteinPrefs', prefs);

  // Đồng bộ sang avoid nếu không thích
  let curAvoid = [...(store.answers.avoid || [])];
  if (id === 'beef') {
    if (nextVal === 'dislike' && !curAvoid.includes('no_beef')) curAvoid.push('no_beef');
    if (nextVal !== 'dislike') curAvoid = curAvoid.filter((x) => x !== 'no_beef');
  } else if (id === 'pork') {
    if (nextVal === 'dislike' && !curAvoid.includes('no_pork')) curAvoid.push('no_pork');
    if (nextVal !== 'dislike') curAvoid = curAvoid.filter((x) => x !== 'no_pork');
  } else if (id === 'fish' || id === 'seafood') {
    if (nextVal === 'dislike' && !curAvoid.includes('no_seafood')) curAvoid.push('no_seafood');
    if (nextVal !== 'dislike' && prefs.fish !== 'dislike' && prefs.seafood !== 'dislike') {
      curAvoid = curAvoid.filter((x) => x !== 'no_seafood');
    }
  }
  store.setAnswer('avoid', curAvoid);
}

function getCuisinePref(id) {
  return store.answers.cuisinePrefs?.[id] || 'neutral';
}

function setCuisinePref(id, type) {
  const cur = getCuisinePref(id);
  const nextVal = cur === type ? 'neutral' : type;
  const prefs = { ...(store.answers.cuisinePrefs || {}), [id]: nextVal };
  store.setAnswer('cuisinePrefs', prefs);

  // Đồng bộ sang cuisines list & cuisine
  const activeLikes = Object.entries(prefs).filter(([_, v]) => v === 'like').map(([k]) => k);
  const sel = activeLikes.length > 0 ? activeLikes : ['viet'];
  store.setAnswer('cuisines', sel);
  if (prefs.western === 'like' || sel.includes('western')) {
    store.setAnswer('cuisine', sel.length > 1 ? 'viet_western' : 'western');
  } else {
    store.setAnswer('cuisine', 'viet');
  }
}

// Danh mục Kiêng cữ / Dị ứng dạng lưới ô vuông (đồng bộ 1-1 với catalog.js và SURVEY_AVOID_MAP ở backend)
const ALLERGY_ITEMS = computed(() => [
  { id: 'none', label: t('plans.about.q4.items.none'), iconComp: Check },
  { id: 'no_seafood', label: t('plans.about.q4.items.no_seafood'), iconComp: Fish },
  { id: 'no_gluten', label: t('plans.about.q4.items.no_gluten'), iconComp: Wheat },
  { id: 'no_lactose', label: t('plans.about.q4.items.no_lactose'), iconComp: Milk },
  { id: 'no_beef', label: t('plans.about.q4.items.no_beef'), iconComp: Beef },
  { id: 'no_pork', label: t('plans.about.q4.items.no_pork'), iconComp: Ban },
  { id: 'no_spicy', label: t('plans.about.q4.items.no_spicy'), iconComp: Flame },
  { id: 'custom_avoid', label: t('plans.about.q4.items.custom_avoid'), iconComp: PenLine }
]);

const showCustomAvoidInput = ref(Boolean(store.answers.avoidNote));
const customAvoidText = ref(store.answers.avoidNote || '');
const avoidAnalysisTags = ref([]);

function isAvoidSelected(id) {
  if (id === 'none') {
    return (!store.answers.avoid || store.answers.avoid.length === 0) && !showCustomAvoidInput.value;
  }
  if (id === 'custom_avoid') return showCustomAvoidInput.value;
  return store.answers.avoid?.includes(id);
}

function toggleAvoidItem(id) {
  if (id === 'none') {
    showCustomAvoidInput.value = false;
    customAvoidText.value = '';
    avoidAnalysisTags.value = [];
    store.setAnswer('avoid', []);
    store.setAnswer('avoidNote', '');
    return;
  }
  if (id === 'custom_avoid') {
    showCustomAvoidInput.value = !showCustomAvoidInput.value;
    if (!showCustomAvoidInput.value) {
      customAvoidText.value = '';
      avoidAnalysisTags.value = [];
      store.setAnswer('avoidNote', '');
    }
    return;
  }
  const cur = [...(store.answers.avoid || [])];
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  store.setAnswer('avoid', next);
}

function analyzeAvoidText() {
  const raw = customAvoidText.value;
  const low = raw.toLowerCase();
  const tags = [];
  const curAvoid = [...(store.answers.avoid || [])];

  if (low.includes('bò') || low.includes('beef')) {
    tags.push(t('plans.about.q4.detectedTags.beef'));
    if (!curAvoid.includes('no_beef')) curAvoid.push('no_beef');
  }
  if (low.includes('heo') || low.includes('lợn') || low.includes('pork')) {
    tags.push(t('plans.about.q4.detectedTags.pork'));
    if (!curAvoid.includes('no_pork')) curAvoid.push('no_pork');
  }
  if (low.includes('tôm') || low.includes('cua') || low.includes('cá') || low.includes('hải sản') || low.includes('seafood') || low.includes('shrimp') || low.includes('prawn') || low.includes('fish') || low.includes('crab')) {
    tags.push(t('plans.about.q4.detectedTags.seafood'));
    if (!curAvoid.includes('no_seafood')) curAvoid.push('no_seafood');
  }
  if (low.includes('cay') || low.includes('ớt') || low.includes('tiêu') || low.includes('spicy') || low.includes('chili') || low.includes('pepper')) {
    tags.push(t('plans.about.q4.detectedTags.spicy'));
    if (!curAvoid.includes('no_spicy')) curAvoid.push('no_spicy');
  }
  if (low.includes('bột mì') || low.includes('gluten') || low.includes('bánh mì') || low.includes('wheat') || low.includes('flour')) {
    tags.push(t('plans.about.q4.detectedTags.gluten'));
    if (!curAvoid.includes('no_gluten')) curAvoid.push('no_gluten');
  }
  if (low.includes('sữa') || low.includes('lactose') || low.includes('bơ sữa') || low.includes('milk') || low.includes('dairy')) {
    tags.push(t('plans.about.q4.detectedTags.lactose'));
    if (!curAvoid.includes('no_lactose')) curAvoid.push('no_lactose');
  }

  avoidAnalysisTags.value = tags;
  store.setAnswer('avoid', [...new Set(curAvoid)]);
  store.setAnswer('avoidNote', raw.trim().slice(0, 300));
}

// Nhu cầu sức khỏe & Thể trạng
const HEALTH_NEEDS = computed(() => [
  { id: 'balanced', label: t('plans.about.q5.needs.balanced') },
  { id: 'gym', label: t('plans.about.q5.needs.gym') },
  { id: 'weight_loss', label: t('plans.about.q5.needs.weight_loss') },
  { id: 'limit_sugar', label: t('plans.about.q5.needs.limit_sugar') },
  { id: 'sensitive_stomach', label: t('plans.about.q5.needs.sensitive_stomach') },
  { id: 'elderly', label: t('plans.about.q5.needs.elderly') },
  { id: 'young_child', label: t('plans.about.q5.needs.young_child') },
  { id: 'gout', label: t('plans.about.q5.needs.gout') },
  { id: 'meat_lover', label: t('plans.about.q5.needs.meat_lover') },
  { id: 'custom_need', label: t('plans.about.q5.needs.custom_need') }
]);

const showCustomNeedInput = ref(false);
const customNeedText = ref('');
const needAnalysisTags = ref([]);

function isNeedActive(id) {
  if (id === 'custom_need') return showCustomNeedInput.value;
  return store.answers.needs?.includes(id);
}

function toggleNeed(id) {
  if (id === 'custom_need') {
    showCustomNeedInput.value = !showCustomNeedInput.value;
    if (!showCustomNeedInput.value) {
      customNeedText.value = '';
      needAnalysisTags.value = [];
    }
    return;
  }
  const cur = store.answers.needs || [];
  store.setAnswer('needs', cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
}

function analyzeNeedText() {
  const low = customNeedText.value.toLowerCase();
  const tags = [];
  const cur = [...(store.answers.needs || [])];
  const curAvoid = [...(store.answers.avoid || [])];

  if (low.includes('gout') || low.includes('gút') || low.includes('purin')) {
    tags.push(t('plans.about.q5.detectedNeeds.gout'));
    if (!cur.includes('gout')) cur.push('gout');
    if (!curAvoid.includes('no_seafood')) curAvoid.push('no_seafood');
  }
  if (low.includes('không hải sản') || low.includes('dị ứng hải sản') || low.includes('kiêng hải sản') || low.includes('no seafood')) {
    tags.push(t('plans.about.q5.detectedNeeds.noSeafood'));
    if (!curAvoid.includes('no_seafood')) curAvoid.push('no_seafood');
  }
  if (low.includes('dầu') || low.includes('dạ dày') || low.includes('tiêu hóa') || low.includes('thanh đạm') || low.includes('stomach') || low.includes('gentle') || low.includes('digest')) {
    tags.push(t('plans.about.q5.detectedNeeds.gentle'));
    if (!cur.includes('sensitive_stomach')) cur.push('sensitive_stomach');
  }
  if (low.includes('gym') || low.includes('cơ bắp') || low.includes('tập') || low.includes('protein') || low.includes('fitness') || low.includes('muscle')) {
    tags.push(t('plans.about.q5.detectedNeeds.gym'));
    if (!cur.includes('gym')) cur.push('gym');
  }
  if (low.includes('đường') || low.includes('tiểu đường') || low.includes('sugar') || low.includes('diabetes')) {
    tags.push(t('plans.about.q5.detectedNeeds.sugar'));
    if (!cur.includes('limit_sugar')) cur.push('limit_sugar');
  }
  if (low.includes('giảm cân') || low.includes('giảm mỡ') || low.includes('béo') || low.includes('weight') || low.includes('low carb') || low.includes('fat')) {
    tags.push(t('plans.about.q5.detectedNeeds.weightLoss'));
    if (!cur.includes('weight_loss')) cur.push('weight_loss');
  }

  needAnalysisTags.value = tags;
  store.setAnswer('needs', [...new Set(cur)]);
  store.setAnswer('avoid', [...new Set(curAvoid)]);
}

// Ngân sách đi chợ
const isCustomBudget = ref(
  store.answers.budget !== null &&
  store.answers.budget !== undefined &&
  !budgetChoices.includes(store.answers.budget)
);
const customBudgetValue = ref(
  isCustomBudget.value && store.answers.budget ? store.answers.budget : DEFAULT_CUSTOM_BUDGET
);
const customBudgetText = ref(fmt(customBudgetValue.value));

function pickStandardBudget(v) {
  isCustomBudget.value = false;
  const nextVal = store.answers.budget === v ? null : v;
  store.setAnswer('budget', nextVal);
}

function toggleCustomBudget() {
  if (isCustomBudget.value) {
    isCustomBudget.value = false;
    store.setAnswer('budget', null);
  } else {
    isCustomBudget.value = true;
    let val = customBudgetValue.value;
    if (!val || val < MIN_BUDGET || val > MAX_BUDGET) val = DEFAULT_CUSTOM_BUDGET;
    customBudgetValue.value = val;
    customBudgetText.value = fmt(val);
    store.setAnswer('budget', val);
  }
}

function stepBudget(delta) {
  let val = (customBudgetValue.value || DEFAULT_CUSTOM_BUDGET) + delta;
  if (val < MIN_BUDGET) val = MIN_BUDGET;
  if (val > MAX_BUDGET) val = MAX_BUDGET;
  customBudgetValue.value = val;
  customBudgetText.value = fmt(val);
  store.setAnswer('budget', val);
}

function parseBudgetString(str) {
  const digits = String(str || '').replace(/[^\d]/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

function onBudgetTextInput(e) {
  const raw = e.target.value;
  let num = parseBudgetString(raw);
  if (e.inputType === 'deleteContentBackward' && !/[đ₫]$/.test(raw)) num = Math.floor(num / 10);
  if (!num) {
    customBudgetValue.value = 0;
    customBudgetText.value = '';
    store.setAnswer('budget', null);
    return;
  }
  if (num > MAX_BUDGET) num = MAX_BUDGET;
  customBudgetValue.value = num;
  customBudgetText.value = fmt(num);
  if (num >= MIN_BUDGET && num <= MAX_BUDGET) store.setAnswer('budget', num);
  else store.setAnswer('budget', null);
}

function onBudgetTextBlur() {
  let val = customBudgetValue.value || 0;
  if (val < MIN_BUDGET) val = MIN_BUDGET;
  if (val > MAX_BUDGET) val = MAX_BUDGET;
  customBudgetValue.value = val;
  customBudgetText.value = fmt(val);
  store.setAnswer('budget', val);
}

// Hộp cam kết ngữ cảnh theo câu hỏi
const currentCommitment = computed(() => {
  switch (q.value) {
    case 1:
      return {
        iconComp: Truck,
        title: t('plans.about.commitments.q1Title'),
        desc: t('plans.about.commitments.q1Desc')
      };
    case 2:
      return {
        iconComp: ChefHat,
        title: t('plans.about.commitments.q2Title'),
        desc: childrenCount.value > 0
          ? t('plans.about.commitments.q2DescKids')
          : t('plans.about.commitments.q2DescAdults')
      };
    case 3:
      return {
        iconComp: Beef,
        title: t('plans.about.commitments.q3Title'),
        desc: t('plans.about.commitments.q3Desc')
      };
    case 4:
      return {
        iconComp: ShieldCheck,
        title: t('plans.about.commitments.q4Title'),
        desc: t('plans.about.commitments.q4Desc')
      };
    case 5:
      return {
        iconComp: Salad,
        title: t('plans.about.commitments.q5Title'),
        desc: t('plans.about.commitments.q5Desc')
      };
    case 6:
      return {
        iconComp: Wallet,
        title: t('plans.about.commitments.q6Title'),
        desc: t('plans.about.commitments.q6Desc')
      };
    default:
      return {
        iconComp: Sparkles,
        title: t('plans.about.commitments.defaultTitle'),
        desc: t('plans.about.commitments.defaultDesc')
      };
  }
});

// Trực quan hóa Visual Card cột phải
const currentSceneBadge = computed(() => {
  const badgeKey = q.value >= 1 && q.value <= 6 ? String(q.value) : 'default';
  const icons = { 1: Truck, 2: Users, 3: Beef, 4: ShieldCheck, 5: Salad, 6: Wallet, default: Leaf };
  return { iconComp: icons[badgeKey], text: t(`plans.about.scenes.${badgeKey}.badge`) };
});

const currentSceneTitle = computed(() => {
  const key = q.value >= 1 && q.value <= 6 ? String(q.value) : 'default';
  return t(`plans.about.scenes.${key}.title`);
});

const currentSceneImage = computed(() => {
  switch (q.value) {
    case 1: return figmaImg('brand-farm-harvest.webp');
    case 2: return figmaImg('meal-mam-com-viet.webp');
    case 3: return figmaImg('meal-ga-nuong-mat-ong.webp');
    case 4: return figmaImg('meal-salad-vuon-xanh.webp');
    case 5: return figmaImg('brand-chef-bowls.webp');
    case 6: return figmaImg('brand-salmon-plate.webp');
    default: return figmaImg('meal-mam-com-viet.webp');
  }
});

const currentSceneSubtitle = computed(() => {
  const key = q.value >= 1 && q.value <= 6 ? String(q.value) : 'default';
  return t(`plans.about.scenes.${key}.sub`);
});

const matchedZoneAlias = computed(() => {
  if (!customOpen.value) return null;
  return resolveZoneAlias(customText.value);
});

const canNext = computed(() => {
  if (q.value === 1) return customOpen.value ? customText.value.trim().length > 1 : Boolean(store.answers.district);
  return true;
});

watch(
  () => store.answers.district,
  (d) => {
    if (d && !districts.value.includes(d)) {
      customOpen.value = true;
      customText.value = d;
    }
  },
  { immediate: true }
);

function go(n) {
  router.push({
    path: '/plans',
    query: {
      step: '1',
      q: String(Math.max(0, n)),
      ...(route.query.edit ? { edit: route.query.edit } : {}),
      ...(route.query.reset ? { reset: route.query.reset } : {})
    }
  });
}

async function saveContact() {
  if (await store.saveContact(contactInput.value)) go(1);
}

function pickDistrict(d) {
  customOpen.value = false;
  outOfZone.value = false;
  store.setAnswer('district', d);
}

function applyZoneAlias(alias) {
  if (!alias) return;
  customText.value = '';
  pickDistrict(alias.district);
}

function chooseOther() {
  outOfZone.value = false;
  store.waitlist = null;
  customOpen.value = false;
  store.setAnswer('district', '');
}

async function joinWaitlist() {
  await store.joinWaitlist();
}

async function next() {
  if (q.value === 1 && customOpen.value) {
    const alias = matchedZoneAlias.value;
    const text = alias ? alias.district : customText.value.trim();
    if (alias) {
      customOpen.value = false;
      customText.value = '';
    }
    store.setAnswer('district', text);
    if (!(await api.customer.checkArea(text)).served) {
      outOfZone.value = true;
      return;
    }
  }
  go(q.value + 1);
}

async function finish() {
  if (isCustomBudget.value) {
    let val = customBudgetValue.value || 0;
    if (val < MIN_BUDGET) val = MIN_BUDGET;
    if (val > MAX_BUDGET) val = MAX_BUDGET;
    customBudgetValue.value = val;
    customBudgetText.value = fmt(val);
    store.setAnswer('budget', val);
  }
  const r = await store.submitProfile();
  if (r === 'ok') router.push({ path: '/plans', query: { step: '2' } });
  else if (r === 'out_of_zone') {
    outOfZone.value = true;
    go(1);
  }
}

function clearBudgetAndFinish() {
  isCustomBudget.value = false;
  store.setAnswer('budget', null);
  finish();
}
</script>

<style scoped>
.about-container {
  width: 100%;
  margin: 0 auto;
}

.about-welcome {
  max-width: 620px;
  margin: 0 auto;
}

.zone-alias-hint {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 12px;
}
.zone-alias-text {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 220px;
  min-width: 0;
  font-size: 14px;
  line-height: 1.45;
}
.zone-alias-text :deep(svg) {
  flex-shrink: 0;
  color: var(--green-d);
}

/* Split screen layout */
.about-split {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 24px;
  max-width: 1060px;
  margin: 0 auto;
  align-items: stretch;
}

.about-left {
  display: flex;
  flex-direction: column;
  padding: 24px 28px;
  min-height: 560px;
  border-radius: 20px;
}

.step-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.step-title {
  font-family: var(--font-display);
  font-size: clamp(20px, 3vw, 24px);
  font-weight: var(--fw-bold);
  letter-spacing: -0.01em;
  color: var(--ink);
  margin: 0 0 6px;
  line-height: 1.28;
}

.step-sub {
  font-size: 13.5px;
  color: var(--muted);
  margin: 0 0 16px;
  line-height: 1.45;
}

.q-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.q-count {
  font-size: 13px;
  color: var(--green-d);
  font-weight: 700;
  background: var(--green-soft);
  padding: 3px 8px;
  border-radius: 6px;
}
.q-bar {
  height: 6px;
  background: var(--line-2);
  border-radius: 6px;
  margin-bottom: 20px;
  overflow: hidden;
}
.q-bar i {
  display: block;
  height: 100%;
  background: var(--green);
  border-radius: 6px;
  transition: width 0.25s ease;
}

/* Stepper gia đình 2 cột */
.family-steppers-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 16px;
}
.stepper-card {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 14px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.stepper-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}
.stepper-label :deep(svg),
.total-head :deep(svg) {
  flex-shrink: 0;
  display: block;
}

.family-summary-badge {
  background: var(--green-soft);
  border-radius: 12px;
  padding: 10px 14px;
  display: grid;
  gap: 6px;
  margin-bottom: 12px;
}
.total-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--green-d);
}
.child-priority-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--green-d);
  margin: 0;
  line-height: 1.45;
}
.inline-ico {
  flex-shrink: 0;
  display: block;
}

/* Thumbs Prefs */
.pref-section {
  display: grid;
  gap: 8px;
}
.pref-group-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 800;
  color: var(--ink);
  margin: 0;
}
.pref-group-title :deep(svg),
.c-icon :deep(svg),
.art-badge :deep(svg),
.auto-tag-hint :deep(svg) {
  flex-shrink: 0;
  display: block;
}
.thumbs-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}
.thumb-item-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  background: var(--white);
  border: 1.5px solid var(--line);
  border-radius: 12px;
  transition: all 0.15s ease;
}
.thumb-item-card.is-like {
  border-color: var(--green);
  background: var(--green-tint);
}
.thumb-item-card.is-dislike {
  border-color: var(--orange);
  background: var(--amber-soft);
}
.item-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
}
.item-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--surface);
  color: var(--green-d);
  flex-shrink: 0;
}
.item-texts {
  display: grid;
  gap: 1px;
}
.item-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}
.item-desc {
  font-size: 11.5px;
  color: var(--muted);
}
.thumb-btns {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}
.thumb-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--line-strong);
  background: var(--white);
  color: var(--muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.thumb-btn:hover {
  transform: scale(1.06);
  border-color: var(--faint);
  color: var(--ink);
}
.thumb-btn.like.active {
  background: var(--green-d);
  border-color: var(--green-d);
  color: var(--text-on-primary);
  box-shadow: var(--shadow-sm);
}
.thumb-btn.dislike.active {
  background: var(--red-orange-d);
  border-color: var(--red-orange-d);
  color: var(--text-on-accent);
  box-shadow: var(--shadow-sm);
}

/* Lưới ô vuông dị ứng */
.allergies-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}
@media (max-width: 500px) {
  .allergies-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
.allergy-square-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 10px 8px;
  min-height: 68px;
  border-radius: 12px;
  border: 1.5px solid var(--line);
  background: var(--white);
  cursor: pointer;
  position: relative;
  transition: transform 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}
.allergy-square-btn:hover {
  border-color: var(--faint);
  transform: translateY(-1px);
}
.allergy-square-btn.on {
  border-color: var(--green-d);
  background: var(--green-tint);
}
.sq-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--ink-2);
}
.sq-icon :deep(svg),
.sq-check :deep(svg),
.p-icon :deep(svg) {
  flex-shrink: 0;
  display: block;
}
.allergy-square-btn.on .sq-icon {
  color: var(--green-d);
}
.sq-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--ink);
  text-align: center;
  line-height: 1.2;
}
.sq-check {
  position: absolute;
  top: 6px;
  right: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--green-d);
}

/* Hộp cam kết ngữ cảnh (var(--green-tint)) */
.context-commitment-box {
  margin-top: var(--mob-gap-commitment, 20px);
  margin-bottom: 20px;
  background: var(--green-tint);
  border: 1px solid var(--green-line);
  border-radius: 14px;
  padding: 12px 14px;
  display: grid;
  gap: 4px;
}
.c-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.c-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.c-title {
  font-size: 13px;
  font-weight: 800;
  color: var(--green-d);
}
.c-desc {
  font-size: 12px;
  color: var(--green-dd);
  line-height: 1.45;
  margin: 0;
}

.q-foot {
  display: grid;
  gap: var(--mob-gap-actions, 10px);
  margin-top: auto;
}
.step-next-btn {
  min-height: 48px;
  font-size: 15px;
  font-weight: 700;
}

/* Cột Phải: Visual Card ẩm thực */
.about-right {
  display: flex;
  flex-direction: column;
}
.visual-card {
  background: var(--card);
  border: 1.5px solid var(--line);
  border-radius: 22px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-md);
  position: sticky;
  top: 92px;
}
.visual-img-container {
  flex: 1;
  position: relative;
  min-height: 440px;
  max-height: 520px;
  overflow: hidden;
  background: var(--ink);
}
.visual-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.visual-art {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px;
  position: relative;
  z-index: 1;
  background: linear-gradient(180deg, var(--scrim-top) 0%, transparent 28%, transparent 50%, var(--scrim-dark) 100%);
  color: var(--text-on-dark);
}
.art-badge-strip {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  position: relative;
  z-index: 2;
}
.art-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(24, 21, 17, 0.56);
  backdrop-filter: blur(8px);
  color: var(--text-on-dark);
  font-size: 11.5px;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: var(--r-pill);
  border: 1px solid rgba(255, 255, 255, 0.24);
  white-space: nowrap;
}
.art-badge.alt {
  background: var(--red-orange-d);
  border-color: var(--red-orange);
  color: var(--text-on-accent);
}
.art-caption-box {
  position: relative;
  z-index: 2;
  background: rgba(24, 21, 17, 0.72);
  backdrop-filter: blur(8px);
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
}
.art-caption-title {
  font-family: var(--font);
  font-size: 16px;
  font-weight: var(--fw-bold);
  margin: 0 0 4px;
  color: var(--text-on-dark);
}
.art-caption-sub {
  font-size: 12.5px;
  margin: 0;
  color: var(--on-dark-muted);
  line-height: 1.45;
}

.visual-pillars {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 12px 14px;
  background: var(--surface);
  border-top: 1px solid var(--line-2);
}
.pillar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}
.p-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--green-d);
}

/* Social & Form styles */
.divider {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 14px 0 16px;
  color: var(--muted);
  font-size: 13px;
}
.divider::before, .divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid var(--line);
}
.divider span {
  padding: 0 10px;
}

.custom-input-box {
  margin-top: 10px;
  padding: 12px 14px;
  background: var(--bg);
  border: 1px dashed var(--green);
  border-radius: 12px;
  display: grid;
  gap: 6px;
}
.auto-tag-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--green-d);
  margin: 0;
}
.auto-tag-hint :deep(svg) {
  flex-shrink: 0;
}

.custom-budget-box {
  margin-top: 10px;
  padding: 16px;
  background: var(--bg);
  border: 1.5px dashed var(--green);
  border-radius: 14px;
  display: grid;
  gap: 10px;
}
.custom-budget-stepper {
  display: flex;
  align-items: center;
  gap: 12px;
}
.budget-step-btn {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  border: 1.5px solid var(--green);
  background: var(--card);
  color: var(--green);
  font-size: 24px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s ease;
  flex-shrink: 0;
}
.budget-step-btn:hover:not(:disabled) {
  background: var(--green-soft);
}
.budget-step-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.budget-input-wrap {
  flex: 1;
}
.budget-num-input {
  text-align: center;
  font-size: 20px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: 0.5px;
}
.budget-explain {
  font-size: 14px;
  color: var(--green-d);
  background: var(--green-soft);
  border-radius: 12px;
  padding: 10px 14px;
  margin: 0;
  line-height: 1.45;
}
.budget-hint {
  font-size: 13px;
  color: var(--muted);
  margin: 0;
  line-height: 1.4;
}

.stepper-wrap {
  display: flex;
  justify-content: center;
}
.ps { display: inline-flex; align-items: center; gap: 18px; }
.ps-btn {
  width: 52px; height: 52px; border-radius: 14px; border: 1.5px solid var(--green);
  background: var(--card); color: var(--green); font-size: 26px; font-weight: 700; line-height: 1;
  cursor: pointer;
}
.ps-btn:hover:not(:disabled) { background: var(--green-soft); }
.ps-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.ps-val { min-width: 100px; text-align: center; display: flex; flex-direction: column; line-height: 1.1; }
.ps-val b { font-size: 34px; font-weight: 800; color: var(--ink); }
.ps-val span { font-size: 14px; color: var(--muted); margin-top: 4px; font-weight: 600; }

@media (max-width: 860px) {
  .about-split {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .about-left {
    min-height: auto;
    padding: 18px var(--mob-pad-x, 16px);
  }
  .about-right {
    order: -1;
  }
  .visual-card {
    position: static;
  }
  .visual-img-container {
    min-height: 240px;
    max-height: none;
  }
  .visual-art {
    min-height: 240px;
    gap: 36px;
    padding: 14px;
  }
  .art-caption-title {
    font-size: 15px;
  }
  .thumb-btn {
    width: 44px;
    height: 44px;
  }
}

@media (max-width: 560px) {
  .step-title {
    font-size: var(--mob-fs-section, 19px);
  }
  .step-sub {
    font-size: var(--mob-fs-body, 14.5px);
  }
  .family-steppers-grid {
    grid-template-columns: 1fr;
    gap: var(--mob-gap-card, 12px);
  }
  .stepper-card {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 12px 14px;
    gap: 10px;
  }
  .stepper-label {
    font-size: 14.5px;
    flex: 1 1 auto;
    min-width: 0;
  }
  .stepper-card :deep(.ps) {
    width: auto;
    max-width: 176px;
    flex-shrink: 0;
  }
  .thumb-item-card {
    padding: 10px 12px;
    gap: 8px;
  }
  .item-texts {
    min-width: 0;
  }
  .custom-budget-stepper {
    gap: 8px;
  }
  .budget-num-input {
    font-size: 18px;
  }
}
</style>
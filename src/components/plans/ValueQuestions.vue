<template>
  <section class="vq" :aria-label="t('plans.upsells.sectionAria')">
    <h3 class="vq-h">{{ t('plans.upsells.title') }}</h3>

    <ul v-if="answered.length" class="done">
      <li v-for="q in answered" :key="q.id">
        <span class="mark" :class="{ no: !q.answer }">
          <Check v-if="q.answer" :size="14" :stroke-width="2.6" aria-hidden="true" />
          <Minus v-else :size="14" :stroke-width="2.4" aria-hidden="true" />
        </span>
        <span class="txt">
          {{ q.question }}
          <b>{{ q.answer ? t('plans.upsells.yes') : t('plans.upsells.no') }}</b>
          <small v-if="q.answer" class="num"> · {{ deltaText(q) }}</small>
        </span>
        <button type="button" class="redo" @click="$emit('answer', q.id, null)">{{ t('plans.upsells.redo') }}</button>
      </li>
    </ul>

    <div v-if="current" class="ask">
      <p class="ask-q">{{ current.question }}</p>
      <p class="ask-note">{{ current.note }}</p>
      <p class="ask-delta num">{{ deltaText(current) }}</p>
      <div class="ask-btns">
        <button type="button" class="pl-btn primary sm" @click="$emit('answer', current.id, true)">{{ t('plans.upsells.acceptBtn') }}</button>
        <button type="button" class="pl-btn sm" @click="$emit('answer', current.id, false)">{{ t('plans.upsells.declineBtn') }}</button>
      </div>
    </div>
    <p v-else class="all-done">{{ t('plans.upsells.allDone') }}</p>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { Check, Minus } from 'lucide-vue-next';
import { fmt } from '../../shared/utils/formatters';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();
const props = defineProps({ questions: { type: Array, required: true } });
defineEmits(['answer']);

const localizedQuestions = computed(() =>
  props.questions.map((q) => ({
    ...q,
    question: t(`plans.upsells.${q.id}.question`, { fallback: q.question }),
    note: t(`plans.upsells.${q.id}.note`, { fallback: q.note })
  }))
);

const answered = computed(() => localizedQuestions.value.filter((q) => q.answer !== null));
// Hiện lần lượt: mỗi lần một câu chưa trả lời
const current = computed(() => localizedQuestions.value.find((q) => q.answer === null) || null);

function deltaText(q) {
  const v = q.delta_per_meal_vnd;
  const sign = v < 0 ? '−' : '+';
  if (q.id === 'western_meal') return t('plans.upsells.westernDelta', { sign, amount: fmt(Math.abs(q.delta_week_vnd)) });
  if (!v) return t('plans.upsells.evenDelta');
  return t('plans.upsells.mealDelta', { sign, amount: fmt(Math.abs(v)) });
}
</script>

<style scoped>
.vq { background: var(--butter); border: 1px solid var(--amber-line); border-radius: 18px; padding: 16px 18px; display: grid; gap: 12px; }
.vq-h { font-size: 17px; font-weight: 800; }
.done { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.done li { display: grid; grid-template-columns: 24px 1fr auto; gap: 8px; align-items: center; min-height: 44px; font-size: 16px; }
.mark { width: 24px; height: 24px; border-radius: 50%; background: var(--green-d); color: var(--white); display: grid; place-items: center; font-size: 14px; font-weight: 800; }
.mark.no { background: var(--line); color: var(--muted); }
.txt small { font-size: 15px; color: var(--green-d); font-weight: 600; }
.redo { min-height: 44px; padding: 0 8px; border: 0; background: none; color: var(--green-d); font-size: 15px; font-weight: 700; text-decoration: underline; }
.ask { background: var(--card); border-radius: 14px; padding: 14px; display: grid; gap: 6px; }
.ask-q { font-size: 19px; font-weight: 800; line-height: 1.3; }
.ask-note { font-size: 15px; color: var(--muted); }
.ask-delta { font-size: 18px; font-weight: 800; color: var(--orange-ink); }
.ask-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.all-done { font-size: 15px; color: var(--green-d); }
</style>

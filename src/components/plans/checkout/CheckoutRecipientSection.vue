<template>
  <!-- 2. Người nhận -->
  <section class="pl-card sec">
    <h2 class="pl-h2">{{ t('plans.checkout.recipient.title') }}</h2>
    <div class="pl-stack">
      <div>
        <label class="pl-label" for="coName">{{ t('plans.checkout.recipient.nameLabel') }}</label>
        <input id="coName" v-model="c.name" class="pl-input" type="text" autocomplete="name" :placeholder="t('plans.checkout.recipient.namePlaceholder')" @change="emit('save')" />
      </div>
      <div>
        <label class="pl-label" for="coPhone">{{ t('plans.checkout.recipient.phoneLabel') }}</label>
        <div class="phone-row">
          <DialSelect v-model="c.phoneDial" @update:model-value="emit('phone-change')" />
          <input
            id="coPhone"
            v-model="c.phone"
            class="pl-input num"
            type="tel"
            inputmode="tel"
            autocomplete="tel"
            :placeholder="t('plans.checkout.recipient.phonePlaceholder')"
            @input="emit('phone-change')"
            @change="emit('save')"
          />
          <button
            v-if="!c.phoneVerified"
            class="pl-btn outline sm-btn"
            type="button"
            :disabled="otpBusy"
            @click="emit('request-otp')"
          >
            {{ otpBusy && !showOtpInline ? t('plans.checkout.recipient.sendingCode') : (showOtpInline ? t('plans.checkout.recipient.waitingOtp') : t('plans.checkout.recipient.verifyPhoneBtn')) }}
          </button>
          <span v-else class="verified-pill" data-testid="phone-verified-badge"><Check :size="14" aria-hidden="true" /> {{ t('plans.checkout.recipient.verifiedBadge') }}</span>
        </div>
        <form
          v-if="showOtpInline && !c.phoneVerified"
          class="inline-otp-box"
          data-testid="inline-otp-box"
          @submit.prevent="emit('verify-otp')"
        >
          <label class="inline-otp-label" for="coOtpInput">{{ t('plans.checkout.recipient.otpLabel') }}</label>
          <p id="coOtpHint" class="inline-otp-msg">
            {{ t('plans.checkout.recipient.otpHintPre') }} <b class="num">{{ phoneValue || c.phone }}</b>.
          </p>
          <input
            id="coOtpInput"
            ref="otpInputEl"
            :value="otpInput"
            class="pl-input num inline-otp-input"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            pattern="\d{4,10}"
            maxlength="10"
            aria-describedby="coOtpHint"
            :placeholder="t('plans.checkout.recipient.otpPlaceholder')"
            required
            @input="emit('update:otpInput', $event.target.value)"
          />
          <p v-if="otpError" class="pl-error inline-otp-err" role="alert">{{ otpError }}</p>
          <div class="inline-otp-actions">
            <button class="pl-btn primary inline-otp-submit" type="submit" :disabled="otpBusy">
              {{ otpBusy ? t('plans.checkout.recipient.otpConfirming') : t('plans.checkout.recipient.otpConfirmBtn') }}
            </button>
            <button
              class="pl-btn outline inline-otp-resend"
              type="button"
              :disabled="otpBusy || otpResendLeft > 0"
              @click="emit('resend-otp')"
            >
              {{ otpResendLeft > 0 ? t('plans.checkout.recipient.otpResendTimer', { sec: otpResendLeft }) : t('plans.checkout.recipient.otpResendBtn') }}
            </button>
          </div>
        </form>
        <div v-if="inMiniApp && !c.phoneVerified" class="pl-panel zalo-phone-consent" data-testid="zalo-phone-consent-box">
          <p class="pl-note">{{ t('plans.checkout.recipient.zaloConsentNote') }}</p>
          <button
            type="button"
            class="pl-btn zalo-btn sm-btn"
            data-testid="zalo-phone-btn"
            :disabled="zaloPhoneBusy || otpBusy"
            @click="emit('link-zalo-phone')"
          >
            {{ zaloPhoneBusy ? t('plans.checkout.recipient.zaloLinking') : t('plans.checkout.recipient.zaloLinkBtn') }}
          </button>
        </div>
        <p v-if="phoneErr" class="pl-error phone-err" role="alert">{{ phoneErr }}</p>
      </div>
      <div>
        <label class="pl-label" for="coStreet">{{ t('plans.checkout.recipient.streetLabel') }}</label>
        <input id="coStreet" v-model="c.street" class="pl-input" type="text" autocomplete="street-address" :placeholder="t('plans.checkout.recipient.streetPlaceholder')" @change="emit('save')" />
      </div>
      <div>
        <label class="pl-label" for="coWard">{{ t('plans.checkout.recipient.wardLabel') }} <span class="muted">{{ t('plans.checkout.recipient.wardOptNote') }}</span></label>
        <input id="coWard" v-model="c.ward" class="pl-input" type="text" maxlength="60" autocomplete="address-level3" :placeholder="t('plans.checkout.recipient.wardPlaceholder')" data-testid="ward" @change="emit('save')" />
      </div>
      <div v-if="options">
        <label class="pl-label" for="coArea">{{ t('plans.checkout.recipient.districtLabel') }}</label>
        <select id="coArea" v-model="c.district" class="pl-input" @change="emit('save')">
          <option v-for="d in options.districts" :key="d" :value="d">{{ d }}, {{ options.province }}</option>
        </select>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { Check } from 'lucide-vue-next';
import DialSelect from '../../modals/DialSelect.vue';
import { useI18n } from '../../../shared/i18n';

const { t } = useI18n();

const props = defineProps({
  checkout: { type: Object, required: true },
  options: { type: Object, default: null },
  inMiniApp: { type: Boolean, default: false },
  phoneValue: { type: String, default: null },
  showOtpInline: { type: Boolean, default: false },
  otpInput: { type: String, default: '' },
  otpError: { type: String, default: '' },
  otpBusy: { type: Boolean, default: false },
  otpResendLeft: { type: Number, default: 0 },
  zaloPhoneBusy: { type: Boolean, default: false },
  phoneErr: { type: String, default: '' }
});

const emit = defineEmits([
  'save',
  'phone-change',
  'request-otp',
  'resend-otp',
  'verify-otp',
  'update:otpInput',
  'link-zalo-phone'
]);

const c = props.checkout;
const otpInputEl = ref(null);

defineExpose({
  focusOtpInput: () => otpInputEl.value?.focus?.()
});
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }
.phone-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; min-width: 0; }
.phone-row .pl-input { flex: 1; min-width: 140px; }
.sm-btn { padding: 8px 12px; font-size: 14px; white-space: nowrap; }
.zalo-btn { background: var(--pay-zalo); border-color: var(--pay-zalo); color: var(--text-on-primary); }
.zalo-btn:hover:not(:disabled) { background: var(--pay-zalo-d); border-color: var(--pay-zalo-d); }
.zalo-phone-consent { margin-top: 8px; display: grid; gap: 8px; justify-items: start; background: var(--pay-zalo-soft); border-color: var(--pay-zalo-line); }
.verified-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; color: var(--green-d); background: var(--green-soft); padding: 6px 12px; border-radius: 8px; white-space: nowrap; }
.verified-pill :deep(svg) { flex-shrink: 0; display: block; }
.phone-err { margin-top: 4px; font-size: 14px; }

/* Inline OTP (thay cho popup modal) */
.inline-otp-box {
  margin-top: var(--mob-gap-submit, 14px);
  padding: 14px 16px;
  border-radius: var(--r-card, 16px);
  background: var(--green-tint);
  border: 1.5px solid var(--green-line);
  display: grid;
  gap: 10px;
}
.inline-otp-label {
  font-size: 14px;
  font-weight: 800;
  color: var(--green-dd);
}
.inline-otp-msg {
  margin: 0;
  font-size: 14px;
  line-height: 1.45;
  color: var(--ink-dark);
}
.inline-otp-input {
  width: 100%;
  min-height: 48px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.25em;
  text-align: center;
}
.inline-otp-input::placeholder {
  letter-spacing: normal;
  font-size: 15px;
  font-weight: 500;
}
.inline-otp-err {
  margin: 0;
  font-size: 14px;
}
.inline-otp-actions {
  display: flex;
  align-items: center;
  gap: var(--mob-gap-actions, 12px);
  flex-wrap: wrap;
}
.inline-otp-submit {
  flex: 1 1 160px;
  min-height: var(--touch-min-h, 44px);
}
.inline-otp-resend {
  flex: 0 0 auto;
  min-height: var(--touch-min-h, 44px);
  padding-inline: var(--btn-pad-x, 16px);
}

@media (max-width: 768px) {
  .phone-row .sm-btn { width: 100%; justify-content: center; min-height: 44px; }
}
</style>

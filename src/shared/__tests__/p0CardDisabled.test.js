import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ENABLE_CARD_PAYMENT } from '../featureFlags.js';

describe('P0-1: Card payment disabled by default', () => {
  it('ENABLE_CARD_PAYMENT defaults to false when VITE_ENABLE_CARD_PAYMENT is unset', () => {
    expect(ENABLE_CARD_PAYMENT).toBe(false);
  });

  it('CheckoutPaymentSection gates card option behind ENABLE_CARD_PAYMENT', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/plans/checkout/CheckoutPaymentSection.vue'),
      'utf8'
    );
    expect(src).toContain('ENABLE_CARD_PAYMENT');
    expect(src).toMatch(/v-if="ENABLE_CARD_PAYMENT"[^>]*:class="\{\s*on:\s*c\.method\s*===\s*'card'\s*\}"/);
  });

  it('StepCheckout gates LinkCardSheet and prevents card method when disabled', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/plans/StepCheckout.vue'),
      'utf8'
    );
    expect(src).toContain('v-if="ENABLE_CARD_PAYMENT && linkOpen"');
    expect(src).toContain("!ENABLE_CARD_PAYMENT && c.method === 'card'");
  });

  it('WeeksTab gates link-card button and LinkCardSheet behind ENABLE_CARD_PAYMENT', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/dashboard/WeeksTab.vue'),
      'utf8'
    );
    expect(src).toContain("v-if=\"ENABLE_CARD_PAYMENT && data.subscription.payment_method !== 'card'\"");
    expect(src).toContain('v-if="ENABLE_CARD_PAYMENT && linking && data && data.subscription"');
  });
});

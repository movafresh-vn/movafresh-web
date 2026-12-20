import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('P0-2 & P0-3: Quick Order (<= 3 taps) & True Free Cash Ops UI', () => {
  it('HomeView mounts QuickOrderSection', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/views/HomeView.vue'), 'utf8');
    expect(src).toContain('QuickOrderSection');
  });

  it('QuickOrderDrawer has unchecked-by-default consent checkbox and visibility-aware polling', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/quick-order/QuickOrderDrawer.vue'),
      'utf8'
    );
    expect(src).toContain('consent_accepted: false');
    expect(src).toContain('data-testid="qo-consent-checkbox"');
    expect(src).toContain('visibilitychange');
    expect(src).toContain('stopPolling()');
    expect(src).not.toMatch(/setInterval\s*\(/);
  });

  it('QuickOrderSection tracks view_home and select_sku funnel events', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/quick-order/QuickOrderSection.vue'),
      'utf8'
    );
    expect(src).toContain("step: 'view_home'");
    expect(src).toContain("step: 'select_sku'");
  });

  it('PayosFintechView mounts TrueFreeCashCard and QuickOrderOpsPanel', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/ops/views/finance/PayosFintechView.vue'),
      'utf8'
    );
    expect(src).toContain('<TrueFreeCashCard');
    expect(src).toContain('<QuickOrderOpsPanel');
  });

  it('TrueFreeCashCard displays 5 funds, Kill-Switch banner, and dynamic config editor', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/ops/components/TrueFreeCashCard.vue'),
      'utf8'
    );
    expect(src).toContain('data-testid="tfc-kill-switch"');
    expect(src).toContain('fiveFunds.true_free_cash_vnd <= 0');
    expect(src).toContain('patchOpsFintechConfig');
  });
});

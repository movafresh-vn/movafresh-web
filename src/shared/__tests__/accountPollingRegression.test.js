import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createIntentPoller } from '../domain/payosPolling';

const mocks = vi.hoisted(() => ({
  getAccessToken: vi.fn(async () => 'tok-1'),
  getAccount: vi.fn(async () => ({ status: 'success', data: { customer: { id: 'u1' }, balance: { total_vnd: 100000 } } })),
  notifications: vi.fn(async () => [])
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

vi.mock('../api', () => ({
  api: {
    customer: {
      getAccount: mocks.getAccount,
      notifications: mocks.notifications
    }
  }
}));

import { useMovaStore } from '../../stores/useMovaStore';

describe('Account credit polling & refresh regression', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('first refresh does not bump store.version (avoids duplicate initial tab fetch), subsequent refresh bumps version', async () => {
    const store = useMovaStore();
    expect(store.version).toBe(0);
    expect(store.loaded).toBe(false);

    const first = await store.refresh();
    expect(first).toBe(true);
    expect(store.loaded).toBe(true);
    expect(store.version).toBe(0);
    expect(mocks.getAccount).toHaveBeenCalledTimes(1);
    expect(mocks.notifications).toHaveBeenCalledTimes(1);

    // Advancing timers without startPolling must NOT trigger any background requests
    await vi.advanceTimersByTimeAsync(120_000);
    expect(mocks.getAccount).toHaveBeenCalledTimes(1);
    expect(mocks.notifications).toHaveBeenCalledTimes(1);

    // Explicit refresh after an action (e.g. PayOS paid) DOES bump version so tabs reload
    const second = await store.refresh();
    expect(second).toBe(true);
    expect(store.version).toBe(1);
    expect(mocks.getAccount).toHaveBeenCalledTimes(2);
  });

  it('stops PayOS intent poller immediately when modal/panel closes (zero trailing requests)', async () => {
    const fetchIntent = vi.fn(async () => ({ status: 'success', data: { id: 'pi-1', status: 'pending' } }));
    const poller = createIntentPoller({ fetchIntent, intervalMs: 3000 });
    poller.start();

    await vi.advanceTimersByTimeAsync(6500);
    expect(fetchIntent).toHaveBeenCalledTimes(2);

    poller.stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchIntent).toHaveBeenCalledTimes(2);
  });
});

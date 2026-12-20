/**
 * Feature flags for MOVA Fresh Web & Zalo Mini App.
 * Card payment (tokenized recurring) is disabled by default (Phase 2)
 * to prevent HTTP 422 errors from /api/v2/account/link-card/start.
 */
export const ENABLE_CARD_PAYMENT =
  String(import.meta.env?.VITE_ENABLE_CARD_PAYMENT || '').toLowerCase() === 'true';

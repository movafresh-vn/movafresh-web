import { createHttp } from './http.js';

const http = createHttp();

function getOrCreateSessionId() {
  try {
    const key = 'mova_funnel_sid';
    let sid = sessionStorage.getItem(key);
    if (!sid) {
      sid = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(key, sid);
    }
    return sid;
  } catch {
    return `s-${Date.now().toString(36)}`;
  }
}

export function getPublicQuickSkus() {
  return http('GET', '/public/quick-skus');
}

export function createQuickOrder(payload) {
  return http('POST', '/quick-orders', { body: payload });
}

export function getQuickOrderStatus(orderId) {
  return http('GET', `/quick-orders/${encodeURIComponent(orderId)}/status`);
}

export function trackFunnelStep({ flow = 'quick_order', step, channel = 'web', skuCode = null, orderId = null, metadata = {} }) {
  return http('POST', '/analytics/funnel', {
    body: {
      session_id: getOrCreateSessionId(),
      channel,
      flow,
      step,
      sku_code: skuCode,
      order_id: orderId,
      metadata
    }
  }).catch(() => null);
}

// Ops Admin endpoints
export function getOpsQuickSkus() {
  return http('GET', '/ops/quick-skus');
}

export function patchOpsQuickSku(id, body) {
  return http('PATCH', `/ops/quick-skus/${encodeURIComponent(id)}`, { body });
}

export function getOpsFunnelSummary(days = 7) {
  return http('GET', '/ops/analytics/funnel', { query: { days } });
}

export function patchOpsFintechConfig(body) {
  return http('PATCH', '/ops/fintech/config', { body });
}

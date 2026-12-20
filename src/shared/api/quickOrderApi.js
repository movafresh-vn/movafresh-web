import { http as sharedHttp } from './http.js';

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

const client = () => sharedHttp();

// Public Quick Order endpoints (/api/v2/public/*, /api/v2/quick-orders/*, /api/v2/analytics/*)
export function getPublicQuickSkus() {
  return client().request('GET', '/public/quick-skus', { auth: false });
}

export function createQuickOrder(payload) {
  return client().request('POST', '/quick-orders', { body: payload });
}

export function getQuickOrderStatus(orderId) {
  return client().request('GET', `/quick-orders/${encodeURIComponent(orderId)}/status`, { auth: false });
}

export function trackFunnelStep({ flow = 'quick_order', step, channel = 'web', skuCode = null, orderId = null, metadata = {} }) {
  return client().request('POST', '/analytics/funnel', {
    auth: false,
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

// Ops Admin endpoints (attach Supabase Bearer token via sharedHttp, matching opsApi.js)
export function getOpsQuickOrders(query = {}) {
  return client().request('GET', '/ops/quick-orders', { query });
}

export function exportOpsQuickOrdersCsv(query = {}) {
  return client().request('GET', '/ops/quick-orders/export', { query, as: 'download' });
}

export function getOpsQuickSkus() {
  return client().request('GET', '/ops/quick-skus');
}

export function createOpsQuickSku(body) {
  return client().request('POST', '/ops/quick-skus', { body });
}

export function patchOpsQuickSku(id, body) {
  return client().request('PATCH', `/ops/quick-skus/${encodeURIComponent(id)}`, { body });
}

export function getOpsFunnelSummary(days = 7) {
  return client().request('GET', '/ops/analytics/funnel', { query: { days } });
}

export function patchOpsFintechConfig(body) {
  return client().request('PATCH', '/ops/fintech/config', { body });
}

export function postOpsB2bDeposit(body) {
  return client().request('POST', '/ops/fintech/b2b-deposit', { body });
}

export function postOpsKitchenPayableSettle(body) {
  return client().request('POST', '/ops/fintech/kitchen-payable/settle', { body });
}

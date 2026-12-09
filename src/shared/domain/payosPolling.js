/**
 * Logic thuần cho vòng đời polling PayOS & xử lý returnUrl (Zero-Trust Frontend):
 * - TUYỆT ĐỐI không bao giờ đánh dấu `paid` dựa trên URL query string (`?payos=return&status=PAID`).
 * - Chỉ trả trạng thái `paid` khi API backend (`GET /api/v2/payments/intents/:id`) xác nhận `status === 'paid'`.
 */
export const PAYOS_TERMINAL_STATUSES = ['paid', 'cancelled', 'expired', 'mismatch'];
export const PAYOS_POLL_INTERVAL_MS = 3000;

export function isTerminalIntentStatus(status) {
  return PAYOS_TERMINAL_STATUSES.includes(status);
}

/**
 * Đọc tham số quay về từ returnUrl / cancelUrl của PayOS.
 * Luôn trả `verifying: true` khi `payos=return` — KHÔNG BAO GIỜ trả `paid: true` từ URL.
 */
export function parsePayosReturnParams(searchStr = '') {
  const params = new URLSearchParams(searchStr || '');
  const payos = params.get('payos');
  const intentId = params.get('intent_id');
  const orderCode = params.get('orderCode');
  return {
    isReturn: payos === 'return',
    isCancel: payos === 'cancel',
    intentId: intentId || null,
    orderCode: orderCode ? Number(orderCode) : null,
    shouldVerifyWithBackend: payos === 'return' && Boolean(intentId || orderCode),
    trustUrlAsPaid: false
  };
}

/**
 * Tạo bộ điều khiển polling 3 giây cho 1 payment_intent.
 * Tự dừng ngay khi nhận trạng thái cuối (`paid | cancelled | expired | mismatch`) hoặc khi gọi `stop()`.
 */
export function createIntentPoller({ fetchIntent, onUpdate, onPaid, onError, intervalMs = PAYOS_POLL_INTERVAL_MS }) {
  let timer = null;
  let active = false;
  let inFlight = false;
  let failures = 0;

  async function pollOnce({ sync = false } = {}) {
    if (inFlight) return null;
    inFlight = true;
    try {
      const res = await fetchIntent({ sync });
      if (!res || res.status === 'error') {
        if (onError) onError(res?.error?.message || 'Không kiểm tra được trạng thái thanh toán.');
        return null;
      }
      const intent = res.data;
      if (onUpdate) onUpdate(intent);
      if (intent && isTerminalIntentStatus(intent.status)) {
        stop();
        if (intent.status === 'paid' && onPaid) {
          onPaid(intent);
        }
      }
      return intent;
    } catch (e) {
      failures += 1;
      if (failures >= 5) {
        stop();
        if (onError) onError('Không kiểm tra được trạng thái thanh toán sau nhiều lần thử. Vui lòng bấm "Kiểm tra ngay".');
        return null;
      }
      if (onError) onError(e?.message || 'Lỗi kết nối khi kiểm tra thanh toán.');
      return null;
    } finally {
      inFlight = false;
    }
  }

  function start() {
    if (active) return;
    active = true;
    timer = setInterval(() => {
      if (active) void pollOnce({ sync: false });
    }, intervalMs);
  }

  function stop() {
    active = false;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  return {
    start,
    stop,
    pollOnce,
    isActive: () => active
  };
}

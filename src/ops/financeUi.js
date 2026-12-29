import { fmt } from '../shared/utils/formatters';

// Mã lỗi của máy chủ (nhóm tài chính, C17) thành câu tiếng Việt cho kế toán. Mã lạ thì dùng lời nhắn của máy chủ.
const FINANCE_ERRORS = {
  NETWORK_ERROR: 'Không kết nối được máy chủ. Thử lại sau.',
  FORBIDDEN: 'Tài khoản này không có quyền thao tác này.',
  ADJUST_INVALID: 'Đề nghị điều chỉnh chưa hợp lệ: kiểm tra khách, ngăn, số tiền và lý do.',
  ADJUST_NOT_FOUND: 'Không tìm thấy đề nghị điều chỉnh này.',
  ADJUST_STATE: 'Đề nghị này đã được xử lý theo hướng khác.',
  SELF_APPROVE: 'Người đề nghị không được tự duyệt. Cần một admin khác duyệt.',
  TXN_INVALID: 'Giao dịch chưa hợp lệ: mã giao dịch 4–100 ký tự, số tiền là số nguyên dương.',
  TXN_NOT_FOUND: 'Không tìm thấy giao dịch ngân hàng này.',
  TXN_STATE: 'Giao dịch này không còn trong hàng chờ khớp tay.',
  LEDGER_NOT_FOUND: 'Khoản chờ tiền về này không còn (đã hết hạn hoặc đã trả).',
  ALREADY_MATCHED: 'Giao dịch này đã được khớp trước đó.',
  NOTE_REQUIRED: 'Cần ghi lý do.',
  SETTINGS_INVALID: 'Cài đặt chưa hợp lệ.',
  CASH_OVER_LIMIT: 'Tiền mặt từ 5.000.000đ không được chi: chuyển khoản để còn khấu trừ VAT.'
};

/** Câu báo lỗi cho các màn tài chính. Số tiền lệch của AMOUNT_DIFF được nêu rõ. */
export function financeError(e) {
  if (e && e.code === 'AMOUNT_DIFF') {
    const d = e.details && e.details.diffVnd;
    return `Số tiền phải đúng bằng giá gói hoặc tổng tuần chưa trả${typeof d === 'number' ? ` (đang lệch ${d > 0 ? '+' : '−'}${fmt(Math.abs(d))})` : ''}. Hệ thống không nhận số tiền lẻ; liên hệ khách để chuyển đúng số.`;
  }
  if (e && FINANCE_ERRORS[e.code]) return FINANCE_ERRORS[e.code];
  return (e && e.message) || 'Không thực hiện được.';
}

/**
 * Báo cáo đối soát PayOS: hiện đủ mọi trường máy chủ trả (quét / đã thanh
 * toán / lệch tiền / hết hạn / còn chờ hoặc lỗi), không bỏ sót trường thứ 5.
 * Thiếu trường còn chờ thì suy phần còn lại chưa kết luận từ tổng đã quét.
 */
export function reconcileReportText(rep) {
  const r = rep || {};
  const num = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : null);
  const scanned = num(r.scanned) ?? 0;
  const settled = num(r.settled_paid) ?? 0;
  const mismatch = num(r.marked_mismatch) ?? 0;
  const expired = num(r.marked_expired) ?? 0;
  const parts = [
    `${settled} đã thanh toán`,
    `${mismatch} lệch tiền`,
    `${expired} hết hạn`
  ];
  const pending = num(r.still_pending) ?? num(r.pending) ?? num(r.unchanged);
  const errors = num(r.errors) ?? num(r.failed) ?? num(r.error_count);
  if (pending != null) parts.push(`${pending} còn chờ`);
  if (errors != null) parts.push(`${errors} lỗi khi đối soát`);
  if (pending == null && errors == null) {
    const rest = scanned - settled - mismatch - expired;
    parts.push(`${Math.max(0, rest)} còn lại chưa kết luận`);
  }
  return `Đối soát xong ${scanned} lệnh: ${parts.join(', ')}.`;
}

/**
 * Ô "Sổ Fresh Credit" ở màn tổng quan (W8.3): xanh khi mọi khách khớp sổ, đỏ kèm số khách lệch.
 * Nhận kết quả GET /ops/finance/credit/integrity { ok, users_checked, mismatches: [...] }; null khi chưa tải được.
 */
export function integrityTile(v) {
  if (!v) return { tone: 'unknown', title: 'Sổ Fresh Credit', big: '—', detail: 'Chưa kiểm được' };
  const bad = Array.isArray(v.mismatches) ? v.mismatches.length : Number(v.mismatches) || 0;
  if (v.ok && bad === 0) return { tone: 'ok', title: 'Sổ Fresh Credit', big: 'Khớp', detail: `${v.users_checked} tài khoản đã kiểm, không lệch đồng nào`, mismatches: 0 };
  return { tone: 'bad', title: 'Sổ Fresh Credit', big: `${bad} lệch`, detail: `${bad} / ${v.users_checked} tài khoản lệch sổ: kiểm ngay`, mismatches: bad };
}

/**
 * Đối soát thu tiền: totals máy chủ có thể mâu thuẫn danh sách (0/0 mà
 * tự khớp 4). Danh sách là bằng chứng nhìn thấy được nên totals hiển thị
 * không bao giờ nhỏ hơn số suy từ danh sách; lệch thì gắn cờ để giao diện
 * nói rõ thay vì hiện hai con số đá nhau.
 */
export function normalizeReconciliation(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const receipts = Array.isArray(d.receipts) ? d.receipts : [];
  const waiting = Array.isArray(d.waiting) ? d.waiting : receipts.filter((r) => r.state !== 'received');
  const queue = Array.isArray(d.queue) ? d.queue : [];
  const txns = Array.isArray(d.txns) ? d.txns : [];
  const totals = { ...(d.totals || {}) };
  const num = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : null);
  const receivedRows = receipts.filter((r) => r.state === 'received');
  const autoFromRows = receivedRows.filter((r) => r.matchedBy !== 'manual').length;
  const manualFromRows = receivedRows.filter((r) => r.matchedBy === 'manual').length;
  const autoFromTxns = txns.filter((t) => t.status === 'matched' && t.matchedBy !== 'manual').length;
  const derived = {
    autoMatched: Math.max(autoFromRows, autoFromTxns),
    manualMatched: manualFromRows,
    received: Math.max(receivedRows.length, autoFromTxns + manualFromRows),
    expected: Math.max(receipts.length, waiting.length),
    queue: queue.length,
    waitingVnd: waiting.reduce((sum, r) => sum + (Number(r.amountVnd) || 0), 0)
  };
  let mismatch = false;
  for (const key of ['autoMatched', 'manualMatched', 'received', 'expected', 'queue', 'waitingVnd']) {
    const server = num(totals[key]);
    if (server == null || server < derived[key]) {
      if (server != null && server !== derived[key]) mismatch = true;
      totals[key] = derived[key];
    }
  }
  if (totals.expected < totals.received) { totals.expected = totals.received; mismatch = true; }
  // Mặc định mọi khối template đọc tới: thiếu bank/cards/card/refunds
  // không được làm vỡ render (màn kẹt "Đang tải" dù dữ liệu đã về).
  const bank = d.bank && typeof d.bank === 'object' ? d.bank : { bankName: 'chưa rõ ngân hàng', accountNo: '' };
  const cardsRaw = d.cards && typeof d.cards === 'object' ? d.cards : {};
  const cards = {
    success: Array.isArray(cardsRaw.success) ? cardsRaw.success : [],
    failed: Array.isArray(cardsRaw.failed) ? cardsRaw.failed : [],
    totals: { netVnd: 0, feeVnd: 0, ...(cardsRaw.totals || {}) }
  };
  const card = { feePct: 0, feeFixedVnd: 0, settleDays: 0, ...(d.card && typeof d.card === 'object' ? d.card : {}) };
  return {
    ...d, bank, cards, card, receipts, waiting, queue, txns, totals,
    refunds: Array.isArray(d.refunds) ? d.refunds : d.refunds ?? null,
    refundConfirmations: Array.isArray(d.refundConfirmations) ? d.refundConfirmations : d.refundConfirmations ?? null,
    totals_mismatch: mismatch, totals_derived: derived
  };
}

/**
 * Tổng đối soát hiển thị: ưu tiên totals máy chủ, nhưng khi totals trả
 * 0/0 trong lúc danh sách khoản/giao dịch đã có dòng tự khớp thì tổng hợp
 * lại từ danh sách đang hiện và gắn cờ lệch — thẻ không còn mâu thuẫn
 * "0/0 · tự khớp 4".
 */
export function reconcileSummary(data) {
  const d = data || {};
  const totals = d.totals || {};
  const receipts = Array.isArray(d.receipts) ? d.receipts : [];
  const txns = Array.isArray(d.txns) ? d.txns : [];
  const receivedRows = receipts.filter((r) => r.state === 'received');
  const derived = {
    received: receivedRows.length,
    expected: receipts.length,
    autoMatched: receivedRows.filter((r) => r.matchedBy !== 'manual').length
      || txns.filter((t) => t.status === 'matched' && t.matchedBy !== 'manual').length,
    manualMatched: receivedRows.filter((r) => r.matchedBy === 'manual').length
      || txns.filter((t) => t.status === 'matched' && t.matchedBy === 'manual').length,
    waitingVnd: totals.waitingVnd ?? 0,
    queue: totals.queue ?? (Array.isArray(d.queue) ? d.queue.length : 0)
  };
  const server = {
    received: Number(totals.received) || 0,
    expected: Number(totals.expected) || 0,
    autoMatched: Number(totals.autoMatched) || 0,
    manualMatched: Number(totals.manualMatched) || 0,
    waitingVnd: totals.waitingVnd ?? 0,
    queue: totals.queue ?? derived.queue
  };
  const inconsistent = (server.received === 0 && derived.received > 0)
    || (server.expected === 0 && derived.expected > 0)
    || server.autoMatched + server.manualMatched > Math.max(server.received, derived.received) && derived.received > 0;
  if (!inconsistent) return { ...server, derived: false, mismatch: false };
  return {
    ...derived,
    // Giữ auto/manual lớn hơn giữa totals và danh sách (danh sách có thể bị cắt trang).
    autoMatched: Math.max(derived.autoMatched, server.autoMatched),
    manualMatched: Math.max(derived.manualMatched, server.manualMatched),
    received: Math.max(derived.received, Math.max(derived.autoMatched, server.autoMatched) + Math.max(derived.manualMatched, server.manualMatched)),
    expected: Math.max(derived.expected, derived.received),
    derived: true,
    mismatch: true
  };
}

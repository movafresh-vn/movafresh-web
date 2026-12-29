// api.ops phần chạy trên backend thật (async, qua http.js). Tên hàm giữ như bản giả lập để màn hình đổi ít nhất:
// tham số đầu `ctx` còn đó cho khỏi sửa chỗ gọi nhưng KHÔNG dùng nữa (danh tính và vai trò lấy từ token Supabase).
// Khác app khách: lỗi ném HttpError { code, status, details } (không có phong bì {status:'error'}).
// Nhóm chưa chuyển (bảng demo) vẫn ở bản giả lập trong index.js.
import { http as sharedHttp } from './http';
import { fillPath } from './routes';
import { OPS_ROUTES, SHIPPER_ROUTES, SUPPLIER_ROUTES } from './opsRoutes';
import { syncServerTime } from '../utils/time';
import { PHOTO_PURPOSE, isDataUrl, uploadPhoto } from './uploads';
import {
  buildCarrierHandoverPayload,
  buildManualShipmentEventPayload,
  normalizeCarriersResponse,
  normalizeFulfillmentLocationsResponse
} from './adapters/tracking';

/** Bỏ khóa null / undefined (máy chủ chỉ nhận "vắng mặt", không nhận null) của một đối tượng nông. */
export const compact = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)) : o);

/** Bỏ khóa null / undefined / chuỗi rỗng (ô trống trên form thì không gửi). */
export const dropEmpty = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));

/** Bảng kê thu mua: người bán và từng dòng bỏ trường rỗng (phone, cccd... để trống thì không gửi). */
const statementBody = ({ seller, items, method }) => ({
  seller: compact({ ...seller, phone: seller.phone || undefined }),
  items: items.map((i) => compact({ ...i, name: i.name || undefined, unit: i.unit || undefined })),
  method
});

/** Tên tệp trong Content-Disposition của máy chủ (attachment; filename="x.csv"). */
export function filenameOf(headers, fallback) {
  const m = /filename=("?)([^";]+)/i.exec((headers && headers.get && headers.get('Content-Disposition')) || '');
  return m ? decodeURIComponent(m[2]) : fallback;
}
/** Số nguyên trong một tiêu đề trả lời (X-Count...), 0 nếu vắng. */
export function numHeader(headers, name) {
  const n = Number(headers && headers.get ? headers.get(name) : 0);
  return Number.isFinite(n) ? n : 0;
}

export function createOpsApi({ http = sharedHttp, fetchImpl } = {}) {
  const h = () => (typeof http === 'function' ? http() : http);

  function call(name, { params, query, body, key, as } = {}) {
    const [verb, path] = OPS_ROUTES[name];
    return h().request(verb, fillPath(path, params), { query, body, key, as });
  }
  /** Khóa idempotency ổn định theo opId để gửi lại cùng một thao tác không tạo hai lần. */
  const keyOf = (opId) => (typeof opId === 'string' && opId.length >= 8 ? opId : undefined);

  /** App shipper: shipper thật bị máy chủ ép về chính mình; điều phối / admin xem thử bằng as_shipper_id. */
  function callShipper(name, { params, query, body } = {}) {
    const [verb, path] = SHIPPER_ROUTES[name];
    return h().request(verb, fillPath(path, params), { query, body });
  }

  const uploadTicket = (purpose, contentType) => call('uploadTicket', { body: { purpose, content_type: contentType } });

  /** Cổng nhà cung cấp: admin xem thử một nhà cung cấp qua ?as_supplier_id= (nhà cung cấp thật bị máy chủ ép về chính mình). */
  function callSupplier(name, { params, body, asSupplierId = null } = {}) {
    const [verb, path] = SUPPLIER_ROUTES[name];
    return h().request(verb, fillPath(path, params), { query: asSupplierId ? { as_supplier_id: asSupplierId } : undefined, body });
  }

  /** Tệp đính kèm là data URL trong form thì tải lên kho trước (vé một lần), gửi lại { name, type, path }. Đã có path thì giữ nguyên. */
  async function attachment(file, purpose) {
    if (!file) return null;
    if (file.path) return { name: file.name, type: file.type, path: file.path };
    if (file.dataUrl && isDataUrl(file.dataUrl)) {
      const path = await uploadPhoto(file.dataUrl, purpose, { ticket: uploadTicket, fetchImpl });
      return { name: file.name, type: file.type, path };
    }
    return null;
  }
  const photoPath = async (photo, purpose) => (photo && isDataUrl(photo) ? uploadPhoto(photo, purpose, { ticket: uploadTicket, fetchImpl }) : photo || undefined);

  return {
    me: () => call('me'),
    supportRequests: (_ctx, cursor = null) => call('supportRequests', { query: { cursor } }),
    replySupportRequest: (_ctx, { id, status, reply_message, key }) =>
      call('replySupportRequest', { params: { id }, body: { status, reply_message }, key }),

    /** Tóm tắt + giờ máy chủ. Mỗi lần gọi đồng bộ đồng hồ web (ngày giờ nghiệp vụ do máy chủ quyết định). */
    async summary() {
      const s = await call('summary');
      syncServerTime(s.now);
      const byState = s.orders_by_state || null;
      return {
        now: s.now,
        role: s.role,
        ordersByState: byState,
        ordersTotal: byState ? Object.values(byState).reduce((a, b) => a + b, 0) : undefined
      };
    },

    planning: {
      overview: (_ctx, day = null) => call('planningOverview', { query: { day } })
    },

    factory: {
      catalog: () => call('factoryCatalog'),
      snapshot: (_ctx, day = null) => call('factorySnapshot', { query: { day } }),
      forecast: () => call('factoryForecast'),
      /** Một cửa ghi thao tác của xưởng; `photo` phải là đường dẫn đã tải lên (hàng đợi lo việc này trước khi gửi). */
      apply: (_ctx, op) => call('factoryOps', { body: op, key: keyOf(op && op.opId) }),
      impact: (_ctx, shortageId) => call('factoryImpact', { params: { id: shortageId } }),
      yieldLog: (_ctx, b) =>
        call('yieldCreate', {
          body: { date: b.date, sku_id: b.skuId, raw_received_g: b.rawReceivedG, net_prepped_g: b.netPreppedG, ...(b.lotQrCode ? { lot_qr_code: b.lotQrCode } : {}), ...(b.note ? { note: b.note } : {}) }
        }),
      yieldLogs: (_ctx, date, flagged = null) => call('yieldList', { query: { date, flagged: flagged === null ? undefined : String(flagged) } })
    },

    /** Sổ bàn giao chuỗi lạnh (nhiệt độ + ảnh đã tải lên). */
    handovers: {
      create: (_ctx, b) =>
        call('handoverCreate', { body: { date: b.date, trip_code: b.tripCode, kind: b.kind, temperature_c: b.temperatureC, photo_path: b.photoPath, ...(b.note ? { note: b.note } : {}) } }),
      list: (_ctx, date) => call('handoverList', { query: { date } })
    },

    listOrders: (_ctx, { day = null, status = null, orderState = null } = {}) => call('listOrders', { query: { date: day, status, order_state: orderState } }),

    /** Chuyển trạng thái đơn qua cửa duy nhất của máy chủ (cạnh, vai trò, điều kiện do DB kiểm). */
    transitionOrder: (_ctx, { weekId, to, reason, resolution = null }) =>
      call('transitionOrder', { params: { week_id: weekId }, body: { to, reason, ...(resolution ? { resolution } : {}) } }),

    listProductionPlans: async () => (await call('batchList')).map((b) => ({ ...b, day: b.delivery_date })),
    async getProductionPlan(_ctx, day) {
      try {
        const b = await call('batchGet', { params: { date: day } });
        return { ...b, day: b.delivery_date };
      } catch (e) {
        if (e && e.code === 'BATCH_NOT_FOUND') return null;
        throw e;
      }
    },

    /** Lô giao theo ngày: chốt sổ một chạm, bắt đầu sơ chế, lệnh mua CSV, nhãn thùng. */
    batches: {
      list: () => call('batchList'),
      get: (_ctx, date) => call('batchGet', { params: { date } }),
      lock: (_ctx, { date, force = false, reason = '' }) => call('batchLock', { params: { date }, body: force ? { force: true, reason } : {} }),
      startPrep: (_ctx, date) => call('batchStartPrep', { params: { date }, body: {} }),
      purchaseOrdersCsv: (_ctx, date) => call('batchPoCsv', { params: { date }, as: 'text' }),
      labels: (_ctx, date) => call('batchLabels', { params: { date } }),
      /** Trừ tiền ngay và nhận đơn tạm hoãn vào lô (409 khi lô đã PREPPING). */
      chargeAndAccept: (_ctx, { date, weekId }) => call('batchChargeAndAccept', { params: { date, weekId }, body: {} })
    },

    /** Nhật ký thao tác admin: lọc theo ngày / đơn / người thao tác. */
    auditLog: (_ctx, { date = null, order = null, actor = null, limit = 50 } = {}) =>
      call('auditLog', { query: { date, order, actor, limit } }),

    /** Thanh toán đến sau khi lô đã khóa: admin nhận vào lô hoặc từ chối (dời ngày / hoàn Fresh Credit). */
    paymentExceptions: {
      list: (_ctx, status = null) => call('exceptionList', { query: { status } }),
      accept: (_ctx, id, reason) => call('exceptionAccept', { params: { id }, body: { reason } }),
      reject: (_ctx, id, reason) => call('exceptionReject', { params: { id }, body: { reason } })
    },

    /** Hoàn tiền thiếu hàng loạt: xem trước (băm) rồi xác nhận. */
    shortPick: {
      preview: (_ctx, { date, skuId, shortageG }) => call('shortPickPreview', { body: { date, sku_id: skuId, shortage_g: shortageG } }),
      confirm: (_ctx, { date, skuId, shortageG, previewHash, reason }) =>
        call('shortPickConfirm', { body: { date, sku_id: skuId, shortage_g: shortageG, preview_hash: previewHash, reason }, key: keyOf(previewHash) }),
      list: (_ctx, date) => call('shortPickList', { query: { date } })
    },

    uploads: {
      ticket: (_ctx, { purpose, contentType }) => uploadTicket(purpose, contentType),
      /** Tải một ảnh (data URL) lên và trả đường dẫn trong kho. */
      photo: (_ctx, dataUrl, purpose) => uploadPhoto(dataUrl, purpose, { ticket: uploadTicket, fetchImpl }),
      purposeOf: (opType) => PHOTO_PURPOSE[opType] || null,
      /** Lấy URL ký sẵn để xem/tải ảnh từ kho riêng tư. */
      signedUrl: (_ctx, path) => call('photoSignedUrl', { query: { path } }).then((d) => d.url)
    },

    costing: {
      dishes: (_ctx, on = null) => call('costingDishes', { query: { on } })
    },

    cycleCapacity: {
      list: (_ctx, { from = null, days = 14 } = {}) => call('cycleCapacityList', { query: { from, days } }),
      put: (_ctx, date, body) => call('cycleCapacityPut', { params: { date }, body })
    },

    /** Đổi món cho đơn vì nhà máy thiếu hàng (bù Fresh Credit ngăn khuyến mãi và báo khách). `orderId` là mã đơn MV-... */
    substituteDish: (_ctx, { orderId, mealIndex, kind, toDishId, reason = '', compensationVnd = null, shortageId = null, opId = null }) =>
      call('substituteDish', {
        params: { order: orderId },
        body: {
          meal_index: mealIndex,
          kind,
          to_dish_id: toDishId,
          ...(reason ? { reason } : {}),
          ...(compensationVnd !== null && compensationVnd !== undefined ? { compensation_vnd: compensationVnd } : {}),
          ...(shortageId ? { shortage_id: shortageId } : {}),
          ...(opId ? { op_id: opId } : {})
        },
        key: keyOf(opId)
      }),

    saveLot: (_ctx, lot) => call('lotSave', { body: lot }),
    listLots: () => call('lotList'),

    // Hai hàm liệt kê chung của màn "mô-đun" (ModuleView): PO và nhà cung cấp. Nhà cung cấp thật chỉ thấy PO của chính mình.
    listPurchaseOrders: () => call('procPos'),
    listSuppliers: async () => (await call('procSuppliers')).suppliers,

    /** Mua hàng (C14). Hình dạng trả về giống bản giả lập; lỗi ném HttpError (MATCH_DIFF / NOTE_REQUIRED mang details.match). */
    procurement: {
      suppliers: () => call('procSuppliers'),
      saveSupplier: (_ctx, profile) => call('procSaveSupplier', { body: compact({ ...profile, cccd: profile.cccd || undefined, taxId: profile.taxId || undefined, address: profile.address || undefined }) }),
      addCert: (_ctx, { supplierId, cert }) => call('procAddCert', { params: { id: supplierId }, body: { cert: compact({ ...cert, issuer: cert.issuer || undefined }) } }),
      removeCert: (_ctx, { supplierId, certId }) => call('procRemoveCert', { params: { id: supplierId, certId } }),
      skuCatalog: () => call('procSkus'),
      prices: () => call('procPrices'),
      /**
       * Nhập giá mới. Nếu giá làm món vượt trần giá vốn 35%, máy chủ trả CONFIRM_REQUIRED (details.newly_flagged): màn hình hiện danh
       * sách món, người dùng xác nhận thì gọi lại với confirm:true. Trả về bản ghi giá (kèm newlyFlagged).
       */
      async addPrice(_ctx, { sku, priceVnd, effectiveFrom, note = '', confirm = false }) {
        const r = await call('procAddPrice', { body: { sku, priceVnd, effectiveFrom, ...(note ? { note } : {}), ...(confirm ? { confirm: true } : {}) } });
        return { ...r.entry, newlyFlagged: r.newly_flagged || [] };
      },
      forecast: () => call('procForecast'),
      sendForecast: () => call('procSendForecast', { body: {} }),
      listPos: () => call('procPos'),
      getPo: (_ctx, poId) => call('procPo', { params: { id: poId } }),
      invoiceFile: (_ctx, invoiceId) => call('procInvoiceFile', { params: { id: invoiceId } }),
      editLine: (_ctx, { poId, sku, qty }) => call('procEditLine', { params: { id: poId, sku }, body: { qty } }),
      approvePo: (_ctx, poId) => call('procApprove', { params: { id: poId }, body: {} }),
      sendPo: (_ctx, { poId, via = 'link' }) => call('procSend', { params: { id: poId }, body: { via } }),
      async submitInvoice(_ctx, { poId, number, issuedAt, lines, file = null }) {
        const f = await attachment(file, 'invoice');
        return call('procInvoice', { params: { id: poId }, body: { number, issuedAt, ...(lines ? { lines } : {}), ...(f ? { file: f } : {}) } });
      },
      /** Kết quả { po, match }. Lệch mà chưa chấp nhận: HttpError MATCH_DIFF (409) hoặc NOTE_REQUIRED (422) có details.match. */
      matchPo: (_ctx, { poId, acceptDiff = false, acceptInvoicePrice = false, note = '' }) =>
        call('procMatch', { params: { id: poId }, body: { acceptDiff, acceptInvoicePrice, ...(note ? { note } : {}) } }),
      payPo: (_ctx, { poId, method = 'bank_transfer', ref = '' }) => call('procPay', { params: { id: poId }, body: { method, ...(ref ? { ref } : {}) } }),
      payables: () => call('procPayables'),
      directPurchases: () => call('procDirect'),
      previewStatement: (_ctx, { seller, items, method = 'bank_transfer' }) => call('procDirectPreview', { body: statementBody({ seller, items, method }) }),
      recordDirectPurchase: (_ctx, { seller, items, method = 'bank_transfer', intoStock = false, location = null }) =>
        call('procDirectRecord', { body: { ...statementBody({ seller, items, method }), ...(intoStock ? { intoStock: true } : {}), ...(location ? { location } : {}) } }),
      settings: () => call('procSettings'),
      saveSettings: (_ctx, input) => call('procSaveSettings', { body: input })
    },

    /**
     * Điều phối logistics (C16). Hình dạng trả về giống bản giả lập; lỗi ném HttpError.
     * Mã đơn là order_code (MV-...); mã tuyến là "<lô>:<khung>:<tuyến>" (đường dẫn tự mã hóa).
     */
    logistics: {
      config: () => call('logConfig'),
      capacityBoard: (_ctx, { weeks = 2 } = {}) => call('logCapacityBoard', { query: { weeks } }),
      /** day trống hoặc '*' = mọi ngày giao của khung; capacityBoxes: null = bỏ ghi đè (chỉ với một ngày cụ thể). */
      setCapacity: (_ctx, { zoneId, day = null, slotId, capacityBoxes, allowBelowUsed = false }) =>
        call('logSetCapacity', { body: { zoneId, day: day || null, slotId, capacityBoxes, ...(allowBelowUsed ? { allowBelowUsed: true } : {}) } }),
      trips: (_ctx, day = null) => call('logTrips', { query: { day } }),
      saveTrip: (_ctx, input) => call('logSaveTrip', { body: dropEmpty({ ...input }) }),
      exceptions: () => call('logExceptions'),
      resolveException: (_ctx, { id, kind, day = null, slotId = null, amountVnd = null, note = '' }) =>
        call('logResolve', { params: { id }, body: compact({ kind, day, slotId, amountVnd, ...(note ? { note } : {}) }) }),
      coldChain: (_ctx, { day = null } = {}) => call('logColdChain', { query: { day } }),
      /** Mã số đo (vd FD|2026-12-03|T1) có dấu "|" nên đi trong thân, không đi trong đường dẫn. */
      decideCold: (_ctx, { id, decision, note = '' }) => call('logColdDecision', { body: { id, decision, ...(note ? { note } : {}) } }),
      costs: (_ctx, day = null) => call('logCosts', { query: { day } }),
      saveHubCost: (_ctx, { day, laborVnd, rentVnd, iceVnd, otherVnd }) => call('logHubCost', { body: compact({ day, laborVnd, rentVnd, iceVnd, otherVnd }) }),
      publishedCosts: () => call('logPublishedCosts'),
      kpis: (_ctx, { from = null, to = null } = {}) => call('logKpis', { query: { from, to } }),
      shippers: () => call('logShippers'),
      createShipper: (_ctx, body) => call('logCreateShipper', { body: compact(body) }),
      updateShipper: (_ctx, { id, ...body }) => call('logUpdateShipper', { params: { id }, body: compact(body) }),
      assignRoute: (_ctx, { routeId, shipperId, hubCode, stopOrder }) =>
        call('logRouteAssign', {
          params: { id: routeId },
          body: {
            ...(shipperId !== undefined ? { shipper_id: shipperId } : {}),
            ...(hubCode !== undefined ? { hub_code: hubCode } : {}),
            ...(stopOrder !== undefined ? { stop_order: stopOrder } : {})
          }
        }),
      hybridConfig: () => call('logHybridConfig'),
      saveHybridConfig: (_ctx, body) => call('logSaveHybridConfig', { body }),
      saveHybridPriceLine: (_ctx, body) => call('logSaveHybridPriceLine', { body }),
      saveHybridCarrier: (_ctx, { key, ...body }) => call('logSaveHybridCarrier', { params: { key }, body }),
      // Kiểm tra kết nối hãng (Sandbox/Production); backend chưa có endpoint thì lỗi 404 hiện rõ ở màn hình.
      carrierCheckConnection: (_ctx, { key }) => call('logCarrierCheckConnection', { params: { key }, body: {} }),
      // Điều phối chuyến hybrid A/B/C/D: query date/window, thân snake_case đúng hợp đồng.
      dispatch: (_ctx, { date = null, window = null } = {}) => call('logDispatch', { query: compact({ date, window }) }),
      overrideDispatch: (_ctx, { delivery_date, window_key, group_key, plan, reason }) =>
        call('logDispatchOverride', { body: { delivery_date, window_key, group_key, plan, reason } }),
      lockDispatch: (_ctx, { delivery_date }) => call('logDispatchLock', { body: { delivery_date } }),
      // Chi phí dự báo vs thực tế theo ngày giao (khác costs(day) của màn Chi phí & KPI cũ).
      dispatchCosts: (_ctx, { date = null } = {}) => call('logCosts', { query: compact({ date }) }),
      saveActualCost: (_ctx, body) => call('logCostsActual', { body: compact(body) }),
      // API hãng chặng cuối: chỉ gọi khi hãng connected + đang bật (màn hình chặn trước).
      carrierQuote: (_ctx, { key, order_code }) => call('logCarrierQuote', { params: { key }, body: { order_code } }),
      carrierCalls: (_ctx, { order_code = null } = {}) => call('logCarrierCalls', { query: compact({ order_code }) }),
      setShipmentEvents: (_ctx, { enabled, reason }) => call('logShipmentEventsToggle', { body: compact({ enabled, reason }) }),
      carrierBook: (_ctx, { key, order_code }) => call('logCarrierBook', { params: { key }, body: { order_code } }),
      carrierCancel: (_ctx, { key, order_code, reason }) => call('logCarrierCancel', { params: { key }, body: { order_code, reason } }),
      // Xác nhận nhà máy sẵn sàng: backend tự quote->book Lalamove, web không
      // tự gọi quote/book nối tiếp (tránh đặt trùng khi mất mạng giữa chừng).
      factoryReady: (_ctx, { order_code }, key) => call('logFactoryReady', { body: { order_code }, key }),
      autoDispatchRetry: (_ctx, { order_code }, key) => call('logAutoDispatchRetry', { params: { order_code }, body: {}, key }),
      autoDispatchFallback: (_ctx, { order_code, reason }, key) =>
        call('logAutoDispatchFallback', { params: { order_code }, body: compact({ reason }), key }),
      autoDispatchCancel: (_ctx, { order_code, reason }, key) =>
        call('logAutoDispatchCancel', { params: { order_code }, body: compact({ reason }), key }),
      // Tắt khẩn/bật lại từng hãng qua PATCH cấu hình hãng hiện có (is_active).
      setCarrierActive: (_ctx, { key, is_active }) => call('logSaveHybridCarrier', { params: { key }, body: { is_active } }),
      lastMileMonitor: (_ctx, day = null) => call('logLastMileMonitor', { query: { day } }),
      simulate: (_ctx, body) => call('logSimulate', { body: compact(body) }),
      planConfig: () => call('logPlanConfig'),
      savePlanConfig: (_ctx, body) => call('logSavePlanConfig', { body: compact(body) }),
      // Hybrid manual tracking: body strict snake_case (builder kiểm tra trước),
      // Idempotency-Key bắt buộc ở header (8–128 ký tự), không nằm trong body.
      async fulfillmentLocations() {
        return normalizeFulfillmentLocationsResponse(await call('logFulfillmentLocations'));
      },
      async carriers() {
        return normalizeCarriersResponse(await call('logCarriers'));
      },
      carrierHandover: (_ctx, input, idempotencyKey) => {
        const built = buildCarrierHandoverPayload(input || {});
        if (!built.ok) throw Object.assign(new Error(built.error), { code: 'VALIDATION_ERROR', status: 400 });
        return call('logCarrierHandover', { body: built.body, key: idempotencyKey });
      },
      manualShipmentEvent: (_ctx, input, idempotencyKey) => {
        const built = buildManualShipmentEventPayload(input || {});
        if (!built.ok) throw Object.assign(new Error(built.error), { code: 'VALIDATION_ERROR', status: 400 });
        return call('logManualShipmentEvent', { body: built.body, key: idempotencyKey });
      }
    },

    /**
     * Giao nhanh 24-36 giờ (ĐỀ XUẤT 2.4.0). Hình dạng trả về là snake_case đúng hợp đồng. Chạy được khi cờ tắt để chuẩn bị dữ liệu
     * (báo giá, năng lực hãng, QA lô); chỉ khách hàng bị cờ chặn.
     */
    express: {
      settings: () => call('expSettings'),
      saveSettings: (_ctx, body) => call('expSaveSettings', { body: compact(body) }),
      quotes: (_ctx, { leg = null, includeRevoked = false } = {}) => call('expQuotes', { query: compact({ leg, include_revoked: includeRevoked ? 'true' : null }) }),
      addQuote: (_ctx, body) => call('expAddQuote', { body: compact(body) }),
      revokeQuote: (_ctx, { id, reason }) => call('expRevokeQuote', { params: { id }, body: { reason } }),
      compare: (_ctx, body) => call('expCompare', { body: compact(body) }),
      scenarios: (_ctx, body = {}) => call('expScenarios', { body }),
      lastMileRequests: (_ctx, { status = null } = {}) => call('expLastMile', { query: compact({ status }) }),
      confirmLastMile: (_ctx, { id, ...body }) => call('expLastMileConfirm', { params: { id }, body: compact(body) }),
      rejectLastMile: (_ctx, { id, reason }) => call('expLastMileReject', { params: { id }, body: { reason } }),
      capacity: (_ctx, { from = null, to = null } = {}) => call('expCapacity', { query: compact({ from, to }) }),
      putCapacity: (_ctx, body) => call('expPutCapacity', { body: compact(body) }),
      lotQa: () => call('expLotQa'),
      setLotQa: (_ctx, body) => call('expSetLotQa', { body: compact(body) }),
      orders: (_ctx, { status = null } = {}) => call('expOrders', { query: compact({ status }) }),
      advance: (_ctx, { id, ...body }) => call('expAdvance', { params: { id }, body: compact(body) })
    },

    routes: {
      board: (_ctx, day = null) => call('routeBoard', { query: { day } }),
      plan: (_ctx, { day, slotId, shipperIds = null }) => call('routePlan', { body: { day, slotId, ...(shipperIds ? { shipperIds } : {}) } }),
      moveStop: (_ctx, { orderId, toRouteId }) => call('routeMoveStop', { body: { orderId, toRouteId } })
    },

    /**
     * App shipper (C16). Điểm giao nhận bằng mã đơn. Ảnh giao hàng tải lên TRƯỚC (vé một lần, mục đích delivery_proof) rồi gửi đường dẫn;
     * máy chủ chỉ đòi ảnh khi hướng dẫn giao của khách yêu cầu (mặc định là có).
     */
    shipper: {
      board: (_ctx, { asShipperId = null, day = null } = {}) => callShipper('board', { query: { as_shipper_id: asShipperId, day } }),
      callCustomer: (_ctx, { orderId, channel = null, note = '', asShipperId = null }) =>
        callShipper('call', { params: { ref: orderId }, body: compact({ channel, ...(note ? { note } : {}), as_shipper_id: asShipperId }) }),
      async deliver(_ctx, {
        orderId,
        photo = null,
        tempC = null,
        recovered = null,
        handoverMode = null,
        alternateReceiverName = null,
        hasCoolStorageConfirmed = null,
        customerConsentConfirmed = null,
        asShipperId = null
      }) {
        const p = await photoPath(photo, 'delivery_proof');
        return callShipper('deliver', {
          params: { ref: orderId },
          body: compact({
            photo_path: p,
            temp_c: tempC,
            recovered: recovered ? compact(recovered) : null,
            handover_mode: handoverMode,
            alternate_receiver_name: alternateReceiverName || null,
            has_cool_storage_confirmed: hasCoolStorageConfirmed,
            customer_consent_confirmed: customerConsentConfirmed,
            as_shipper_id: asShipperId
          })
        });
      },
      fail: (_ctx, { orderId, reason, note = '', asShipperId = null }) =>
        callShipper('fail', { params: { ref: orderId }, body: compact({ reason, ...(note ? { note } : {}), as_shipper_id: asShipperId }) }),
      /**
       * Chia sẻ vị trí khi đang giao: POST /shipper/location { route_id, lat, lng, accuracy_m? }.
       * ShipperView gọi tối đa ~10s/lần và chỉ khi tuyến đã xuất kho, chưa xong.
       */
      postLocation: (_ctx, { routeId, lat, lng, accuracyM = null }) =>
        callShipper('location', { body: compact({ route_id: routeId, lat, lng, accuracy_m: accuracyM }) })
    },

    /** Kho phụ: nhận hàng theo PO, tồn kho FEFO, truy xuất, thu hồi (C14/C15); nhận xe, ghép hải sản, chia tuyến, xuất kho (C16). */
    hub: {
      // ---- Nhận xe lạnh (C16). Đóng chuyến luôn cần ảnh dỡ hàng (sổ bàn giao bất biến hub_unloading).
      arrivals: (_ctx, day = null) => call('hubArrivals', { query: { day } }),
      scanArrival: (_ctx, { scope, code, state = 'ok' }) => call('hubArrivalScan', { body: { scope, code, state } }),
      async closeArrival(_ctx, { scope, tempC, frozenTempC = null, photo = null, note = '', receivedSealNo = null, sealMismatchConfirmed = false, tempBreachConfirmed = false }) {
        const p = await photoPath(photo, 'handover');
        return call('hubArrivalClose', {
          body: compact({
            scope, tempC, frozenTempC, photo: p,
            ...(note ? { note } : {}),
            // Niêm phong nhập lúc nhận để máy chủ tự so khớp với lúc xuất.
            ...(receivedSealNo ? { received_seal_no: String(receivedSealNo).trim(), seal_received: String(receivedSealNo).trim() } : {}),
            ...(sealMismatchConfirmed ? { seal_mismatch_confirmed: true } : {}),
            ...(tempBreachConfirmed ? { temp_breach_confirmed: true } : {})
          })
        });
      },
      seafood: (_ctx, day = null) => call('hubSeafood', { query: { day } }),
      tickSeafood: (_ctx, { orderId, key, count }) => call('hubSeafoodTick', { body: { orderId, key, count } }),
      closeSeafood: (_ctx, { orderId }) => call('hubSeafoodClose', { body: { orderId } }),
      sortBox: (_ctx, { routeId, orderId, location = '', clear = false }) =>
        call('hubSort', { params: { id: routeId }, body: { orderId, ...(location ? { location } : {}), ...(clear ? { clear: true } : {}) } }),
      dispatchRoute: (_ctx, { routeId, tempC, frozenTempC = null, earlyReason = null, confirmEarly = false }) =>
        call('hubDispatch', {
          params: { id: routeId },
          body: compact({
            tempC, frozenTempC,
            // Xuất kho sớm hơn lịch: lý do bắt buộc + cờ xác nhận (chặn mềm).
            ...(earlyReason ? { early_reason: String(earlyReason).trim() } : {}),
            ...(confirmEarly ? { confirm_early: true } : {})
          })
        }),
      routeSheet: (_ctx, routeId) => call('hubRouteSheet', { params: { id: routeId } }),

      receivable: () => call('hubReceivable'),
      async receive(_ctx, { poId, lines, photo = null, note = '' }) {
        const p = await photoPath(photo, 'receipt');
        return call('hubReceive', { body: { poId, lines: lines.map(dropEmpty), ...(p ? { photo: p } : {}), ...(note ? { note } : {}) } });
      },
      receipts: (_ctx, { limit = 30 } = {}) => call('hubReceipts', { query: { limit } }),

      // ---- Tồn kho theo lô (FEFO), sổ di chuyển chỉ thêm (C15)
      stock: () => call('hubStock'),
      fefoPlan: (_ctx, { sku, qty }) => call('hubFefo', { query: { sku, qty } }),
      issue: (_ctx, { sku, qty, reason = '', ref = '' }) => call('hubIssue', { body: dropEmpty({ sku, qty, reason, ref }) }),
      waste: (_ctx, { stockId, qty, reason, note = '' }) => call('hubWaste', { body: dropEmpty({ stockId, qty, reason, note }) }),
      count: (_ctx, { counted, reason }) => call('hubCount', { body: { counted, reason } }),

      // ---- Truy xuất ngược một lô. Nhận chuỗi mã hoặc { input }; máy chủ hiểu mã lô, mã mẻ hoặc đường dẫn /q/<mã>.
      traceLots: () => call('hubTraceLots'),
      trace: (_ctx, input) => call('hubTraceLookup', { query: { input: String(input && typeof input === 'object' ? input.input : input ?? '').trim() } }),

      // ---- Thu hồi lô. Đơn nhận diện bằng mã đơn (order_code); bù Fresh Credit chỉ mua hàng / admin (máy chủ kiểm).
      recalls: () => call('hubRecalls'),
      createRecall: (_ctx, { lotCode, reason }) => call('hubRecallCreate', { body: { lotCode, reason } }),
      recall: (_ctx, recallId) => call('hubRecall', { params: { id: recallId } }),
      holdOrders: (_ctx, { recallId, orderIds = null }) => call('hubRecallHold', { params: { id: recallId }, body: orderIds ? { orderIds } : {} }),
      notifyCustomers: (_ctx, { recallId, orderIds = null }) => call('hubRecallNotify', { params: { id: recallId }, body: orderIds ? { orderIds } : {} }),
      compensate: (_ctx, { recallId, orderIds = null, amountVnd = null }) =>
        call('hubRecallCompensate', { params: { id: recallId }, body: { ...(orderIds ? { orderIds } : {}), ...(amountVnd !== null && amountVnd !== undefined ? { amountVnd } : {}) } }),
      wasteHeldStock: (_ctx, { recallId }) => call('hubRecallWasteHeld', { params: { id: recallId }, body: {} }),
      /** Mặc định tồn kho bị giữ vẫn giữ (an toàn thực phẩm); `releaseStock: true` chỉ khi đã xác nhận lô an toàn. */
      closeRecall: (_ctx, { recallId, note = '', releaseStock = false }) =>
        call('hubRecallClose', { params: { id: recallId }, body: { ...(note ? { note } : {}), ...(releaseStock ? { releaseStock: true } : {}) } })
    },

    /**
     * Tài chính & kế toán (C17). Hình dạng trả về giống bản giả lập; lỗi ném HttpError.
     * Khách nhận diện bằng customerId (uuid tài khoản) + customerCode (mã nạp); đơn bằng mã đơn MV-....
     * Ba tệp CSV (file chi, bút toán, bảng kê) là text/csv thô: tên tệp và số liệu đọc từ tiêu đề trả lời, trả lại đúng dạng { filename, csv, count, ... }.
     */
    finance: {
      /** Kiểm toàn vẹn sổ Fresh Credit: { ok, users_checked, mismatches }. */
      integrity: () => call('finCreditIntegrity'),
      creditSummary: () => call('finCreditSummary'),
      creditLedger: (_ctx, { customerId = null, group = null, limit = 300 } = {}) => call('finCreditLedger', { query: { customerId, group, limit } }),
      adjustments: () => call('finAdjustments'),
      requestAdjustment: (_ctx, { customerId, bucket, deltaVnd, reason }) => call('finRequestAdjustment', { body: { customerId, bucket, deltaVnd, reason } }),
      /** Kế toán đề nghị, admin duyệt; người đề nghị không tự duyệt được (SELF_APPROVE). */
      decideAdjustment: (_ctx, { id, approve, note = '' }) => call('finDecideAdjustment', { params: { id }, body: { approve: Boolean(approve), ...(note ? { note } : {}) } }),

      reconciliation: () => call('finReconciliation'),
      confirmRefund: (_ctx, { id, reference, note }) => call('finConfirmRefund', { params: { id }, body: { reference, note } }),
      /** Kế toán nhập dòng sao kê (cùng đường với webhook ngân hàng). Trả { txn, result, duplicate }. */
      bankWebhook: (_ctx, txn = {}) =>
        call('finImportBankLine', { body: compact({ txnId: txn.txnId || undefined, amountVnd: txn.amountVnd, content: txn.content ?? '', at: txn.at }), key: keyOf(txn.txnId) }),
      /** Không có "chấp nhận lệch": số tiền phải ĐÚNG giá gói / tổng tuần chưa trả, không thì AMOUNT_DIFF (409, details.diffVnd). */
      manualMatch: (_ctx, { bankId, ledgerId, note = '' }) => call('finManualMatch', { params: { id: bankId }, body: { ledgerId, ...(note ? { note } : {}) } }),
      ignoreBankTxn: (_ctx, { bankId, note }) => call('finIgnoreBankTxn', { params: { id: bankId }, body: { note: note || '' } }),

      revenue: (_ctx, { from = null, to = null } = {}) => call('finRevenue', { query: { from, to } }),
      invoices: () => call('finInvoices'),
      /** Trả { issued: n }: số hóa đơn vừa xuất (hóa đơn chỉ xuất khi giao hàng). */
      issueInvoices: () => call('finIssueInvoices', { body: {} }),
      margins: (_ctx, { from = null, to = null } = {}) => call('finMargins', { query: { from, to } }),
      boxCost: (_ctx, orderId) => call('finBoxCost', { params: { order: orderId } }),

      payables: () => call('finPayables'),
      async payRunFile(_ctx, { poIds = null } = {}) {
        const r = await call('finPayRunFile', { query: { poIds: poIds && poIds.length ? poIds.join(',') : null }, as: 'download' });
        return { filename: filenameOf(r.headers, 'file-chi.csv'), csv: r.text, count: numHeader(r.headers, 'X-Count'), totalVnd: numHeader(r.headers, 'X-Total-Vnd') };
      },
      /** Chi cả đợt: mỗi khoản đi qua một cửa chi của máy chủ (idempotent); tiền mặt từ ngưỡng 5 triệu bị chặn kèm cảnh báo mất khấu trừ VAT. */
      executePayRun: (_ctx, { poIds, method = 'bank_transfer', ref = '' }) => call('finPayRun', { body: { poIds, method, ...(ref ? { ref } : {}) } }),
      cashflow: () => call('finCashflow'),

      journal: (_ctx, { from = null, to = null, groups = null } = {}) => call('finJournal', { query: { from, to, groups: groups && groups.length ? groups.join(',') : null } }),
      async journalCsv(_ctx, { from = null, to = null, groups = null } = {}) {
        const r = await call('finJournalCsv', { query: { from, to, groups: groups && groups.length ? groups.join(',') : null }, as: 'download' });
        const unmapped = (r.headers.get('X-Unmapped') || '').split(',').filter(Boolean);
        return {
          filename: filenameOf(r.headers, 'but-toan.csv'),
          csv: r.text,
          count: numHeader(r.headers, 'X-Count'),
          totals: { balanced: r.headers.get('X-Balanced') !== 'false' },
          unmapped
        };
      },
      async statementsCsv() {
        const r = await call('finStatementsCsv', { as: 'download' });
        return { filename: filenameOf(r.headers, 'bang-ke-thu-mua.csv'), csv: r.text, count: numHeader(r.headers, 'X-Count') };
      },

      settings: () => call('finSettings'),
      /** Chỉ nhận openingCashVnd và accountMap; thời điểm xuất hóa đơn luôn là "khi giao hàng" (khác bản giả lập). */
      saveSettings: (_ctx, input = {}) => call('finSaveSettings', { body: compact({ openingCashVnd: input.openingCashVnd, accountMap: input.accountMap, issueOn: input.issueOn, lowCreditThresholdVnd: input.lowCreditThresholdVnd }) }),

      // Lõi Fintech, Treasury 50/30/20, Đối soát PayOS, Smoke Test 2.000đ & Hàng đợi HĐĐT
      fintechTreasury: () => call('finFintechTreasury'),
      fintechIntents: (_ctx, { status = null, limit = 50 } = {}) => call('finFintechIntents', { query: compact({ status, limit }) }),
      fintechReconcile: () => call('finFintechReconcile', { body: {} }),
      fintechResolveSuspense: (_ctx, { intentId, resolution, note }) =>
        call('finFintechResolveSuspense', { params: { intentId }, body: { resolution, note } }),
      fintechConfirmWebhook: (_ctx, { webhookUrl }) =>
        call('finFintechConfirmWebhook', { body: { webhook_url: webhookUrl } }),
      fintechSmokeTest: (_ctx, { amountVnd = 2000 } = {}) =>
        call('finFintechSmokeTest', { body: { amount_vnd: amountVnd } }),
      fintechEinvoices: (_ctx, { status = null, limit = 50 } = {}) => call('finFintechEinvoices', { query: compact({ status, limit }) }),
      fintechEnqueueEinvoices: () => call('finFintechEnqueueEinvoices', { body: {} }),
      fintechIssueEinvoices: () => call('finFintechIssueEinvoices', { body: {} })
    },

    monitoring: {
      scorecard: (_ctx, { from = null, to = null } = {}) => call('monScorecard', { query: { from, to } })
    },

    overview: {
      founder: () => call('ovFounder')
    },

    /** Cổng nhà cung cấp (C14): mọi lệnh bị ép về chính nhà cung cấp đăng nhập; asSupplierId chỉ có tác dụng với admin. */
    supplierPortal: {
      overview: (_ctx, { asSupplierId = null } = {}) => callSupplier('overview', { asSupplierId }),
      confirmPo: (_ctx, { poId, result = 'full', lines = [], shortPct = null, note = '', asSupplierId = null }) =>
        callSupplier('confirmPo', {
          params: { id: poId },
          asSupplierId,
          body: { result, ...(lines && lines.length ? { lines } : {}), ...(shortPct !== null && shortPct !== undefined ? { shortPct } : {}), ...(note ? { note } : {}) }
        }),
      async submitInvoice(_ctx, { poId, number, issuedAt, lines, file = null, asSupplierId = null }) {
        const f = await attachment(file, 'invoice');
        return callSupplier('invoice', { params: { id: poId }, asSupplierId, body: { number, issuedAt, ...(lines ? { lines } : {}), ...(f ? { file: f } : {}) } });
      },
      replyClaim: (_ctx, { claimId, reply, asSupplierId = null }) => callSupplier('replyClaim', { params: { id: claimId }, asSupplierId, body: { reply } }),
      updateContact: (_ctx, { name, phone, asSupplierId = null }) => callSupplier('contact', { asSupplierId, body: { name, phone } }),
      addCert: (_ctx, { cert, asSupplierId = null }) => callSupplier('addCert', { asSupplierId, body: { cert: compact({ ...cert, issuer: cert.issuer || undefined }) } })
    }
  };
}

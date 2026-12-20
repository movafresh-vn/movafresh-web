// Bảng đường gọi của app khách: một dòng cho mỗi hàm của api.customer. Cột: [HTTP, đường dẫn sau /api/v2].
// Đường có tham số viết dạng /x/:name; hàm `path()` thay giá trị. Bài test w1Routes đối chiếu từng dòng với mã nguồn
// movafresh-platform/backend/src/routes + backend/src/dev (đường /dev/* khai ở dev/routes.ts) và docs/api-contract.json,
// nên thêm một đường ở đây mà backend chưa có thì test đỏ.
export const CUSTOMER_ROUTES = {
  // Công khai (không cần đăng nhập)
  checkArea: ['GET', '/delivery/check-area', { auth: false }],
  serviceAreas: ['GET', '/delivery/zones', { auth: false }],
  deliveryOptions: ['GET', '/delivery/options', { auth: 'optional' }],
  availableSlots: ['GET', '/delivery/available-slots', { auth: false }],
  availableDates: ['GET', '/delivery/available-dates', { auth: 'optional' }],
  captureLead: ['POST', '/leads', { auth: false }],
  joinWaitlist: ['POST', '/leads/waitlist', { auth: false }],
  dishes: ['GET', '/dishes', { auth: false }],
  creditPacks: ['GET', '/credit/packs', { auth: false }],
  traceLot: ['GET', '/lots/:code', { auth: false }],
  sampleLotCodes: ['GET', '/lots', { auth: false }],
  zaloCallback: ['POST', '/auth/zalo/callback', { auth: false }],
  zaloMiniApp: ['POST', '/auth/zalo-miniapp', { auth: false }],

  // Cần đăng nhập
  mergePhoneAccount: ['POST', '/auth/merge-phone-account'],
  setConsents: ['PUT', '/account/consents'],
  saveSafetyProfile: ['PUT', '/account/profile'],
  previewSubscription: ['POST', '/subscription/preview'],
  // Giao nhanh 24-36 giờ (ĐỀ XUẤT 2.4.0, mặc định tắt ở máy chủ)
  expressOptions: ['POST', '/delivery/express/options'],
  expressHold: ['POST', '/delivery/express/holds'],
  expressRelease: ['POST', '/delivery/express/holds/:id/release'],
  createSubscription: ['POST', '/subscription/create-or-renew'],
  getAccount: ['GET', '/account/overview'],
  supportRequest: ['POST', '/account/support-requests'],
  listSupportRequests: ['GET', '/account/support-requests'],
  myWeeks: ['GET', '/subscription/weeks'],
  // Theo dõi đơn: backend trả order_state + các bước + vị trí shipper (nếu có).
  getTracking: ['GET', '/subscription/weeks/:week_id/tracking'],
  // Mô phỏng DEV-ONLY (POST /dev/tracking/simulate): máy chủ chỉ gắn khi DEV_TOOLS_ENABLED=true.
  simulateTracking: ['POST', '/dev/tracking/simulate'],
  mealOptions: ['GET', '/subscription/weeks/:week_index/meals/:meal_index/options'],
  extraMealSuggestions: ['GET', '/subscription/weeks/:week_index/extra-meal-suggestions'],
  changeMeal: ['POST', '/subscription/meal-change'],
  addWeekMeals: ['POST', '/subscription/week-meals'],
  previewSkip: ['GET', '/subscription/skip-preview'],
  skipWeek: ['POST', '/subscription/skip-week'],
  cancelSubscription: ['POST', '/subscription/cancel'],
  unlinkCard: ['POST', '/account/unlink-card'],
  linkCard: ['POST', '/account/link-card/start'],
  renewalOffer: ['GET', '/subscription/renewal-offer'],
  renewSubscription: ['POST', '/subscription/renew'],
  creditAccount: ['GET', '/credit/account'],
  paymentHistory: ['GET', '/credit/payment-history'],
  creditWeekCashflow: ['GET', '/credit/week-cashflow'],
  createPackOrder: ['POST', '/credit/pack-orders'],
  listPackOrders: ['GET', '/credit/pack-orders'],
  createPaymentIntent: ['POST', '/payments/intents'],
  getPaymentIntent: ['GET', '/payments/intents/:id'],
  cancelPaymentIntent: ['POST', '/payments/intents/:id/cancel'],
  notifications: ['GET', '/account/notifications'],
  markNotificationsRead: ['POST', '/account/notifications/read'],
  pendingRatings: ['GET', '/ratings/pending'],
  rateDish: ['POST', '/ratings'],
  rewards: ['GET', '/account/rewards'],
  saveProfile: ['PATCH', '/account/contact'],
  claimShare: ['POST', '/account/share-claims']
};

/** Thay :tham_số bằng giá trị (đã mã hóa URL). Thiếu tham số thì ném lỗi để không gọi nhầm đường. */
export function fillPath(path, params = {}) {
  return path.replace(/:([A-Za-z_]+)/g, (_, k) => {
    if (params[k] === undefined || params[k] === null) throw new Error(`Thiếu tham số đường dẫn: ${k}`);
    return encodeURIComponent(String(params[k]));
  });
}

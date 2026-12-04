# Handoff: Triển khai Song ngữ Việt / Anh (VI / EN) — `movafresh-web`

- **Ngày:** 2026-12-04
- **Nhánh:** `main` (`movafresh-web` ONLY — không sửa `movafresh-platform`, API contract hay DB migration; giữ nguyên `ops.html` / `src/ops/` bằng tiếng Việt)

---

## 1. Tổng quan triển khai

- **Hệ thống i18n gọn nhẹ (`src/shared/i18n/`):**
  - `index.js`: Export `locale` (`ref<'vi' | 'en'>`), `setLocale`, `toggleLocale`, `t(key, params)`, `formatMoney`, `formatDate`, `formatWeekdayDate`, `formatShortWeekday`, `formatDeadline`, `localizedField`, `dishName`, `dishDesc`, `sauceDisplayName`, `setRouteTitleKey`, `useI18n`. Mặc định `'vi'`, tự động khóa `'vi'` trên `/ops.html`, lưu `movafresh_locale` với `try/catch` an toàn cho Zalo Mini App, đồng bộ `document.documentElement.lang` & `document.title`, fallback về `vi` khi thiếu key.
  - Từ điển mô-đun (`src/shared/i18n/locales/{vi,en}/*.js`): **1,872 leaf keys** khớp 100% giữa `vi` và `en`:
    - `common`: 300 keys
    - `home`: 168 keys
    - `menus`: 166 keys
    - `plans`: 553 keys
    - `account`: 430 keys
    - `legal`: 255 keys
- **UI & Luồng khách hàng:**
  - `src/components/common/LangSwitcher.vue` (`140` LOC): Pill toggle `VI | EN` trên `AppHeader.vue` (Desktop, Mobile, Zalo Mini App safe-area & 112px right capsule clearance).
  - Toàn bộ Trang chủ 3D (`/`), Thực đơn tuần (`/menus` + `DishDetailModal` + `FactoryMenuModal`), Thiết kế thực đơn (`/plans` Bước 1–4 + nhận diện `District 2`, `D2`, `District 9`, `D9`, `Thao Dien`, `An Phu` -> `Z4 Thủ Đức`), Tài khoản (`/account` 5 tab + `MealChangeSheet`, `SkipSheet`, `StopPlanSheet`, `LinkCardSheet`, `TopupModal`, `LoginModal`, `RatingCard`, `RenewCard`), Pháp lý & Hỗ trợ (`/faq`, `/terms`, `/refund-policy`, `/privacy`, `/q/:code`, `/auth/zalo/callback`), cùng trạng thái & mã lỗi API (`errors.checkout.*`, `errors.auth.*`, `domain.latePayment.*`, `domain.dateReasons.*`, `domain.ledger.*`).
  - Bảo toàn chuỗi đối soát VietQR (`MV-...`, `MOVA-...`) và mã vùng nội bộ (`Z1`–`Z8`).

---

## 2. Kết quả kiểm chứng (`mova-verify-gate`)

- `npm test -- --run`: **63 test files passed (63), 447 tests passed (447)** (bao gồm 5 test mới trong `src/shared/__tests__/i18nBilingual.test.js`: 100% key parity, quét từ cấm cả `vi`/`en`, định dạng tiền/ngày/fallback, Z4 bilingual aliases, render chuyển đổi `LangSwitcher`, `StepAbout`, `WeekCard`, `MealChangeSheet`, `CreditTab`).
- `npm run build`: PASS (`vite v6.4.6`).
- `npm run zmp:build`: PASS (`www/`).
- `cyclicVars`: `0` (trên cả `dist/assets/*.css` và `www/assets/*.css`).
- `hasWwwModels`: `false`.
- Quét PCRE2 từ cấm (`ví điện tử`, `e-wallet`, `digital wallet`, `wallet`, `COD` đơn lẻ, `cash on delivery`, `leave at door`, `để trước cửa`, `HelloFresh`, `AI` khách hàng, `MOVA` đơn lẻ): sạch trên toàn bộ từ điển `vi`/`en` và diff (lần khớp duy nhất trong script là tên icon Lucide `Wallet`).

---

## 3. Các trường dữ liệu động từ Backend cho giai đoạn dịch sâu DB (tùy chọn sau này)

Frontend đã hỗ trợ đọc trước qua `localizedField` / `dishName` / `dishDesc` / `sauceDisplayName` và giữ tự nhiên nguyên bản tiếng Việt khi payload chưa có trường `_en`:

1. `dishes.name_en` — Tên món ăn tiếng Anh (dùng trong thực đơn tuần, `/plans`, `/account`, `MealChangeSheet`, `DishDetailModal`).
2. `dishes.description_en` — Mô tả món ngắn gọn tiếng Anh.
3. `dishes.terroir_region_en` — Tên vùng nguyên liệu tiếng Anh (ví dụ: *Vũng Tàu Coast*, *Sóc Trăng*).
4. `dishes.terroir_story_en` — Câu chuyện vùng nguyên liệu tiếng Anh trong `DishDetailModal`.
5. `dishes.chef_note_en` — Ghi chú đầu bếp trên từng món.
6. `dishes.cooking_steps_en` — Mảng các bước nấu 15 phút bằng tiếng Anh (`string[]`).
7. `sauces.name_en` — Tên gói xốt tiếng Anh.
8. `fresh_credit_packs.label_en` — Nhãn gói suất ăn trả trước trả về trong `previewSubscription` / `topupOptions`.
9. `week_meals.chef_reason_en` — Lý do gợi ý món từ `GET /subscription/weeks/:week_index/extra-meal-suggestions`.
10. `lot_trace.product_name_en`, `lot_trace.recipes[].name_en`, `lot_trace.recipes[].steps_en` — Truy xuất QR `/q/:code`.
11. `delivery_issues.label_en`, `delivery_issues.detail_en`, `ledger_entries.label_en`, `alerts.charge_label_en` — Thông điệp giao hàng & dòng tiền phát sinh từ backend.

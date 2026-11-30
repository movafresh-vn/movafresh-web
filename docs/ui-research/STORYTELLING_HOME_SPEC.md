# ĐẶC TẢ THIẾT KẾ TRANG CHỦ KỂ CHUYỆN VĂN HÓA ẨM THỰC (`/` — `STORYTELLING_HOME_SPEC.md`)

> **Giai đoạn 1 — ĐÃ DUYỆT VỚI 5 QUYẾT ĐỊNH CHỐT CỨNG (29/11/2026) · Sẵn sàng triển khai Giai đoạn 2 (`feat/ui-storytelling-preview`)**
> **Mục tiêu:** Biến trang chủ `/` từ trang bán gói trả trước mang cảm giác template ráp sẵn thành một **trải nghiệm kể chuyện văn hóa ẩm thực (Editorial Culinary Storytelling)** ấm áp, có hồn, có chiều sâu từ cao nguyên Đắk Lắk — **giấu hoàn toàn cơ chế tài chính / gói trả trước khỏi mặt tiền `/`**, trong khi vẫn giữ nguyên toàn bộ phễu đặt gói ở `/plans`, `/account`, `/menus` và tuân thủ tuyệt đối `AGENTS.md`.

---

## 1. DESIGN DIRECTION & ANTI-PATTERNS TRANG CHỦ (`/`)

### 1.1. Tuyên ngôn Thẩm mỹ: **"Ấm áp Cao nguyên & Văn hóa Mâm cơm Việt" (Warm Culinary Editorial)**

Thay vì mở đầu bằng con dấu ưu đãi hay bảng giá trị 3 hộp như một ứng dụng SaaS/Fintech, `/` mở ra như một **tạp chí ẩm thực gia đình**:
- Bắt đầu bằng **một bức ảnh mâm cơm thật sạch sẽ, nguyên vẹn**, bên cạnh lời mời chậm lại 15 phút bên gian bếp nhà.
- Dẫn người đọc bước vào **triết lý phối 5 món trên mâm cơm Việt** (lấy cảm hứng hài hòa âm dương – ngũ vị của mâm ngũ quả), thấy từng vùng đất (`Cư M'gar`, `Buôn Đôn`, `Chư Sê`, `Đà Lạt`, `Biển Vũng Tàu`, `Sóc Trăng`) góp gì vào bữa ăn tối nay.
- Kể câu chuyện người nông dân, hành trình 16 giờ từ vườn đến chảo và **Gói xốt MOVA đặc biệt** theo nhịp đọc tạp chí 3 cột kiểu *Anècdota* (đường chỉ mảnh `1px`, không bóng đổ nặng), trước khi mở hộp `MovaBox3D` trên một băng nền tương phản sâu duy nhất.
- Kết thúc bằng lời mời dịu dàng sang `/plans` để Đầu bếp MOVA cân chỉnh thực đơn riêng — không có một chữ nào nhắc đến "trả trước", "lãi/chiết khấu nạp", hay "giờ chốt sổ".

### 1.2. 8 Điều Cấm Tuyệt Đối trên Trang Chủ `/` (Homepage Anti-Patterns)

Bên cạnh **9 điều cấm toàn hệ thống** trong [`AGENTS.md`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/AGENTS.md) (Zero COD, không thanh freeship 250k, không bán lẻ 1 tuần, không "ví điện tử", không định vị giá rẻ, **KHÔNG sticker Ngăn mát/Ngăn đông trên web khách**, **KHÔNG đóng gia vị cơ bản**, **KHÔNG chữ "AI"** → dùng "Đầu bếp MOVA", **KHÔNG chữ "HelloFresh"**), trang chủ `/` khóa thêm 8 anti-pattern sau:

| # | Điều cấm trên `/` | Lý do & Nơi xử lý thay thế |
|---|---|---|
| ❌ H1 | **Ẩn thanh `PromoBar` vàng ("Tặng 900.000đ / gói 4 tuần") khỏi `/`** | **Chốt cứng:** Chỉ ẩn `PromoBar` trên trang chủ `/` (giữ nguyên khi vào `/plans` và các trang đặt gói, và vẫn ẩn toàn bộ khi `isZaloMiniApp()` là `true`). |
| ❌ H2 | **Cấm nhắc từ khóa Fintech / Subscription trên `/`** | Cấm mọi cụm từ: *"trả trước"*, *"gói 4 tuần"*, *"tự trừ thẻ 72h"*, *"Fresh Credit"*, *"điểm bữa ăn"*, *"đơn đã trả tiền"*, *"giờ chốt sổ"*, *"dòng tiền lành mạnh"*, hay lưới 6 badge ngân hàng ở chân `/`. Mọi quy tắc thanh toán này **giữ nguyên 100% tại `/plans`, `/account`, `/faq`, `/terms`, `/refund-policy`**. |
| ❌ H3 | **Cấm đặt sticker / con dấu / chip / scrim che mặt ảnh món ăn** | Ảnh món ăn trên `/` phải nguyên vẹn, sạch sẽ như *Cabalar* và *Anècdota*. Chú thích (`figcaption`) nằm *ngoài* khung ảnh. Riêng Chương 4B **chạm thẳng vào toàn bộ khung ảnh/ô món ăn** để mở `DishDetailModal.vue`, không thêm nút `"Chi tiết"` rời trên Mobile. |
| ❌ H4 | **Cấm đổi màu nền sặc sỡ kiểu dải cầu vồng ở từng section** | Tối đa **2 lớp sắc độ chính** (nền giấy kem ấm `--cream-warm` làm xương sống + nền gốm `--sand` phân nhịp nhẹ) và **duy nhất 1 băng nền tối tương phản sâu** (`--ink-forest`) cho Chương 4 Khám phá Hộp MOVA. Bỏ dải vàng gắt `#D9AF08` phủ toàn section và dải `#FEEFDC` chạy chữ lặp. |
| ❌ H5 | **Cấm lặp pill eyebrow ALL-CAPS viền cam & từ học thuật ("Thổ nhưỡng" / "Terroir")** | Thay bằng chỉ mục số tối giản kiểu biên tập không khung pill; Chương 3 dùng ngữ điệu ấm áp tự nhiên *"Từ cao nguyên Đắk Lắk đến gian bếp"* / *"Hành trình 16 giờ từ vườn đến chảo"*. |
| ❌ H6 | **Cấm lặp card bo góc `22px` + nghiêng 3D + viền bóng ở nhiều section liên tiếp** | Bỏ `use3dTilt` trên Hero card/sample cards; thay bằng lưới biên tập chia cột bằng đường chỉ mảnh `1px solid var(--line)` không đổ bóng (`saas-landing-page-template` + `Anècdota`). |
| ❌ H7 | **Cấm lặp cùng 1 thông điệp hành trình Đắk Lắk → TP.HCM ở 3 chỗ khác nhau** | Gộp `<ol class="route">`, `JourneySection`, `HowItWorks` thành đúng **1 Chương 3** kể chuyện thổ nhưỡng & sơ chế từ gốc đến bếp. |
| ❌ H8 | **Cấm dùng ảnh sai ngữ cảnh (`brand-chef-bowls.webp`, `produce-basket-cutout.png`, `brand-salmon-plate.webp`) trên `/`** | Không đặt ảnh hộp nhựa salad take-away hay rổ rau siêu thị vào câu chuyện mâm cơm Việt Đắk Lắk. |

---

## 2. DESIGN SYSTEM SPEC (THÔNG SỐ KHÓA CỨNG)

### 2.1. Bảng màu & Tỷ lệ phân bổ (Dựa 100% trên Token chuẩn của `tokens.css`)

Bảo toàn nguyên vẹn tất cả tên token bắt buộc của [`tokens.css`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/src/assets/styles/tokens.css) (`--cream`, `--cream-warm`, `--sand`, `--green-d`, `--forest`, `--harvest-gold`, `--red-orange-d`, `--text-on-*`, `--shadow-*`) để không ảnh hưởng `/plans`, `/menus`, `/account`, `/ops.html` và Vitest:

| Vai trò trên `/` | Token trong `tokens.css` | Mã HEX | Tỷ lệ diện tích | Nguyên tắc sử dụng & Tương phản WCAG AA |
|---|---|---|---:|---|
| Nền giấy mộc chủ đạo | `--cream-warm` | `#F6F1E7` | **~68%** | Xương sống xuyên suốt Hero, Chương 2, Chương 3, Lời mời & FAQ. Tạo cảm giác giấy báo chí / gốm ấm tự nhiên. |
| Nền phân nhịp nhẹ | `--sand` / `--footer-bg` | `#EFE8DC` / `#F1EADF` | **~14%** | Dùng cho Chương 4B (Thư viện thực đơn tuần) và chân trang Footer — chuyển sắc nhẹ cùng tông đất, không giật mắt. |
| Bề mặt hộp biên tập | `--surface-tint` | `#FBF9F4` | **~4%** | Bề mặt tĩnh đặt nhẹ khi cần phân tách bảng chú giải; **viền `1px solid var(--line)` (`#DBD3C3`)**, không dùng `box-shadow` nặng. |
| Băng tương phản sâu (duy nhất) | `--ink-forest` (kết hợp `--dark-elevated`) | `#18201B` (`#1A211C`) | **~11%** | Dành riêng cho **Chương 4A: Khám phá bên trong Hộp MOVA (`MovaBox3D`)**. Chữ `--cream-warm` `#F6F1E7` trên `#18201B` đạt độ tương phản **> 13:1**. |
| Mực chữ chính | `--ink-dark` / `--ink-forest` | `#28251F` / `#18201B` | Văn bản | Dịu mắt hơn đen thuần `#000000` trên nền kem; tương phản > `12:1`. |
| Mực chữ phụ & chú thích | `--muted` | `#665F54` | Chú thích | Đạt AA **`5.60:1`** trên kem; dùng cho phụ đề, `figcaption`, chỉ mục chương. |
| Màu nhấn Gốm Đỏ Đắk Lắk | `--red-orange-d` (hover `--red-orange-dd`) | `#C43A14` (`#9E2D0E`) | **< 2%** | Chỉ dùng cho **CTA chính**, chữ nhấn `<em>` (nếu cần) hoặc gạch chân tab đang chọn; giữ chữ trắng `--text-on-accent` (`#FFFFFF`, **5.30:1**). |
| Màu Lá Rừng | `--green-d` | `#087A4D` | **< 1%** | Chấm trạng thái xuất xứ vùng miền, chi tiết nhận diện logo/thảo mộc tinh tế. |
| Đường chỉ phân cách | `--line` / `--line-strong` | `#DBD3C3` / `#C9BFAE` | Hairline `1px` | Thay thế card bo góc & drop-shadow để chia lưới 12 cột. |

### 2.2. Giải pháp Chốt Font chữ (Chấm dứt hoàn toàn lỗi không đồng nhất — ĐÃ CHỐT OPTION A)

#### Phương án Đã Chốt — Option A: Song phông Biên tập Việt hóa chuẩn (`Fraunces` + `Be Vietnam Pro`)
- **Display Editorial Serif (`--font-display`):** **`Fraunces`** (Google Fonts Variable `ital,opsz,wght@0,9..144,400..700;1,9..144,400..700`, `font-optical-sizing: auto`, bật **`font-variant-numeric: lining-nums; font-variant-ligatures: common-ligatures;`**).
  - *Bằng chứng thực nghiệm (đã kiểm chứng trên Google Fonts CSS2 API & Chromium `font-comparison.png`):* Có đầy đủ subset **`vietnamese`**; chữ số `15`, `5` đứng thẳng trên đường cơ sở (**không bị rớt số như `Playfair Display`**); nét serif hữu cơ, thoáng dấu mũ (`ấ`, `ắ`, `ư`, `ơ`) phù hợp thương hiệu nông sản – ẩm thực (tương đồng *Gusto Verde* dùng `Fraunces`); pairing với italic tạo giọng điệu ấm áp của người kể chuyện bếp núc.
- **UI & Narrative Body Sans (`--font`):** **`Be Vietnam Pro`** (Google Fonts đầy đủ weights `400, 500, 600, 700, 800` cả `normal` & `italic`, subset `vietnamese`).
  - *Đồng bộ toàn hệ thống:* Cập nhật thống nhất ở [`index.html`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/index.html), [`ops.html`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/ops.html), [`scripts/zmp-build.mjs`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/scripts/zmp-build.mjs) và [`tokens.css`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/src/assets/styles/tokens.css); vẫn giữ kiến trúc `--font-display` / `--font` để đổi 1 dòng về thuần `Be Vietnam Pro` nếu cần sau khi xem bản preview.

#### Phương án Dự phòng — Option B: Đơn phông Đồng nhất Tuyệt đối (nếu cần điều chỉnh sau preview)
- Đổi 1 dòng `--font-display: var(--font);` trong `tokens.css` để toàn bộ hệ thống dùng **`Be Vietnam Pro`** duy nhất.

#### Khóa cứng SVG & Modal Font
- Sửa `public/images/figma/box-coldbox-insulated.svg`: gỡ toàn bộ `font-family="sans-serif"` hardcode, thay bằng `'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif`.
- Giữ heading modal (như `DishDetailModal.vue`) kế thừa thống nhất thang chữ hệ thống, không nhảy giật font.

### 2.3. Thang Chữ Khóa Cứng 7 Bậc (`Type Scale`) — Xóa bỏ 25 cỡ chữ rời rạc

Áp dụng toàn bộ bằng `rem` + `clamp()` với tỷ lệ `max / min <= 2.5x` (WCAG 1.4.4 zoom 200%, WCAG 1.4.12 Text Spacing), `line-height` không đơn vị, `text-wrap: balance` cho heading (không gắn nền/viền box) và `text-wrap: pretty` cho đoạn văn:

| Bậc Scale | CSS Token Đề xuất | Desktop (`1440px`) → Mobile (`375px`) | Font & Weight | Line-Height & Tracking | Vai trò duy nhất được phép dùng |
|---|---|---|---|---|---|
| **1. Display Hero** | `--text-hero` | `clamp(2.25rem, 1.5rem + 2.6vw, 3.625rem)` (`58px` → `36px`) | `--font-display`, `600` (nhấn `600 italic`) | `lh: 1.14`, tracking `-0.01em` | Chỉ duy nhất `<h1>` của `/` |
| **2. Chapter H2** | `--text-h2` | `clamp(1.75rem, 1.35rem + 1.4vw, 2.5rem)` (`40px` → `28px`) | `--font-display`, `600` | `lh: 1.18`, tracking `-0.01em` | Tiêu đề 4 chương lớn dưới Hero (`<h2>`) |
| **3. Subhead /Dish H3** | `--text-h3` | `clamp(1.25rem, 1.15rem + 0.35vw, 1.5rem)` (`24px` → `20px`) | `--font-display`, `600` | `lh: 1.28`, tracking `0` | Tên món chủ đạo / Triết lý vị / Tiêu đề nhánh |
| **4. Story Lead** | `--text-lead` | `clamp(1.0625rem, 1rem + 0.2vw, 1.1875rem)` (`19px` → `17px`) | `--font`, `400` | `lh: 1.65`, `max-width: 56ch` | Đoạn mở đầu từng chương kể chuyện |
| **5. Body & Nav CTA** | `--text-body` | `1rem` (`16px` cố định) | `--font`, `400` / `600` (nút) | `lh: 1.65`, `max-width: 62ch` | Văn bản kể chuyện, FAQ câu hỏi (`600`), CTA nút |
| **6. Meta / Nav / Caption** | `--text-meta` | `0.875rem` (`14px` cố định) | `--font`, `400` / `500` | `lh: 1.5`, tracking `0` | Link header/footer, chú thích ảnh `figcaption`, chi tiết vùng miền |
| **7. Chapter Index Micro** | `--text-micro` | `0.75rem` (`12px` cố định) | `--font`, `600` | `lh: 1.4`, tracking `0.06em` | Chỉ mục chương (`01 · MÂM CƠM`), gram xốt, thời gian chuẩn (`<= 12px` tối thiểu) |

> **Kết quả kiểm soát:** Từ **25 cỡ rời rạc** (`9px–120px` gồm 8 số lẻ `.5px`), trang chủ `/` mới dùng **đúng 7 cỡ chuẩn** chia theo tỷ lệ rõ ràng và **không bao giờ nhỏ hơn `12px`**.

### 2.4. Spacing, 12-Col Editorial Grid & Chiều cao Trang

- **Container & Padding ngang:** Tối đa `1200px` (`max-width: 1200px; margin-inline: auto; padding-inline: clamp(20px, 4vw, 48px);`). Riêng cột đọc tự sự khống chế `max-width: 760px` (`56ch–62ch`) theo chuẩn *Gusto Verde* & *Anècdota*.
- **Hệ thống lưới 12 cột có đường chỉ mảnh (Hairline Grid):**
  - Dùng `border-top: 1px solid var(--line)` / `border-bottom: 1px solid var(--line)` và đường chia cột dọc mảnh ở desktop (`>= 960px`) để phân ranh giới chương và cột thông tin, **không dùng card viền dày + bóng đổ**.
  - Bo góc tiết chế: `var(--r-md)` (`12px`) cho ảnh biên tập lớn, `var(--r-pill)` (`999px`) cho CTA chính/tabs.
- **Nhịp khoảng thở dọc (`padding-block`):**
  - Khoảng thở giữa các chương: `clamp(56px, 6.5vw, 96px)`.
  - Mục tiêu tổng chiều cao `/` sau tái cấu trúc: Desktop `~3,600px–4,200px` (rút gọn ~20% từ `5,159px`); Mobile `375px` còn **`~4,200px–4,900px`** (rút ngắn hơn **55%** so với `10,981px` hiện tại).

### 2.5. Quy chuẩn Motion 60fps GPU & Zalo Mini App (`cyclicVars: 0`)

- **Zero JS Runtime Library:** Chỉ dùng `IntersectionObserver` một lần (`threshold: 0.12`, gắn class `.is-visible` một lần) + CSS `transition: transform 480ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out` cho nhịp vào khung.
- **Progressive Scroll-Driven Accent:** Chỉ gắn hiệu ứng cuộn nhẹ cho phần tử phù hợp trong `@supports ((animation-timeline: view()) and (animation-range: entry))`, bọc chặt trong `@media (prefers-reduced-motion: no-preference)`.
- **Bảo toàn ZMP Lite Mode:** Giữ nguyên cơ chế phát hiện `isZaloMiniApp()` trong `MovaBox3D.vue` (tắt `preserve-3d` / hiệu ứng GPU nặng trong môi trường Zalo Mini App) và **cấm tạo bất kỳ CSS custom property tham chiếu chéo hoặc tự tham chiếu nào**.
- **An toàn Tablist & Motion:** Khi chuyển 5 vai trò mâm cơm ở Chương 2, sử dụng chiều cao khung tối thiểu ổn định (`min-block-size`) và `<Transition mode="out-in">` ngắn (`180ms` opacity) để tránh layout shift (CLS = `0`).

---

## 3. KIẾN TRÚC KỂ CHUYỆN 5 CHƯƠNG CỦA TRANG CHỦ `/` (WIREFRAME & COPYWRITING THẬT)

> Mọi món ăn, mã món (`D-...`), vùng nguyên liệu, định lượng gói xốt và quy trình trong bản spec này được trích **100% từ dữ liệu thật** tại [`src/shared/data/catalog.js`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/src/shared/data/catalog.js), [`src/shared/data/recipes.js`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/src/shared/data/recipes.js) và `.agent/02–03`. Tuyệt đối không bịa món không có trong catalog.

### Header Tối Giản (Web & Zalo Mini App)

- **Web Desktop (`>= 960px`):** Không có `PromoBar`. Thanh ngang nền `#F6F1E7` hòa liền mạch với Hero, ngăn cách bằng đáy `1px solid var(--line)`.
  - Trái: Logo `MOVA FRESH` (`brand-logo-full.svg`) + nhãn vùng nhỏ thanh mảnh `TP.HCM`.
  - Giữa (3–4 text-link gọn trên một đường cơ sở): `Trang chủ` · `Thực đơn tuần` (`/menus`) · `Hỏi đáp` (`/faq`) · `Tài khoản` (`/account`).
  - Phải: 1 nút gọn `Thiết kế thực đơn` (`/plans`) hoặc text-link `Đăng nhập` nếu chưa đăng nhập (giữ chạm `>= 44px`).
- **Mobile Web (`375px`):** Logo trái + 1 nút CTA gọn phải + menu drawer tối giản (giữ đúng chiều cao ~`60px`).
- **Zalo Mini App (`isZaloMiniApp === true`):** Giữ padding top an toàn dưới thanh capsule Zalo (`.zmp-hdr`), ẩn link điều hướng thừa vì đã có [`ZmpBottomNav.vue`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/src/components/common/ZmpBottomNav.vue) cố định ở đáy (luôn chừa `padding-bottom` cho trang `/` không bị `ZmpBottomNav` che footer).

---

### Chương 1: Editorial Hero — *"Hồn mâm cơm Việt, giữ nguyên vị đất trời"*

**Mục tiêu cảm xúc:** Người dùng mở `/` (cả Desktop `1440×900` lẫn Mobile `375×812`) đều phải **nhìn thấy ngay bức ảnh mâm cơm 5 món thật sáng sủa, ngon mắt và không một sticker nào che lấp đồ ăn**, kèm câu chuyện nguồn gốc giản dị.

**Wireframe Desktop (`5 : 7` trên khung `1200px`):**
```
┌────────────────────────────────────────────────────────────────────────────┐
│  01 · TỪ CAO NGUYÊN ĐẮK LẮK ĐẾN GIAN BẾP SÀI GÒN                           │
│                                                                            │
│  [Cột Trái — 5 cột]                   [Cột Phải — 7 cột]                   │
│  H1 (Fraunces 600, 56px):             ┌──────────────────────────────────┐ │
│  Mâm cơm 5 món Việt,                  │                                  │ │
│  đậm vị đất đỏ Đắk Lắk —              │   [meal-mam-com-viet.webp]       │ │
│  *nấu xong trong 15 phút.*            │   Tỷ lệ 4:3 (960×720)            │ │
│                                       │   0 STICKER · 0 BADGE · 0 SCRIM  │ │
│  Lead (18px, 56ch):                   │                                  │ │
│  "Rau củ hái sớm trên rẫy Cư M'gar,   └──────────────────────────────────┘ │
│  cắt khúc vừa ăn, ủ cùng gói xốt riêng —  Thịt kho trứng, canh rau củ, rau │
│  để chiều về nhà, chỉ 1 chiếc chảo là đủ   luộc và chén mắm ớt — gọn gàng  │
│  lên mâm cơm nóng cho cả gia đình."        trên bàn ăn sau 15 phút đứng bếp.│
│                                                                            │
│  [ CTA Chính: Khám phá thực đơn tuần → ]  (Hoặc thiết kế riêng cho nhà bạn)│
├────────────────────────────────────────────────────────────────────────────┤
│  16 giờ xe lạnh 0–4°C từ Đắk Lắk  ·  Sơ chế sạch 100%  ·  Chỉ 1 chảo 15'   │
└────────────────────────────────────────────────────────────────────────────┘
```

**Wireframe Mobile (`375×812` — Ảnh xuất hiện NGAY trong màn hình đầu):**
```
┌──────────────────────────────┐
│ [Header: MOVA FRESH | Bắt đầu]│ (~60px)
├──────────────────────────────┤
│ 01 · TỪ ĐẮK LẮK ĐẾN BẾP NHÀ  │
│ ┌──────────────────────────┐ │
│ │ [meal-mam-com-viet.webp] │ │ (~235px, lộ trọn mâm cơm!)
│ │ 4:3 sạch không sticker   │ │
│ └──────────────────────────┘ │
│ Mâm cơm 5 món Việt,          │ (H1 36px)
│ *nấu xong trong 15 phút.*    │
│ Rau thịt hái sớm, sơ chế sẵn │ (Lead 16px, gọn 2 dòng)
│ với gói xốt đầu bếp riêng.   │
│ [  Khám phá thực đơn tuần → ]│ (1 nút rõ 48px)
└──────────────────────────────┘
```
*(Chú ý: Toàn bộ ảnh + Headline + Lead + CTA nằm vừa vặn trong `~720px` đầu tiên trên iPhone `375×812`!)*

**Copywriting mẫu Chương 1:**
- **Chỉ mục:** `01 · TỪ CAO NGUYÊN ĐẮK LẮK ĐẾN GIAN BẾP SÀI GÒN`
- **H1 (`<h1>`):** `Mâm cơm 5 món Việt,` *(xuống dòng nhẹ)* *`nấu xong trong 15 phút.`*
- **Lead:** `Từ thịt heo thảo mộc Cư M'gar, gà đồi Buôn Đôn đến rau cải xanh mơn mởn Đà Lạt — Đầu bếp MOVA tuyển chọn nguyên liệu bản địa, sơ chế sạch sẽ và cân sẵn gói xốt đặc trưng. Chiều đi làm về, bạn chỉ mất đúng 15 phút với một chiếc chảo để dọn trọn mâm cơm nóng.`
- **CTA chính (`/menus`):** `Khám phá thực đơn tuần` | **Link phụ (`/plans`):** `Thiết kế khẩu phần cho nhà bạn →`
- **Chú thích ảnh (`<figcaption>` nằm ngoài ảnh):** `Mâm cơm mẫu: Thịt ba rọi kho củ sen, canh rau củ, rau cải xanh xào tỏi và trái cây tráng miệng.`
- **Thanh chỉ số tối giản ở chân Hero (chia 3 cột hairline, không box trắng):** `16 giờ chuỗi lạnh Đắk Lắk – TP.HCM` | `100% sơ chế sạch, không cần đi chợ` | `Đủ 5 phần: Đạm · Rau · Canh · Tinh bột · Trái cây`

---

### Chương 2: Triết lý Mâm cơm Việt 5 phần & Nghệ thuật Phối món *(Trọng tâm Storytelling mới)*

**Ý tưởng cốt lõi (theo yêu cầu của Anh Trung):** Giải thích *vì sao* một mâm cơm gia đình chuẩn mực của người Việt không phải là món ăn rời rạc, mà có triết lý phối vị hài hòa giống như **mâm ngũ quả** — nơi vị mặn béo của món kho được cân bằng bởi rau xanh giòn thanh, bát canh dịu nhẹ giúp dễ nuốt, hạt cơm dẻo thơm giữ ấm bụng và trái cây mát lành khép bữa.

**Bố cục Editorial 3 cột kiểu *Anècdota* + Tablist Tương tác chuẩn ARIA (`tabs` pattern):**
- **Phần dẫn chương:**
  - Chỉ mục: `02 · TRIẾT LÝ PHỐI MÓN TRÊN MÂM CƠM VIỆT`
  - `<h2>`: `Năm sắc, năm vị — như một mâm ngũ quả trên bàn ăn tối`
  - Lead (`58ch`): `Người Việt không ăn từng món đơn lẻ. Vị đậm đà của niêu thịt kho cần đĩa rau xanh dịu lại; bát canh thanh giải nhiệt mở đường cho hạt cơm dẻo; và chút ngọt tự nhiên cuối bữa giúp vị giác nhẹ nhõm. Đầu bếp MOVA sắp xếp sẵn sự ăn ý ấy trong từng bữa cơm.`
- **Thanh chọn 5 vai trò trên mâm cơm (`role="tablist"`, 1 hàng ngang `overflow-x: auto` trên Mobile, chỉ báo bằng đường gạch dưới `3px solid var(--red-orange-d)` theo `aria-selected="true"` — `0` layout shift):**
  `01 · Đậm đà (Đạm)` | `02 · Thanh mát (Rau)` | `03 · Dịu ấm (Canh)` | `04 · Chắc dạ (Tinh bột)` | `05 · Ngọt hậu (Tráng miệng)`
- **Khung Panel 3 cột (chia bằng hairline dọc `1px solid var(--line)`, dữ liệu 100% từ `catalog.js`):**

| Tab đang chọn | Cột Trái: Triết lý & Vị giác | Cột Giữa: Món thật & Sự kết hợp ăn ý (`catalog.js`) | Cột Phải: Ghi chú Đầu bếp & Gói xốt MOVA |
|---|---|---|---|
| **01 · Đậm đà (Đạm)** *(Mặc định)* | **Điểm neo vị giác (Umami):** Là tâm điểm giữ mùi thơm và cung cấp `26g–34g` đạm cho bữa tối, luôn đi cùng gia vị ấm của Tây Nguyên như tiêu đen, sả, mật ong rừng. | • **`D-PRT-001` Ba rọi heo thảo mộc Đắk Lắk kho củ sen** *(Cư M'gar · 460 kcal)* — thịt ba chỉ ngọt giòn sần sật củ sen, ăn cực bắt khi ghép cùng **`D-VEG-002` Cải ngọt Đắk Lắk xào tỏi** để trung hòa độ béo.<br>• Hoặc **`D-PRT-002` Thăn bò ăn cỏ Tây Nguyên lúc lắc tiêu đen Chư Sê** *(420 kcal)* — thơm nồng tiêu sọ rang, ghép mượt với **`D-CRB-004` Baguette bơ tỏi**.<br>• Món biển giữ tươi từ kho lạnh TP.HCM: **`D-PRT-005` Cá bớp biển Vũng Tàu kho tộ** *(340 kcal)* đi cùng **`D-SUP-002` Canh chua cà chua Đà Lạt**. | **Bí quyết 1 chảo:** Nhà máy đã cắt thái vừa miếng, ướp sơ đúng độ và đóng riêng **`XOT-01` Xốt Kho Tàu Củ Sen (80g)** hoặc **`XOT-02` Xốt Tiêu Đen Tây Nguyên (60g)**. Bạn chỉ bật bếp đảo chín trong `12–15 phút`, không tốn thời gian nêm lại nước màu hay giã tiêu. |
| **02 · Thanh mát (Rau)** | **Nhịp thở cân bằng:** Cân lại độ đậm của món mặn bằng chất xơ giòn mát từ vùng khí hậu mát lành, giữ màu xanh tươi và vị ngọt nguyên thủy của lá củ. | • **`D-VEG-001` Bông cải xanh baby Đà Lạt xốt dầu hào nấm** *(Đà Lạt · Lâm Đồng, 90 kcal, 7 phút)* — búp cải non ngọt thân, không xơ cứng.<br>• **`D-VEG-002` Cải ngọt hữu cơ Đắk Lắk xào tỏi** *(70 kcal, 5 phút)* — rau vườn sạch đất đỏ, giữ trọn độ giòn khi đảo lửa lớn cuối cùng trong đúng chiếc chảo vừa kho/áp chảo. | **Sơ chế tận cuống:** Mọi cuống già, lá úa và bùn đất đã được nhặt rửa qua hệ thống nước sạch tại nhà máy Đắk Lắk. Đầu bếp đính kèm **`XOT-04` Xốt Xào Tỏi Gừng (50g)** để món xào dậy mùi chỉ sau `5–7 phút`. |
| **03 · Dịu ấm (Canh)** | **Cầu nối hài hòa:** Chén canh nóng làm mềm miếng cơm, dịu cổ họng sau món mặn đậm, đặc biệt quan trọng trong bữa cơm có trẻ nhỏ và người lớn tuổi. | • **`D-SUP-001` Canh sườn non Đắk Lắk hầm bí đỏ (150 kcal, 15 phút)** — ngọt thanh xương sườn ninh sẵn cốt nhẹ, béo bùi bí đỏ cao nguyên.<br>• **`D-SUP-002` Canh chua cà chua Đà Lạt nấu kiểu Nam Bộ (60 kcal, 10 phút)** — vị chua dịu của cà chua chín cây cân hoàn hảo cho mâm cá **`D-PRT-005` Cá bớp kho tộ**.<br>• **`D-SUP-003` Canh cải ngọt Đắk Lắk nấu thịt bằm (80 kcal, 10 phút)**. | **Không cần hầm 2 tiếng:** Nguyên liệu nấu canh được chần/sơ chế chuẩn định lượng; riêng canh chua đi kèm **`XOT-03` Xốt Canh Chua Nam Bộ (90g)** giúp nước dùng trong thanh mà không cần gói gia vị lẻ vụn. |
| **04 · Chắc dạ (Tinh bột)** | **Nền ấm no lâu:** Không cố định cứng nhắc chỉ một loại cơm trắng — tinh bột thay đổi linh hoạt theo đúng món mặn hôm đó giống văn hóa ẩm thực từng vùng. | • **`D-CRB-001` Gạo thơm dẻo ST25 hữu cơ Sóc Trăng** — hợp mọi món kho (`D-PRT-001`, `D-PRT-004`).<br>• **`D-CRB-002` Bún gạo khô truyền thống Tây Nguyên (Ea Kar · Đắk Lắk)** — sinh ra để kết hợp cùng **`D-PRT-005` Cá bớp kho tộ** & **`D-SUP-002` Canh chua**.<br>• **`D-CRB-003` Khoai lang mật nướng đất đỏ Đắk Lắk (Krông Búk)** — ăn cùng **`D-PRT-003` Gà đồi nướng sả mật ong**.<br>• **`D-CRB-004` Baguette mini** / **`D-CRB-005` Mì Ý xốt cà chua Đà Lạt** — khi nhà đổi vị món bò/gà áp chảo kiểu Âu. | **Phối hợp thông minh:** Mỗi món đạm đều có gợi ý tinh bột ăn ý nhất; ví dụ người ăn ít cơm vẫn có thể đổi sang **Khoai lang mật Krông Búk** giàu chất xơ ngọt tự nhiên. |
| **05 · Ngọt hậu (Tráng miệng)** | **Dư vị khép bữa:** Một chút trái cây chín cây tự nhiên rửa trôi dầu mỡ còn vương lại trên vòm miệng, thay thế hoàn toàn đồ ngọt công nghiệp. | • **`D-DST-002` Chuối tiêu chín cây vườn Đắk Lắk (Cư M'gar)** — chín tự nhiên trên cây, thơm dẻo dịu.<br>• **`D-DST-003` Vải thiều cấp đông nhanh IQF (Tây Nguyên)** — công nghệ cấp đông sâu `-40°C` giữ nguyên cấu trúc tế bào quả; **chỉ cần quay lò vi sóng 1 phút là tươi ngọt ~90%** như vừa bóc tại vườn, không phải gọt vỏ lích kích. | **Chọn lọc có chủ đích:** Đầu bếp cố ý **loại bỏ những loại trái cây sơ chế phức tạp dễ thâm hỏng** như bơ sáp gọt tay, giữ lại trái cây ăn gọn sạch để bữa cơm kết thúc nhẹ nhàng trong 1 phút. |

---

### Chương 3: Từ cao nguyên Đắk Lắk đến gian bếp — Hành trình 16 giờ từ vườn đến chảo

**Mục tiêu:** Thay thế toàn bộ 3 khối hành trình trùng lặp (`<ol>` ở Hero + `JourneySection` + `HowItWorks`) bằng **1 Chương kể chuyện nguồn gốc & kỹ nghệ bếp duy nhất** (không dùng từ học thuật *"Thổ nhưỡng"* hay *"Terroir"*), đồng thời đưa bức ảnh **`brand-farm-harvest.webp`** (đôi tay người nông dân ngoài đồng — *đẹp nhất nhưng bị bỏ quên*) và **`meal-ga-nuong-mat-ong.webp`** ra tỏa sáng.

**Wireframe Desktop (2 tầng đan xen bất đối xứng, không thẻ lặp):**
- **Tầng trên (`4 : 8`):**
  - Cột trái: Ảnh chân dung dọc **`brand-farm-harvest.webp`** (`800×1200`, bo góc `12px`, `object-fit: cover` sạch sẽ `0` badge) + `<figcaption>`: *Thu hoạch buổi sớm trên rẫy Cư M'gar — nông sản đi thẳng vào dây chuyền làm sạch trong ngày.*
  - Cột phải:
    - Chỉ mục `03 · HÀNH TRÌNH 16 GIỜ TỪ VƯỜN ĐẾN CHẢO` & `<h2>`: *Không qua chợ đầu mối. Rau thịt giữ trọn sương sáng cao nguyên về đến Sài Gòn.*
    - 3 dòng thời gian ngăn cách bằng hairline `1px solid var(--line)` (tuyệt đối KHÔNG nhắc "đơn đã trả tiền" hay "giờ chốt sổ"):
      1. **05:00 · Sáng trên rẫy Đắk Lắk & Vùng trồng liên kết:** Thu hoạch gà đồi thả vườn **Buôn Đôn**, thịt heo thảo mộc **Cư M'gar**, tiêu đen **Chư Sê**, rau búp **Đà Lạt**, kết hợp hải sản tươi **Biển Vũng Tàu** và gạo ST25 **Sóc Trăng** tại trạm trung chuyển TP.HCM.
      2. **Trong ngày · Sơ chế sạch 100% & Pha Gói xốt MOVA riêng:** Rửa sạch 3 nước, cắt thái chuẩn kích thước chín đồng thời. **Không bỏ kèm gia vị bếp cơ bản** (nước mắm, muối, tiêu, dầu ăn vốn có sẵn trong mọi gian bếp Việt để tránh rác thải và rách vỡ) — chỉ chắt lọc phần **Gói xốt MOVA đặc biệt** cô sẵn đủ 1 bữa (`Xốt Kho Tàu Củ Sen`, `Xốt Tiêu Đen`, `Xốt Kem Nấm`...).
      3. **Xuyên đêm 0–4°C · Lên mâm trong 15 phút – 1 chảo:** Xe lạnh giữ ổn định suốt `16 giờ` đến tận cửa bếp buổi sáng TP.HCM. Chiều về bạn chỉ mở hộp, không nhặt cuống rau, không thừa đồ tồn tủ lạnh.
- **Tầng dưới (Đối xứng ngược `7 : 5` trên cùng dải nền kem):**
  - Cột trái: Đoạn trích dẫn Đầu bếp MOVA kể về món **`D-PRT-003` Gà đồi thả vườn Đắk Lắk nướng sả mật ong rừng** — vì sao gà thả đồi vận động nhiều thịt chắc nhưng nếu tẩm ướp vội rất dễ khô, nên đầu bếp khóa ẩm sẵn cùng mật ong rừng và gừng tươi.
  - Cột phải: Ảnh **`meal-ga-nuong-mat-ong.webp`** (`880×660`, sạch 0 sticker) + `figcaption` ngắn: *Gà đồi Buôn Đôn da vàng ươm mật ong rừng, ăn cùng cải chip nướng và gừng lát.*

---

### Chương 4: Bên trong Hộp MOVA (`MovaBox3D`) & Thực đơn Tuần này

Chia làm **2 phần nối tiếp có chủ đích tương phản**:

- **4A. Băng nền Tương phản Sâu DUY NHẤT trên trang (`--ink-forest` `#18201B`, chữ `#F6F1E7`):**
  - Chỉ mục: `04 · MỞ HỘP GIAO BUỔI SÁNG` | `<h2>`: *Mọi thứ được xếp lớp gọn gàng để bạn chỉ mất 30 giây cất vào tủ lạnh.*
  - **Trái/Giữa:** Giữ nguyên component tương tác **`MovaBox3D.vue`** (hộp bảo ôn 3 lớp tương tác bấm mở nắp / chọn lớp Đạm – Rau củ – Gói xốt – Hộp lạnh; giữ cơ chế `isZaloMiniApp` Lite GPU và `prefers-reduced-motion`, đồng thời fix SVG text font trong `box-coldbox-insulated.svg` bằng `--font`).
  - **Phải:** Lời giải thích thực tế tại xưởng: *Thùng bảo ôn 3 lớp giữ lạnh nhiều giờ kể cả khi nhận hàng buổi sáng trước giờ đi làm. Trên mỗi khay nguyên liệu thực tế tại nhà máy đã dán sẵn **tem màu phân loại** (để cất ngay ngăn mát hay ngăn đông trong 30 giây mà không cần đọc hướng dẫn dài dòng trên màn hình).* -> **Hoàn toàn tuân thủ Anti-pattern #6 trong `AGENTS.md`**!

- **4B. Trích đoạn Thực đơn Tuần này (trên dải nền `--sand` `#EFE8DC` ấm nhẹ):**
  - Chỉ mục: `05 · MỘT VÀI MÂM CƠM TUẦN NÀY` | `<h2>`: *Từ bữa cơm quê đến cuối tuần đổi vị cùng cả nhà.*
  - Hiển thị **3 ô biên tập ảnh lớn** (không lặp card badge `Cho 1 người` / `Suất ăn nấu 1 chảo` đè lên mặt ảnh như `SampleMeals` cũ; **chạm trực tiếp vào toàn bộ khung ảnh/ô món** để mở `DishDetailModal.vue`, **không** thêm nút `"Chi tiết"` rời gây rối trên Mobile), dùng **đúng 3 ảnh thật đạt chuẩn khớp nội dung món**:
    1. **`meal-mam-com-viet.webp`** → **`D-PRT-001` Ba rọi heo thảo mộc Đắk Lắk kho củ sen** *(Cư M'gar · 15 phút · Xốt Kho Tàu Củ Sen)*
    2. **`meal-ga-nuong-mat-ong.webp`** → **`D-PRT-003` Gà đồi thả vườn Đắk Lắk nướng sả mật ong rừng** *(Buôn Đôn · 15 phút · Gạo ST25 / Khoai lang mật Krông Búk)*
    3. **`meal-salad-vuon-xanh.webp`** → **`D-VEG-001` Bông cải xanh baby Đà Lạt xốt dầu hào nấm** *(Đà Lạt · 7 phút · Thường ghép cùng `D-PRT-002` Thăn bò ăn cỏ lúc lắc tiêu đen Chư Sê)*
  - Click vào từng món mở **`DishDetailModal.vue`** xem đủ thành phần 5 món trên mâm và quy trình nấu 15 phút – 1 chảo.
  - Phía dưới có link chữ thanh thoát dẫn sang `/menus`: `Xem đủ tất cả món Việt & món Âu tuần này →`.
  - **Lưu ý kho ảnh cần bổ sung trước Launch T12/2026:** Hiện tại thiếu ảnh chụp riêng cho `D-PRT-005` Cá bớp biển Vũng Tàu kho tộ, `D-PRT-004` Sườn non rim mắm tỏi, `D-SUP-002` Canh chua cà chua Đà Lạt và `D-DST-003` Vải thiều IQF (xem kế hoạch studio photography ở Mục 4.1, Bước 5).

---

### Chương 5: Lời mời nhẹ nhàng sang `/plans`, FAQ Ẩm thực & Footer tinh gọn

- **5A. Lời mời trải nghiệm (`/plans`) — Khối kết biên tập tĩnh tại (`#F6F1E7`, `max-width: 760px` căn giữa/trái có đường hairline):**
  - Chỉ mục: `06 · BẮT ĐẦU TỪ BỮA CƠM NHÀ BẠN`
  - `<h2>`: `Để Đầu bếp MOVA thử lên một thực đơn dành riêng cho khẩu vị gia đình bạn.`
  - Đoạn ngắn (`56ch`): `Hãy chọn số người ăn, khẩu vị ưu tiên và món cả nhà thích — bạn có thể xem trọn lịch trình từng bữa ăn trước khi quyết định bất kỳ điều gì.` (Không chữ "trả trước", không thẻ ngân hàng, không mức giá giảm 900k).
  - CTA chính (`--red-orange-d`): `Thiết kế thực đơn cho nhà bạn` (`/plans`) + link phụ `Hoặc xem trước thực đơn mẫu` (`/menus`).

- **5B. Hỏi đáp Ẩm thực & Cách nấu (4 câu `<details>` accordion đường chỉ mảnh, 0 KB JS ngoài):**
  Giữ nguyên thiết kế `<details>` native sạch sẽ, nhưng **lọc bỏ hoàn toàn 2 câu Fintech** ("trả trước 4 tuần", "Fresh Credit" — vẫn giữ ở `/faq` và `/plans`) và chỉ giữ 4 câu gắn liền câu chuyện nấu ăn trên `/`:
  1. **Rau thịt sơ chế từ Đắk Lắk chở xuống Sài Gòn liệu có còn tươi giòn không?** *(Giải thích thu hoạch sáng sớm, sơ chế đóng kín và xe lạnh 0–4°C chạy 16 giờ xuyên đêm, còn thủy hải sản biển Vũng Tàu xử lý trực tiếp tại kho lạnh TP.HCM).*
  2. **Làm sao nấu xong cả mâm cơm 5 món chỉ trong 15 phút bằng 1 chiếc chảo?** *(Giải thích đã làm sạch/cắt khúc chín đồng bộ, kèm Gói xốt MOVA cô đặc sẵn đúng gram; trình tự bật chảo nấu tinh gọn).*
  3. **Bên trong gói có nước mắm, muối, đường, dầu ăn không?** *(Giải thích quy chuẩn không đóng gia vị bếp cơ bản để tránh rách vỡ và lãng phí bao bì; chỉ cung cấp nguyên liệu chính + Gói xốt MOVA đặc biệt).*
  4. **Nhà có người ăn ít tinh bột, thích món Âu cuối tuần hoặc kiêng một vài nguyên liệu thì sao?** *(Giải thích khả năng đổi cơm trắng ST25 sang bún gạo Ea Kar / khoai lang mật Krông Búk / baguette, hoặc xen kẽ thăn bò xốt rượu vang `D-WST-001` / ức gà kem nấm `D-WST-002` trên trang chọn thực đơn).*

- **5C. Footer tinh gọn (nền `--footer-bg` `#F1EADF`, 1 đường hairline trên cùng):**
  - **Loại bỏ khỏi footer `/`:** Banner đỏ chói quảng cáo `+15.000đ điểm bữa ăn Fresh Credit`, đoạn text `"Thanh toán trả trước 100% không dùng tiền mặt (Zero COD), đảm bảo dòng tiền lành mạnh theo NĐ 52/2024/NĐ-CP"` và dải 6 logo thẻ thanh toán (`Fresh Credit`, `VietQR`, `VISA`, `MasterCard`, `MoMo`, `ZaloPay`). *(Các thông tin thanh toán vẫn hiển thị rõ ràng, minh bạch khi khách thực sự bước vào bước chọn gói/thanh toán tại `/plans` & `/account` theo đúng NĐ 52/2024 & Luật BVQLNTD 19/2023).*
  - **Cấu trúc 3 cột gọn nhẹ trên `/`:**
    - Cột 1 (`MOVA FRESH`): Logo + khẩu hiệu ẩm thực (*"Nông sản cao nguyên & mâm cơm gia đình 15 phút"*) + form nhận **"Sổ tay công thức tuần từ Đầu bếp MOVA"** (không hứa tặng điểm tín dụng).
    - Cột 2 (`Khám phá`): Trang chủ (`/`), Thực đơn tuần (`/menus`), Thiết kế khẩu phần (`/plans`), Tài khoản (`/account`).
    - Cột 3 (`Pháp lý & Hỗ trợ`): Điều khoản dịch vụ (`/terms`), Chính sách hoàn & dừng gói minh bạch (`/refund-policy`), Bảo mật thông tin (`/privacy`), Trung tâm Hỏi đáp (`/faq`), Khu vực phục vụ TP.HCM & Zalo CSKH.

---

## 4. KẾ HOẠCH TRIỂN KHAI GIAI ĐOẠN 2 & MA TRẬN KIỂM SOÁT RỦI RO (CHỈ CHẠY SAU KHI DUYỆT SPEC)

### 4.1. Lộ trình kỹ thuật từng bước

1. **Bước 1 — Tạo nhánh làm việc mới** từ nhánh hiện tại trước khi sửa code (ví dụ `feat/home-storytelling-redesign`).
2. **Bước 2 — Cập nhật Hệ thống Typography & Tokens (bảo toàn 100% `/plans`, `/account`, `/ops.html`):**
   - Cập nhật `index.html`, `ops.html`, `scripts/zmp-build.mjs`: đồng bộ Google Fonts **`Fraunces`** (`ital,opsz,wght@0,9..144,400..700;1,9..144,400..700`) + **`Be Vietnam Pro`** (`ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500;1,600;1,700;1,800`).
   - Cập nhật `src/assets/styles/tokens.css`: gán `--font` và `--font-display`, bổ sung 7 token `--text-hero`..`--text-micro`, giữ nguyên toàn bộ biến `--green-d`, `--forest`, `--harvest-gold`, `--red-orange-d`, `--cream`, `--cream-warm`, `--sand`, `--text-on-*`, `--shadow-*` hiện có (bảo đảm không có biến tự tham chiếu cho `cyclicVars === 0`).
   - Sửa `font-family="'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif"` trong `public/images/figma/box-coldbox-insulated.svg` (bỏ hardcode `"sans-serif"`).
3. **Bước 3 — Tái cấu trúc `HomeView.vue` & các component Trang chủ:**
   - Ẩn `PromoBar` trên route `/` (giữ nguyên khi vào `/plans` và luôn ẩn trong ZMP).
   - Tối giản `AppHeader.vue` (phiên bản editorial sạch, giữ nguyên `zmp-hdr` padding `padding-right: 112px` cho Mini App) và `AppFooter.vue` (trên `/` gỡ ô `+15.000đ Fresh Credit`, dải 6 thẻ ngân hàng & `"dòng tiền lành mạnh theo NĐ 52/2024"`, vẫn giữ đủ `/terms`, `/refund-policy`, `/privacy`, `/faq`; chỉ hiển thị dải thanh toán khi ở route đặt gói/tài khoản nếu cần).
   - Xây dựng 5 Chương trang chủ:
     - `HeroSection.vue`: Editorial 2 cột sạch (`meal-mam-com-viet.webp` 0 sticker), hiện ảnh ngay trong fold Mobile `375px`.
     - `MealPhilosophySection.vue` *(mới)*: Chương 2 tương tác Triết lý Mâm cơm Việt 5 phần (`role="tablist"` chuẩn ARIA + dữ liệu trực tiếp từ `catalog.js`).
     - `TerroirStorySection.vue` *(hợp nhất `JourneySection` + `HowItWorks` + `MealKitVideoHook`)*: Chương 3 dùng `brand-farm-harvest.webp` + `meal-ga-nuong-mat-ong.webp`.
     - `BoxInsideSection.vue` + `MovaBox3D.vue`: Chương 4A trên nền `--ink-forest` `#18201B` + giữ `isZaloMiniApp` Lite GPU.
     - `WeeklyShowcaseSection.vue` *(thay `SampleMeals` dạng lưới thẻ lặp trên `/`, vẫn dùng `DishDetailModal.vue`)* + `ClosingInviteSection.vue` + `FaqSection.vue` (4 câu ẩm thực).
   - **Không đụng** bất kỳ logic kinh doanh, API, store hay UI nào của `/plans`, `/account`, `/menus`, `/ops.html`.
4. **Bước 4 — Rà soát & Cập nhật đồng bộ các Unit Test kiểm tra cấu trúc tĩnh của `/`:**
   Kiểm toán mã nguồn hiện tại phát hiện 2 file test đang assert chặt cấu trúc HTML/CSS cũ của trang chủ — Giai đoạn 2 phải cập nhật khớp có chủ đích:
   - `src/shared/__tests__/figmaDesign3d.test.js` (dòng 45–77): hiện đang assert `HeroSection.vue` chứa chuỗi `use3dTilt`, `SampleMeals.vue` / `MealKitVideoHook.vue` / `BoxInsideSection.vue` / `StepAbout.vue` chứa `figmaImg('...')`, và `MovaBox3D.vue` chứa `isZaloMiniApp`, `prefers-reduced-motion`, `(animation-timeline: view()) and (animation-range: entry)`. → Bảo toàn các assertion của `MovaBox3D.vue` & `StepAbout.vue`, cập nhật danh sách component kiểm ảnh theo kiến trúc mới (`HeroSection`, `TerroirStorySection`, `WeeklyShowcaseSection`, `BoxInsideSection`) và bỏ yêu cầu ép `use3dTilt` trên Hero.
   - `src/shared/__tests__/w2DeliveryDates.test.js` (dòng 191–192, 267–276, 335–343): hiện đang check chuỗi cụ thể trong `PromoBar.vue` (`promo-close`, `mova_promo_dismissed`, `!inMiniApp`, `max-height: 40px`), `JourneySection.vue` (không có `.steps::before`), `SampleMeals.vue` (`:show-detail="false"`, `:show-theme-pill="false"`, `audience-badge`), `App.vue` (không chứa `route.path === '/' && inMiniApp`), `MovaBox3D.vue` (không có `box3d-legend`, `lite-box`). → Nếu giữ `PromoBar.vue` chỉ mount ngoài `/` (ví dụ ở `/plans`) và refactor `JourneySection`/`SampleMeals`, cần rà lại test để vừa bảo vệ hành vi ZMP (`App.vue`, `MovaBox3D.vue`) vừa không giữ ràng buộc lỗi thời của giao diện cũ.
5. **Bước 5 — Kế hoạch Studio Photography bổ sung (trước Launch T12/2026):**
   Chụp bổ sung ảnh thật đồng bộ ánh sáng travertine / gỗ ấm cho: `D-PRT-005` Cá bớp biển Vũng Tàu kho tộ, `D-PRT-004` Sườn non rim mắm tỏi, `D-SUP-002` Canh chua cà chua Đà Lạt, `D-DST-003` Vải thiều IQF và ảnh thật Hộp MOVA mở nắp đặt cạnh khay nguyên liệu sơ chế có dán sticker màu.

### 4.2. Tiêu chí Nghiệm thu Bắt buộc cho Giai đoạn 2

1. Toàn bộ bộ test Vitest (**hiện tại `57` files / `389` tests**) chạy **pass 100%** sau lần chỉnh sửa cuối cùng.
2. `npm run build` sạch sẽ (Desktop + Ops MPA).
3. `npm run zmp:build` pass 100% và đạt **`cyclicVars: 0`**, không tràn khung dưới `ZmpBottomNav`, không đụng capsule Zalo.
4. Kiểm toán thực tế bằng Chromium trên build local (`1440×900` & `375×812`) theo đúng [`movafresh-ui-audit/SKILL.md`](file:///home/kael/code/projects/movafresh-vn/movafresh-web/.agent/skills/movafresh-ui-audit/SKILL.md):
   - `document.fonts` đạt `status === 'loaded'`, `0` faux-italic, số cỡ chữ trên `/` quy về `<= 7` bậc scale chuẩn (`>= 12px`).
   - Ảnh Hero `meal-mam-com-viet.webp` hiển thị nguyên vẹn trên màn hình đầu Mobile (`375×812`) lẫn Desktop (`1440×900`), `0` sticker che ảnh.
   - `0` từ khóa fintech/tiền nong (`trả trước`, `4 tuần`, `Fresh Credit`, `72h`, `900.000đ`, `chốt sổ`, `NĐ 52/2024` bán gói) xuất hiện trên `/`.
   - `0` từ khóa `"AI"` hoặc `"HelloFresh"`.
   - Hiệu năng scroll 60fps (`transform`/`opacity`), hỗ trợ đầy đủ `prefers-reduced-motion: reduce`.

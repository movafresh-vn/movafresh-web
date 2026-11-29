# BÁO CÁO NGHIÊN CỨU THỰC CHỨNG & KIỂM TOÁN HIỆN TRẠNG (`movafresh-web`)

> **Giai đoạn 1 — Design Research & Audit (Chỉ nghiên cứu & thiết kế, chưa chỉnh sửa code ứng dụng)**
> **Ngày thực hiện:** 29/11/2026 | **Đối tượng kiểm toán:** `https://movafresh-web.netlify.app/` & repo `movafresh-web`

---

## TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

Sau khi kiểm toán trực tiếp trang live `https://movafresh-web.netlify.app/` bằng Chromium ở cả 2 kích thước (`1440×900` và `375×812`), kiểm tra toàn bộ mã nguồn trang chủ, phân tích 8 repo/design skill mã nguồn mở và đo đạc thực tế 7 danh mục + 6 website ẩm thực/editorial do con người thiết kế, toàn bộ nhận xét của Product Lead (Anh Trung) đều có **bằng chứng thực chứng rõ ràng**:

1. **Nguyên nhân "Font chữ chưa đồng nhất":** Khảo sát `document.fonts`, `getComputedStyle` và render đối chiếu tiếng Việt cho thấy **4 nguyên nhân phối hợp**:
   - **Xung đột cấu trúc giữa `Playfair Display` và `Epilogue`:** `Playfair Display` (Didone serif độ tương phản nét cực cao, **dùng số treo oldstyle numerals** khiến chữ số `5` trong `"15 phút"` tụt xuống dưới baseline) va đập thị giác trực tiếp với `Epilogue` (geometric sans thân rộng, nét đều). Tracking âm `-0.02em` (`-1.04px` ở H1 `52px`) còn ép chật các dấu mũ ghép tiếng Việt (`nấu`, `Đắk Lắk`).
   - **Bùng nổ kích thước rời rạc:** Trang chủ live đang dùng tới **25 giá trị `font-size` khác nhau trên Desktop** (`9px`–`120px`, gồm nhiều cỡ lẻ `.5px` như `9.5, 10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5px`) và **22 cỡ trên Mobile** (`8.5px`–`64px`).
   - **Biến thể font thiếu & tổng hợp nghiêng giả (faux-oblique):** `index.html` chỉ tải `Epilogue` italic `400, 600` (không tải `500, 700, 800` italic -> badge `VISA` nặng `800 italic` phải dùng nét nghiêng giả do trình duyệt bẻ), `Playfair Display` thiếu trọng số `400, 500`, và nhiều face tiếng Việt ở trạng thái `unloaded` khi vừa tải trang (`Epilogue|400|italic`, `Epilogue|600|italic`, `Playfair Display|600|normal/italic`, `Playfair Display|800|normal`).
   - **Đứt gãy hệ phân cấp giữa các block:** Section `h2` dùng `Playfair Display 34px`, nhưng `SampleMeals` `.v-title` (`24px`), `AppFooter` `.nl-title` (`17px`) và `.modal h1/h2` quay lại `Epilogue 800/700`, còn `box-coldbox-insulated.svg` hardcode `font-family="sans-serif"`. Ngoài ra, `.agent/04_TECH_ARCHITECTURE_AND_CONVENTIONS.md` (dòng 61) ghi chuẩn là `Be Vietnam Pro`, nhưng code thực tế lại đổi sang `Epilogue + Playfair Display`.
2. **Nguyên nhân "Cảm giác AI ráp từ các component có sẵn":** Khớp gần như nguyên văn danh sách anti-patterns trong Anthropic `frontend-design` skill: ảnh Hero bị 7 lớp sticker/scrim/cutout đè kín; eyebrow pill ALL-CAPS tracked lặp lại trên mọi tiêu đề; 8 section đổi nhiều màu nền xen kẽ liên tiếp; card bo `22px` + viền + hiệu ứng nghiêng 3D lặp lại; trùng lặp 3 lần cùng một nội dung hành trình giao hàng; và trang Mobile dài tới **`10,981px`** đẩy hoàn toàn ảnh đồ ăn ra khỏi màn hình đầu tiên (`Hero` riêng mobile cao `1,715px`).
3. **Điểm "Lộ chất Fintech / Bán gói trả trước" ngay mặt tiền `/`:** Hiện diện từ `PromoBar` trên cùng (`900.000đ`), dòng chú thích dưới CTA Hero (`"hài lòng rồi mới trả tiền"`), khối `JourneySection` (`"theo đơn đã trả tiền"`, `"giờ chốt sổ"`), `HowItWorks` Card 3 (`"Ổn định 4 tuần — Trả trước..."`), `FaqSection` (Q2, Q3 về gói 4 tuần và `Fresh Credit`) đến `AppFooter` (`+15.000đ` điểm bữa ăn và bảng 6 phương thức thanh toán kèm dòng `"dòng tiền lành mạnh theo NĐ 52/2024"`).

---

## 1. KIỂM TOÁN THỰC TẾ BẢN LIVE & MÃ NGUỒN `movafresh-web`

### 1.1. Thông số đo tổng thể bản Live (`https://movafresh-web.netlify.app/`)

Đo bằng Chromium (`158.0.8127.88`) qua Playwright vào 29/11/2026 (`consoleErrors: []`, `pageErrors: []`, `failedRequests: []`):

| Hạng mục đo | Desktop (`1440×900`) | Mobile (`375×812`) | Ghi chú |
|---|---:|---:|---|
| Kích thước tài liệu (`scrollWidth × scrollHeight`) | `1440 × 5159 px` | `375 × 10981 px` | Không tràn ngang (`0px` overflow), nhưng Mobile quá dài (`> 13.5` màn hình) |
| Số `@font-face` khai báo trong `document.fonts` | `41` faces | `41` faces | Từ `<link>` Google Fonts `Epilogue` + `Playfair Display` (`subset=vietnamese`) |
| Số `font-family` đang áp dụng | `2` (`Epilogue`, `Playfair Display`) | `2` (`Epilogue`, `Playfair Display`) | Chưa tính SVG `font-family="sans-serif"` bên trong `box-coldbox-insulated.svg` |
| Số cỡ chữ (`font-size`) khác nhau | **`25` cỡ** (`9px` → `120px`) | **`22` cỡ** (`8.5px` → `64px`) | Gồm các bước lẻ `.5px` (`8.5, 9.5, 10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5px`) |
| Chiều cao `section.hero` | `907 px` | **`1,715 px`** | Trên Mobile, toàn bộ ảnh mâm cơm bị đẩy ra khỏi fold đầu tiên |
| Tổng số section/footer block trên `/` | `10` block (8 màu nền xen kẽ) | `10` block | Các band đổi nền gắt liên tiếp (`#F6F1E7`, `#52652B`, `#EFE8DC`, `#D9AF08`, `#F1EADF`) |

### 1.2. Bằng chứng chi tiết lỗi Font chữ (`document.fonts` & đo thực nghiệm)

**Danh sách đầy đủ 25 `font-size` trên Desktop live:**
`9px`, `9.5px`, `10px`, `10.5px`, `11px`, `11.5px`, `12px`, `12.5px`, `13px`, `13.5px`, `14px`, `14.5px`, `15px`, `15.5px`, `16px`, `16.5px`, `17px`, `18px`, `19px`, `20px`, `23px`, `24px`, `34px`, `52px`, `120px`.

**Danh sách đầy đủ 22 `font-size` trên Mobile live:**
`8.5px`, `9px`, `10px`, `10.5px`, `11px`, `11.5px`, `12px`, `12.5px`, `13px`, `13.5px`, `14px`, `14.5px`, `15px`, `15.5px`, `16px`, `16.5px`, `17px`, `18px`, `19px`, `24px`, `30px`, `64px`.

**Bảng trạng thái tải các biến thể tiếng Việt (kiểm tra `unicode-range` chứa `0102`/`1EA0` trên live):**

| Font Family | Weight & Style | Trạng thái trên Live | Tác động thực tế quan sát được |
|---|---|---|---|
| `Epilogue` | `400, 500, 600, 700, 800` `normal` | `loaded` (đầy đủ 3/3 subset) | Nét rộng, đồng đều; khoảng trắng ngang hơi dẹt khi xếp gần serif nét mảnh |
| `Epilogue` | `400` `italic` | `unloaded` (face VN) | Không kích hoạt sẵn trên `/` lúc load; khi vẽ thử tiếng Việt đồng bộ trên `<canvas>` fallback sang font hệ thống (chênh `170.75px` giữa serif/mono) |
| `Epilogue` | `600` `italic` | `unloaded` (face VN) | Tương tự trên |
| `Epilogue` | `500, 700, 800` `italic` | **Không khai báo trong `<link>`** | Phần tử `.pay-txt.visa` (`Epilogue 800 italic 13px`) dùng **faux-italic tổng hợp** từ weight `800 normal` |
| `Playfair Display` | `700` `normal`, `700` `italic` | `loaded` (face VN) | Dùng cho Hero H1 (`52px`, `-1.04px` tracking) & `h2` (`34px`). Số `5` trong `"15 phút"` & `"5 món"` **tụt dưới baseline** (oldstyle figures), dấu mũ tiếng Việt (`ấ`, `ắ`, `ồ`) dính sát ở tracking `-0.02em` |
| `Playfair Display` | `600` `normal/italic`, `800` `normal` | `unloaded` | Đã khai báo trong URL nhưng không tham gia định hình văn bản chính |
| `Playfair Display` | `400, 500` `normal/italic` | **Không khai báo trong `<link>`** | Thiếu trọng số mảnh cho dẫn nhập (lead/pull-quote) hoặc tiêu đề tinh tế |

**Độ lệch áp dụng font trong mã nguồn:**
- `src/assets/styles/tokens.css`: `--font-display: 'Playfair Display', Georgia, serif;` và `--font: 'Epilogue', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;`.
- `src/assets/styles/main.css`: ép `.modal h1, .modal h2` quay lại `font-family: var(--font)`.
- `src/components/store/SampleMeals.vue`: `.v-title` (`24px`, `Epilogue 800`) nằm chung section với `h2` (`34px`, `Playfair Display 700`).
- `public/images/figma/box-coldbox-insulated.svg`: khai báo trực tiếp `font-family="sans-serif"` trên SVG text thay vì biến CSS của hệ thống.

### 1.3. Chỉ đích danh các điểm gây cảm giác "AI-generated" trên `/`

Quan sát trực tiếp ảnh chụp bản live (`/tmp/ui-research/screenshots/live-desktop-fold.png`, `live-mobile-fold.png`, `live-desktop-full.png`, `live-mobile-full.png`) và mã nguồn từng component:

| Component | Lỗi thiết kế đang mắc phải | Bằng chứng mã nguồn / Đo đạc |
|---|---|---|
| `HeroSection.vue` | **Ảnh món ăn bị 7 lớp phủ bủa vây** | Trên cùng 1 ảnh `meal-mam-com-viet.webp` chồng đồng thời: nút `Tạm dừng` (top-left), floating card `Chuẩn 15 phút – 1 chảo` (tràn mép trái ảnh), con dấu tròn vàng xoay `CHUẨN BẾP MOVA · 5 Món • 15' · Gói 4 tuần ổn định` (cắt góc tô canh), gradient scrim đen phủ đáy chứa kicker + tiêu đề + 3 thẻ progress (`00:00`, `00:05`, `00:15`), cộng thêm cutout `produce-basket-cutout.png`, badge xanh `Sơ chế sạch 100%` và chip `Xe lạnh 0–4°C Đắk Lắk` dưới mép ảnh. |
| `HeroSection.vue` | **Trùng lặp nội dung 3 lần** | Cột phải Hero đã liệt kê `<ol class="route">` (`1 Đắk Lắk → 2 Xe lạnh xuyên đêm → 3 Tận cửa nhà bạn`), ngay bên dưới `JourneySection.vue` lại lặp lại 3 bước đó thành 3 card xanh, rồi `HowItWorks.vue` tiếp tục kể lại quy trình 3 bước. |
| Toàn trang `HomeView.vue` | **Đổi màu nền kiểu "dải cầu vồng" theo từng section** | Desktop `sections` đo được: `hero` (`#F6F1E7`), `journey` (`#52652B`), `how` (`#F6F1E7`), `samples` (`#EFE8DC`), `sauce` ribbon (`#FEEFDC`), `box` (`#D9AF08` vàng chói), `faq` (`#F6F1E7`), `site-footer` (`#F1EADF`) — cộng thêm băng đỏ `#C43A14` newsletter trong footer. |
| Toàn trang `HomeView.vue` | **Lạm dụng eyebrow pill ALL-CAPS & card bo `22px` nghiêng 3D** | Mọi section đều mở đầu bằng badge pill viền nhạt chữ hoa cách chữ (`letter-spacing: 0.04em`), tiếp theo là card nền trắng bo tròn gắn `use3dTilt` (glare chuột). |
| `MealKitVideoHook.vue`, `SampleMeals.vue`, `BoxInsideSection.vue` | **Dùng sai ngữ cảnh ảnh thật** | `brand-chef-bowls.webp` (người cầm 3 **hộp nhựa salad take-away**) được gắn cho cả bài sơ chế Đắk Lắk (`MealKitVideoHook`) lẫn khâu xốt (`BoxInsideSection`); `meal-salad-vuon-xanh.webp` (tô salad rau) bị dùng làm ảnh minh họa món *"Sườn non heo Đắk Lắk rim mắm tỏi"* ở `SampleMeals`; `brand-salmon-plate.webp` (đĩa cá hồi áp chảo Tây) được dùng làm ảnh minh họa "thịt cá sơ chế Đắk Lắk" ở `BoxInsideSection`. |
| Mobile `HeroSection.vue` | **Mất hoàn toàn ảnh đồ ăn ở màn hình đầu (`375×812`)** | Do đặt `PromoBar` + Header + pill kicker + H1 + sub + 2 CTA dọc + value card trước ảnh, toàn bộ ảnh mâm cơm bị đẩy ra khỏi `812px` đầu tiên. |

### 1.4. Kiểm toán các điểm "Lộ mục đích Fintech / Trả trước" trên `/`

| File & Vị trí | Nội dung hiện tại đang lộ trực diện trên `/` | Hướng xử lý cho `/` ở Giai đoạn 2 |
|---|---|---|
| `src/components/common/PromoBar.vue` | `"Đăng ký gói 4 tuần, nhận thẻ quà tặng đến 900.000đ, chia theo từng tuần."` + `"Thiết kế thực đơn →"` | **Gỡ khỏi trang chủ `/`** (xem kế hoạch tương thích test ở Spec). |
| `src/components/store/HeroSection.vue` | Con dấu vàng ghi `"Gói 4 tuần ổn định"`; dòng gợi ý dưới nút CTA ghi `"Mất khoảng 1–2 phút. Bạn xem thực đơn trước, hài lòng rồi mới trả tiền."` | **Xóa khỏi Hero `/`** — thay bằng dẫn chuyện văn hóa mâm cơm và hương vị vùng miền. |
| `src/components/store/JourneySection.vue` | Bước 1 ghi `"Nhà máy sơ chế theo đơn đã trả tiền"`; nhắc `"giờ chốt sổ"` & mô hình đặt chu kỳ. | **Gộp thành chương "Hành trình thổ nhưỡng Đắk Lắk"**, bỏ hoàn toàn từ *"đã trả tiền"*, *"giờ chốt sổ"* khỏi `/`. |
| `src/components/store/HowItWorks.vue` | Card 3: `"Ổn định 4 tuần — Trả trước gói 4 tuần, bạn vẫn chủ động từng tuần... Trả bằng Fresh Credit, chuyển khoản một lần, hoặc liên kết thẻ để tự trừ từng tuần"`. | **Loại bỏ cơ chế thanh toán khỏi `/`** — giữ nguyên toàn bộ quy tắc trả trước / Fresh Credit / 72h / 4 tuần ở `/plans` và `/account`. |
| `src/components/store/FaqSection.vue` | Câu 2 (`"Vì sao phải đăng ký gói 4 tuần và trả trước?"`) và Câu 3 (`"Fresh Credit là gì, có rút tiền được không?"`, nhắc trừ tiền 72h và Nghị định 52). | **Chuyển về `/faq` và `/plans`**, trên `/` chỉ giữ 4 câu FAQ thuần về ẩm thực, bảo quản tươi 0–4°C và quy tắc bếp 15 phút – 1 chảo. |
| `src/components/common/AppFooter.vue` | Ô Newsletter ghi `"tặng ngay +15.000đ điểm bữa ăn vào tài khoản Fresh Credit khi đặt gói"`; Cột Thanh toán ghi `"Thanh toán trả trước 100% không dùng tiền mặt (Zero COD), đảm bảo dòng tiền lành mạnh theo NĐ 52/2024/NĐ-CP"` kèm 6 badge thanh toán. | Trên `/`: giữ footer sạch 3 cột (Thương hiệu & Bản tin công thức đầu bếp — bỏ +15k Fresh Credit; Điều hướng; Thông tin pháp lý `/terms`, `/refund-policy`, `/privacy`, `/faq` & địa chỉ/hotline TP.HCM), **gỡ đoạn text "dòng tiền lành mạnh" và dải badge fintech**. |

### 1.5. Kiểm kê kho tài sản ảnh thật `public/images/figma/`

Đo trực tiếp kích thước pixel, dung lượng file và kiểm tra thị giác toàn bộ 16 asset có sẵn:

| File (`public/images/figma/`) | Kích thước & Dung lượng | Nội dung thị giác thực tế | Đánh giá sử dụng cho `/` mới |
|---|---:|---|---|
| `meal-mam-com-viet.webp` | `960×720` (4:3), `193,716 B` | Flat-lay bàn đá travertine sáng gồm mâm cơm 5 món Việt đầy đặn: thịt kho trứng, cơm trắng, canh rau củ, rau luộc/gỏi, chén mắm ớt. | **DÙNG CHÍNH (Hero `/` & Thực đơn)**. Ảnh sạch, ánh sáng tự nhiên, đúng bản sắc mâm cơm Việt. Gỡ toàn bộ sticker đè lên ảnh. |
| `meal-ga-nuong-mat-ong.webp` | `880×660` (4:3), `119,582 B` | Đĩa gốm tối trên bàn gỗ ấm: thịt/gà nướng xốt bóng, cơm, cải chip nướng, thìa mật ong & gừng tươi. | **DÙNG TỐT (Chương Thổ nhưỡng / Thư viện món)**. Hợp với `D-PRT-003` (Gà đồi Buôn Đôn nướng sả mật ong rừng). |
| `meal-salad-vuon-xanh.webp` | `880×660` (4:3), `166,188 B` | Tô gốm trên mặt gỗ trầm đầy cà chua nhiều màu, củ cải đỏ, dưa leo, bắp cải tím, rau thơm. | **DÙNG TỐT CHO NHÓM RAU CỦ ĐÀ LẠT** (KHÔNG dùng minh họa cho món Sườn non rim). |
| `brand-farm-harvest.webp` | `800×1200` (2:3 dọc), `81,806 B` | Đôi bàn tay người nông dân vén lá súp lơ ngay trên luống đất ngoài vườn sáng sớm. | **BỊ BỎ QUÊN CHƯA DÙNG TRÊN `/` — DÙNG Ở CHƯƠNG 3**. Mang cảm xúc nông trại thật, không giống ảnh AI stock. |
| `fork-fresh-bite.webp` | `680×850` (4:5 dọc), `39,972 B` | Ảnh studio tối giản nền kem `#E8DFC5` tập trung một miếng ăn trên nĩa. | **DÙNG PHỤ / NHỊP CHUYỂN NHẸ** (độ phân giải vừa `680px`, không kéo full-bleed). |
| `brand-salmon-plate.webp` | `960×539` (16:9), `29,814 B` | Đĩa cá hồi áp chảo phong cách Âu trên đá đen với hoa ăn được (nén nặng `29.8 KB`). | **KHÔNG DÙNG CHO `/` VIỆT NAM** (chỉ giữ cho món Âu ở `/menus` nếu cần). |
| `brand-chef-bowls.webp` | `800×1067` (3:4), `89,274 B` | Đầu bếp cầm 3 **hộp nhựa salad take-away nắp trong**. | **NGỪNG DÙNG TRÊN `/`** (gợi cảm giác bán salad đóng hộp nhựa, mâu thuẫn với hộp bảo ôn MOVA & mâm cơm gia đình nóng hổi). |
| `produce-basket-cutout.png` | `920×613`, `149,051 B` | Ảnh tách nền rổ kim loại siêu thị đựng rau củ phương Tây (ớt chuông, táo). | **NGỪNG DÙNG TRÊN `/`** (tạo cảm giác cắt ghép siêu thị/tem nhãn). |
| `box-coldbox-insulated.svg` | `640×400` viewBox, `6,282 B` | Vector minh họa thùng bảo ôn mở nắp bên trong `MovaBox3D.vue`. | **CHỈNH NHẸ Ở GĐ2**: thay thuộc tính `font-family="sans-serif"` thành `font-family="var(--font, sans-serif)"`. |
| `box-{coldbox,greens,protein,sauce}.svg` | `222×28` viewBox (`448–907 B`) | 4 dải SVG nhãn mô phỏng sticker/nhãn lớp trong hộp. | Giữ phục vụ thành phần kỹ thuật của `MovaBox3D` nếu cần. |
| `brand-logo-full.svg`, `brand-logo.png`, `brand-o-mark.png` | `127×51` / `170×68` (`2.1–5.9 KB`) | Logo `MOVA FRESH` chuẩn thương hiệu. | Giữ nguyên theo Brand Guidelines. |

---

## 2. NGHIÊN CỨU OPEN-SOURCE REPOS & AI DESIGN SKILLS

Tất cả repo/skill dưới đây đã được clone nông (`--depth 1`) hoặc fetch trực tiếp vào `/tmp/ui-research/` để đọc mã nguồn, `LICENSE` và kiểm tra rủi ro với Vite 6 + Vue `^3.5.13` + Zalo Mini App (`zmp:build` quy định **`cyclicVars === 0`** và build `target: safari14`).

| Nguồn & URL | Trạng thái truy cập | License thực tế | Stack / Yêu cầu kỹ thuật | Tương thích ZMP `cyclicVars: 0` & Repo | Bài học thiết kế cụ thể cho MOVA Fresh |
|---|---|---|---|---|---|
| [`hannah-wright/saas-landing-page-template`](https://github.com/hannah-wright/saas-landing-page-template) | `Thành công` (`git clone`) | **MIT License** (2026) | Có thư mục `vue/` + `globals.css` dùng Tailwind v4 (`oklch`) | Không dùng CSS Tailwind v4; pattern layout thuần CSS **hoàn toàn an toàn** | Kiến trúc đường ray dọc ngoài (`max-w-6xl border-x`), lưới chia ngăn bằng `gap-px bg-border` tạo hairline `1px` sắc nét không đổ bóng, giới hạn độ dài dòng văn `p { max-width: 70ch; }`. |
| [`cruip/tailwind-landing-page-template`](https://github.com/cruip/tailwind-landing-page-template) | `Thành công` (`git clone`) | **GPL-3.0** (Cruip, 2024) | Next.js + Tailwind v4 (`app/css/style.css`, `theme.css`) | **KHÔNG ĐƯỢC COPY CODE** (ràng buộc GPL-3.0) | Học tư duy nhịp độ section sạch (`max-w-6xl`, padding dọc `48px–80px`) và cấu trúc blockquote biên tập (`large-testimonial`). |
| [`cruip/open-react-template`](https://github.com/cruip/open-react-template) | `Thành công` (`git clone`) | **GPL-3.0** (Cruip, 2024) | Next.js + Tailwind (`style.css` chứa **`--font-inter: var(--font-inter)`**) | **KHÔNG ĐƯỢC COPY CODE** (GPL-3.0). Phản ví dụ trực tiếp cho lỗi **cyclic CSS var** | Cảnh báo thực tế: việc dùng pattern biến CSS tự tham chiếu `--font-x: var(--font-x)` sẽ làm **`npm run zmp:build` gãy ngay tại kiểm tra `cyclicVars: 0`**. |
| [`launch-ui/launch-ui`](https://github.com/launch-ui/launch-ui) | `Thành công` (`git clone`) | **MIT License** (Mikolaj Dobrucki, 2024) | React + Next + shadcn + Tailwind v4 (`Section`, `LayoutLines`) | Chỉ tham khảo kiến trúc block (khác framework & Tailwind v4) | Mô hình chuẩn hóa `<Section>` wrapper và đường kẻ dẫn kiến trúc (`LayoutLines`) tạo khung trang tạp chí sạch, bỏ toàn bộ shadow card. |
| [`unovue/reka-ui`](https://github.com/unovue/reka-ui) | `Thành công` (`git clone`) | **MIT License** (UnoVue, 2023) | Vue primitives (`reka-ui` core yêu cầu **`vue >= 3.5.22`** + `@floating-ui/vue` + `@vueuse/core` `^14.1.0`) | `package.json` hiện tại dùng `vue: ^3.5.13`; kéo nhiều dep chỉ để làm tab/accordion | Không cần cài cho `/` (4 câu FAQ dùng `<details>` native, bộ 5 phần mâm cơm dùng ARIA tablist `role="tablist"` tự viết gọn nhẹ hơn nhiều). |
| [`motiondivision/motion-vue`](https://github.com/motiondivision/motion-vue) + [`motion.dev/llms.txt`](https://motion.dev/llms.txt) | `Thành công` (`git clone` + HTTPS fetch) | **MIT License** (Rick Huang, 2024) | `motion-v` (`vue >= 3.0.0`, **`@vueuse/core >= 10.0.0`**, `framer-motion ~14.14`, `motion-dom`, `motion-utils`; `LazyMotion` min **~6 KB**) | An toàn về `cyclicVars`, nhưng thêm runtime JS animation cho ZMP | Chưa cần cài ở GĐ2 vì `/` ưu tiên scroll reveal nhẹ & `MovaBox3D` đã có GPU compositor CSS thuần (xem Mục 4). |
| [`unovue/inspira-ui`](https://github.com/unovue/inspira-ui) | `Thành công` (`git clone`) | **MIT License** (2024–2026) | **Nuxt 4 + Tailwind v4 + `@nuxt/ui` + `motion-v` + `three`** | **KHÔNG TƯƠNG THÍCH** với MPA Vite 6 + Vanilla CSS + ZMP `safari14` | Cảnh báo chống cồng kềnh: các hiệu ứng 3D/shader nặng đi ngược rule tiết kiệm GPU & ngân sách bundle Zalo Mini App. |
| [`anthropics/skills/.../frontend-design/SKILL.md`](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) | `Thành công` (raw HTTPS fetch) | Open-source skill docs | Tài liệu chỉ dẫn tránh "AI slop" | Áp dụng 100% ở lớp thiết kế | Điểm mặt đúng bệnh `movafresh-web`: né font trùng lặp/lệch nhịp, chọn 1 trục thẩm mỹ nhất quán (Editorial Culinary), tạo nhịp bất đối xứng thay vì xếp hộp đồng dạng. |
| [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | `Thành công` (`git clone` + query CSV) | **MIT License** (Next Level Builder, 2024) | CLI + dữ liệu CSV (`styles`, `typography`, `ux-guidelines`) | Áp dụng cho quy chuẩn typography & spacing | Nhấn mạnh phong cách Food/Organic Editorial: tối đa 2 font, tỷ lệ tương phản chữ/nền `>= 4.5:1`, bỏ bóng đổ nặng, hạn chế đổi màu nền gắt giữa các khu vực. |
| `modern-web-guidance` (skill nội bộ) | `Thành công` (CLI retrieve) | Skill cục bộ | Hướng dẫn chuẩn Web API (`typography`, `improve-text-layout-and-legibility`, `motion`, `scrollytelling`, `content-first-noise-reduction`, `tabs`) | An toàn 100%, ưu tiên native HTML/CSS | Dùng `rem` + `clamp()` (tỷ lệ max/min `<= 2.5x` để đạt WCAG 1.4.4 zoom 200%), `line-height` không đơn vị, `text-wrap: balance` cho heading (không đặt trên phần tử có box viền/nền) & `text-wrap: pretty` cho đoạn văn; Tablist 1 hàng cuộn ngang trên mobile + chỉ báo selected bằng gạch dưới (`border-block-end`) chứ không chỉ bằng màu. |

---

## 3. NGHIÊN CỨU DESIGN REFERENCES NGÀNH ẨM THỰC (ĐO THỰC TẾ BẰNG CHROMIUM)

| Nguồn / Website | URL | Trạng thái mở thực tế | Bảng màu đo được (HEX) | Phối Font & Cỡ chữ đo thật | Nhịp khung, Whitespace & Cách kể chuyện món ăn | Rút ra cho MOVA Fresh (Học / Tránh) |
|---|---|---|---|---|---|---|
| **Minimal Gallery (Tag & Entries)** | `minimal.gallery/tag/food-drink/`, `/sapori-e-natura-di-calabria/`, `/hungry-tiger/`, `/bragg/` | `HTTP 200` | Nền danh mục sáng trung tính | Danh mục trình duyệt | Dẫn đến `eathungrytiger.com`, `saporienatura.it`, còn trang `/bragg/` trỏ link ngoài sang `x.com/minimal_gallery` (bị `ERR_HTTP_RESPONSE_CODE_FAILURE`). | Dùng làm cầu nối khám phá site đích thật. |
| **Land-book, Godly, Recent** | `land-book.com/websites/102593-...`, `.../88936-...`, `godly.website/`, `recent.design/websites` | `HTTP 200` | Nền danh mục | Danh mục trình duyệt | Dẫn trực tiếp sang preview thật `bordo.framer.website` & `gusto-verde.framer.website`. | Dùng để mở kiểm chứng site đích. |
| **Awwwards (Food & Drink)** | `https://www.awwwards.com/websites/food-drink/` | **CHẶN: HTTP `403 Forbidden`** | — | — | Bị WAF chặn trình duyệt headless khi truy cập trực tiếp. | Ghi nhận thực tế bị chặn, không tự suy đoán nội dung. |
| **Sapori e Natura di Calabria** (đích từ Minimal Gallery) | `https://saporienatura.it/` | **LỖI MẠNG: `net::ERR_CONNECTION_RESET`** | — | — | Máy chủ đích ngắt kết nối khi truy cập. | Ghi nhận lỗi kết nối thực tế, không bịa số liệu. |
| **Seated NYC** | `https://seated.nyc/` | **LỖI MẠNG: `net::ERR_HTTP2_PROTOCOL_ERROR`** | — | — | Máy chủ từ chối bắt tay HTTP/2. | Ghi nhận lỗi thực tế, không bịa số liệu. |
| **Anècdota Rural** *(Single Origin Olive Oil)* | `https://www.anecdotarural.com/en` | **`HTTP 200`** (`1440×6012px`) | Nền giấy thô `#F2F1E9`, chữ & chỉ mục đỏ đất `#FB4329`, dải footer hồng `#FFBED1`, chú phụ `#000000` (a=0.75) | `Ivar` serif (`24px / lh 28.8px` cho đoạn kể chuyện, `16px / lh 19.2px` cho mô tả phụ) + `Neue Haas` sans (`19.2px / lh 26.88px` cho mục lục `H2`) | **Chuẩn mực bố cục Editorial Storytelling:** chia 3 cột bất đối xứng (nhãn mục bên trái, đoạn văn dài `997px` / ảnh sản phẩm & người làm nông đặt giữa, chú thích bên phải), **0 drop-shadow, 0 card dày cộp**, phân vùng bằng 1 đường hairline mảnh. | **HỌC MẠNH:** nhịp 3 cột kể chuyện nông sản, nền giấy kem thống nhất xuyên trang, chú giải phụ nằm *ngoài* ảnh. **TRÁNH:** dùng toàn chữ đỏ cam `#FB4329` cho đoạn văn dài (MOVA giữ mực chữ `#28251F` dịu mắt cho tiếng Việt). |
| **Gusto Verde** *(đích từ Land-book #88936)* | `https://gusto-verde.framer.website/?via=pixsellz` | **`HTTP 200`** (`1440×6007px`) | Nền trắng `#FFFFFF`, chữ `#000000`, mờ 5–10% `#000000` cho ngăn kẻ, 1 chấm nhấn `#FF5E00` | **`Fraunces`** `300 normal/italic` (`72px / lh 76px` H1, `56px / lh 60px` H2, tracking `-0.72px`) + **`Afacad`** (`24px` lead, `20px` body/meta) | Hero sạch chỉ 1 ảnh nhà hàng + H1 serif pha từ in nghiêng (*"Celebration **of** Flavor **and Ambiance**"*), hai nút sạch; toàn trang giữ đúng **2 container width (`1200px` & `780px`)** và rất nhiều khoảng trắng giữa các chương. | **HỌC MẠNH:** dùng `Fraunces` pha chữ nghiêng duyên dáng trong H1 để tạo giọng điệu đầu bếp có hồn, giữ tối đa 2 độ rộng khung chuẩn (`1200px` / `780px`). **TRÁNH:** nền trắng tinh `#FFFFFF` lạnh của nhà hàng Âu. |
| **Cabalar Meat Co.** | `https://www.eatcabalar.com/` | **`HTTP 200`** (`1440×7435px`) | Trắng `#FFFFFF` + xanh rừng sâu `#025A3C` (duy nhất 2 màu chủ đạo) | `Neue Montreal` (`60px / lh 60px` dẫn nhập editorial, `30px` sub-story, `16px` nav) + `Obviously Condensed` (`700–800`) | 1 ảnh Hero bo góc sạch **0 sticker**, tiếp theo là đoạn giới thiệu lớn (`834px`–`1024px`) đặt cạnh cột giờ mở cửa tinh gọn. Khi kể về trang trại đối tác (*"We've got friends in farm places"*), dùng ảnh thật đặt lệch trái/phải xen kẽ văn bản. | **HỌC MẠNH:** sự tự tin khi chỉ dùng **1 ảnh hero lớn sạch hoàn toàn** ở trên cùng và không nhồi badge bán hàng vào ảnh đồ ăn. |
| **Hungry Tiger** *(đích từ Minimal Gallery)* | `https://www.eathungrytiger.com/` | **`HTTP 200`** (`1440×15307px`) | Nâu đất đỏ gia vị `#823513`, nâu espresso `#402011`, vàng nghệ `#FAAE33`, dải hồng `#D1255C` | `Salmond` (`213.12px` H1, `129.6px` H2) + `Graphikx` (`12.96px` nút/nav), body `11.52px` | Chia ngăn các chương gia vị bằng **đường chỉ chấm bi** ngang toàn chiều rộng, đặt sản phẩm hũ gia vị chính giữa không nhồi card phụ. | **HỌC:** cảm giác "thổ nhưỡng gia vị ấm" và dùng hairline chia tầng thông tin. **TRÁNH:** body text **`11.52px`** quá nhỏ và tiêu đề `213px` chiếm hết chỗ khi tiếng Việt nhiều dấu dài dòng. |
| **Bordo** *(đích từ Land-book #102593)* | `https://bordo.framer.website/` | **`HTTP 200`** (`1440×14575px`) | Rượu vang `#140304`, kem giấy da `#F4E4D6`, vàng đồng `#E0B070` | `Melodrama` (`88px–96px`, `lh 79.2px`) + `Della Respira` (`20px / lh 30px`, max-width `436px–760px`) | Nhịp thư giãn, khối văn bản hẹp (`436px`) giúp mắt không mỏi, dùng 1 nền tối sâu tạo không khí trang trọng. | **HỌC:** kìm chiều rộng đoạn văn dẫn chuyện (`~440–620px`) và dùng **1 dải nền tối tương phản** tạo cao trào cho chương trọng tâm. **TRÁNH:** tông đen/đỏ vang tối toàn trang. |
| **Union Boulangerie** | `https://unionboulangerie.com/en/` | **`HTTP 200`** (`1440×7012px`) | Nền `#F2F0ED`, chữ nâu bánh `#55270A`, điểm xanh dương `#2259EC` | `Serial Blur` (`weight 80`, `40px–72px`) + `Shinka` (`16px`) + `Kiddo` | Ảnh chụp thực tế hậu trường làm bánh gần gũi. | **TRÁNH:** font display quá mảnh/blur và màu xanh `#2259EC` chói lạc tông đất tự nhiên. |

---

## 4. QUYẾT ĐỊNH KỸ THUẬT MINH BẠCH (LIBRARIES, BUNDLE & ZMP `cyclicVars: 0`)

1. **KHÔNG cài Tailwind CSS v4 hay `inspira-ui`:**
   - `tokens.css` + Vanilla CSS scoped của `movafresh-web` đang phục vụ đồng thời `/plans`, `/menus`, `/account` và `/ops.html` rất ổn định; đưa Tailwind v4 lên chỉ cho `/` sẽ tạo 2 hệ CSS xung đột.
   - Kiểm tra thực tế `open-react-template` và cơ chế Tailwind v4 cho thấy các biến tự tham chiếu (`--font-x: var(--font-x)`) dễ vi phạm **`cyclicVars === 0`** trong `scripts/zmp-build.mjs`, đồng thời `inspira-ui` phụ thuộc Nuxt 4 + `three` sẽ phá ngân sách GPU trên Zalo Mini App (`target: safari14`).
2. **KHÔNG cài `reka-ui` cho trang chủ `/`:**
   - `reka-ui` bản trong repo yêu cầu `vue >= 3.5.22` (trong khi `package.json` đang ghim `^3.5.13`) và kéo thêm `@floating-ui/vue`, `@vueuse/core`, `@tanstack/vue-virtual`... không tương xứng với nhu cầu của `/`, vốn chỉ cần **1 bộ ARIA Tabs (5 thành phần mâm cơm)** và **4 câu `<details>` accordion** — cả hai đều cài đặt được bằng **HTML/ARIA chuẩn không tốn 1 byte thư viện ngoài**.
3. **KHÔNG cài `motion-v` trong Giai đoạn 2 — dùng Thuần Vue 3 + CSS GPU Compositor + Progressive `ViewTimeline`:**
   - Đã kiểm tra `motion-vue` (`MIT`, tương thích `vue >= 3.0.0`, cần `@vueuse/core >= 10.0.0` và kéo theo `framer-motion ~14.14` / `motion-dom`; ngay cả `LazyMotion` tối giản vẫn thêm ~`6 KB+` JS cùng peer `@vueuse/core`).
   - Ngược lại, dùng **Vue 3 `<Transition>` + `IntersectionObserver` (reveal một lần `transform` + `opacity`) + progressive `@supports ((animation-timeline: view()) and (animation-range: entry))`** cho:
     - **0 KB** bundle JS tăng thêm.
     - **0 rủi ro `cyclicVars`** trên Zalo Mini App.
     - Bảo toàn cơ chế **`isZaloMiniApp` Lite GPU** của `MovaBox3D.vue` và hỗ trợ tuyệt đối `@media (prefers-reduced-motion: reduce)`.
   - Nếu sau Launch T12/2026 cần tương tác spring physics kéo thả phức tạp trên thẻ món ăn, có thể xem xét bổ sung riêng `motion-v` (`LazyMotion` + `domAnimation`) như một bước nâng cấp tách biệt.

---

## 5. KIỂM CHỨNG THỰC NGHIỆM FONT CHỮ TIẾNG VIỆT CHO BẢN SPEC

Trước khi khóa font trong `STORYTELLING_HOME_SPEC.md`, đã kiểm tra trực tiếp qua Google Fonts CSS2 API (subset `vietnamese`) và render HTML tiếng Việt + chữ số trên Chromium (`/tmp/ui-research/screenshots/font-comparison.png`):

| Ứng viên Font | Có subset `vietnamese`? | Dáng chữ số (`15`, `5`) | Dáng dấu mũ ghép (`nấu`, `Đắk Lắk`) | Kết luận |
|---|---:|---|---|---|
| `Instrument Serif` | **KHÔNG** (`[]`) | — | Lỗi fallback dấu tiếng Việt | **LOẠI NGAY** |
| `Playfair Display` (hiện tại) | Có (`600–800`) | **Oldstyle** (`5` tụt dưới baseline) | Bị bóp khi tracking `-0.02em` | **LOẠI CHO `/` MỚI** |
| **`Fraunces`** (Option A Display) | **Có** (`300–700`, normal & italic) | **Lining chuẩn** (`font-variant-numeric: lining-nums`) | Hữu cơ, thoáng dấu, hợp ẩm thực (`Gusto Verde`) | **CHỌN LÀM DISPLAY KHUYẾN NGHỊ** |
| `Newsreader` (Tham khảo Editorial) | Có (`400–700`, normal & italic) | Số mảnh nhưng italic `5` vẫn hơi treo | Báo chí trang trọng (`Anècdota` Ivar vibe) | Dự phòng nếu muốn phong cách báo chí mỏng hơn |
| **`Be Vietnam Pro`** (Body / Option B Solo) | **Có** (`400–700` + italic) | Lining chuẩn, sắc nét | Thiết kế chuyên cho dấu tiếng Việt; khớp `.agent/04` | **CHỌN LÀM BODY SANS (HOẶC SOLO 1 FONT)** |

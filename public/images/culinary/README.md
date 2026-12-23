# Mova Fresh — Culinary Editorial Studio Asset Drop-in (`public/images/culinary/`)

Thư mục này dùng cho cơ chế **Drop-in Asset Manifest** (`src/shared/data/culinaryShowcaseManifest.js`).
Khi chưa có ảnh chụp studio cuối cùng (`ready: false`), giao diện tự động dùng ảnh độ phân giải cao hiện có trong `public/images/figma/`.
Khi ảnh chụp đạt chuẩn sẵn sàng, chỉ cần thả đúng tên file vào thư mục này và bật `ready: true` (kèm `isTransparentCutout: true` cho 7 đĩa tách nền) trong `culinaryShowcaseManifest.js` mà **không phải sửa bất kỳ component Vue/CSS nào**.

## Danh mục file chuẩn hóa

### 1. Ảnh nền Hero Canopy (1 file — 16:9 ngang tối ấm, `1920×900px`, WebP)
- `hero-kitchen-backdrop.webp`

### 2. Bảy đĩa món Vòng cung Hero (7 file — vuông 1:1 `1000×1000px`, góc chụp thẳng 90° top-down, nền trong suốt WebP/PNG)
- `plate-01-ga-teriyaki.webp` — Gà áp chảo xốt Teriyaki mật ong
- `plate-02-ca-hoi-bo-chanh.webp` — Cá hồi áp chảo bơ chanh thảo mộc
- `plate-03-ba-roi-kho-cu-sen.webp` — Ba rọi heo kho tiêu củ sen
- `plate-04-bo-luc-lac-tieu-den.webp` — Bò lúc lắc tiêu đen Sài Gòn
- `plate-05-heo-xao-gung-nhat.webp` — Thịt heo xào gừng kiểu Nhật
- `plate-06-salad-ga-chanh-thao-moc.webp` — Salad gà áp chảo chanh thảo mộc
- `plate-07-ga-sa-mat-ong.webp` — Gà áp chảo sả mật ong rừng

### 3. Ba ảnh dọc Khám phá Set Tết Á – Việt – Âu (3 file — dọc 3:4 `900×1200px`, WebP)
- `set-01-asia.webp` — Set 1 – Á (Q7)
- `set-02-viet.webp` — Set 2 – Việt Thanh Vị
- `set-03-west.webp` — Set 3 – Âu Cơ Bản

### 4. Ảnh Pull-Quote Banner (1 file — ngang ấm áp `1920×720px`, WebP)
- `story-quote-banner.webp`

### 5. Ảnh Mâm ăn Giải phẫu 5 điểm (1 file — 4:3 hoặc 1:1 `1200×1000px`, góc thẳng 90° bày rõ 5 thành phần để gắn hotspot `01`–`05`, WebP)
- `meal-anatomy-tray.webp`

### 6. Bốn ảnh ngang Accordion Món được yêu thích (4 file — 4:3 `1000×750px`, WebP)
- `fav-01-salmon-lemon.webp` — Cá hồi áp chảo bơ chanh thảo mộc
- `fav-02-chicken-teriyaki.webp` — Gà áp chảo xốt Teriyaki mật ong
- `fav-03-braised-pork-lotus.webp` — Ba rọi heo kho tiêu củ sen
- `fav-04-shaking-beef.webp` — Bò lúc lắc tiêu đen Sài Gòn

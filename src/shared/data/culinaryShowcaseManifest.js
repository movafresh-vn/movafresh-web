import { culinaryImg, figmaImg } from '../utils/assets.js';

export const HERO_BACKDROP_SLOT = Object.freeze({
  id: 'hero-backdrop',
  targetFile: 'hero-kitchen-backdrop.webp',
  fallbackFigma: 'brand-farm-harvest.webp',
  ready: false
});

export const STORY_QUOTE_SLOT = Object.freeze({
  id: 'story-quote',
  targetFile: 'story-quote-banner.webp',
  fallbackFigma: 'meal-mam-com-viet.webp',
  ready: false
});

export const MEAL_ANATOMY_TRAY_SLOT = Object.freeze({
  id: 'meal-anatomy-tray',
  targetFile: 'meal-anatomy-tray.webp',
  fallbackFigma: 'meal-mam-com-viet.webp',
  ready: false
});

export const MEAL_ANATOMY_HOTSPOTS = Object.freeze([
  {
    id: 'hotspot-01',
    number: '01',
    x: 50,
    y: 46,
    pill_vi: 'Đạm tuyển chọn',
    pill_en: 'Portioned Proteins',
    title_vi: 'Đạm tuyển chọn sơ chế',
    title_en: 'Portioned Chef Proteins',
    tagline_vi: 'Cắt định lượng chuẩn từng gram — 100% không xương, hút chân không giữ vị ngọt tươi',
    tagline_en: 'Portioned to the gram — 100% boneless and vacuum-sealed for peak natural sweetness',
    story_vi:
      'Từng thớ thịt và phi lê cá được Đầu bếp Mova Fresh lọc sạch gân thừa, cắt độ dày đồng nhất để chín đều trên một mặt chảo. Nhờ đóng gói hút chân không khép kín, nguyên liệu giữ trọn độ ẩm mọng mà không mất công sơ chế.',
    story_en:
      'Every cut of meat and fish fillet is hand-trimmed by Mova Fresh Chefs to uniform thickness so it sears evenly in a single skillet. Vacuum-sealed packaging preserves natural juices and tenderness with zero tedious prep.',
    note_vi: 'Thấm nhẹ bề mặt đạm bằng khăn giấy bếp ngay sau khi mở túi để áp chảo lên màu vàng thơm.',
    note_en: 'Pat protein surfaces dry right after opening the pouch for a golden, aromatic sear.'
  },
  {
    id: 'hotspot-02',
    number: '02',
    x: 28,
    y: 34,
    pill_vi: 'Gói xốt chuẩn vị',
    pill_en: 'Signature Sauces',
    title_vi: 'Gói xốt cân chuẩn vị',
    title_en: 'Small-Batch Signature Sauces',
    tagline_vi: 'Xốt Á – Việt – Âu ninh mẻ riêng tại bếp trung tâm, cân sẵn đúng khẩu phần',
    tagline_en: 'Asian, Vietnamese, and Western sauces simmered in small batches to exact portions',
    story_vi:
      'Gói xốt Mova Fresh được cô đặc từ nước dùng tự nhiên, thảo mộc tươi và gia vị cân chỉnh chuẩn gram tại bếp trung tâm. Vị ngon nhà hàng được tái hiện nhất quán mỗi tối mà không cần bày biện hàng loạt chai lọ nêm nếm.',
    story_en:
      'Signature Mova Fresh sauces are reduced in small batches from aromatic stocks, fresh herbs, and balanced seasonings. Restaurant-worthy flavor comes together consistently every evening without measuring spoons.',
    note_vi: 'Rưới gói xốt ở 90 giây cuối trên lửa vừa để xốt áo bóng mượt quanh món chính.',
    note_en: 'Pour the sauce pouch in during the final 90 seconds over medium heat for a glossy glaze.'
  },
  {
    id: 'hotspot-03',
    number: '03',
    x: 72,
    y: 34,
    pill_vi: 'Rau củ 0–4°C',
    pill_en: '0–4°C Greens',
    title_vi: 'Rau củ bền lạnh 0–4°C',
    title_en: 'Crisp Cold-Chain Greens',
    tagline_vi: 'Tuyển nhóm rau củ giòn ngọt chịu lạnh tốt, sơ chế sạch sẵn sàng thả chảo',
    tagline_en: 'Cold-resilient crisp vegetables triple-washed and trimmed ready for the skillet',
    story_vi:
      'Đầu bếp Mova Fresh tuyển lựa các nhóm rau củ giữ độ giòn ngọt và màu xanh tự nhiên trong chuỗi lạnh 0–4°C như bông cải baby, củ sen tươi, cải thìa non và đậu ngọt. Từng cọng rau đã được nhặt sạch gốc già để vào thẳng chảo ấm.',
    story_en:
      'Mova Fresh Chefs select crisp, cold-hardy produce such as baby broccoli, fresh lotus root, snow peas, and tender bok choy that stay vibrant at 0–4°C. Washed and trimmed, they go straight from tray to warm pan.',
    note_vi: 'Đảo nhanh rau củ 2–3 phút trên lửa lớn để giữ trọn sắc xanh ngọc và vị ngọt giòn.',
    note_en: 'Toss greens briskly over medium-high heat for 2–3 minutes to lock in color and crunch.'
  },
  {
    id: 'hotspot-04',
    number: '04',
    x: 30,
    y: 68,
    pill_vi: 'Tinh bột hợp gu',
    pill_en: 'Matched Carbs',
    title_vi: 'Tinh bột hợp từng gu',
    title_en: 'Matched Base Carbs',
    tagline_vi: 'Gạo thơm, mì Udon, pasta hay khoai tây bi được ghép đúng theo từng nhánh ẩm thực',
    tagline_en: 'Fragrant jasmine rice, Udon noodles, pasta, or baby potatoes matched by cuisine',
    story_vi:
      'Mỗi món chính đều được ghép cùng nền tinh bột đồng điệu: hạt cơm thơm dẻo ôm nước xốt kho dịu, sợi Udon tươi quyện xốt gừng Nhật, hay khoai tây bi bơ thảo mộc chuẩn vị Bistro Âu. Định lượng vừa đủ giúp bữa tối tròn vị mà nhẹ bụng.',
    story_en:
      'Each entrée meets its natural companion: fragrant rice for savory Vietnamese glazes, chewy Udon for ginger skillets, or herb-kissed baby potatoes for Western bistro plates. Thoughtful portions keep dinner satisfying yet light.',
    note_vi: 'Làm ấm phần tinh bột trong lúc chờ món đạm nghỉ 1 phút để dọn bàn nóng hổi cùng lúc.',
    note_en: 'Warm the base carb while your seared protein rests for a minute so everything plates hot.'
  },
  {
    id: 'hotspot-05',
    number: '05',
    x: 70,
    y: 68,
    pill_vi: 'Nhịp bếp 15 phút',
    pill_en: '15-Min Ritual',
    title_vi: 'Nhịp bếp 1 chảo 15 phút',
    title_en: '15-Minute One-Pan Ritual',
    tagline_vi: 'Không lỉnh kỉnh đi chợ hay nêm nếm — một chiếc chảo ấm cho buổi tối thư thái',
    tagline_en: 'Zero market errands or measuring — just one hot skillet for a calm evening ritual',
    story_vi:
      'Bữa tối ngon không nhất thiết phải đánh đổi bằng hai tiếng tất bật trong bếp. Khi mọi nguyên liệu đã sạch tinh tươm và gói xốt Mova Fresh đã cân chuẩn vị, 15 phút đứng bếp trở thành khoảng nghỉ dịu dàng chuyển nhịp từ công việc về tổ ấm.',
    story_en:
      'A nourishing home dinner never has to cost two exhausting hours after work. With clean prepped ingredients and exact-gram Mova Fresh sauces, 15 minutes at the stove becomes a soothing transition back to family time.',
    note_vi: 'Tận dụng chính chiếc chảo vừa áp chảo đạm để đảo rau, giữ trọn hương thơm và chỉ rửa 1 chảo.',
    note_en: 'Sauté greens in the same warm pan right after the protein to capture savory fond and wash one pan.'
  }
]);

export const ARC_DISH_SLOTS = Object.freeze([
  {
    id: 'arc-01',
    branch: 'asia',
    originTag_vi: 'PHONG VỊ Á ĐÔNG · TOKYO IZAKAYA',
    originTag_en: 'ASIAN CRAFT · TOKYO IZAKAYA',
    quickSkuCode: 'HERO_STD_2P',
    quickSkuIndex: 0,
    targetFile: 'plate-01-ga-teriyaki.webp',
    fallbackFigma: 'meal-ga-nuong-mat-ong.webp',
    ready: false,
    isTransparentCutout: false,
    name_vi: 'Gà áp chảo xốt Teriyaki mật ong',
    name_en: 'Honey Teriyaki Pan-Seared Chicken',
    subtitle_vi: 'Đùi gà lọc xương da giòn quyện xốt tương Nhật cô mật ong hoa rừng và mè rang.',
    subtitle_en: 'Crisp-skinned boneless chicken thigh glazed in honey-soy Teriyaki and toasted sesame.',
    story_vi:
      'Lấy cảm hứng từ những căn bếp ấm tại Tokyo, phần đùi gà lọc xương được cắt độ dày đồng nhất để mặt da xém vàng giòn rụm trong khi thớ thịt bên trong giữ trọn độ mọng. Gói xốt Mova Fresh hòa quyện tương ủ tự nhiên, gừng non và mật ong thanh dịu giúp món ăn dậy hương ngay khi chạm chảo nóng.',
    story_en:
      'Inspired by warm neighborhood kitchens in Tokyo, boneless chicken thighs are trimmed to even thickness so the skin crisps golden while the meat stays juicy. Our Mova Fresh honey-ginger Teriyaki sauce reduces into a glossy, savory-sweet glaze in moments.',
    chefNote_vi: 'Đặt mặt da gà xuống chảo trước trong 4 phút không lật sớm để da giòn vàng tự nhiên.',
    chefNote_en: 'Sear skin-side down undisturbed for the first 4 minutes so the skin renders crisp and golden.',
    prepMinutes: 15,
    allergens: ['soy', 'gluten', 'sesame'],
    nutrition: { calories: 540, protein_g: 36, fat_g: 18, carbs_g: 56, fiber_g: 5, sodium_mg: 680 }
  },
  {
    id: 'arc-02',
    branch: 'west',
    originTag_vi: 'PHONG VỊ ÂU HIỆN ĐẠI · NORDIC BISTRO',
    originTag_en: 'MODERN WESTERN · NORDIC BISTRO',
    quickSkuCode: 'HERO_GIFT_2P',
    quickSkuIndex: 2,
    targetFile: 'plate-02-ca-hoi-bo-chanh.webp',
    fallbackFigma: 'brand-salmon-plate.webp',
    ready: false,
    isTransparentCutout: false,
    name_vi: 'Cá hồi áp chảo bơ chanh thảo mộc',
    name_en: 'Pan-Seared Lemon Herb Salmon',
    subtitle_vi: 'Phi lê cá hồi tươi áp chảo xém cạnh, rưới xốt bơ chanh vàng và thì là thanh mát.',
    subtitle_en: 'Crisp-seared salmon fillet finished with bright lemon-dill butter sauce and tender greens.',
    story_vi:
      'Bữa tối chuẩn Bistro châu Âu gói gọn trong 15 phút tại nhà với phi lê cá hồi cắt khẩu phần chuẩn, bảo quản xuyên suốt trong chuỗi lạnh 0–4°C. Vị béo mịn giàu Omega-3 của cá hồi được nâng đỡ tinh tế bởi xốt bơ chanh vàng và hương thì là tươi dịu nhẹ.',
    story_en:
      'An effortless European bistro dinner in 15 minutes featuring center-cut salmon fillets kept strictly within our 0–4°C cold-chain. Rich, flaky Omega-3 salmon meets a bright lemon-dill butter emulsion that keeps every bite fresh and balanced.',
    chefNote_vi: 'Nhấc chảo khỏi bếp trước khi rưới xốt bơ chanh để giữ độ sánh mịn và hương vỏ chanh tươi.',
    chefNote_en: 'Remove the pan from direct heat right before spooning the lemon-herb butter so it stays silky.',
    prepMinutes: 15,
    allergens: ['fish', 'dairy'],
    nutrition: { calories: 580, protein_g: 34, fat_g: 28, carbs_g: 42, fiber_g: 6, sodium_mg: 520 }
  },
  {
    id: 'arc-03',
    branch: 'viet',
    originTag_vi: 'BẾP VIỆT THANH VỊ · CƠM NHÀ SÀI GÒN',
    originTag_en: 'REFINED VIETNAMESE · SAIGON HOME TABLE',
    quickSkuCode: 'HERO_STD_4P',
    quickSkuIndex: 1,
    targetFile: 'plate-03-ba-roi-kho-cu-sen.webp',
    fallbackFigma: 'meal-mam-com-viet.webp',
    ready: false,
    isTransparentCutout: false,
    name_vi: 'Ba rọi heo kho tiêu củ sen',
    name_en: 'Caramelized Pork Belly with Lotus Root',
    subtitle_vi: 'Thịt ba rọi tỷ lệ nạc mỡ hài hòa rim xốt tiêu đen cùng củ sen tươi giòn bùi.',
    subtitle_en: 'Balanced pork belly braised in fragrant pepper caramel glaze with crisp lotus root.',
    story_vi:
      'Món kho thân thuộc của bữa cơm Việt được Đầu bếp Mova Fresh tinh chỉnh thanh thoát hơn cho nhịp sống đô thị: ba rọi cắt quân cờ vừa vặn rim cùng lát củ sen giòn bùi giúp cân bằng vị béo. Gói xốt kho cô sẵn lên màu hổ phách óng ả chỉ sau 12 phút nhỏ lửa.',
    story_en:
      'A beloved Vietnamese family classic refined for modern weeknights: evenly cut pork belly simmered with crisp lotus root slices that naturally balance richness. Our pre-reduced amber pepper glaze delivers slow-braised depth in minutes.',
    chefNote_vi: 'Áp chảo sơ mặt thịt ba rọi 2 phút cho săn cạnh trước khi cho củ sen và gói xốt vào rim.',
    chefNote_en: 'Sear pork belly cubes for 2 minutes until lightly golden before adding lotus root and glaze.',
    prepMinutes: 15,
    allergens: ['soy', 'fish'],
    nutrition: { calories: 610, protein_g: 29, fat_g: 24, carbs_g: 64, fiber_g: 5, sodium_mg: 710 }
  },
  {
    id: 'arc-04',
    branch: 'west',
    originTag_vi: 'GIAO THOA ĐÔNG TÂY · SAIGON BRASSERIE',
    originTag_en: 'EAST-WEST FUSION · SAIGON BRASSERIE',
    quickSkuCode: 'HERO_GIFT_2P',
    quickSkuIndex: 2,
    targetFile: 'plate-04-bo-luc-lac-tieu-den.webp',
    fallbackFigma: 'brand-chef-bowls.webp',
    ready: false,
    isTransparentCutout: false,
    name_vi: 'Bò lúc lắc tiêu đen Sài Gòn',
    name_en: 'Saigon Black Pepper Shaking Beef',
    subtitle_vi: 'Thăn bò mềm mọng xóc lửa lớn cùng xốt tiêu đen xay thô, ớt chuông ngọt và hành tím.',
    subtitle_en: 'Tender cubed beef loin seared over high heat with cracked black pepper and bell peppers.',
    story_vi:
      'Biểu tượng giao thoa Pháp – Việt trên bàn ăn Sài Gòn: từng khối thăn bò vuông vức được xóc nhanh trên chảo nóng để mặt ngoài xém thơm mà tâm thịt vẫn hồng mềm. Hương tiêu đen xay thô quyện vị ngọt tự nhiên của ớt chuông tạo nên đĩa món đầy hứng khởi.',
    story_en:
      'An iconic Franco-Vietnamese Saigon favorite: tender beef loin cubes tossed swiftly over a hot skillet so the exterior sears aromatic while the center stays juicy. Cracked black pepper and crisp bell peppers make every bite vibrant.',
    chefNote_vi: 'Làm nóng chảo thật kỹ rồi xóc bò nhanh tay trong 90 giây để khóa trọn nước ngọt bên trong.',
    chefNote_en: 'Preheat the skillet thoroughly and toss beef cubes for just 90 seconds to lock in juiciness.',
    prepMinutes: 15,
    allergens: ['soy', 'dairy'],
    nutrition: { calories: 560, protein_g: 38, fat_g: 21, carbs_g: 49, fiber_g: 5, sodium_mg: 640 }
  },
  {
    id: 'arc-05',
    branch: 'asia',
    originTag_vi: 'BẾP NHẬT GIA ĐÌNH · SHOGAYAKI',
    originTag_en: 'JAPANESE HOME SKILLET · SHOGAYAKI',
    quickSkuCode: 'HERO_STD_2P',
    quickSkuIndex: 0,
    targetFile: 'plate-05-heo-xao-gung-nhat.webp',
    fallbackFigma: 'fork-fresh-bite.webp',
    ready: false,
    isTransparentCutout: false,
    name_vi: 'Thịt heo xào gừng kiểu Nhật',
    name_en: 'Japanese Ginger Pork Skillet',
    subtitle_vi: 'Nạc vai heo thái lát mỏng đảo nhanh cùng xốt gừng tươi, hành tây ngọt và bắp cải giòn.',
    subtitle_en: 'Thinly sliced pork shoulder tossed with fresh ginger glaze, sweet onion, and crisp cabbage.',
    story_vi:
      'Shogayaki là món ăn quen thuộc trong các gia đình Nhật Bản nhờ hương gừng tươi ấm áp giúp xua tan mệt mỏi cuối ngày. Phần nạc vai heo có vân mỡ mỏng được thái chuẩn 3mm thấm đẫm gói xốt gừng táo Mova Fresh chỉ sau vài lượt đảo nhẹ.',
    story_en:
      'Shogayaki is a cherished Japanese home staple loved for its warming fresh-ginger aroma at the end of a busy day. Thinly sliced marbled pork shoulder absorbs our Mova Fresh ginger-apple soy glaze in seconds alongside sweet onions.',
    chefNote_vi: 'Đảo hành tây vừa trong suốt trước rồi trải đều lát thịt heo lên chảo lửa vừa để thịt mềm mượt.',
    chefNote_en: 'Sauté onions until translucent first, then spread pork slices across medium-high heat.',
    prepMinutes: 12,
    allergens: ['soy', 'gluten', 'sesame'],
    nutrition: { calories: 520, protein_g: 32, fat_g: 17, carbs_g: 58, fiber_g: 5, sodium_mg: 660 }
  },
  {
    id: 'arc-06',
    branch: 'west',
    originTag_vi: 'ĐỊA TRUNG HẢI THANH NHẸ · GARDEN BOWL',
    originTag_en: 'LIGHT MEDITERRANEAN · GARDEN BOWL',
    quickSkuCode: 'HERO_STD_2P',
    quickSkuIndex: 0,
    targetFile: 'plate-06-salad-ga-chanh-thao-moc.webp',
    fallbackFigma: 'meal-salad-vuon-xanh.webp',
    ready: false,
    isTransparentCutout: false,
    name_vi: 'Salad gà áp chảo chanh thảo mộc',
    name_en: 'Herb-Seared Chicken Garden Salad',
    subtitle_vi: 'Ức gà phi lê mềm ẩm áp chảo lá hương thảo, dùng kèm rau xanh giòn mát và xốt chanh ô-liu.',
    subtitle_en: 'Juicy rosemary-seared chicken breast over crisp garden greens with lemon-olive dressing.',
    story_vi:
      'Dành cho những buổi tối muốn thưởng thức vị thanh mát mà vẫn đủ đầy đạm sạch: ức gà phi lê được xử lý giữ ẩm mềm mọng, áp chảo thơm lá hương thảo rồi đặt trên nền rau xanh giòn 0–4°C. Gói xốt chanh vàng dầu ô-liu mang lại hậu vị sảng khoái.',
    story_en:
      'Designed for evenings when you want something refreshing yet protein-complete: tender rosemary-seared chicken breast sliced warm over crisp 0–4°C garden greens, finished with a bright lemon and extra-virgin olive oil vinaigrette.',
    chefNote_vi: 'Để ức gà nghỉ 2 phút sau khi áp chảo rồi mới thái lát nghiêng để giữ trọn độ mọng nước.',
    chefNote_en: 'Rest the seared chicken breast for 2 minutes before slicing on a bias to keep every piece moist.',
    prepMinutes: 12,
    allergens: [],
    nutrition: { calories: 430, protein_g: 39, fat_g: 16, carbs_g: 28, fiber_g: 7, sodium_mg: 440 }
  },
  {
    id: 'arc-07',
    branch: 'viet',
    originTag_vi: 'HƯƠNG VỊ VIỆT ĐƯƠNG ĐẠI · LEMONGRASS GLAZE',
    originTag_en: 'CONTEMPORARY VIETNAMESE · LEMONGRASS GLAZE',
    quickSkuCode: 'HERO_STD_4P',
    quickSkuIndex: 1,
    targetFile: 'plate-07-ga-sa-mat-ong.webp',
    fallbackFigma: 'meal-ga-nuong-mat-ong.webp',
    ready: false,
    isTransparentCutout: false,
    name_vi: 'Gà áp chảo sả mật ong rừng',
    name_en: 'Wild-Honey Lemongrass Seared Chicken',
    subtitle_vi: 'Gà thả vườn lọc xương thơm nồng sả tươi băm nhuyễn, áo lớp mật ong vàng óng và cải thìa non.',
    subtitle_en: 'Boneless free-range chicken infused with minced lemongrass, wild honey glaze, and bok choy.',
    story_vi:
      'Sự giao hòa ấm áp giữa sả tươi dậy hương, gừng non và vị ngọt thanh của mật ong hoa rừng tạo nên đĩa món chính hợp khẩu vị cả gia đình. Phần gà thả vườn lọc xương săn chắc áp chảo lên màu vàng ươm hấp dẫn chỉ trong 15 phút.',
    story_en:
      'A fragrant Vietnamese pairing of minced lemongrass, young ginger, and floral wild honey that delights every generation at the table. Firm boneless free-range chicken sears to a golden amber sheen in 15 effortless minutes.',
    chefNote_vi: 'Hạ lửa nhỏ khi rưới gói xốt sả mật ong để lớp mật phủ bóng đều mà không bị sậm cạnh.',
    chefNote_en: 'Lower heat gently when adding the lemongrass-honey glaze so it coats evenly without scorching.',
    prepMinutes: 15,
    allergens: ['soy', 'fish'],
    nutrition: { calories: 550, protein_g: 35, fat_g: 17, carbs_g: 60, fiber_g: 5, sodium_mg: 610 }
  }
]);

export const EDITORIAL_SET_SLOTS = Object.freeze([
  {
    id: 'set-asia',
    code: 'SET_1_ASIA',
    quickSkuCode: 'HERO_STD_2P',
    quickSkuIndex: 0,
    targetFile: 'set-01-asia.webp',
    fallbackFigma: 'meal-ga-nuong-mat-ong.webp',
    ready: false,
    badge_vi: 'SET 01 · NHÁNH Á HIỆN ĐẠI',
    badge_en: 'SET 01 · MODERN ASIAN',
    title_vi: 'Set 1 – Á (Q7)',
    title_en: 'Set 1 – Asian Fusion (D7)',
    story_vi:
      'Nhịp vị cân bằng giữa Nhật – Hàn – Á Đông hiện đại, dậy hương tương ủ, gừng tươi và mè rang cho các gia đình trẻ bận rộn.',
    story_en:
      'A lively balance of Japanese, Korean, and modern East Asian skillets — rich in umami glazes, fresh ginger, and toasted sesame.',
    audience_vi: '2–4 người · Gu Nhật – Hàn thanh gọn',
    audience_en: '2–4 people · Clean East-Asian palate',
    dishes_vi: [
      'Gà áp chảo xốt Teriyaki mật ong',
      'Thịt heo xào gừng kiểu Nhật',
      'Bò áp chảo nấm xốt tương mè Hàn Quốc',
      'Cá phi lê áp chảo xốt Miso thanh dịu',
      'Đậu hũ non & nấm đông cô xốt dầu hào'
    ],
    dishes_en: [
      'Honey Teriyaki Pan-Seared Chicken',
      'Japanese Ginger Pork Skillet',
      'Korean Sesame-Soy Mushroom Beef',
      'Gentle Miso-Glazed Fish Fillet',
      'Silken Tofu & Shiitake Savory Skillet'
    ]
  },
  {
    id: 'set-viet',
    code: 'SET_2_VIET',
    quickSkuCode: 'HERO_STD_4P',
    quickSkuIndex: 1,
    targetFile: 'set-02-viet.webp',
    fallbackFigma: 'meal-mam-com-viet.webp',
    ready: false,
    badge_vi: 'SET 02 · CƠM NHÀ ĐƯƠNG ĐẠI',
    badge_en: 'SET 02 · REFINED VIETNAMESE',
    title_vi: 'Set 2 – Việt Thanh Vị',
    title_en: 'Set 2 – Refined Vietnamese',
    story_vi:
      'Giữ trọn hơi ấm mâm cơm gia đình Việt nhưng tiết chế dầu mỡ và vị mặn gắt — dịu dàng cho cả người lớn tuổi lẫn trẻ nhỏ.',
    story_en:
      'Preserving the comforting soul of a Vietnamese home dinner with lighter oil and gentle seasoning for every generation.',
    audience_vi: '2–4 người · Ấm áp mâm cơm gia đình',
    audience_en: '2–4 people · Multi-generation comfort',
    dishes_vi: [
      'Ba rọi heo kho tiêu củ sen',
      'Gà áp chảo sả mật ong rừng',
      'Cá biển kho tộ tiêu xanh thanh vị',
      'Sườn non rim tỏi mật thơm dịu',
      'Tôm tươi đảo nhanh xốt me thanh'
    ],
    dishes_en: [
      'Caramelized Pork Belly with Lotus Root',
      'Wild-Honey Lemongrass Seared Chicken',
      'Light Claypot Green-Pepper Sea Fish',
      'Aromatic Garlic-Glazed Pork Ribs',
      'Quick-Seared Prawns in Gentle Tamarind'
    ]
  },
  {
    id: 'set-west',
    code: 'SET_3_WEST',
    quickSkuCode: 'HERO_GIFT_2P',
    quickSkuIndex: 2,
    targetFile: 'set-03-west.webp',
    fallbackFigma: 'brand-salmon-plate.webp',
    ready: false,
    badge_vi: 'SET 03 · BISTRO CHÂU ÂU',
    badge_en: 'SET 03 · EUROPEAN BISTRO',
    title_vi: 'Set 3 – Âu Cơ Bản',
    title_en: 'Set 3 – Bistro Western',
    story_vi:
      'Thư thái như một buổi tối Bistro với cá hồi bơ chanh, bò lúc lắc tiêu đen và thảo mộc tươi — đổi vị sang trọng trên một chiếc chảo.',
    story_en:
      'Unwind with an effortless home-bistro evening of lemon-herb salmon, cracked-pepper beef, and crisp Mediterranean greens.',
    audience_vi: '2–4 người · Đổi vị Bistro nhẹ nhàng',
    audience_en: '2–4 people · Effortless home bistro',
    dishes_vi: [
      'Cá hồi áp chảo bơ chanh thảo mộc',
      'Bò lúc lắc tiêu đen Sài Gòn',
      'Salad gà áp chảo chanh thảo mộc',
      'Ức gà áp chảo xốt kem nấm kiểu Ý',
      'Mì Ý áp chảo tôm tỏi dầu ô-liu'
    ],
    dishes_en: [
      'Pan-Seared Lemon Herb Salmon',
      'Saigon Black Pepper Shaking Beef',
      'Herb-Seared Chicken Garden Salad',
      'Tuscan Creamy Mushroom Seared Chicken',
      'Garlic Olive-Oil Prawn Linguine'
    ]
  }
]);

export const FEATURED_ACCORDION_SLOTS = Object.freeze([
  {
    id: 'fav-01',
    arcDishId: 'arc-02',
    number: '01',
    spineColor: '#173628',
    targetFile: 'fav-01-salmon-lemon.webp',
    fallbackFigma: 'brand-salmon-plate.webp',
    ready: false,
    category_vi: 'Âu Bistro · Giàu Omega-3',
    category_en: 'Western Bistro · Omega-3 Rich',
    title_vi: 'Cá hồi áp chảo bơ chanh thảo mộc',
    title_en: 'Pan-Seared Lemon Herb Salmon',
    summary_vi: 'Mặt cá xém vàng giòn nhẹ, bên trong mềm mọng quyện xốt bơ chanh vàng và thì là thanh mát.',
    summary_en: 'Crisp golden sear outside, tender flaky center paired with bright lemon-dill butter emulsion.',
    prepMinutes: 15,
    calories: 580
  },
  {
    id: 'fav-02',
    arcDishId: 'arc-01',
    number: '02',
    spineColor: '#52652B',
    targetFile: 'fav-02-chicken-teriyaki.webp',
    fallbackFigma: 'meal-ga-nuong-mat-ong.webp',
    ready: false,
    category_vi: 'Á Hiện Đại · Đậm Đà Đưa Cơm',
    category_en: 'Modern Asian · Crowd Favorite',
    title_vi: 'Gà áp chảo xốt Teriyaki mật ong',
    title_en: 'Honey Teriyaki Pan-Seared Chicken',
    summary_vi: 'Đùi gà lọc xương áp chảo da giòn, áo lớp xốt Teriyaki mật ong óng ả chỉ trong 15 phút.',
    summary_en: 'Boneless chicken thigh seared skin-crisp and coated in glossy honey-ginger Teriyaki glaze.',
    prepMinutes: 15,
    calories: 540
  },
  {
    id: 'fav-03',
    arcDishId: 'arc-03',
    number: '03',
    spineColor: '#C43A14',
    targetFile: 'fav-03-braised-pork-lotus.webp',
    fallbackFigma: 'meal-mam-com-viet.webp',
    ready: false,
    category_vi: 'Việt Thanh Vị · Hồn Cơm Nhà',
    category_en: 'Refined Viet · Comfort Classic',
    title_vi: 'Ba rọi heo kho tiêu củ sen',
    title_en: 'Caramelized Pork Belly with Lotus Root',
    summary_vi: 'Vị kho truyền thống tinh chỉnh thanh gọn, kết hợp lát củ sen giòn ngọt cân bằng hoàn hảo.',
    summary_en: 'Slow-simmered caramel pepper depth lightened with crisp, naturally sweet lotus root slices.',
    prepMinutes: 15,
    calories: 610
  },
  {
    id: 'fav-04',
    arcDishId: 'arc-04',
    number: '04',
    spineColor: '#543F18',
    targetFile: 'fav-04-shaking-beef.webp',
    fallbackFigma: 'brand-chef-bowls.webp',
    ready: false,
    category_vi: 'Giao Thoa · Bữa Tối Cuối Tuần',
    category_en: 'Saigon Brasserie · Weekend Treat',
    title_vi: 'Bò lúc lắc tiêu đen Sài Gòn',
    title_en: 'Saigon Black Pepper Shaking Beef',
    summary_vi: 'Thăn bò vuông vức xóc lửa lớn giữ trọn độ mọng, dậy hương tiêu đen xay thô và bơ tỏi.',
    summary_en: 'High-heat seared beef loin cubes tossed in aromatic cracked black pepper and garlic butter.',
    prepMinutes: 15,
    calories: 560
  }
]);

export function resolveCulinarySlotImage(slot, baseUrl) {
  if (slot?.ready && slot?.targetFile) {
    return culinaryImg(slot.targetFile, baseUrl);
  }
  return figmaImg(slot?.fallbackFigma || 'meal-mam-com-viet.webp', baseUrl);
}

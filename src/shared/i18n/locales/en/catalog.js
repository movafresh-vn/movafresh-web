/**
 * English Catalog Dictionary for Mova Fresh Customer Web & Zalo Mini App.
 * Covers 100% of SKUS (19), SAUCES (8), DISHES (21), regions, prep specs, and 15-minute cooking steps.
 * Strictly adheres to Brand/Legal rules (always "Mova Fresh", zero forbidden terms).
 */

export const EN_REGIONS = {
  'Biển Vũng Tàu': 'Vung Tau Sea',
  'Vùng biển Vũng Tàu': 'Vung Tau Coast',
  'Vùng rau chuẩn VietGAP': 'VietGAP Vegetable Farms',
  'Nông trại hữu cơ liên kết': 'Partner Organic Farms',
  'Nông trại tuyển chọn': 'Selected Partner Farms',
  'Trang trại chuẩn sạch • VietGAP': 'Clean Standard Farm • VietGAP',
  'Trang trại chuẩn sạch': 'Clean Standard Farm',
  'Trang trại đạt chuẩn': 'Certified Partner Farm',
  'Sóc Trăng • ĐBSCL': 'Soc Trang • Mekong Delta',
  'Làng nghề truyền thống': 'Traditional Craft Village',
  'TP.HCM': 'Ho Chi Minh City',
  'Nhà vườn liên kết': 'Partner Orchards',
  'Nhà vườn tuyển chọn': 'Selected Orchards',
  'Nông trại cao nguyên': 'Highland Partner Farms',
  'Đắk Lắk': 'Dak Lak Highlands',
  'Cao nguyên Đắk Lắk': 'Dak Lak Highlands',
  'Buôn Đôn': 'Buon Don',
  "Cư M'gar": "Cu M'gar",
  'Chư Sê': 'Chu Se',
  'Krông Búk': 'Krong Buk',
  'Đà Lạt': 'Da Lat',
  'Sóc Trăng': 'Soc Trang',
  'Tây Nguyên': 'Central Highlands'
};

export const EN_SAUCES = {
  'XOT-01': {
    name: 'Lotus Root Caramelized Braise Sauce',
    desc: 'Traditional slow-simmered caramel glaze with garlic, lotus spice, and fermented soy'
  },
  'XOT-02': {
    name: 'Classic Cracked Black Pepper Sauce',
    desc: 'Fragrant Chu Se cracked black pepper seared with shallots and savory light soy'
  },
  'XOT-03': {
    name: 'Southern Tamarind Sour Soup Base',
    desc: 'Tangy sun-ripened Southern tamarind base balanced with mild savory sweetness'
  },
  'XOT-04': {
    name: 'Garlic Ginger Stir-Fry Sauce',
    desc: 'Aromatic minced garlic & young ginger glaze for quick 5-minute vegetable or protein stir-fry'
  },
  'XOT-05': {
    name: 'Southern Claypot Caramelize Sauce',
    desc: 'Rich Southern-style caramelized braising reduction crafted for thick sea fish fillets'
  },
  'XOT-06': {
    name: 'Creamy Garlic Butter Mushroom Sauce',
    desc: 'Velvety Tuscan-style garlic butter cream sauce infused with forest mushrooms'
  },
  'XOT-07': {
    name: 'French Red Wine Demi-Glaze',
    desc: 'Concentrated bistro-style French red wine reduction for seared beef steak'
  },
  'XOT-08': {
    name: 'Smokey Hickory BBQ Glaze',
    desc: 'Rich oak-smoked bistro BBQ marinade crafted for tender roasted pork spare ribs'
  }
};

export const EN_SKUS = {
  'NL-BO-01': {
    name: 'Sliced Lean Beef Round',
    prep: 'Hand-trimmed lean beef cut into 2x2cm cubes; vacuum-packed chilled 0–2°C'
  },
  'NL-BO-02': {
    name: 'Chilled Beef Striploin Steak',
    prep: 'Restaurant-cut 2.2–2.5cm steak medallion, silver-skin trimmed; vacuum-packed'
  },
  'NL-HEO-02': {
    name: 'Herbal Farm Pork Belly',
    prep: 'Pre-cut into 3x3cm cubes with balanced lean-to-fat layers; vacuum-packed'
  },
  'NL-GA-03': {
    name: 'Boneless Free-Range Chicken Breast & Thigh',
    prep: 'Deboned strips, excess fat removed; vacuum-packed and chilled'
  },
  'NL-SUON-04': {
    name: 'Clean Cut Pork Spare Ribs',
    prep: 'Uniform 3.5–4cm bone-in spare rib pieces, membranes cleaned; vacuum-packed'
  },
  'NL-RAU-01': {
    name: 'Fresh Green Baby Broccoli',
    prep: 'Ozone triple-washed and separated into bite-sized 3–4cm florets'
  },
  'NL-RAU-02': {
    name: 'Organic Green Choy Sum',
    prep: 'Purified triple-washed stems and leaves trimmed to 4cm lengths'
  },
  'NL-BI-05': {
    name: 'Peeled & Cubed Sweet Pumpkin',
    prep: 'Skin peeled, seeds removed, and diced into uniform 3cm cubes'
  },
  'NL-CACHUA-06': {
    name: 'Triple-Washed Ripe Tomatoes',
    prep: 'Selected ripe orchard tomatoes washed and wedged cleanly'
  },
  'NL-GAO-01': {
    name: 'Organic ST25 Fragrant Rice',
    prep: 'Whole-grain Soc Trang organic ST25 rice vacuum-sealed by weekly allocation'
  },
  'NL-BUN-01': {
    name: 'Traditional Dried Rice Vermicelli',
    prep: 'Artisanal preservative-free dried vermicelli packed in sealed 70g portions'
  },
  'NL-KHOAI-01': {
    name: 'Selected Honey-Roast Sweet Potato',
    prep: 'Washed, root-trimmed, and cut into 150g roasting wedges'
  },
  'NL-TRAI-02': {
    name: 'Tree-Ripened Cavendish Banana',
    prep: 'Naturally ripened single-serving bananas in cushioned orchard trays'
  },
  'NL-TRAI-03': {
    name: 'Seedless IQF Flash-Frozen Lychee',
    prep: '100% peeled & pitted sweet lychees quick-frozen at -40°C in sealed pouches'
  },
  'NL-BANHMI-01': {
    name: 'Mini Crispy Butter Baguette',
    prep: 'Pre-scored Saigon-style mini baguettes with whipped garlic-herb butter pack'
  },
  'NL-MI-01': {
    name: 'Dry Italian Spaghetti Pasta',
    prep: 'Portioned durum wheat spaghetti for 6–7 minute al dente boiling'
  },
  'HS-CA-01': {
    name: 'Vung Tau Sea Cobia Steak Cut',
    prep: 'Scaled & cleanly sliced into thick 2.5cm fillets; flash-chilled end-to-end'
  },
  'HS-TOM-02': {
    name: 'Peeled & Deveined Tiger Prawns',
    prep: 'Wild-caught Vung Tau prawns peeled 100% with veins cleanly removed'
  },
  'BB-THUNG-01': {
    name: '6-Hour Insulated Thermal Carton Box',
    prep: '3-layer insulated outer carton with silver thermal liner and -18°C ice gel packs'
  }
};

export const EN_STAPLES = {
  'Chuối tiêu chín cây': 'Tree-ripened Cavendish banana',
  'Chuối': 'Tree-ripened banana',
  'Vải thiều IQF': 'Seedless IQF Flash-Frozen Lychee',
  'Vải thiều cấp đông IQF': 'Seedless IQF Flash-Frozen Lychee'
};

export const EN_DISHES = {
  'D-PRT-001': {
    name: 'Caramelized Herbal Pork Belly with Lotus Root',
    terroir_region: 'Clean Standard Farm • VietGAP',
    terroir_story: 'Raised under certified clean-farm standards with firm meat, an ideal lean-to-fat balance, and zero gaminess. Paired with crisp lotus root slices and slow-simmered traditional braising sauce.',
    chef_note: 'Sear pork belly first in a warm pan until golden edges release light fat before pouring the lotus braise sauce so pieces turn glossy and rich.',
    size_detail: 'Herbal pork belly cubed 3x3cm with 1cm fresh lotus root slices • Vacuum-packed chilled',
    storage_guide: 'Keep chilled at 0–4°C • Best cooked within 4 days',
    steps: [
      'Step 1 (3 min): Heat a skillet and sear pork belly on both sides until lightly golden.',
      'Step 2 (9 min): Pour in Lotus Root Caramelized Braise Sauce plus half a cup of water, cover and simmer gently.',
      'Step 3 (3 min): Uncover and toss over brisk heat until the glossy glaze clings to every piece.'
    ]
  },
  'D-PRT-002': {
    name: 'Shaken Lean Beef Loin with Classic Black Pepper',
    terroir_region: 'Selected Partner Farms',
    terroir_story: 'Naturally sweet lean beef round sourced from certified pasture farms, delivering tender bite-sized cubes seared in aromatic cracked black pepper sauce.',
    chef_note: 'Get your skillet smoking hot before adding beef and toss briskly for 2 minutes on high heat to lock natural juices inside.',
    size_detail: 'Lean beef round cut into 2x2cm shaking cubes • Vacuum-packed chilled 0–2°C',
    storage_guide: 'Keep chilled at 0–2°C • Best cooked within 3 days',
    steps: [
      'Step 1 (2 min): Heat 1 tbsp oil in a skillet until shimmering, then sear beef cubes for 1 minute per side.',
      'Step 2 (8 min): Drizzle Classic Cracked Black Pepper Sauce into the skillet and toss briskly over high heat.',
      'Step 3 (2 min): Turn off heat immediately once seared medium and plate warm to keep beef juicy.'
    ]
  },
  'D-PRT-003': {
    name: 'Wild-Honey Lemongrass Grilled Free-Range Chicken',
    terroir_region: 'Certified Partner Farm',
    terroir_story: 'Firm, flavorful pasture-raised chicken trimmed clean for juicy oven-free grilling or searing with pure wild blossom honey and fresh crushed lemongrass.',
    chef_note: 'Air-fry at 190°C for 10 minutes and brush the final glaze in the last 2 minutes for glossy golden-brown caramel without scorching.',
    size_detail: 'Boneless free-range chicken thigh & breast strips (2.5x5cm), cleaned & flash-chilled',
    storage_guide: 'Keep chilled at 0–4°C • Cook within 4 days',
    steps: [
      'Step 1 (2 min): Pat chicken dry and brush two-thirds of the wild-honey lemongrass glaze over both sides.',
      'Step 2 (10 min): Air-fry at 190°C (or pan-sear 5 minutes per side over medium heat) until deeply golden.',
      'Step 3 (3 min): Brush remaining glaze, roast 1 more minute until fragrant, then rest 2 minutes before serving.'
    ]
  },
  'D-PRT-004': {
    name: 'Garlic & Fish-Sauce Glazed Pork Spare Ribs',
    terroir_region: 'Clean Standard Farm',
    terroir_story: 'Meaty spare ribs from high-hygiene partner farms with tender meat and soft cartilage, finished in a savory roasted garlic fish-sauce caramel glaze.',
    chef_note: 'Quick-blanch ribs in boiling water for 1 minute before glazing for cleaner broth and an even glossy finish.',
    size_detail: 'Short-cut spare ribs portioned evenly 3.5–4cm, excess membranes trimmed clean',
    storage_guide: 'Keep chilled at 0–4°C • Cook within 4 days',
    steps: [
      'Step 1 (2 min): Blanch spare ribs in boiling water for 1 minute and drain dry.',
      'Step 2 (10 min): Combine ribs, glaze sauce, and half a cup of water in a pan; bring to a boil then simmer gently.',
      'Step 3 (3 min): Toss steadily until sauce thickens into a rich amber glaze coating every rib.'
    ]
  },
  'D-PRT-005': {
    name: 'Claypot Caramelized Vung Tau Sea Cobia',
    terroir_region: 'Vung Tau Sea',
    terroir_story: 'Early-morning Vung Tau coastal cobia prized for sweet snowy flesh and collagen-rich skin, gently simmered in rich Southern claypot caramel sauce.',
    chef_note: 'Simmer uncovered for the last 3 minutes so fish firms cleanly and natural oils blend into a silky glaze.',
    size_detail: 'Fresh cobia cleaned and sliced into 2.5cm thick fillets • Flash-chilled',
    storage_guide: 'Keep chilled at 0–2°C • Best cooked within 2 days',
    steps: [
      'Step 1 (2 min): Arrange cobia steaks in a deep pan and drizzle Southern Claypot Caramelize Sauce evenly on top.',
      'Step 2 (10 min): Add half a cup of warm water, bring to a brisk boil then simmer gently 8–10 minutes.',
      'Step 3 (3 min): Uncover and spoon simmering glaze over the fillets until fragrant and thick.'
    ]
  },
  'D-PRT-006': {
    name: 'Mild Chili Garlic Glazed Vung Tau Tiger Prawns',
    terroir_region: 'Vung Tau Sea',
    terroir_story: 'Near-shore Vung Tau tiger prawns famous for sweet snap and firm bite, peeled and deveined 100%, then stir-fried in a mild warm garlic chili glaze.',
    chef_note: 'Prawns cook fast — toss just 3–4 minutes over brisk heat so meat stays bouncy and juicy without shrinking.',
    size_detail: '100% peeled & deveined Vung Tau tiger prawns (25–30 pcs/kg scale)',
    storage_guide: 'Keep chilled at 0–2°C • Best cooked within 2 days',
    steps: [
      'Step 1 (2 min): Warm light oil in a skillet and toss prawns for 1 minute until bright coral pink.',
      'Step 2 (6 min): Pour Garlic Ginger Stir-Fry Sauce into the skillet over medium heat and coat every prawn evenly.',
      'Step 3 (2 min): Remove from heat, crack light black pepper on top and serve steaming hot.'
    ]
  },
  'D-WST-001': {
    name: 'French Pan-Seared Beef Steak in Red Wine Jus',
    terroir_region: 'Selected Partner Farms',
    terroir_story: 'Finely marbled striploin steak paired with an authentic French bistro red-wine shallot demi-glaze — restaurant-grade dinner right in your kitchen.',
    chef_note: 'Take steak out of the fridge 10 minutes ahead and pat completely dry for a deep golden Maillard sear crust.',
    size_detail: 'Restaurant-grade 2.2–2.5cm beef striploin medallion • Vacuum-packed',
    storage_guide: 'Keep chilled at 0–2°C • Best cooked within 3 days',
    steps: [
      'Step 1 (2 min): Pat both sides completely dry and preheat a cast-iron skillet with 1 tbsp olive oil.',
      'Step 2 (7 min): Sear 2.5 minutes per side for medium-rare, then transfer steak to a warm plate to rest 3 minutes.',
      'Step 3 (3 min): Warm French Red Wine Demi-Glaze in the same skillet for 1 minute and spoon over the rested steak.'
    ]
  },
  'D-WST-002': {
    name: 'Italian Pan-Seared Chicken in Creamy Mushroom Sauce',
    terroir_region: 'Certified Partner Farm',
    terroir_story: 'Tender flash-chilled chicken breast paired with rich Tuscan-inspired garlic butter mushroom cream sauce — delicious with pasta or crusty garlic baguette.',
    chef_note: 'Pan-sear over medium heat so the exterior turns golden while locking moisture inside, then simmer cream sauce gently.',
    size_detail: 'Trimmed 2cm thick boneless chicken breast cut • Skin & excess fat removed',
    storage_guide: 'Keep chilled at 0–4°C • Cook within 4 days',
    steps: [
      'Step 1 (2 min): Pat chicken breast dry and rub lightly with oil on both sides.',
      'Step 2 (8 min): Pan-sear over medium heat for 4 minutes per side until golden through.',
      'Step 3 (2 min): Lower heat, pour Creamy Garlic Butter Mushroom Sauce around chicken, simmer 1 minute and plate.'
    ]
  },
  'D-WST-003': {
    name: 'American Smokey Hickory BBQ Pork Spare Ribs',
    terroir_region: 'Certified Partner Farm',
    terroir_story: 'Meaty pork spare rib racks marinated in rich oak-smoked bistro BBQ glaze, baking tender right off the bone.',
    chef_note: 'Lightly oil the tray and bake meat-side down first before flipping bone-side down so ribs remain juicy.',
    size_detail: 'Air-fryer ready pork spare rib slabs (10–12cm length) • Vacuum-packed',
    storage_guide: 'Keep chilled at 0–4°C • Cook within 4 days',
    steps: [
      'Step 1 (2 min): Brush two-thirds of Smokey Hickory BBQ Glaze evenly over both sides of the rib slabs.',
      'Step 2 (10 min): Air-fry at 180°C for 10 minutes, flipping once at the 6-minute mark.',
      'Step 3 (3 min): Brush remaining glaze on top and sear 2 minutes at 200°C for a bubbly caramelized crust.'
    ]
  },
  'D-VEG-001': {
    name: 'Baby Broccoli in Roasted Oyster & Mushroom Sauce',
    terroir_region: 'VietGAP Vegetable Farms',
    terroir_story: 'Dawn-harvested VietGAP baby broccoli rich in vitamins, ozone triple-washed and cut to bite-sized florets for crisp sweet crunch.',
    chef_note: 'Blanch broccoli 45 seconds in boiling water first, then flash-toss on high heat to lock emerald color and crisp snap.',
    size_detail: 'Ozone triple-washed baby broccoli cut into even 3–4cm florets',
    storage_guide: 'Keep chilled at 2–6°C • Cook within 3 days',
    steps: [
      'Step 1 (2 min): Blanch florets in boiling water for 45 seconds, then shock briefly in cold water.',
      'Step 2 (4 min): Heat a light splash of oil, toss broccoli with Garlic Ginger Stir-Fry Sauce on high heat.',
      'Step 3 (1 min): Toss 60 seconds until evenly glossy and plate crisp-tender.'
    ]
  },
  'D-VEG-002': {
    name: 'Garlic Stir-Fried Organic Green Choy Sum',
    terroir_region: 'Partner Organic Farms',
    terroir_story: 'Crisp organic-grown green choy sum triple-washed in purified water and cut cleanly into uniform 4cm stalks and tender leaves.',
    chef_note: 'Stir-fry thicker stems 30 seconds before tossing in tender leaves so every bite cooks evenly without wilting.',
    size_detail: 'Purified washed organic choy sum cut 4cm in breathable fresh pack',
    storage_guide: 'Keep chilled at 2–6°C • Cook within 3 days',
    steps: [
      'Step 1 (1 min): Warm Garlic Ginger Stir-Fry Sauce in a hot pan for 20 seconds until fragrant.',
      'Step 2 (3 min): Stir-fry thicker choy sum stems for 1 minute first, then toss in leaves over high heat for 2 minutes.',
      'Step 3 (1 min): Turn off heat immediately once vibrant green to preserve natural crunch.'
    ]
  },
  'D-SUP-001': {
    name: 'Sweet Pumpkin & Pork Spare Rib Home Soup',
    terroir_region: 'Selected Partner Farms',
    terroir_story: 'Velvety sweet golden pumpkin simmered with tender pork spare ribs into a clear comforting broth ideal for seniors and little kids.',
    chef_note: 'Simmer ribs 8 minutes first before dropping pumpkin cubes so broth deepens in sweetness while pumpkin holds its shape.',
    size_detail: 'Peeled 3cm pumpkin cubes (100g) + 3cm cut pork spare ribs (50g)',
    storage_guide: 'Keep chilled at 0–4°C • Cook within 4 days',
    steps: [
      'Step 1 (3 min): Boil 800ml water, drop spare ribs in and skim lightly for clear broth.',
      'Step 2 (9 min): Add pumpkin cubes, cover and simmer over medium heat 8 minutes until fork-tender.',
      'Step 3 (3 min): Season lightly to taste, garnish with chopped scallions/cilantro and serve warm.'
    ]
  },
  'D-SUP-002': {
    name: 'Southern-Style Tangy Tomato & Herb Soup',
    terroir_region: 'VietGAP Vegetable Farms',
    terroir_story: 'Sun-ripened orchard tomatoes rich in lycopene simmered in our tangy-sweet Southern tamarind soup base to brighten any weeknight meal.',
    chef_note: 'Saute half the tomatoes lightly for 1 minute before pouring water to give the broth a rich golden-red glow.',
    size_detail: 'Washed 6-wedged ripe tomatoes paired with Southern Tamarind Sour Soup Base',
    storage_guide: 'Keep chilled at 2–6°C • Cook within 3 days',
    steps: [
      'Step 1 (2 min): Sear half the tomato wedges with 1 tbsp oil in pot for vibrant red-amber color.',
      'Step 2 (6 min): Pour 800ml warm water plus Southern Tamarind Sour Soup Base and bring to a lively boil for 5 minutes.',
      'Step 3 (2 min): Fold in remaining tomato wedges, simmer 1 more minute and serve crisp-tangy.'
    ]
  },
  'D-SUP-003': {
    name: 'Gentle Garlic Choy Sum & Minced Meat Broth',
    terroir_region: 'Partner Organic Farms',
    terroir_story: 'A classic wholesome light home soup pairing sweet green choy sum with clean lean minced meat — gentle, soothing, and ready in 8 minutes.',
    chef_note: 'Loosen minced meat in cool water before turning on the heat so meat cooks into tender delicate crumbles.',
    size_detail: 'Chopped 2cm choy sum (80g) + fresh chilled minced lean meat (30g)',
    storage_guide: 'Keep chilled at 0–4°C • Cook within 3 days',
    steps: [
      'Step 1 (2 min): Stir minced meat gently into 700ml cool water in pot, then bring to a boil.',
      'Step 2 (6 min): Skim lightly at boil and drop all green choy sum in for a 3-minute simmer.',
      'Step 3 (2 min): Season to taste, crack light black pepper and remove from heat while stems stay tender-crisp.'
    ]
  },
  'D-CRB-001': {
    name: 'Organic Soc Trang ST25 Steamed Rice',
    terroir_region: 'Soc Trang • Mekong Delta',
    terroir_story: 'World-acclaimed aromatic ST25 rice grown organically in Soc Trang alluvial fields, steaming up glossy, soft, and pandan-scented.',
    chef_note: 'Skip heavy scrubbing during rinsing to protect fragrant bran; stick to a 1:1.1 rice-to-water ratio.',
    size_detail: 'Organic whole-grain ST25 rice vacuum-sealed in weekly zip allocation',
    storage_guide: 'Store cool & dry for weekly home cooking',
    steps: [
      'Step 1 (1 min): Rinse grains gently once in clean water without scrubbing hard.',
      'Step 2 (18 min): Cook in rice cooker at a 1:1.1 rice-to-water ratio.',
      'Step 3 (1 min): Fluff cooked rice lightly and rest 5 minutes on keep-warm before serving.'
    ]
  },
  'D-CRB-002': {
    name: 'Traditional Fresh-Cooked Rice Vermicelli',
    terroir_region: 'Traditional Craft Village',
    terroir_story: 'Crafted from clean rice flour using slow traditional drying without brighteners or preservatives — naturally bouncy and delicate.',
    chef_note: 'Boil with two drops of oil and a pinch of salt so strands stay silky and separated without clumping.',
    size_detail: 'Traditional round-strand dried vermicelli sealed in 70g individual packs',
    storage_guide: 'Keep cool & dry • Quick 4-min boil',
    steps: [
      'Step 1 (1 min): Bring 1 liter of water to a rolling boil.',
      'Step 2 (3 min): Boil dried vermicelli 3–4 minutes until soft and springy.',
      'Step 3 (1 min): Drain and rinse briefly under cool water, then plate alongside braised mains or sour soup.'
    ]
  },
  'D-CRB-003': {
    name: 'Steamed & Roasted Honey Sweet Potato',
    terroir_region: 'Selected Partner Farms',
    terroir_story: 'Naturally caramel-sweet golden highland sweet potato wedges offering fiber-rich clean complex carbohydrates (dietary info for reference).',
    chef_note: 'Air-fry at 180°C for 15 minutes so natural honey-syrup bubbles along the edges like charcoal roasting.',
    size_detail: 'Cleaned, trimmed roasting sweet potato wedges (150g/serving)',
    storage_guide: 'Keep cool & dry • Cook within 4 days',
    steps: [
      'Step 1 (1 min): Arrange sweet potato wedges in a single layer in your air fryer basket.',
      'Step 2 (12 min): Roast at 180°C for 12 minutes.',
      'Step 3 (2 min): Flip wedges and roast 3 more minutes until caramelized and golden tender.'
    ]
  },
  'D-CRB-004': {
    name: 'Crispy Mini Garlic Butter Baguette',
    terroir_region: 'Ho Chi Minh City',
    terroir_story: 'Thin-crusted Saigon-style mini baguettes with airy crumb brushed with premium garlic herb butter — perfect for mopping steak jus or cream sauce.',
    chef_note: 'Toast just 2–3 minutes in an air fryer for crisp airy crunch without drying out the soft center.',
    size_detail: '2 mini scored baguettes with pre-whipped garlic butter glaze pack',
    storage_guide: 'Keep chilled or frozen • Crisp before serving',
    steps: [
      'Step 1 (1 min): Spread garlic butter evenly across the pre-scored baguette tops.',
      'Step 2 (2 min): Toast in air fryer at 170°C for 2 minutes.',
      'Step 3 (1 min): Serve immediately while golden crisp and aromatic.'
    ]
  },
  'D-CRB-005': {
    name: 'Al Dente Spaghetti in Fresh Tomato Sauce',
    terroir_region: 'VietGAP Vegetable Farms',
    terroir_story: 'Firm al dente durum spaghetti tossed in bright concentrated fresh garden tomato sauce for a comforting bistro-style side.',
    chef_note: 'Toss drained hot spaghetti right away with a light drizzle of olive oil so noodles stay glossy and separated.',
    size_detail: 'Dry spaghetti (80g) + concentrated fresh tomato sauce pack (60g)',
    storage_guide: 'Store cool & dry • Quick 8-min prep',
    steps: [
      'Step 1 (2 min): Bring 1 liter water with half tsp salt to a boil and drop spaghetti in.',
      'Step 2 (6 min): Boil 6–7 minutes until al dente, then drain well.',
      'Step 3 (2 min): Toss hot noodles with fresh tomato sauce for 1 minute until evenly coated.'
    ]
  },
  'D-DST-002': {
    name: 'Selected Tree-Ripened Cavendish Banana',
    terroir_region: 'Partner Orchards',
    terroir_story: 'Naturally tree-ripened bananas from partner orchards with fragrant thin peel, creamy texture, and clean potassium richness.',
    chef_note: 'Enjoy 15–20 minutes after your savory dinner for light digestion and soluble fiber balance.',
    size_detail: 'Hand-selected natural tree-ripened bananas (1–2 medium bananas/serving)',
    storage_guide: 'Keep cool & dry • Enjoy within 4 days',
    steps: [
      'Step 1 (1 min): Peel cleanly from the stem and enjoy naturally sweet refreshment after dinner.'
    ]
  },
  'D-DST-003': {
    name: 'IQF Flash-Frozen Orchard Lychees (90% Fresh)',
    terroir_region: 'Selected Orchards',
    terroir_story: 'Peak-harvest lychees peeled, pitted, and IQF flash-frozen at -40°C within 2 hours of picking — preserving 90% crisp juice and orchard sweetness.',
    chef_note: 'Microwave 60 seconds on medium power (or thaw 5 minutes at room temperature) for juicy chilled refreshment.',
    size_detail: '100% peeled & pitted IQF lychees in sealed 100g zip cup (5–6 plump fruits)',
    storage_guide: 'Keep frozen (-18°C) • 1-min quick thaw to enjoy',
    steps: [
      'Step 1 (1 min): Transfer frozen IQF lychees onto a clean dessert bowl.',
      'Step 2 (1 min): Warm 60 seconds in microwave on medium (or rest bowl in warm water 3 minutes).',
      'Step 3 (1 min): Enjoy crisp, juicy, cool orchard sweetness.'
    ]
  }
};

export function normalizeCatalogText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export const DISH_BY_NORM_NAME = new Map([
  ['ba roi heo thao moc kho cu sen', 'D-PRT-001'],
  ['than bo nac luc lac tieu den chuan vi', 'D-PRT-002'],
  ['bo luc lac tieu den chu se', 'D-PRT-002'],
  ['ga tha vuon nuong sa mat ong', 'D-PRT-003'],
  ['ga tha vuon nuong sa mat ong rung', 'D-PRT-003'],
  ['suon non heo chuan sach rim mam toi', 'D-PRT-004'],
  ['ca bop bien vung tau kho to', 'D-PRT-005'],
  ['ca bop bien kho to', 'D-PRT-005'],
  ['tom su bien vung tau rim cay nhe', 'D-PRT-006'],
  ['tom su rim man ngot', 'D-PRT-006'],
  ['than ngoai bo ap chao xot ruou vang do kieu phap', 'D-WST-001'],
  ['uc ga phi le ap chao xot kem nam bo toi kieu y', 'D-WST-002'],
  ['suon heo nuong xot bbq khoi kieu my', 'D-WST-003'],
  ['bong cai xanh baby xot dau hao nam', 'D-VEG-001'],
  ['cai ngot huu co xao toi', 'D-VEG-002'],
  ['canh suon non ham bi do', 'D-SUP-001'],
  ['canh chua ca chua nau kieu nam bo', 'D-SUP-002'],
  ['canh cai ngot nau thit bam', 'D-SUP-003'],
  ['gao thom deo st25 huu co soc trang', 'D-CRB-001'],
  ['gao huu co st25 soc trang', 'D-CRB-001'],
  ['gao st25 soc trang', 'D-CRB-001'],
  ['bun gao kho truyen thong', 'D-CRB-002'],
  ['bun tuoi truyen thong', 'D-CRB-002'],
  ['khoai lang mat nuong tuyen chon', 'D-CRB-003'],
  ['banh mi baguette mini nuong bo toi', 'D-CRB-004'],
  ['mi y xot ca chua tuoi', 'D-CRB-005'],
  ['chuoi tieu chin cay tuyen chon', 'D-DST-002'],
  ['chuoi tieu chin cay', 'D-DST-002'],
  ['vai thieu cap dong nhanh iqf quay lo vi song 1 phut tuoi 90', 'D-DST-003'],
  ['vai thieu cap dong nhanh iqf', 'D-DST-003'],
  ['vai thieu iqf', 'D-DST-003']
]);

export const SAUCE_BY_NORM_NAME = new Map([
  ['xot kho tau cu sen', 'XOT-01'],
  ['xot tieu den truyen thong', 'XOT-02'],
  ['xot canh chua nam bo', 'XOT-03'],
  ['cot canh chua nam bo', 'XOT-03'],
  ['xot xao toi gung', 'XOT-04'],
  ['xot kho to', 'XOT-05'],
  ['xot kem nam bo toi', 'XOT-06'],
  ['xot ruou vang do', 'XOT-07'],
  ['xot bbq khoi', 'XOT-08']
]);

export const SKU_BY_NORM_NAME = new Map([
  ['thit bo dui nac thai mong', 'NL-BO-01'],
  ['than bo cat steak', 'NL-BO-02'],
  ['ba roi heo thao moc', 'NL-HEO-02'],
  ['uc ga phi le', 'NL-GA-03'],
  ['suon non heo cat khuc', 'NL-SUON-04'],
  ['bong cai xanh baby', 'NL-RAU-01'],
  ['cai ngot huu co', 'NL-RAU-02'],
  ['bi do got vo', 'NL-BI-05'],
  ['ca chua rua sach', 'NL-CACHUA-06'],
  ['gao st25 huu co', 'NL-GAO-01'],
  ['bun gao kho truyen thong', 'NL-BUN-01'],
  ['khoai lang mat', 'NL-KHOAI-01'],
  ['chuoi tieu chin cay', 'NL-TRAI-02'],
  ['vai thieu cap dong nhanh iqf tach hat', 'NL-TRAI-03'],
  ['vai thieu iqf', 'NL-TRAI-03'],
  ['banh mi baguette mini', 'NL-BANHMI-01'],
  ['mi y kho', 'NL-MI-01'],
  ['ca bop cat khoanh', 'HS-CA-01'],
  ['tom su lot vo bo chi boc non', 'HS-TOM-02'],
  ['bo thung cach nhiet thung carton 3 lop tui xop bac da gel', 'BB-THUNG-01']
]);

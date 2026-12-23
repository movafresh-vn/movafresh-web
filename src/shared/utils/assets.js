// Helper trả về đường dẫn tài nguyên tĩnh hoạt động đồng nhất trên Web (/) và Zalo Mini App (./).
export const STUDIO_CUTOUTS = Object.freeze({
  dishDamKho: 'dish-dam-kho.webp',
  dishRauXao: 'dish-rau-xao.webp',
  dishCanhBiDo: 'dish-canh-bi-do.webp',
  dishComSt25: 'dish-com-st25.webp',
  dishVaiThieu: 'dish-vai-thieu.webp',
  saucePouch: 'mova-sauce-pouch.webp',
  chili: 'ing-chili.webp',
  pepper: 'ing-pepper.webp',
  herbs: 'ing-herbs.webp',
  gingerGarlic: 'ing-ginger-garlic.webp',
  lemongrass: 'ing-lemongrass.webp',
  lotusRoot: 'ing-lotus-root.webp',
  riceStalks: 'ing-rice-stalks.webp',
  pandan: 'ing-pandan.webp',
  lycheeBranch: 'ing-lychee-branch.webp',
  mint: 'ing-mint.webp',
});

export function figmaImg(fileName, baseUrl) {
  const rawBase = baseUrl ?? (import.meta.env?.BASE_URL || '/');
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const cleanName = String(fileName || '').replace(/^\/+/, '');
  return `${normalizedBase}images/figma/${cleanName}`;
}

export function cutoutImg(fileName, baseUrl) {
  const rawBase = baseUrl ?? (import.meta.env?.BASE_URL || '/');
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const resolved = STUDIO_CUTOUTS[fileName] || fileName;
  const cleanName = String(resolved || '').replace(/^\/+/, '');
  return `${normalizedBase}images/cutouts/${cleanName}`;
}

export function culinaryImg(fileName, baseUrl) {
  const rawBase = baseUrl ?? (import.meta.env?.BASE_URL || '/');
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const cleanName = String(fileName || '').replace(/^\/+/, '');
  return `${normalizedBase}images/culinary/${cleanName}`;
}

const DISH_IMAGE_BY_ID = {
  'D-PRT-001': 'meal-mam-com-viet.webp',
  'D-PRT-002': 'meal-ga-nuong-mat-ong.webp',
  'D-PRT-003': 'meal-ga-nuong-mat-ong.webp',
  'D-PRT-004': 'meal-mam-com-viet.webp',
  'D-PRT-005': 'brand-salmon-plate.webp',
  'D-PRT-006': 'brand-salmon-plate.webp',
  'D-WST-001': 'meal-ga-nuong-mat-ong.webp',
  'D-WST-002': 'brand-salmon-plate.webp',
  'D-WST-003': 'meal-ga-nuong-mat-ong.webp',
  'D-VEG-001': 'meal-salad-vuon-xanh.webp',
  'D-VEG-002': 'meal-salad-vuon-xanh.webp',
  'D-SUP-001': 'brand-chef-bowls.webp',
  'D-SUP-002': 'brand-chef-bowls.webp',
  'D-SUP-003': 'brand-chef-bowls.webp',
  'D-CRB-001': 'meal-mam-com-viet.webp',
  'D-CRB-002': 'fork-fresh-bite.webp',
  'D-CRB-003': 'meal-salad-vuon-xanh.webp',
  'D-CRB-004': 'fork-fresh-bite.webp',
  'D-CRB-005': 'fork-fresh-bite.webp',
  'D-DST-002': 'produce-basket-cutout.png',
  'D-DST-003': 'produce-basket-cutout.png'
};

/** Ảnh đại diện khớp nhóm món / nguyên liệu cho thẻ món trên /menus và DishDetailModal. */
export function dishImageFor(dish, baseUrl) {
  if (dish?.image) return dish.image;
  const id = dish?.id || dish?.dish_id || '';
  if (id && DISH_IMAGE_BY_ID[id]) return figmaImg(DISH_IMAGE_BY_ID[id], baseUrl);
  if (dish?.kind === 'veg') return figmaImg('meal-salad-vuon-xanh.webp', baseUrl);
  if (dish?.kind === 'soup') return figmaImg('brand-chef-bowls.webp', baseUrl);
  if (dish?.kind === 'carb') return figmaImg('fork-fresh-bite.webp', baseUrl);
  if (dish?.kind === 'dessert') return figmaImg('produce-basket-cutout.png', baseUrl);
  if (dish?.tags?.includes('seafood')) return figmaImg('brand-salmon-plate.webp', baseUrl);
  return figmaImg('meal-mam-com-viet.webp', baseUrl);
}

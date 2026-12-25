// Lọc món đổi/gợi ý phía web: món không có trong danh mục (catalog) thì không
// hiện/chọn được (không có tên, chi tiết, hạng món) — lọc trước khi hiển thị
// để số đếm luôn khớp danh sách thật.
export function inCatalog(option, catalog) {
  const id = option?.dish_id || option?.id;
  return Boolean(id && catalog && catalog[id]);
}
export function filterCatalogOptions(options, catalog) {
  return (Array.isArray(options) ? options : []).filter((o) => inCatalog(o, catalog));
}
/** Gợi ý Bếp trưởng: chỉ món có trong danh mục và (nếu có) trong danh sách chọn được. */
export function filterChefSuggestions(items, catalog, selectableByKind = null) {
  return (Array.isArray(items) ? items : []).filter((s) => {
    if (!s || !s.dish_id || !inCatalog(s, catalog)) return false;
    if (!selectableByKind) return true;
    if (!s.kind) return false;
    return (selectableByKind[s.kind] || []).some((o) => (o.dish_id || o.id) === s.dish_id);
  });
}
/** Gợi ý đổi chéo nguyên liệu: khác nguyên liệu chính + khác nhóm, chỉ món trong danh mục. */
export function crossIngredientOptions(options, currentDishId, catalog, limit = 4) {
  const cur = catalog?.[currentDishId];
  if (!cur) return [];
  const curSku = cur.bom?.[0]?.sku;
  const curTag = cur.tags?.[0];
  return filterCatalogOptions(options, catalog)
    .filter((o) => {
      const id = o.dish_id || o.id;
      if (id === currentDishId) return false;
      const d = catalog[id];
      return d.bom?.[0]?.sku !== curSku && d.tags?.[0] !== curTag;
    })
    .slice(0, limit);
}
/**
 * Đếm lần đổi món chờ làm mới gợi ý: đếm theo ô món (bữa+loại) phân biệt,
 * đổi qua lại cùng một ô không tăng đếm; chỉ xoá sau khi làm mới thành công.
 */
export function createSwapTracker(threshold = 3) {
  const slots = new Map();
  return {
    record(mealIndex, kind, dishId) {
      slots.set(`${mealIndex}|${kind}`, dishId);
      return slots.size;
    },
    get count() { return slots.size; },
    get list() { return [...slots.entries()].map(([slot, dish_id]) => ({ slot, dish_id })); },
    get due() { return slots.size >= threshold; },
    clear() { slots.clear(); }
  };
}

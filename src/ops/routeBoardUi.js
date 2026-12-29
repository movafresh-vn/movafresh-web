// Select shipper: backend có thể trả shipper_id/assigned_shipper_id/shipper.id
// hoặc id số trong khi option là chuỗi — chuẩn hoá về đúng id trong danh sách
// shipper (theo id, thiếu thì theo tên duy nhất) để select không hiện
// "Chưa gán" trong khi tiêu đề tuyến đã có tên shipper.

export function normalizeShippers(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).map((sh) => {
    const row = sh && typeof sh === 'object' ? sh : {};
    const id = String(row.id ?? row.shipper_id ?? row.shipperId ?? row.user_id ?? '');
    return {
      ...row,
      id,
      name: String(row.name || row.display_name || row.full_name || row.shipper_name || id || 'Shipper').trim(),
      capacityBoxes: row.capacityBoxes ?? row.capacity_boxes ?? row.capacity ?? null,
      maxWeightKg: row.maxWeightKg ?? row.max_weight_kg ?? row.maxWeight ?? null
    };
  }).filter((sh) => {
    if (!sh.id || seen.has(sh.id)) return false;
    seen.add(sh.id);
    return true;
  });
}

export function normalizeShipperBoard(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  const shippers = normalizeShippers(b.shippers || b.shipper_list || b.drivers);
  const selectedRaw = b.shipper?.id ?? b.shipper?.shipper_id ?? b.selected_shipper_id ?? b.as_shipper_id ?? b.shipper_id ?? null;
  const selected = selectedRaw != null ? shippers.find((sh) => sh.id === String(selectedRaw)) : null;
  const shipper = b.shipper && typeof b.shipper === 'object'
    ? {
        ...b.shipper,
        id: String(b.shipper.id ?? b.shipper.shipper_id ?? selected?.id ?? ''),
        name: b.shipper.name || b.shipper.display_name || selected?.name || '',
        capacityBoxes: b.shipper.capacityBoxes ?? b.shipper.capacity_boxes ?? selected?.capacityBoxes ?? null,
        maxWeightKg: b.shipper.maxWeightKg ?? b.shipper.max_weight_kg ?? selected?.maxWeightKg ?? null
      }
    : selected;
  return { ...b, shippers, shipper: shipper || null, routes: Array.isArray(b.routes) ? b.routes : [] };
}

export function normalizeBoard(b) {
  if (!b || typeof b !== 'object') return b;
  const shippers = normalizeShippers(b.shippers);
  const byId = new Map(shippers.map((sh) => [sh.id, sh]));
  const byName = new Map();
  for (const sh of shippers) {
    const key = String(sh.name || '').trim().toLowerCase();
    if (key) byName.set(key, byName.has(key) ? null : sh);
  }
  for (const s of b.slots || []) {
    s.busyShippers = (s.busyShippers || s.busy_shipper_ids || []).map(String);
    for (const r of s.routes || []) {
      const rawId = r.shipperId ?? r.shipper_id ?? r.assigned_shipper_id ?? r.assignedShipperId ?? r.shipper?.id ?? r.shipper?.shipper_id ?? null;
      const rawName = r.shipperName || r.shipper_name || r.assigned_shipper_name || r.shipper?.name || r.shipper?.display_name || '';
      let hit = rawId != null ? byId.get(String(rawId)) : null;
      if (!hit && rawName) hit = byName.get(String(rawName).trim().toLowerCase()) || null;
      r.shipperId = hit ? hit.id : '';
      r.shipperName = hit ? hit.name : rawName;
      r.hubCode = r.hubCode || r.hub_code || r.hub?.code || r.hub?.id || '';
    }
  }
  return { ...b, shippers };
}

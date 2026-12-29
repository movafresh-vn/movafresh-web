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

const nameKey = (v) => String(v || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
  .replace(/\([^)]*\)/g, ' ').replace(/\+?\d[\d\s.]{7,}\d/g, ' ')
  .trim().toLowerCase().replace(/\s+/g, ' ');

export function normalizeBoard(b) {
  if (!b || typeof b !== 'object') return b;
  const shippers = normalizeShippers(b.shippers || b.shipper_list || b.available_shippers || b.drivers);
  const byId = new Map(shippers.map((sh) => [sh.id, sh]));
  const byName = new Map();
  for (const sh of shippers) {
    const key = nameKey(sh.name);
    if (key) byName.set(key, byName.has(key) ? null : sh);
  }
  for (const s of b.slots || []) {
    s.busyShippers = (s.busyShippers || s.busy_shipper_ids || []).map(String);
    for (const r of s.routes || []) {
      const shipperObj = r.shipper && typeof r.shipper === 'object' ? r.shipper : null;
      const rawId = r.shipperId ?? r.shipper_id ?? r.assigned_shipper_id ?? r.assignedShipperId
        ?? r.driver_id ?? r.courier_id ?? r.assigned_to ?? r.shipper_user_id
        ?? shipperObj?.id ?? shipperObj?.shipper_id ?? shipperObj?.user_id ?? null;
      const rawName = r.shipperName || r.shipper_name || r.assigned_shipper_name || r.driver_name
        || shipperObj?.name || shipperObj?.display_name || (typeof r.shipper === 'string' ? r.shipper : '') || '';
      let hit = rawId != null && rawId !== '' ? byId.get(String(rawId)) : null;
      if (!hit && rawName) hit = byName.get(nameKey(rawName)) || null;
      if (hit) {
        r.shipperId = hit.id;
        r.shipperName = hit.name;
      } else if (rawId != null && rawId !== '') {
        // Shipper đã gán nhưng không nằm trong danh sách chọn (bận khung
        // khác/danh sách bị cắt): giữ id + bổ sung option để select không
        // hiện "Chưa gán" trong khi tiêu đề tuyến đã có tên.
        r.shipperId = String(rawId);
        r.shipperName = rawName || `Shipper ${rawId}`;
        const extra = { id: r.shipperId, name: r.shipperName, capacityBoxes: r.capacityBoxes ?? r.capacity_boxes ?? null, maxWeightKg: r.maxWeightKg ?? r.max_weight_kg ?? null };
        shippers.push(extra);
        byId.set(extra.id, extra);
      } else if (rawName) {
        // Chỉ có tên, không khớp duy nhất trong danh sách: giữ tên làm
        // giá trị chọn tạm để select hiện đúng người đã gán.
        r.shipperId = `name:${nameKey(rawName)}`;
        r.shipperName = rawName;
        if (!byId.has(r.shipperId)) {
          const extra = { id: r.shipperId, name: rawName, capacityBoxes: r.capacityBoxes ?? null, maxWeightKg: r.maxWeightKg ?? null };
          shippers.push(extra);
          byId.set(extra.id, extra);
        }
      } else {
        r.shipperId = '';
        r.shipperName = '';
      }
      r.hubCode = r.hubCode || r.hub_code || r.hub?.code || r.hub?.id || '';
    }
  }
  return { ...b, shippers };
}

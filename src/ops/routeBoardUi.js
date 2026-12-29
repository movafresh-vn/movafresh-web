// Select shipper: backend có thể trả shipper_id/assigned_shipper_id/shipper.id
// hoặc id số trong khi option là chuỗi — chuẩn hoá về đúng id trong danh sách
// shipper (theo id, thiếu thì theo tên duy nhất) để select không hiện
// "Chưa gán" trong khi tiêu đề tuyến đã có tên shipper.
export function normalizeBoard(b) {
  if (!b || typeof b !== 'object') return b;
  const shippers = (b.shippers || []).map((sh) => ({ ...sh, id: String(sh.id ?? sh.shipper_id ?? sh.shipperId ?? '') }));
  const byId = new Map(shippers.map((sh) => [sh.id, sh]));
  const byName = new Map();
  for (const sh of shippers) {
    const key = String(sh.name || '').trim().toLowerCase();
    if (key) byName.set(key, byName.has(key) ? null : sh);
  }
  for (const s of b.slots || []) {
    s.busyShippers = (s.busyShippers || s.busy_shipper_ids || []).map(String);
    for (const r of s.routes || []) {
      const rawId = r.shipperId ?? r.shipper_id ?? r.assigned_shipper_id ?? r.assignedShipperId ?? r.shipper?.id ?? null;
      let hit = rawId != null ? byId.get(String(rawId)) : null;
      if (!hit && r.shipperName) hit = byName.get(String(r.shipperName).trim().toLowerCase()) || null;
      r.shipperId = hit ? hit.id : '';
      if (hit && !r.shipperName) r.shipperName = hit.name;
      r.hubCode = r.hubCode || r.hub_code || 'thu_duc_bac';
    }
  }
  return { ...b, shippers };
}


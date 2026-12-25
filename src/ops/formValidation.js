// Validation phía web cho form vận hành: lỗi đúng từng trường, chỉ trường sai.
const blank = (v) => v === '' || v == null || (typeof v === 'string' && !v.trim());
const num = (v) => (blank(v) || typeof v === 'boolean' ? NaN : Number(v));

export function validateTripForm(f = {}) {
  const errors = {};
  if (blank(f.carrier)) errors.carrier = 'Nhập nhà xe.';
  if (blank(f.plate)) errors.plate = 'Nhập biển số xe.';
  const cap = num(f.capacityBoxes);
  if (!Number.isInteger(cap) || cap < 1) errors.capacityBoxes = 'Sức chứa phải là số nguyên từ 1 thùng.';
  const cost = num(f.costVnd);
  if (!Number.isInteger(cost) || cost < 0) errors.costVnd = 'Chi phí chuyến phải là số nguyên ≥ 0 (đ).';
  return errors;
}

export function validateDirectBuyForm({ seller = {}, items = [], method = '', intoStock = false, location = '' } = {}) {
  const errors = {};
  if (blank(seller.name)) errors['seller.name'] = 'Nhập họ tên người bán.';
  if (blank(seller.cccd)) errors['seller.cccd'] = 'Nhập số CCCD người bán.';
  else if (!/^\d{9}$|^\d{12}$/.test(String(seller.cccd).replace(/\s/g, ''))) errors['seller.cccd'] = 'CCCD phải gồm 9 hoặc 12 chữ số.';
  if (blank(seller.address)) errors['seller.address'] = 'Nhập địa chỉ người bán.';
  if (!blank(seller.phone) && !/^\+?[\d\s.()-]{8,15}$/.test(String(seller.phone).trim())) errors['seller.phone'] = 'Số điện thoại chưa đúng định dạng.';
  if (!items.length) errors.items = 'Thêm ít nhất một mặt hàng.';
  items.forEach((it, i) => {
    if (blank(it.sku)) errors[`items.${i}.sku`] = 'Chọn mặt hàng.';
    const qty = num(it.qty);
    if (!Number.isFinite(qty) || qty <= 0) errors[`items.${i}.qty`] = 'Số lượng phải lớn hơn 0 (kg).';
    const price = num(it.unitPriceVnd);
    if (!Number.isInteger(price) || price <= 0) errors[`items.${i}.unitPriceVnd`] = 'Đơn giá phải là số nguyên lớn hơn 0 (đ/kg).';
  });
  if (!['bank_transfer', 'cash'].includes(method)) errors.method = 'Chọn hình thức thanh toán.';
  if (intoStock && !['hub', 'factory'].includes(location)) errors.location = 'Chọn kho nhập.';
  return errors;
}

export function validatePoQty(qty) {
  const n = num(qty);
  return Number.isFinite(n) && n >= 0 ? '' : 'Số lượng đặt phải là số ≥ 0.';
}

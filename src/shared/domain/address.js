// Hiển thị địa chỉ: bỏ đoạn quận/thành phố bị lặp khi backend ghép
// street (đã chứa quận/thành phố) với district/city một lần nữa.
const SYNONYMS = new Map([
  ['tp.hcm', 'tp. hồ chí minh'], ['tphcm', 'tp. hồ chí minh'], ['tp hcm', 'tp. hồ chí minh'],
  ['thành phố hồ chí minh', 'tp. hồ chí minh'], ['hồ chí minh', 'tp. hồ chí minh'],
  ['ho chi minh city', 'tp. hồ chí minh'], ['hcmc', 'tp. hồ chí minh']
]);
function normPart(part) {
  const s = String(part || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/\.+$/, '');
  const q = s.match(/^(?:quận|q\.?|district)\s*(\d+)$/);
  if (q) return `quận ${q[1]}`;
  const p = s.match(/^(?:phường|p\.?|ward)\s*(\d+)$/);
  if (p) return `phường ${p[1]}`;
  return SYNONYMS.get(s) || s;
}
/** "12 Nguyễn Huệ, Quận 1, Quận 1, TP.HCM, TP. Hồ Chí Minh" -> bỏ đoạn trùng, giữ đoạn đầu. */
export function dedupeAddress(address) {
  if (!address) return '';
  const seen = new Set();
  const out = [];
  for (const raw of String(address).split(',')) {
    const part = raw.trim();
    if (!part) continue;
    const key = normPart(part);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(part);
  }
  return out.join(', ');
}

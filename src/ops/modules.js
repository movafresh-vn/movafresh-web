// Phân hệ vận hành còn lại sau khi gọn hóa: mỗi phân hệ gắn trực tiếp với
// đơn hàng, tiền, thực đơn/nguyên liệu hoặc giao hàng. Thanh toán muộn nằm
// trong Kế hoạch & chốt sổ; Giám sát nhà cung cấp nằm trong Mua hàng;
// Bảng demo chỉ hiện ở bản dev. Route cũ vẫn chuyển hướng (router.js).

export const MODULES = [
  { path: '/tong-quan', name: 'overview', title: 'Tổng quan', roles: ['admin'], note: 'Tiền vào/ra, nợ Fresh Credit, tỷ lệ bao phủ, margin, giữ chân, đúng giờ, hao hụt.' },
  { path: '/ke-hoach', name: 'plan', title: 'Kế hoạch & chốt sổ', roles: ['dispatch', 'admin', 'purchasing'], note: 'Nhu cầu theo SKU (đã chốt và dự kiến 4 tuần), phiếu sản xuất in được, thanh toán muộn chờ admin duyệt.' },
  { path: '/nhat-ky', name: 'audit-log', title: 'Nhật ký thao tác', roles: ['admin'], note: 'Nhật ký thao tác vận hành (chốt sổ, đồng bộ, nhận/xuất kho, bàn giao), lọc theo ngày/đơn/người thao tác.' },
  { path: '/ho-tro', name: 'support', title: 'Yêu cầu hỗ trợ', roles: ['admin'], note: 'Yêu cầu khách gửi, chỉ admin được xem.' },
  { path: '/xuong', name: 'workshop', title: 'Nhà máy đối tác KCN Hiệp Phước', roles: ['workshop', 'admin'], note: 'Hôm nay làm bao nhiêu (túi × gram), nhận nguyên liệu kèm mã lô, đóng gói, in nhãn, xuất xe, báo thiếu/hỏng.' },
  { path: '/mua-hang', name: 'purchasing', title: 'Mua hàng', roles: ['purchasing', 'accounting', 'admin'], note: 'Nhà cung cấp, giám sát nhà cung cấp, danh mục SKU, bảng giá, PO, đối chiếu 3 chiều, công nợ, mua trực tiếp và bảng kê.' },
  { path: '/nha-cung-cap', name: 'supplier', title: 'Cổng nhà cung cấp', roles: ['supplier', 'admin'], note: 'Xác nhận PO, xem dự báo, gửi hóa đơn, xem công nợ và ngày được trả (chỉ dữ liệu của chính mình).' },
  { path: '/kho', name: 'hub', title: 'Điểm tập kết/Kho trung chuyển TP.HCM', roles: ['hub', 'purchasing', 'admin', 'dispatch'], note: 'Nhận hàng đối chiếu PO, tồn kho theo lô và FEFO, thu hồi lô; nhận xe lạnh, ghép hải sản, chia khung giờ / tuyến, xuất kho.' },
  { path: '/truy-xuat', name: 'trace', title: 'Truy xuất nguồn gốc', roles: ['hub', 'purchasing', 'admin'], note: 'Tra cứu nguồn nguyên liệu, mẻ sơ chế, túi, thùng và các đơn bị ảnh hưởng theo lô.' },
  { path: '/logistics', name: 'logistics', title: 'Logistics', roles: ['dispatch', 'admin'], note: 'Điều phối hybrid A/B/C/D, khu và sức chứa khung giờ, lập tuyến, ngoại lệ giao hàng, chuỗi lạnh, chi phí và KPI.' },
  { path: '/giao-hang', name: 'shipper', title: 'Giao hàng', roles: ['shipper', 'dispatch', 'admin'], note: 'Điểm giao theo thứ tự, gọi khách (SĐT che một phần), đã giao / không giao được.' },
  { path: '/tai-chinh', name: 'finance', title: 'Tài chính & kế toán', roles: ['accounting', 'admin'], note: 'Sổ Fresh Credit 2 ngăn, thu tiền/đối soát/PayOS, doanh thu/dòng tiền, giá vốn/margin, công nợ và đợt chi, xuất bút toán CSV.' },
  { path: '/demo', name: 'demo', title: 'Bảng demo (dev)', roles: ['admin'], note: 'Đồng hồ máy chủ, chạy job, dữ liệu mẫu và tiền ngân hàng giả (chỉ bản dev).' }
];

import { devToolsEnabled } from '../shared/api/devApi';

/** Bảng demo (công cụ dev) chỉ có ở bản build VITE_DEV_TOOLS=true; production ẩn hẳn khỏi menu. */
export const modulesFor = (role, env = import.meta.env) => MODULES.filter((m) => m.roles.includes(role) && (m.name !== 'demo' || devToolsEnabled(env)));

// Dấu bản dựng để đối chiếu Windows đang chạy đúng commit nào (tránh sửa
// xong mà máy vẫn chạy bản cũ/cache). Vite define __BUILD_ID__ từ git HEAD
// lúc build/dev; VITE_BUILD_ID ghi đè được khi đóng gói.
export const BUILD_ID = (() => {
  const fromEnv = import.meta.env?.VITE_BUILD_ID;
  if (fromEnv) return String(fromEnv);
  try {
    // eslint-disable-next-line no-undef
    return typeof __BUILD_ID__ !== 'undefined' ? String(__BUILD_ID__) : 'local';
  } catch {
    return 'local';
  }
})();
export const BUILD_LABEL = `Bản dựng ${BUILD_ID}`;

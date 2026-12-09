/** 10 nhóm danh mục có màu (mang từ app Sổ thu chi cũ). Danh mục chi tiết → nhóm; danh mục tự thêm → "Chi phí khác". */
import { DEFAULT_CATEGORIES, fold } from "./quickadd/keywords";

export interface CategoryGroup { key: string; name: string; color: string }
export const CATEGORY_GROUPS: CategoryGroup[] = [
  { key: "an-uong", name: "Ăn uống & Đi chợ", color: "#0e7490" },
  { key: "nha-cua", name: "Nhà cửa & Điện nước mạng", color: "#e08a1e" },
  { key: "hoc-phi", name: "Học phí", color: "#7c5cd6" },
  { key: "di-chuyen", name: "Di chuyển & Xăng xe", color: "#2f9e5b" },
  { key: "mua-sam", name: "Mua sắm & Gia dụng", color: "#d6457a" },
  { key: "giai-tri", name: "Giải trí & Du lịch", color: "#3b82d9" },
  { key: "y-te", name: "Y tế & Sức khỏe", color: "#b8a21a" },
  { key: "hieu-hi", name: "Hiếu hỉ & Ngoại giao", color: "#c9423a" },
  { key: "tiet-kiem", name: "Tiết kiệm & Đầu tư", color: "#5f8d99" },
  { key: "khac", name: "Chi phí khác", color: "#8a6a45" },
];
export const GROUP_BY_KEY: Record<string, CategoryGroup> = Object.fromEntries(CATEGORY_GROUPS.map((g) => [g.key, g]));
export const OTHER_GROUP = "khac";

const OF_DEFAULT: Record<string, string> = {
  cho: "an-uong", "an-nha": "an-uong", "an-ngoai": "an-uong",
  dien: "nha-cua", nuoc: "nha-cua", internet: "nha-cua", nha: "nha-cua", gas: "nha-cua", "giup-viec": "nha-cua",
  "hoc-phi": "hoc-phi", "hoc-them": "hoc-phi", sach: "hoc-phi", "khoa-hoc": "hoc-phi",
  xang: "di-chuyen", "gui-xe": "di-chuyen", "sua-xe": "di-chuyen", "di-lai": "di-chuyen",
  "quan-ao": "mua-sam", "mua-sam-lon": "mua-sam", "sua-bim": "mua-sam",
  "giai-tri": "giai-tri", "du-lich": "giai-tri", "lam-dep": "giai-tri",
  "y-te": "y-te", "bao-hiem": "y-te",
  "hieu-hi": "hieu-hi", bieu: "hieu-hi", "tu-thien": "hieu-hi", qua: "hieu-hi", "chi-ho": "hieu-hi",
  "phi-dau-tu": "tiet-kiem",
};
const BY_NAME = new Map(DEFAULT_CATEGORIES.map((c) => [fold(c.name), OF_DEFAULT[c.key] ?? OTHER_GROUP]));

/** Nhóm của một danh mục theo tên (danh mục tự thêm → Chi phí khác). */
export const groupOfCategoryName = (name: string): string => BY_NAME.get(fold(name)) ?? OTHER_GROUP;

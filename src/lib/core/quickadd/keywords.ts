/**
 * Danh mục mặc định + từ khóa gợi ý (docs/04). Chỉ là bảng cấu hình thuần — DB seed theo cùng nội dung.
 * `jar`: Lọ mặc định (NEC Thiết yếu, EDU Giáo dục, PLAY Hưởng thụ, GIVE Cho đi, LTSS Tiết kiệm dài hạn, FFA Tự do tài chính).
 */
export type JarCode = "NEC" | "FFA" | "LTSS" | "EDU" | "PLAY" | "GIVE";

export interface CategoryDef {
  key: string;
  name: string;
  type: "EXPENSE" | "INCOME";
  jar?: JarCode;
  keywords: string[];
}

const e = (key: string, name: string, jar: JarCode, keywords: string[]): CategoryDef => ({ key, name, type: "EXPENSE", jar, keywords });
const i = (key: string, name: string, keywords: string[]): CategoryDef => ({ key, name, type: "INCOME", keywords });

export const DEFAULT_CATEGORIES: CategoryDef[] = [
  e("cho", "Đi chợ", "NEC", ["đi chợ", "chợ", "siêu thị", "winmart", "bách hóa xanh"]),
  e("an-nha", "Ăn uống ở nhà", "NEC", ["gạo", "mắm", "dầu ăn", "rau", "thịt", "trứng"]),
  e("dien", "Điện", "NEC", ["tiền điện", "điện", "evn"]),
  e("nuoc", "Nước", "NEC", ["tiền nước", "nước sạch"]),
  e("internet", "Internet & điện thoại", "NEC", ["internet", "wifi", "cước", "nạp thẻ", "4g"]),
  e("nha", "Tiền nhà / phí quản lý", "NEC", ["tiền nhà", "thuê nhà", "phí chung cư", "phí quản lý"]),
  e("gas", "Gas & đồ gia dụng nhỏ", "NEC", ["gas", "bình gas", "đồ dùng nhà"]),
  e("xang", "Xăng xe", "NEC", ["xăng", "đổ xăng"]),
  e("gui-xe", "Gửi xe, cầu đường", "NEC", ["gửi xe", "vé xe", "phí đường", "etc"]),
  e("sua-xe", "Sửa xe, bảo dưỡng", "NEC", ["sửa xe", "thay dầu", "bảo dưỡng", "lốp"]),
  e("di-lai", "Đi lại (taxi, grab, xe khách)", "NEC", ["grab", "taxi", "be", "xanh sm", "vé tàu"]),
  e("hoc-phi", "Học phí con", "NEC", ["học phí", "tiền học"]),
  e("sua-bim", "Sữa, bỉm, đồ dùng con", "NEC", ["sữa", "bỉm", "tã"]),
  e("y-te", "Y tế, thuốc men", "NEC", ["thuốc", "khám", "viện phí", "nha khoa"]),
  e("bao-hiem", "Bảo hiểm", "NEC", ["bảo hiểm", "bhyt", "bhnt"]),
  e("giup-viec", "Giúp việc, dịch vụ nhà", "NEC", ["giúp việc", "dọn nhà", "giặt là"]),
  e("lai-vay", "Lãi vay", "NEC", ["lãi vay", "tiền lãi"]),
  e("hoc-them", "Học thêm, năng khiếu", "EDU", ["học thêm", "gia sư", "học đàn", "học bơi"]),
  e("sach", "Sách, văn phòng phẩm", "EDU", ["sách", "vở", "bút"]),
  e("khoa-hoc", "Khóa học người lớn", "EDU", ["khóa học", "học online", "chứng chỉ"]),
  e("an-ngoai", "Ăn ngoài, cà phê", "PLAY", ["ăn phở", "ăn ngoài", "cafe", "cà phê", "trà sữa", "nhà hàng"]),
  e("quan-ao", "Mua sắm quần áo", "PLAY", ["quần áo", "giày", "shopee", "lazada", "tiktok shop"]),
  e("giai-tri", "Giải trí, phim, game", "PLAY", ["xem phim", "cgv", "netflix", "spotify", "game"]),
  e("du-lich", "Du lịch", "PLAY", ["du lịch", "khách sạn", "vé máy bay"]),
  e("lam-dep", "Làm đẹp, thể thao", "PLAY", ["cắt tóc", "spa", "gym", "yoga"]),
  e("hieu-hi", "Hiếu hỉ (cưới, ma, mừng)", "GIVE", ["đám cưới", "mừng cưới", "phúng viếng", "sinh nhật"]),
  e("bieu", "Biếu bố mẹ hai bên", "GIVE", ["biếu bố mẹ", "biếu ông bà", "cho bố mẹ"]),
  e("tu-thien", "Từ thiện", "GIVE", ["từ thiện", "ủng hộ", "quyên góp"]),
  e("qua", "Quà tặng", "GIVE", ["quà", "mua quà"]),
  e("mua-sam-lon", "Mua sắm lớn trong nhà", "LTSS", ["tủ lạnh", "máy giặt", "điều hòa", "nội thất", "sửa nhà"]),
  e("phi-dau-tu", "Phí đầu tư, phí giao dịch", "FFA", ["phí giao dịch", "phí lưu ký"]),
  e("chi-ho", "Chi hộ không thu hồi", "GIVE", []),
  i("luong", "Lương", ["lương", "lương tháng"]),
  i("thuong", "Thưởng", ["thưởng", "thưởng tết", "lương tháng 13"]),
  i("kinh-doanh", "Kinh doanh, làm thêm", ["bán hàng", "freelance", "làm thêm"]),
  i("cho-thue", "Cho thuê", ["tiền thuê", "cho thuê nhà"]),
  i("lai-tiet-kiem", "Lãi tiết kiệm", ["lãi tiết kiệm", "lãi sổ"]),
  i("co-tuc", "Cổ tức, lãi đầu tư", ["cổ tức"]),
  i("duoc-bieu", "Được biếu, được tặng", ["mừng tuổi", "được cho"]),
  i("cashback", "Hoàn tiền, cashback", ["cashback"]),
  i("thu-khac", "Thu khác", []),
];

/** Bỏ dấu, viết thường, giữ nguyên độ dài chuỗi (mỗi ký tự → đúng 1 ký tự) để dò vị trí trên văn bản gốc. */
export function fold(text: string): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    if (ch === "đ" || ch === "Đ") { out += "d"; continue; }
    if (ch.length > 1) { out += ch; continue; }
    const base = ch.normalize("NFD")[0] ?? ch;
    out += base.toLowerCase();
  }
  return out;
}

export function jarOfCategory(key: string): JarCode | undefined {
  return DEFAULT_CATEGORIES.find((c) => c.key === key)?.jar;
}

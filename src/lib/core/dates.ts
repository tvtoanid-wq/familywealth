import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

export const VN_TZ = "Asia/Ho_Chi_Minh";

/** Ngày hôm nay theo giờ Việt Nam, dạng yyyy-MM-dd (máy chủ Vercel chạy giờ UTC). */
export function todayInVietnam(now: Date = new Date()): string {
  return format(new TZDate(now.getTime(), VN_TZ), "yyyy-MM-dd");
}

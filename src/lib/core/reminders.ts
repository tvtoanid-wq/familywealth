/** Nhắc hạn & thông báo trong app (PLAN 6.9): tính trực tiếp từ dữ liệu hiện có, không cần lưu — thuần, có test. */
import type { View } from "./view";
import { toLunar } from "./lunar";
import { checkClose, monthKeyOf } from "./closing";
import { addDays, diffDays, type Ymd } from "./ymd";
import { formatVnd } from "./money";

export type ReminderKind = "BILL" | "DEBT" | "SAVINGS" | "CARD" | "JAR" | "CLOSING" | "RECONCILE" | "DIGEST" | "LUNAR" | "BACKUP";
export interface Reminder { key: string; kind: ReminderKind; severity: "info" | "warn" | "alert"; title: string; body: string; link: string; dueOn?: Ymd }

export interface ReminderInput {
  today: Ymd;
  view: View;
  /** Các tháng đã chốt phần Chung ("2026-10"). */
  closedMonths: ReadonlySet<string>;
  firstMonth: string;
  staleWallets: { id: string; name: string; days: number }[];
  weekExpense: number;
  /** Bản tin tuần bật/tắt. */
  digest: boolean;
  /** Người xem là quản lý: nhắc sao lưu JSON đầu tháng. */
  isAdmin?: boolean;
}

const dayLabel = (n: number): string => (n <= 0 ? "hôm nay" : n === 1 ? "ngày mai" : `${n} ngày nữa`);
const lastDay = (ymd: Ymd): Ymd => { const [y, m] = ymd.split("-").map(Number); return `${y}-${String(m).padStart(2, "0")}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`; };

export function computeReminders(i: ReminderInput): Reminder[] {
  const out: Reminder[] = [];
  const { today, view: v } = i;

  for (const u of v.upcoming) {
    const n = diffDays(u.dueOn, today);
    const loan = u.label.startsWith("Trả nợ");
    const saving = u.label.startsWith("Sổ tiết kiệm");
    const card = u.label.startsWith("Thẻ");
    out.push({
      key: `due:${u.label}:${u.dueOn}`, kind: loan ? "DEBT" : saving ? "SAVINGS" : card ? "CARD" : "BILL",
      severity: n <= 1 ? "alert" : "warn", title: `${u.label} — ${dayLabel(n)}`,
      body: `${formatVnd(u.amount)} đến hạn ${u.dueOn.split("-").reverse().join("/")}.`, link: "/ngan-sach", dueOn: u.dueOn,
    });
  }

  for (const j of v.budget.alerts) {
    const red = j.color === "RED" || j.burnLevel === "RED";
    out.push({
      key: `jar:${j.code}:${v.budget.period.start}:${red ? "r" : "y"}`, kind: "JAR", severity: red ? "alert" : "warn",
      title: `Lọ ${j.name} ${red ? "báo đỏ" : "sắp hết"}`,
      body: j.percentUsed === null ? "Chi nhanh hơn kế hoạch." : `Đã dùng ${Math.round(j.percentUsed)}% ngân sách kỳ này.`, link: "/ngan-sach",
    });
  }

  // Chốt sổ: 3 ngày cuối tháng, hoặc còn tháng đã qua chưa chốt
  const [y, m] = today.split("-").map(Number);
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  if (checkClose(prev, today, i.closedMonths, i.firstMonth) === null) {
    out.push({ key: `close:${prev}`, kind: "CLOSING", severity: "warn", title: `Chốt sổ tháng ${prev.slice(5)}/${prev.slice(0, 4)}`, body: "Tháng đã kết thúc, chưa chốt sổ. Mất khoảng 5 phút.", link: "/chot-so" });
  } else if (diffDays(lastDay(today), today) <= 2 && !i.closedMonths.has(monthKeyOf(today))) {
    out.push({ key: `close-soon:${monthKeyOf(today)}`, kind: "CLOSING", severity: "info", title: "Sắp hết tháng — chuẩn bị chốt sổ", body: "Đối soát ví, cập nhật giá vàng/chứng khoán trước khi chốt.", link: "/chot-so" });
  }

  for (const w of i.staleWallets) {
    out.push({ key: `recon:${w.id}:${today.slice(0, 7)}`, kind: "RECONCILE", severity: "info", title: `${w.name} lâu chưa đối soát`, body: `Đã ${w.days} ngày chưa so số dư với ngân hàng/sổ thực tế.`, link: "/tai-san" });
  }

  // Chủ nhật: bản tin tuần
  if (i.digest && new Date(`${today}T00:00:00Z`).getUTCDay() === 0) {
    out.push({ key: `digest:${today}`, kind: "DIGEST", severity: "info", title: "Bản tin tuần", body: `Tuần này gia đình chi ${formatVnd(i.weekExpense)}. Hôm nay có thể chi ${formatVnd(v.budget.canSpend.perDay)}/ngày.`, link: "/" });
  }

  // Quản lý: nhắc xuất sao lưu JSON trong 7 ngày đầu mỗi tháng
  if (i.isAdmin && Number(today.slice(8, 10)) <= 7) {
    out.push({ key: `backup:${today.slice(0, 7)}`, kind: "BACKUP", severity: "info", title: "Nhớ sao lưu dữ liệu tháng này", body: "Vào Cài đặt → Sao lưu & khôi phục → tải bản sao lưu JSON, lưu vào Google Drive/OneDrive.", link: "/settings" });
  }

  // Âm lịch: ngày mai là mùng 1 / rằm; Tết trong vòng 21 ngày
  const tomorrow = addDays(today, 1);
  const lt = toLunar(tomorrow);
  if (lt.day === 1 || lt.day === 15) {
    out.push({ key: `lunar:${tomorrow}`, kind: "LUNAR", severity: "info", title: `Ngày mai ${lt.day === 1 ? "mùng 1" : "rằm"} (${lt.day}/${lt.month} âm lịch)`, body: "Nhắc chuẩn bị lễ cúng nếu gia đình có.", link: "/" });
  }
  for (let d = 0; d <= 21; d++) {
    const t = toLunar(addDays(today, d));
    if (t.day === 1 && t.month === 1 && !t.leap) {
      out.push({ key: `tet:${t.year}`, kind: "LUNAR", severity: "info", title: d === 0 ? "Hôm nay mùng 1 Tết" : `Còn ${d} ngày nữa đến Tết ${t.yearName}`, body: "Xem lại ngân sách sự kiện Tết và quỹ Tết.", link: "/ngan-sach?tab=su-kien" });
      break;
    }
  }

  const rank = { alert: 0, warn: 1, info: 2 } as const;
  return out.sort((a, b) => rank[a.severity] - rank[b.severity] || (a.dueOn ?? "9") .localeCompare(b.dueOn ?? "9"));
}

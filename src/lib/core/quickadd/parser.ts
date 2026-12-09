/**
 * Quick Add: một câu → giao dịch nháp (PLAN 6.2, docs/04). Thuần, không phụ thuộc DB/UI.
 * Không bao giờ tự lưu: kết quả luôn để người dùng xác nhận.
 */
import { MAX_VND } from "../money";
import { addDays, daysInMonth, isValidYmd, parseYmd, toYmd, type Ymd } from "../ymd";
import { DEFAULT_CATEGORIES, fold, type CategoryDef } from "./keywords";
import { NEEDS_DIACRITIC, UNIT_PATTERN, UNIT_VALUES } from "./slang";

export type QuickAddKind = "INCOME" | "EXPENSE" | "TRANSFER" | "REIMBURSEMENT" | "REFUND";

export interface QuickAddAccount {
  id: string;
  name: string;
  /** Tên gọi tắt: "vcb", "momo"... */
  aliases?: string[];
  type?: string;
}

export interface QuickAddContext {
  /** Hôm nay theo giờ Việt Nam, yyyy-MM-dd. */
  today: Ymd;
  accounts?: QuickAddAccount[];
  categories?: CategoryDef[];
  /** Thói quen: khóa danh mục → ví dùng lần gần nhất (bảng quick_add_memory). */
  memory?: Record<string, { accountId: string }>;
}

export interface QuickAddResult {
  raw: string;
  amount: number | null;
  /** Số < 1.000 không có đơn vị: đã hiểu thành nghìn đồng, phải hỏi lại người dùng. */
  needsConfirm: boolean;
  kind: QuickAddKind;
  categoryKey: string | null;
  categoryName: string | null;
  date: Ymd;
  accountId: string | null;
  fromAccountId: string | null;
  toAccountId: string | null;
  counterparty: string | null;
  /** Ví gợi ý từ thói quen (khi câu không nêu ví). */
  suggestedAccountId: string | null;
  /** Không có số tiền → mở form điền sẵn phần đã hiểu. */
  openForm: boolean;
}

interface AmountHit { value: number; start: number; end: number; hasUnit: boolean; small: boolean }

const UNIT_RE = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_PATTERN})(\\d+)?(?![a-z0-9])`, "g");
const PLAIN_RE = /\d{1,3}(?:[.,]\d{3})+(?!\d)|\d+/g;

function pow10(n: number): number { return 10 ** n; }

function findAmounts(folded: string, original: string): AmountHit[] {
  const hits: AmountHit[] = [];
  const taken: [number, number][] = [];
  for (const m of folded.matchAll(UNIT_RE)) {
    const unit = m[2];
    const unitPos = (m.index ?? 0) + m[0].indexOf(unit, m[1].length);
    const need = NEEDS_DIACRITIC[unit];
    if (need && !original.slice(unitPos, unitPos + unit.length).includes(need)) continue;
    const mult = UNIT_VALUES[unit];
    const [intPart, decPart = ""] = m[1].split(/[.,]/);
    let value = Number(intPart) * mult;
    if (decPart) value += Math.round((Number(decPart) * mult) / pow10(decPart.length));
    else if (m[3]) value += Math.round((Number(m[3]) * mult) / pow10(m[3].length));
    const start = m.index ?? 0;
    hits.push({ value, start, end: start + m[0].length, hasUnit: true, small: false });
    taken.push([start, start + m[0].length]);
  }
  for (const m of folded.matchAll(PLAIN_RE)) {
    const start = m.index ?? 0, end = start + m[0].length;
    if (taken.some(([a, b]) => start < b && end > a)) continue;
    const grouped = /[.,]/.test(m[0]);
    if (!grouped && (/\d[.,]$/.test(folded.slice(0, start)) || /^[.,]\d/.test(folded.slice(end)))) continue; // phần lẻ "1.5" không kèm đơn vị
    const value = Number(m[0].replace(/[.,]/g, ""));
    hits.push({ value, start, end, hasUnit: false, small: !grouped && value < 1000 });
  }
  return hits.filter((h) => h.value > 0 && h.value <= MAX_VND).sort((a, b) => a.start - b.start);
}

/** Tìm ngày trong câu và xóa phần đó khỏi chuỗi dò số tiền. */
function extractDate(folded: string, today: Ymd): { date: Ymd; blanked: string } {
  const { y: ty, m: tm } = parseYmd(today);
  let blanked = folded;
  let date: Ymd = today;
  const blank = (s: number, e: number) => { blanked = blanked.slice(0, s) + " ".repeat(e - s) + blanked.slice(e); };

  const rel = /\b(hom nay|hom qua|hom kia|hqua)\b/.exec(folded);
  if (rel) {
    date = rel[1] === "hom nay" ? today : rel[1] === "hom kia" ? addDays(today, -2) : addDays(today, -1);
    blank(rel.index, rel.index + rel[0].length);
  }
  const dm = /(?:\bngay\s*)?\b(\d{1,2})\s*[/-]\s*(\d{1,2})(?:\s*[/-]\s*(\d{4}|\d{2}))?\b/.exec(blanked);
  if (dm) {
    const d = Number(dm[1]), mo = Number(dm[2]);
    let y = ty;
    if (dm[3]) y = dm[3].length === 2 ? 2000 + Number(dm[3]) : Number(dm[3]);
    const cand = toYmd(y, mo, d);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo) && isValidYmd(cand)) {
      date = cand;
      blank(dm.index, dm.index + dm[0].length);
    }
  } else {
    const day = /\bngay\s*(\d{1,2})\b/.exec(blanked);
    if (day) {
      const d = Number(day[1]);
      if (d >= 1 && d <= daysInMonth(ty, tm)) {
        date = toYmd(ty, tm, d);
        blank(day.index, day.index + day[0].length);
      }
    }
  }
  const mon = /\bthang\s*\d{1,2}\b/g;
  for (const m of blanked.matchAll(mon)) blank(m.index ?? 0, (m.index ?? 0) + m[0].length);
  return { date, blanked };
}

function wordRe(kw: string): RegExp {
  return new RegExp(`(?<![a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`);
}

function matchCategory(folded: string, cats: CategoryDef[], type?: "EXPENSE" | "INCOME"): CategoryDef | null {
  let best: { cat: CategoryDef; len: number } | null = null;
  for (const cat of cats) {
    if (type && cat.type !== type) continue;
    for (const kw of cat.keywords) {
      const k = fold(kw);
      if (wordRe(k).test(folded) && (!best || k.length > best.len)) best = { cat, len: k.length };
    }
  }
  return best?.cat ?? null;
}

function matchAccounts(folded: string, accounts: QuickAddAccount[]): { acc: QuickAddAccount; pos: number }[] {
  const found: { acc: QuickAddAccount; pos: number }[] = [];
  for (const acc of accounts) {
    let pos = -1;
    for (const name of [acc.name, ...(acc.aliases ?? [])]) {
      const m = wordRe(fold(name).trim()).exec(folded);
      if (m && (pos < 0 || m.index < pos)) pos = m.index;
    }
    if (pos >= 0) found.push({ acc, pos });
  }
  return found.sort((a, b) => a.pos - b.pos);
}

const RE_TRANSFER_MOVE = /(?<![a-z])chuyen(?: khoan| tien)?\b.*\b(sang|qua|vao|den)\b/;
const RE_PAY_CARD = /(?<![a-z])tra (?:no )?the\b/;
const RE_REFUND = /(?<![a-z])(hoan tien|hoan lai|refund)(?![a-z])/;
const RE_REIMB = /(?<![a-z])(ung ho|ung gium|ung truoc|chi ho|tra ho|cho muon|cho vay)(?![a-z])/;

/** Phân tích một câu Quick Add. */
export function parseQuickAdd(text: string, ctx: QuickAddContext): QuickAddResult {
  const raw = text.trim();
  const folded = fold(raw);
  const cats = ctx.categories ?? DEFAULT_CATEGORIES;
  const accounts = ctx.accounts ?? [];

  const { date, blanked } = extractDate(folded, ctx.today);
  const hits = findAmounts(blanked, raw);
  const pick = hits.find((h) => h.hasUnit) ?? hits.find((h) => !h.small) ?? hits[0] ?? null;
  const amount = pick ? (pick.small ? pick.value * 1000 : pick.value) : null;

  // Loại giao dịch
  let kind: QuickAddKind = "EXPENSE";
  let categoryKey: string | null = null;
  let categoryName: string | null = null;
  const reimb = RE_REIMB.exec(folded);
  if (RE_REFUND.test(folded)) kind = "REFUND";
  else if (reimb) kind = "REIMBURSEMENT";
  else if (RE_TRANSFER_MOVE.test(folded) || RE_PAY_CARD.test(folded)) kind = "TRANSFER";

  if (kind === "EXPENSE" || kind === "REFUND") {
    const exp = matchCategory(folded, cats, "EXPENSE");
    const inc = kind === "EXPENSE" ? matchCategory(folded, cats, "INCOME") : null;
    const expLen = exp ? Math.max(...exp.keywords.filter((k) => wordRe(fold(k)).test(folded)).map((k) => fold(k).length)) : 0;
    const incLen = inc ? Math.max(...inc.keywords.filter((k) => wordRe(fold(k)).test(folded)).map((k) => fold(k).length)) : 0;
    if (inc && incLen >= expLen) { kind = "INCOME"; categoryKey = inc.key; categoryName = inc.name; }
    else if (exp) { categoryKey = exp.key; categoryName = exp.name; }
  }

  // Đối tượng của REIMBURSEMENT: phần chữ sau từ khóa, bỏ số tiền
  let counterparty: string | null = null;
  if (reimb) {
    let rest = raw.slice(reimb.index + reimb[0].length);
    if (pick) {
      const off = reimb.index + reimb[0].length;
      const s = Math.max(0, pick.start - off), e = Math.max(0, pick.end - off);
      rest = rest.slice(0, s) + " " + rest.slice(e);
    }
    counterparty = rest.replace(/\s+/g, " ").trim() || null;
  }

  // Ví
  const mentioned = matchAccounts(folded, accounts);
  let accountId: string | null = null, fromAccountId: string | null = null, toAccountId: string | null = null;
  if (kind === "TRANSFER") {
    if (RE_PAY_CARD.test(folded)) {
      const card = mentioned.find((m) => m.acc.type === "CREDIT_CARD")?.acc ?? accounts.find((a) => a.type === "CREDIT_CARD");
      const src = mentioned.find((m) => m.acc.type !== "CREDIT_CARD")?.acc;
      toAccountId = card?.id ?? null;
      fromAccountId = src?.id ?? null;
    } else {
      fromAccountId = mentioned[0]?.acc.id ?? null;
      toAccountId = mentioned[1]?.acc.id ?? null;
    }
  } else if (mentioned.length > 0) {
    accountId = mentioned[0].acc.id;
  }

  const suggestedAccountId = !accountId && categoryKey ? ctx.memory?.[categoryKey]?.accountId ?? null : null;

  return {
    raw, amount, needsConfirm: !!pick?.small, kind, categoryKey, categoryName, date,
    accountId, fromAccountId, toAccountId, counterparty, suggestedAccountId, openForm: amount === null,
  };
}

/** Ghi nhớ thói quen sau khi người dùng lưu giao dịch: lần sau gợi ý đúng ví đã chọn. */
export function rememberHabit(
  memory: Record<string, { accountId: string }>, categoryKey: string | null, accountId: string | null,
): Record<string, { accountId: string }> {
  if (!categoryKey || !accountId) return memory;
  return { ...memory, [categoryKey]: { accountId } };
}

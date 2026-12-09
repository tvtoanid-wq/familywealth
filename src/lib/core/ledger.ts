/**
 * Sổ cái: 6 loại giao dịch, số dư, thu/chi, mô hình 2 lớp quỹ (Riêng/Chung), chế độ xem (PLAN 5.3–5.5).
 * Thuần TypeScript, tiền là số nguyên đồng. Tài sản dương, nợ (thẻ, khoản vay) là số dư ÂM.
 */
import { ACCOUNT_TYPES, type AccountType } from "./accounts";
import { MAX_VND } from "./money";
import type { Ymd } from "./ymd";

export type TxType = "INCOME" | "EXPENSE" | "TRANSFER" | "REIMBURSEMENT" | "REFUND" | "ADJUSTMENT";
export type Scope = "SHARED" | "PRIVATE";
export type ViewMode = "FAMILY" | "MINE";

export interface LedgerAccount {
  id: string;
  type: AccountType;
  scope: Scope;
  /** Chủ tài khoản Riêng (member id). */
  ownerId?: string | null;
}

export interface TxSplit { categoryKey: string; amount: number }

export interface LedgerTx {
  id: string;
  clientId?: string | null;
  type: TxType;
  occurredOn: Ymd;
  amount: number;
  fromAccountId?: string | null;
  toAccountId?: string | null;
  categoryKey?: string | null;
  /** Tách hóa đơn: tổng các dòng phải bằng amount. */
  splits?: TxSplit[];
  isInvestment?: boolean;
  /** Chi từ TK Riêng nhưng cho cả nhà (PLAN 5.5). */
  isFamilyExpense?: boolean;
  refundOfTxId?: string | null;
  quantityDelta?: number | null;
  eventId?: string | null;
  /** Người phát sinh (mặc định chủ TK Riêng liên quan). */
  memberId?: string | null;
  /** Người chi (user id); mặc định người nhập. */
  paidById?: string | null;
  deletedAt?: string | null;
  note?: string | null;
}

export const isLiability = (a: LedgerAccount): boolean => ACCOUNT_TYPES[a.type].liability;

export function indexAccounts(accounts: readonly LedgerAccount[]): Map<string, LedgerAccount> {
  return new Map(accounts.map((a) => [a.id, a]));
}

/** Giao dịch còn hiệu lực (chưa xóa mềm), bỏ trùng client_id (TX-18, TX-19). */
export function activeTxs(txs: readonly LedgerTx[]): LedgerTx[] {
  const seen = new Set<string>();
  const out: LedgerTx[] = [];
  for (const t of txs) {
    if (t.deletedAt) continue;
    if (t.clientId) {
      if (seen.has(t.clientId)) continue;
      seen.add(t.clientId);
    }
    out.push(t);
  }
  return out;
}

export type TxError =
  | "AMOUNT_INVALID" | "FROM_REQUIRED" | "TO_REQUIRED" | "SAME_ACCOUNT" | "UNKNOWN_ACCOUNT"
  | "RECEIVABLE_REQUIRED" | "CATEGORY_REQUIRED" | "SPLIT_MISMATCH" | "ADJUSTMENT_ONE_SIDE";

/** Kiểm tra một giao dịch trước khi lưu. Trả danh sách lỗi (rỗng = hợp lệ). */
export function validateTx(tx: LedgerTx, accounts: ReadonlyMap<string, LedgerAccount>): TxError[] {
  const errs: TxError[] = [];
  if (!Number.isSafeInteger(tx.amount) || tx.amount <= 0 || tx.amount > MAX_VND) errs.push("AMOUNT_INVALID");
  const from = tx.fromAccountId ? accounts.get(tx.fromAccountId) : undefined;
  const to = tx.toAccountId ? accounts.get(tx.toAccountId) : undefined;
  if ((tx.fromAccountId && !from) || (tx.toAccountId && !to)) errs.push("UNKNOWN_ACCOUNT");
  const needFrom = tx.type === "EXPENSE" || tx.type === "TRANSFER" || tx.type === "REIMBURSEMENT";
  const needTo = tx.type === "INCOME" || tx.type === "TRANSFER" || tx.type === "REIMBURSEMENT" || tx.type === "REFUND";
  if (needFrom && !tx.fromAccountId) errs.push("FROM_REQUIRED");
  if (needTo && !tx.toAccountId) errs.push("TO_REQUIRED");
  if (tx.type === "TRANSFER" && tx.fromAccountId && tx.fromAccountId === tx.toAccountId) errs.push("SAME_ACCOUNT");
  if (tx.type === "REIMBURSEMENT" && to && to.type !== "RECEIVABLE") errs.push("RECEIVABLE_REQUIRED");
  if (tx.type === "ADJUSTMENT" && !!tx.fromAccountId === !!tx.toAccountId) errs.push("ADJUSTMENT_ONE_SIDE");
  if ((tx.type === "INCOME" || tx.type === "EXPENSE") && !tx.categoryKey && !tx.splits?.length) errs.push("CATEGORY_REQUIRED");
  if (tx.splits?.length) {
    const sum = tx.splits.reduce((a, s) => a + s.amount, 0);
    if (sum !== tx.amount || tx.splits.some((s) => !Number.isSafeInteger(s.amount) || s.amount <= 0)) errs.push("SPLIT_MISMATCH");
  }
  return errs;
}

export interface Balances {
  money: Record<string, number>;
  quantity: Record<string, number>;
}

/** Số dư và số lượng từng tài khoản (gồm cả giao dịch mở đầu ADJUSTMENT). */
export function computeBalances(accounts: readonly LedgerAccount[], txs: readonly LedgerTx[]): Balances {
  const money: Record<string, number> = {};
  const quantity: Record<string, number> = {};
  for (const a of accounts) { money[a.id] = 0; quantity[a.id] = 0; }
  const idx = indexAccounts(accounts);
  for (const t of activeTxs(txs)) {
    if (t.fromAccountId && t.fromAccountId in money) money[t.fromAccountId] -= t.amount;
    if (t.toAccountId && t.toAccountId in money) money[t.toAccountId] += t.amount;
    if (t.quantityDelta) {
      const to = t.toAccountId ? idx.get(t.toAccountId) : undefined;
      const from = t.fromAccountId ? idx.get(t.fromAccountId) : undefined;
      const target = to && ACCOUNT_TYPES[to.type].hasQuantity ? to : from && ACCOUNT_TYPES[from.type].hasQuantity ? from : undefined;
      if (target) quantity[target.id] += t.quantityDelta;
    }
  }
  return { money, quantity };
}

/** Tài khoản nhìn thấy theo chế độ: Gia đình = chỉ Chung; Của tôi = Chung + Riêng của mình. */
export function visibleAccounts(accounts: readonly LedgerAccount[], mode: ViewMode, viewerId?: string): LedgerAccount[] {
  return accounts.filter((a) => a.scope === "SHARED" || (mode === "MINE" && a.ownerId === viewerId));
}

// ───────────────────────── Dành riêng (earmark) ─────────────────────────

/** Khả dụng = số dư − tổng khoản dành riêng (EAR-01). Không âm hóa: nếu âm là dữ liệu sai, vẫn trả để cảnh báo. */
export function availableBalance(balance: number, earmarks: readonly number[]): number {
  return balance - earmarks.reduce((a, b) => a + b, 0);
}

/** EAR-02: không cho dành riêng vượt phần khả dụng. */
export function canEarmark(balance: number, existing: readonly number[], add: number): boolean {
  return Number.isSafeInteger(add) && add > 0 && add <= availableBalance(balance, existing);
}

// ───────────────────────── Thu / chi theo kỳ ─────────────────────────

export interface FlowSummary {
  income: number;
  expense: number;
  /** Thu − Chi. */
  saving: number;
  /** Tỷ lệ tiết kiệm = (Thu − Chi) / Thu; null khi Thu = 0 (HS-06). */
  savingRate: number | null;
  /** Đóng góp quỹ chung (Riêng → Chung), theo từng thành viên. */
  contributions: Record<string, number>;
  contributionTotal: number;
  /** Rút quỹ chung (Chung → Riêng). */
  withdrawals: number;
  /** Thu nhập ròng gia đình = Thu − Rút quỹ chung (L2-03). */
  netIncome: number;
  /** Chi theo danh mục, đã trừ hoàn tiền. */
  byCategory: Record<string, number>;
  /** Thu theo danh mục; khoản nộp quỹ chung/chi hộ cả nhà ghi vào khóa "dong-gop". */
  incomeByCategory: Record<string, number>;
  /** Lãi/lỗ đầu tư (không tính vào Thu/Chi). */
  investmentIncome: number;
  investmentExpense: number;
  /** Tổng điều chỉnh đối soát (không tính vào Thu/Chi). */
  adjustments: number;
}

export interface FlowOptions {
  from: Ymd;
  to: Ymd;
  mode: ViewMode;
  viewerId?: string;
}

function addTo(rec: Record<string, number>, key: string, amount: number): void {
  rec[key] = (rec[key] ?? 0) + amount;
}

/**
 * Tổng hợp Thu/Chi theo kỳ (PLAN 5.3, 5.5). Thu nhập = INCOME trừ đầu tư & ADJUSTMENT;
 * Chi tiêu = EXPENSE − REFUND trừ đầu tư. Cho phép Chi âm (TX-10).
 */
export function summarizeFlow(accounts: readonly LedgerAccount[], allTxs: readonly LedgerTx[], opts: FlowOptions): FlowSummary {
  const idx = indexAccounts(accounts);
  const txs = activeTxs(allTxs);
  const byId = new Map(txs.map((t) => [t.id, t]));
  const out: FlowSummary = {
    income: 0, expense: 0, saving: 0, savingRate: null, contributions: {}, contributionTotal: 0, withdrawals: 0,
    netIncome: 0, byCategory: {}, incomeByCategory: {}, investmentIncome: 0, investmentExpense: 0, adjustments: 0,
  };
  const family = opts.mode === "FAMILY";
  const mine = (a?: LedgerAccount) => !!a && a.scope === "PRIVATE" && a.ownerId === opts.viewerId;

  const expenseLines = (t: LedgerTx, sign: 1 | -1) => {
    const lines = t.splits?.length ? t.splits : [{ categoryKey: t.categoryKey ?? "khac", amount: t.amount }];
    for (const l of lines) addTo(out.byCategory, l.categoryKey, sign * l.amount);
    out.expense += sign * t.amount;
  };

  for (const t of txs) {
    if (t.occurredOn < opts.from || t.occurredOn > opts.to) continue;
    const from = t.fromAccountId ? idx.get(t.fromAccountId) : undefined;
    const to = t.toAccountId ? idx.get(t.toAccountId) : undefined;
    switch (t.type) {
      case "ADJUSTMENT": {
        const acc = to ?? from;
        const visible = acc && (family ? acc.scope === "SHARED" : acc.scope === "SHARED" || mine(acc));
        if (visible) out.adjustments += to ? t.amount : -t.amount;
        break;
      }
      case "INCOME": {
        const counts = family ? to?.scope === "SHARED" : mine(to);
        if (!counts) break;
        if (t.isInvestment) out.investmentIncome += t.amount;
        else { out.income += t.amount; addTo(out.incomeByCategory, t.categoryKey ?? "thu-khac", t.amount); }
        break;
      }
      case "EXPENSE": {
        const famPrivate = family && from?.scope === "PRIVATE" && !!t.isFamilyExpense;
        const counts = family ? from?.scope === "SHARED" || famPrivate : mine(from);
        if (!counts) break;
        if (t.isInvestment) { out.investmentExpense += t.amount; break; }
        expenseLines(t, 1);
        if (famPrivate) {
          addTo(out.incomeByCategory, "dong-gop", t.amount);
          out.income += t.amount; // vừa là chi của gia đình, vừa là đóng góp của người trả (PLAN 5.5)
          const who = t.memberId ?? from?.ownerId ?? "unknown";
          addTo(out.contributions, who, t.amount);
          out.contributionTotal += t.amount;
        }
        break;
      }
      case "REFUND": {
        const orig = t.refundOfTxId ? byId.get(t.refundOfTxId) : undefined;
        const origFrom = orig?.fromAccountId ? idx.get(orig.fromAccountId) : undefined;
        const famPrivate = family && !!orig?.isFamilyExpense && origFrom?.scope === "PRIVATE";
        const counts = family ? to?.scope === "SHARED" || famPrivate : mine(to);
        if (!counts) break;
        if (t.isInvestment || orig?.isInvestment) break;
        const cat = t.categoryKey ?? orig?.categoryKey ?? "khac";
        addTo(out.byCategory, cat, -t.amount);
        out.expense -= t.amount;
        if (famPrivate) {
          out.income -= t.amount;
          addTo(out.incomeByCategory, "dong-gop", -t.amount);
          const who = orig?.memberId ?? origFrom?.ownerId ?? "unknown";
          addTo(out.contributions, who, -t.amount);
          out.contributionTotal -= t.amount;
        }
        break;
      }
      case "TRANSFER": {
        if (from?.scope === "PRIVATE" && to?.scope === "SHARED") {
          const who = t.memberId ?? from.ownerId ?? "unknown";
          if (family) {
            addTo(out.incomeByCategory, "dong-gop", t.amount);
            out.income += t.amount; // "Đóng góp quỹ chung" là thu nhập của gia đình
            addTo(out.contributions, who, t.amount);
            out.contributionTotal += t.amount;
          } else if (mine(from)) {
            addTo(out.contributions, who, t.amount);
            out.contributionTotal += t.amount;
          }
        } else if (from?.scope === "SHARED" && to?.scope === "PRIVATE") {
          if (family || mine(to)) out.withdrawals += t.amount;
        }
        break;
      }
      case "REIMBURSEMENT":
        break;
    }
  }
  out.saving = out.income - out.expense;
  out.savingRate = out.income > 0 ? out.saving / out.income : null;
  out.netIncome = out.income - out.withdrawals;
  return out;
}

// ───────────────────────── Tài sản ròng ─────────────────────────

export interface NetWorth {
  assets: number;
  debts: number;
  net: number;
  receivable: number;
  byType: Partial<Record<AccountType, number>>;
}

/**
 * Tổng tài sản ròng = tài sản − nợ (PLAN 5.4). `valuations`: giá trị hiện hành cả khoản (VNĐ) của tài sản có định giá
 * (vàng, cổ phiếu, BĐS…) — thay cho giá vốn. Sổ tiết kiệm chỉ tính gốc.
 */
export function computeNetWorth(
  accounts: readonly LedgerAccount[], balances: Balances, valuations: Readonly<Record<string, number>> = {},
): NetWorth {
  const nw: NetWorth = { assets: 0, debts: 0, net: 0, receivable: 0, byType: {} };
  for (const a of accounts) {
    const bal = balances.money[a.id] ?? 0;
    if (isLiability(a)) {
      nw.debts += -bal;
      addType(nw, a.type, bal);
    } else {
      const v = a.type !== "SAVINGS_DEPOSIT" && valuations[a.id] !== undefined ? valuations[a.id] : bal;
      nw.assets += v;
      addType(nw, a.type, v);
      if (a.type === "RECEIVABLE") nw.receivable += v;
    }
  }
  nw.net = nw.assets - nw.debts;
  return nw;
}

function addType(nw: NetWorth, type: AccountType, v: number): void {
  nw.byType[type] = (nw.byType[type] ?? 0) + v;
}

/** Số tiền trong ví/TK thanh khoản (tiền mặt, ngân hàng, ví điện tử) — dùng cho Runway. */
export function liquidBalance(accounts: readonly LedgerAccount[], balances: Balances): number {
  return accounts
    .filter((a) => a.type === "CASH" || a.type === "BANK" || a.type === "EWALLET")
    .reduce((s, a) => s + Math.max(balances.money[a.id] ?? 0, 0), 0);
}

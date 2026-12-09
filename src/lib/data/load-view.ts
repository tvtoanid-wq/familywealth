import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AccountType } from "@/lib/core/accounts";
import type { LedgerTx, TxType, ViewMode } from "@/lib/core/ledger";
import { buildView, type View, type ViewAccount, type ViewInput } from "@/lib/core/view";
import { DEFAULT_CATEGORIES, fold, type CategoryDef, type JarCode } from "@/lib/core/quickadd/keywords";
import { DEFAULT_JAR_PERCENTS, type JarPercents } from "@/lib/core/jars";
import type { QuickAddAccount } from "@/lib/core/quickadd/parser";
import type { LoanMethod } from "@/lib/core/loans";
import type { TxNames } from "@/components/app/TxItem";
import { groupOfCategoryName } from "@/lib/core/category-groups";
import { summarizeFlow } from "@/lib/core/ledger";
import { addDays, addMonths, parseYmd, toYmd, type Ymd } from "@/lib/core/ymd";

export interface LoadedData {
  /** Dựng View cho chế độ xem (Gia đình / Của tôi) từ cùng một lần nạp. */
  viewFor: (mode: ViewMode) => View;
  input: ViewInput;
  names: TxNames;
  quickAccounts: QuickAddAccount[];
  categories: CategoryDef[];
  memory: Record<string, { accountId: string }>;
  defaultAccountId: string | null;
  today: Ymd;
  members: { id: string; name: string }[];
  groupOfCategory: Record<string, string>;
  groupBudgets: Record<string, number>;
  closedMonths: string[];
  closings: { month: string; scope: string; status: string; mine: boolean }[];
  firstMonth: string;
  staleWallets: { id: string; name: string; days: number }[];
  weekExpense: number;
}

type Row = Record<string, unknown>;
const num = (v: unknown): number => Number(v ?? 0);
const str = (v: unknown): string => String(v ?? "");

/** Ngày hôm nay theo giờ Việt Nam. */
export function todayVn(now = new Date()): Ymd {
  return new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10) as Ymd;
}

/** Nạp toàn bộ dữ liệu của gia đình (đã qua RLS) và dựng "bức tranh" cho mọi màn hình. */
export async function loadFamilyData(p: { familyId: string; userId: string; defaultAccountId: string | null }): Promise<LoadedData> {
  const sb = await createSupabaseServerClient();
  const today = todayVn();
  const { y } = parseYmd(today);
  const since = addMonths(toYmd(y, 1, 1), -1); // đủ cho năm nay + so sánh tháng trước
  const f = p.familyId;

  const [fam, bal, accs, txr, cats, goals, earm, events, rules, vals, loansS, jars, mem, mbr, gb, cl] = await Promise.all([
    sb.from("families").select("budget_start_day").eq("id", f).maybeSingle(),
    sb.from("v_account_balances").select("account_id,name,account_type,visibility,owner_user_id,balance,quantity").eq("family_id", f),
    sb.from("accounts").select("id,location,loan_principal,interest_rate,term_months,opened_on,repay_method,archived,maturity_on,due_day,created_at,last_reconciled_on").eq("family_id", f).is("deleted_at", null),
    sb.from("v_transactions").select("*").eq("family_id", f).gte("occurred_on", since).order("occurred_on", { ascending: false }).limit(5000),
    sb.from("categories").select("id,name,kind,jar_code,system_key").eq("family_id", f).is("deleted_at", null),
    sb.from("savings_goals").select("id,name,target,starts_on,due_on,hold_method,account_id").eq("family_id", f).is("deleted_at", null).is("completed_at", null),
    sb.from("goal_earmarks").select("goal_id,amount").eq("family_id", f).is("deleted_at", null),
    sb.from("events").select("id,name,budget,starts_on,ends_on").eq("family_id", f).is("deleted_at", null),
    sb.from("recurring_rules").select("id,kind,name,amount,next_due_on").eq("family_id", f).is("deleted_at", null).eq("active", true),
    sb.from("asset_valuations").select("account_id,estimated_value,valued_on").eq("family_id", f).is("deleted_at", null).order("valued_on", { ascending: false }),
    sb.from("loan_schedules").select("loan_account_id,status").eq("family_id", f).eq("status", "PAID"),
    sb.from("jars_config").select("*").eq("family_id", f).maybeSingle(),
    sb.from("quick_add_memory").select("keyword,category_id,account_id,user_id").eq("family_id", f),
    sb.from("family_members").select("user_id,display_name").eq("family_id", f).is("left_at", null).order("joined_at"),
    sb.from("group_budgets").select("group_key,amount").eq("family_id", f),
    sb.from("month_closings").select("month,scope,status,scope_user_id").eq("family_id", f),
  ]);

  const failed = [fam, bal, accs, txr, cats, goals, earm, events, rules, vals, loansS, jars, mem, mbr, gb, cl].find((r) => r.error);
  if (failed?.error) throw new Error(`Không nạp được dữ liệu: ${failed.error.message}`);

  const extra = new Map<string, Row>((accs.data ?? []).map((r) => [str(r.id), r as Row]));
  const accounts: ViewAccount[] = (bal.data ?? []).map((r) => ({
    id: str(r.account_id), type: r.account_type as AccountType, scope: r.visibility as "SHARED" | "PRIVATE",
    ownerId: str(r.owner_user_id), name: str(r.name), place: str(extra.get(str(r.account_id))?.location),
  }));
  const balances = { money: {} as Record<string, number>, quantity: {} as Record<string, number> };
  for (const r of bal.data ?? []) { balances.money[str(r.account_id)] = num(r.balance); balances.quantity[str(r.account_id)] = num(r.quantity); }

  // Danh mục thật + từ khóa kế thừa từ bộ mặc định theo tên
  const defByName = new Map(DEFAULT_CATEGORIES.map((c) => [fold(c.name), c]));
  const categories: CategoryDef[] = (cats.data ?? []).filter((c) => c.system_key == null).map((c) => {
    const d = defByName.get(fold(str(c.name)));
    return { key: str(c.id), name: str(c.name), type: c.kind as "EXPENSE" | "INCOME", jar: (c.jar_code as JarCode | null) ?? d?.jar, keywords: d?.keywords ?? [fold(str(c.name))] };
  });
  const jarByCat = new Map((cats.data ?? []).map((c) => [str(c.id), (c.jar_code as JarCode | null) ?? undefined]));
  const catName: Record<string, string> = {};
  for (const c of cats.data ?? []) catName[str(c.id)] = str(c.name);
  catName.OPENING = "Số dư đầu kỳ";

  // Dòng danh mục
  const ids = (txr.data ?? []).map((t) => str(t.id));
  const linesBy = new Map<string, { categoryKey: string; amount: number }[]>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await sb.from("transaction_lines").select("transaction_id,category_id,amount").in("transaction_id", ids.slice(i, i + 200));
    for (const l of data ?? []) {
      const k = str(l.transaction_id); const a = linesBy.get(k) ?? [];
      a.push({ categoryKey: str(l.category_id), amount: num(l.amount) }); linesBy.set(k, a);
    }
  }

  // TK Riêng của người khác: giữ chỗ ẩn để vẫn tính "chi cho cả nhà"
  const hiddenByOwner = new Map<string, string>();
  const hidden = (name: string): string => {
    let id = hiddenByOwner.get(name);
    if (!id) {
      id = `hidden:${name}`; hiddenByOwner.set(name, id);
      accounts.push({ id, type: "BANK", scope: "PRIVATE", ownerId: `other:${name}`, name: "TK riêng", place: "", hidden: true });
    }
    return id;
  };

  const txs: LedgerTx[] = (txr.data ?? []).map((t) => {
    const lines = linesBy.get(str(t.id)) ?? [];
    const type = t.tx_type as TxType;
    const from = (t.from_account_id as string | null) ?? (t.from_private_owner_name ? hidden(str(t.from_private_owner_name)) : null);
    const to = (t.to_account_id as string | null) ?? (t.to_private_owner_name ? hidden(str(t.to_private_owner_name)) : null);
    return {
      id: str(t.id), clientId: str(t.client_id), type, occurredOn: str(t.occurred_on) as Ymd, amount: num(t.amount),
      fromAccountId: from, toAccountId: to,
      categoryKey: type === "ADJUSTMENT" ? "OPENING" : lines.length === 1 ? lines[0].categoryKey : lines[0]?.categoryKey ?? null,
      splits: lines.length > 1 ? lines : undefined,
      isInvestment: !!t.is_investment, isFamilyExpense: !!t.is_family_expense, refundOfTxId: (t.refund_of_tx_id as string | null) ?? null,
      quantityDelta: t.quantity_delta == null ? null : num(t.quantity_delta), eventId: (t.event_id as string | null) ?? null,
      memberId: (t.created_by as string | null) ?? null, paidById: (t.paid_by_user_id as string | null) ?? (t.created_by as string | null) ?? null, note: (t.note as string | null) ?? null,
    };
  });

  const accName: Record<string, string> = {};
  for (const a of accounts) if (!a.hidden) accName[a.id] = a.name;
  const valuations: Record<string, number> = {};
  for (const v of vals.data ?? []) if (!(str(v.account_id) in valuations)) valuations[str(v.account_id)] = num(v.estimated_value);

  const earmarked = new Map<string, number>();
  for (const e of earm.data ?? []) earmarked.set(str(e.goal_id), (earmarked.get(str(e.goal_id)) ?? 0) + num(e.amount));
  const paidBy = new Map<string, number>();
  for (const l of loansS.data ?? []) paidBy.set(str(l.loan_account_id), (paidBy.get(str(l.loan_account_id)) ?? 0) + 1);

  const j = jars.data;
  const jarPercents: JarPercents = j ? { NEC: num(j.nec_pct), FFA: num(j.ffa_pct), LTSS: num(j.ltss_pct), EDU: num(j.edu_pct), PLAY: num(j.play_pct), GIVE: num(j.give_pct) } : DEFAULT_JAR_PERCENTS;
  const incomeFlows = txs.filter((t) => t.type === "INCOME").length;

  // Sắp đến hạn: sổ tiết kiệm đáo hạn, thẻ tín dụng
  const extraUpcoming: ViewInput["extraUpcoming"] = [];
  for (const a of accounts) {
    const x = extra.get(a.id);
    if (!x || a.hidden) continue;
    if (a.type === "SAVINGS_DEPOSIT" && x.maturity_on) extraUpcoming.push({ label: `Sổ tiết kiệm ${a.name} đáo hạn`, dueOn: str(x.maturity_on) as Ymd, amount: Math.max(balances.money[a.id] ?? 0, 0) });
    if (a.type === "CREDIT_CARD" && x.due_day) {
      const dd = num(x.due_day); const { y: ty, m: tm, d: td } = parseYmd(today);
      const mk = (yy: number, mm: number) => toYmd(yy, mm, Math.min(dd, new Date(Date.UTC(yy, mm, 0)).getUTCDate()));
      let due = mk(ty, tm); if (td > dd) { const n = addMonths(toYmd(ty, tm, 1), 1); const p2 = parseYmd(n); due = mk(p2.y, p2.m); }
      extraUpcoming.push({ label: `Thẻ ${a.name} đến hạn thanh toán`, dueOn: due, amount: Math.max(-(balances.money[a.id] ?? 0), 0) });
    }
  }
  // Ví lâu chưa đối soát (>30 ngày kể từ lần đối soát hoặc ngày tạo)
  const staleWallets = accounts.filter((a) => !a.hidden && a.scope === "SHARED" && ["CASH", "BANK", "EWALLET"].includes(a.type)).flatMap((a) => {
    const x = extra.get(a.id); if (!x) return [];
    const ref = str(x.last_reconciled_on) || str(x.created_at).slice(0, 10);
    const days = Math.round((Date.parse(today) - Date.parse(ref)) / 86400000);
    return days > 30 ? [{ id: a.id, name: a.name, days }] : [];
  });
  const wd = new Date(`${today}T00:00:00Z`).getUTCDay();
  const weekStart = addDays(today, -((wd + 6) % 7));
  const weekExpense = summarizeFlow(accounts, txs, { from: weekStart, to: today, mode: "FAMILY" }).expense;

  const input: ViewInput = {
    today, mode: "FAMILY", viewerId: p.userId, accounts, balances, txs, valuations,
    bills: (rules.data ?? []).filter((r) => r.kind === "BILL").map((r) => ({ name: str(r.name), amount: num(r.amount), dueOn: str(r.next_due_on) as Ymd, paid: false })),
    goals: (goals.data ?? []).map((g) => ({
      id: str(g.id), name: str(g.name), target: num(g.target), startOn: str(g.starts_on) as Ymd, deadline: str(g.due_on) as Ymd,
      current: g.hold_method === "ACCOUNT" ? Math.max(balances.money[str(g.account_id)] ?? 0, 0) : earmarked.get(str(g.id)) ?? 0,
      via: g.hold_method === "ACCOUNT" ? accName[str(g.account_id)] ?? "Tài khoản riêng" : "Đánh dấu trong quỹ",
    })),
    events: (events.data ?? []).map((e) => ({ id: str(e.id), name: str(e.name), budget: num(e.budget), from: str(e.starts_on) as Ymd, to: str(e.ends_on) as Ymd, saved: 0 })),
    loans: accounts.filter((a) => a.type === "LOAN").flatMap((a) => {
      const x = extra.get(a.id);
      if (!x || !x.loan_principal || !x.term_months || !x.opened_on) return [];
      return [{ accountId: a.id, principal: num(x.loan_principal), annualRatePct: num(x.interest_rate), months: num(x.term_months), method: (x.repay_method as LoanMethod) ?? "OTHER", startOn: str(x.opened_on) as Ymd, paidPeriods: paidBy.get(a.id) ?? 0 }];
    }),
    extraUpcoming,
    budgetStartDay: num(fam.data?.budget_start_day) || 1,
    plannedIncome: null,
    jarPercents,
    rollover: undefined,
    jarOf: (k) => jarByCat.get(k),
    monthsOfData: incomeFlows > 0 ? Math.max(1, new Set(txs.map((t) => t.occurredOn.slice(0, 7))).size) : 0,
  };

  const memory: Record<string, { accountId: string }> = {};
  for (const m of mem.data ?? []) if (m.account_id && (m.user_id == null || m.user_id === p.userId)) memory[str(m.category_id)] = { accountId: str(m.account_id) };

  const groupOfCategory: Record<string, string> = {};
  for (const c of cats.data ?? []) groupOfCategory[str(c.id)] = groupOfCategoryName(str(c.name));
  const groupBudgets: Record<string, number> = {};
  for (const g of gb.data ?? []) groupBudgets[str(g.group_key)] = num(g.amount);

  return {
    closedMonths: (cl.data ?? []).filter((c) => c.scope === "SHARED" && c.status === "CLOSED").map((c) => str(c.month).slice(0, 7)),
    closings: (cl.data ?? []).map((c) => ({ month: str(c.month).slice(0, 7), scope: str(c.scope), status: str(c.status), mine: c.scope_user_id === p.userId })),
    firstMonth: [...extra.values()].reduce((m, x) => { const c = str(x.created_at).slice(0, 7); return c && c < m ? c : m; }, today.slice(0, 7)),
    staleWallets, weekExpense,
    members: (mbr.data ?? []).map((m) => ({ id: str(m.user_id), name: str(m.display_name) })), groupOfCategory, groupBudgets,
    viewFor: (mode) => buildView({ ...input, mode }), input, names: { accounts: accName, categories: catName, members: Object.fromEntries((mbr.data ?? []).map((m) => [str(m.user_id), str(m.display_name)])) },
    quickAccounts: accounts.filter((a) => !a.hidden).map((a) => ({ id: a.id, name: a.name, type: a.type })),
    categories, memory, defaultAccountId: p.defaultAccountId, today,
  };
}

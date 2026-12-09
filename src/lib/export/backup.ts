import { z } from "zod";
import type { LoadedData } from "@/lib/data/load-view";

export const BACKUP_VERSION = 1;

const Tx = z.object({
  clientId: z.string().uuid(), type: z.enum(["INCOME", "EXPENSE", "TRANSFER", "REIMBURSEMENT", "REFUND"]),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), amount: z.number().int().positive(),
  fromAccountId: z.string().uuid().nullable(), toAccountId: z.string().uuid().nullable(),
  lines: z.array(z.object({ categoryId: z.string().uuid(), amount: z.number().int().positive() })),
  isFamilyExpense: z.boolean(), note: z.string().nullable(),
});
export const BackupSchema = z.object({
  schema_version: z.literal(BACKUP_VERSION),
  exported_at: z.string(), family_name: z.string(), mode: z.enum(["FAMILY", "MINE"]),
  accounts: z.array(z.object({ id: z.string().uuid(), name: z.string(), type: z.string(), scope: z.enum(["SHARED", "PRIVATE"]), place: z.string() })),
  categories: z.array(z.object({ id: z.string().uuid(), name: z.string(), kind: z.enum(["EXPENSE", "INCOME"]) })),
  transactions: z.array(Tx),
  goals: z.array(z.object({ id: z.string(), name: z.string(), target: z.number(), deadline: z.string() })),
  events: z.array(z.object({ id: z.string(), name: z.string(), budget: z.number() })),
});
export type Backup = z.infer<typeof BackupSchema>;

/** Sao lưu đúng phần dữ liệu người xuất được xem (Chung + Riêng của mình). Không có số tài khoản đầy đủ/PIN/mật khẩu. */
export function buildBackup(d: LoadedData, p: { familyName: string; mode: "FAMILY" | "MINE"; now: string }): Backup {
  const v = d.viewFor(p.mode);
  const ids = new Set(v.visible.map((a) => a.id));
  const kinds = new Map(d.categories.map((c) => [c.key, c.type]));
  return {
    schema_version: BACKUP_VERSION, exported_at: p.now, family_name: p.familyName, mode: p.mode,
    accounts: v.visible.map((a) => ({ id: a.id, name: a.name, type: a.type, scope: a.scope, place: a.place })),
    categories: d.categories.map((c) => ({ id: c.key, name: c.name, kind: c.type })),
    transactions: d.input.txs.filter((t) => t.type !== "ADJUSTMENT" && t.clientId && ((t.fromAccountId && ids.has(t.fromAccountId)) || (t.toAccountId && ids.has(t.toAccountId))))
      .map((t) => ({
        clientId: t.clientId!, type: t.type as Exclude<typeof t.type, "ADJUSTMENT">, occurredOn: t.occurredOn, amount: t.amount,
        fromAccountId: t.fromAccountId && ids.has(t.fromAccountId) ? t.fromAccountId : null, toAccountId: t.toAccountId && ids.has(t.toAccountId) ? t.toAccountId : null,
        lines: (t.splits ?? (t.categoryKey && kinds.has(t.categoryKey) ? [{ categoryKey: t.categoryKey, amount: t.amount }] : [])).map((l) => ({ categoryId: l.categoryKey, amount: l.amount })),
        isFamilyExpense: !!t.isFamilyExpense, note: t.note ?? null,
      })),
    goals: v.goals.map((g) => ({ id: g.id, name: g.name, target: g.target, deadline: g.deadline })),
    events: v.events.map((e) => ({ id: e.id, name: e.name, budget: e.budget })),
  };
}

export interface RestorePreview {
  ok: boolean; errors: string[];
  counts: { accounts: number; categories: number; transactions: number; goals: number; events: number };
  /** Giao dịch sẽ được thêm lại (chưa có trong gia đình theo client_id, ví nguồn/đích còn tồn tại, người khôi phục có quyền). */
  toRestore: number; skippedExisting: number; skippedUnknownAccount: number;
}

export const RESTORE_PHRASE = "KHÔI PHỤC";

/** Kiểm tra hợp lệ + xem trước. Khôi phục chỉ THÊM giao dịch còn thiếu (không ghi đè dữ liệu đang có). */
export function previewRestore(raw: unknown, existingClientIds: ReadonlySet<string>, knownAccountIds: ReadonlySet<string>, knownCategoryIds: ReadonlySet<string>): { preview: RestorePreview; backup: Backup | null } {
  const parsed = BackupSchema.safeParse(raw);
  const empty = { accounts: 0, categories: 0, transactions: 0, goals: 0, events: 0 };
  if (!parsed.success) {
    const v = (raw as { schema_version?: unknown } | null)?.schema_version;
    return { backup: null, preview: { ok: false, errors: [v !== undefined && v !== BACKUP_VERSION ? `Phiên bản sao lưu ${String(v)} chưa được hỗ trợ` : "Tệp không đúng định dạng sao lưu của Ví Nhà Mình"], counts: empty, toRestore: 0, skippedExisting: 0, skippedUnknownAccount: 0 } };
  }
  const b = parsed.data;
  let toRestore = 0, skippedExisting = 0, skippedUnknownAccount = 0;
  const errors: string[] = [];
  for (const t of b.transactions) {
    const sum = t.lines.reduce((s, l) => s + l.amount, 0);
    if (t.lines.length && sum !== t.amount) { errors.push(`Giao dịch ${t.clientId.slice(0, 8)}: tổng các dòng danh mục ≠ số tiền`); continue; }
    if (existingClientIds.has(t.clientId)) { skippedExisting++; continue; }
    const accOk = [t.fromAccountId, t.toAccountId].every((a) => a === null || knownAccountIds.has(a)) && (t.fromAccountId || t.toAccountId);
    const catOk = t.lines.every((l) => knownCategoryIds.has(l.categoryId));
    if (!accOk || !catOk) { skippedUnknownAccount++; continue; }
    toRestore++;
  }
  return { backup: b, preview: { ok: errors.length === 0, errors, counts: { accounts: b.accounts.length, categories: b.categories.length, transactions: b.transactions.length, goals: b.goals.length, events: b.events.length }, toRestore, skippedExisting, skippedUnknownAccount } };
}

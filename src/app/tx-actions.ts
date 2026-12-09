"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";
import { isValidYmd } from "@/lib/core/ymd";
import { MAX_VND } from "@/lib/core/money";

const uuid = z.string().uuid();
const SaveSchema = z.object({
  clientId: uuid,
  kind: z.enum(["INCOME", "EXPENSE", "TRANSFER", "REIMBURSEMENT", "REFUND"]),
  amount: z.number().int().positive().max(MAX_VND),
  date: z.string().refine(isValidYmd, "Ngày không hợp lệ"),
  accountId: uuid.nullable(),
  fromAccountId: uuid.nullable(),
  toAccountId: uuid.nullable(),
  categoryId: uuid.nullable(),
  counterparty: z.string().trim().max(60).nullable(),
  familyExpense: z.boolean(),
  note: z.string().trim().max(200).nullable(),
  keyword: z.string().trim().max(60).nullable(),
  offline: z.boolean().optional(),
  paidBy: uuid.nullable().optional(),
});
export type SaveTxInput = z.infer<typeof SaveSchema>;
export type TxResult = { ok: true } | { ok: false; error: string };

const MSG: Record<string, string> = {
  NOT_AUTHENTICATED: "Phiên đăng nhập đã hết, vui lòng đăng nhập lại",
  MONTH_CLOSED: "Tháng này đã chốt sổ — cần người quản lý mở lại sổ mới thêm/sửa/xóa được",
  PAYER_NOT_MEMBER: "Người chi không thuộc gia đình",
};

/** Lưu 1 giao dịch (+ dòng danh mục) nguyên tử qua RPC create_transaction. Gửi lại cùng clientId không tạo trùng. */
export async function saveTransactionAction(raw: SaveTxInput): Promise<TxResult> {
  const s = await requireMember();
  const parsed = SaveSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ" };
  const i = parsed.data;
  const familyId = s.membership.familyId;
  const sb = await createSupabaseServerClient();

  let from: string | null = null, to: string | null = null;
  let lines: { category_id: string; amount: number }[] = [];
  let receivableId: string | null = null;

  switch (i.kind) {
    case "EXPENSE":
      if (!i.accountId) return { ok: false, error: "Chọn ví chi tiền" };
      if (!i.categoryId) return { ok: false, error: "Chọn danh mục" };
      from = i.accountId; lines = [{ category_id: i.categoryId, amount: i.amount }]; break;
    case "INCOME":
      if (!i.accountId) return { ok: false, error: "Chọn ví nhận tiền" };
      if (!i.categoryId) return { ok: false, error: "Chọn nguồn thu" };
      to = i.accountId; lines = [{ category_id: i.categoryId, amount: i.amount }]; break;
    case "REFUND":
      if (!i.accountId || !i.categoryId) return { ok: false, error: "Chọn ví và danh mục được hoàn" };
      to = i.accountId; lines = [{ category_id: i.categoryId, amount: i.amount }]; break;
    case "TRANSFER":
      if (!i.fromAccountId || !i.toAccountId) return { ok: false, error: "Chọn ví chuyển đi và ví nhận" };
      if (i.fromAccountId === i.toAccountId) return { ok: false, error: "Hai ví phải khác nhau" };
      from = i.fromAccountId; to = i.toAccountId; break;
    case "REIMBURSEMENT": {
      if (!i.accountId) return { ok: false, error: "Chọn ví chi tiền" };
      const who = i.counterparty?.trim();
      if (!who) return { ok: false, error: "Nhập tên người nợ" };
      const found = await sb.from("accounts").select("id").eq("family_id", familyId).eq("account_type", "RECEIVABLE").eq("debtor_name", who).is("deleted_at", null).limit(1).maybeSingle();
      receivableId = (found.data?.id as string | undefined) ?? null;
      if (!receivableId) {
        const created = await sb.rpc("create_account_with_opening", {
          p_family_id: familyId, p_account: { name: `Phải thu: ${who}`, account_type: "RECEIVABLE", location: "Sổ nợ", visibility: "SHARED", debtor_name: who },
          p_opening_amount: 0, p_opening_on: i.date, p_quantity: null, p_client_id: null,
        });
        if (created.error) return { ok: false, error: "Chưa tạo được khoản phải thu" };
        receivableId = created.data as string;
      }
      from = i.accountId; to = receivableId; break;
    }
  }

  const { error } = await sb.rpc("create_transaction", {
    p_family_id: familyId,
    p_tx: {
      client_id: i.clientId, tx_type: i.kind, occurred_on: i.date, amount: i.amount,
      from_account_id: from, to_account_id: to, is_family_expense: i.kind === "EXPENSE" && i.familyExpense, paid_by_user_id: i.paidBy ?? null,
      note: i.note, source: i.offline ? "OFFLINE" : "QUICK_ADD",
    },
    p_lines: lines,
  });
  if (error) return { ok: false, error: MSG[error.message] ?? "Chưa lưu được giao dịch, vui lòng thử lại" };

  const memAccount = i.accountId ?? from;
  if (i.keyword && i.categoryId && memAccount) {
    await sb.rpc("bump_quick_add_memory", { p_family_id: familyId, p_keyword: i.keyword.toLowerCase(), p_category_id: i.categoryId, p_account_id: memAccount });
  }
  return { ok: true };
}

/** Xóa mềm (có thể khôi phục từ nhật ký). */
export async function deleteTransactionAction(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireMember();
  if (!uuid.safeParse(id).success) return { ok: false, error: "Giao dịch không hợp lệ" };
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb.from("transactions").update({ deleted_at: new Date().toISOString() }).eq("id", id).select("id");
  if (error?.message?.includes("MONTH_CLOSED")) return { ok: false, error: MSG.MONTH_CLOSED };
  if (error || !data?.length) return { ok: false, error: "Không xóa được giao dịch này" };
  return { ok: true };
}

const EditSchema = z.object({ occurredOn: z.string().refine(isValidYmd, "Ngày không hợp lệ"), note: z.string().trim().max(200) });
/** Sửa ngày và ghi chú (sửa số tiền/ví/danh mục: xóa rồi nhập lại, để sổ cái luôn khớp). */
export async function updateTransactionAction(id: string, raw: { occurredOn: string; note: string }): Promise<{ ok: boolean; error?: string }> {
  await requireMember();
  const p = EditSchema.safeParse(raw);
  if (!uuid.safeParse(id).success || !p.success) return { ok: false, error: p.success ? "Giao dịch không hợp lệ" : p.error.issues[0]?.message };
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb.from("transactions").update({ occurred_on: p.data.occurredOn, note: p.data.note || null }).eq("id", id).select("id");
  if (error?.message?.includes("MONTH_CLOSED")) return { ok: false, error: MSG.MONTH_CLOSED };
  if (error || !data?.length) return { ok: false, error: "Không sửa được giao dịch này" };
  return { ok: true };
}

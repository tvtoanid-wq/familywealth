"use server";
import { z } from "zod";
import { getAppData } from "@/lib/data/app-data";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildClosingSnapshot } from "@/lib/core/snapshot";

const Input = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), scope: z.enum(["SHARED", "PRIVATE"]), checklist: z.record(z.string(), z.boolean()).optional() });
const MSG: Record<string, string> = {
  NOT_ENDED: "Tháng này chưa kết thúc nên chưa chốt được", ALREADY_CLOSED: "Tháng này đã chốt rồi", PREVIOUS_OPEN: "Cần chốt các tháng trước trước",
  ONLY_ADMIN_CAN_CLOSE: "Chỉ người quản lý chốt phần Chung", ONLY_ADMIN_CAN_REOPEN: "Chỉ người quản lý mở lại sổ phần Chung", NOT_CLOSED: "Tháng này chưa chốt",
};
type R = { ok: true } | { ok: false; error: string };

export async function closeMonthAction(raw: z.infer<typeof Input>): Promise<R> {
  const p = Input.safeParse(raw);
  if (!p.success) return { ok: false, error: "Dữ liệu chưa hợp lệ" };
  const { s, m, data } = await getAppData();
  const snap = buildClosingSnapshot({ month: p.data.month, scope: p.data.scope, viewerId: s.userId, today: data.today, accounts: data.input.accounts, balancesNow: data.input.balances, txs: data.input.txs, valuations: data.input.valuations });
  const sb = await createSupabaseServerClient();
  const { error } = await sb.rpc("close_month", { p_family_id: m.familyId, p_month: `${p.data.month}-01`, p_scope: p.data.scope, p_checklist: p.data.checklist ?? {}, p_snapshot: snap });
  return error ? { ok: false, error: MSG[error.message] ?? "Chưa chốt được, vui lòng thử lại" } : { ok: true };
}

export async function reopenMonthAction(raw: { month: string; scope: "SHARED" | "PRIVATE" }): Promise<R> {
  const p = Input.pick({ month: true, scope: true }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Dữ liệu chưa hợp lệ" };
  const { m } = await getAppData();
  const sb = await createSupabaseServerClient();
  const { error } = await sb.rpc("reopen_month", { p_family_id: m.familyId, p_month: `${p.data.month}-01`, p_scope: p.data.scope });
  return error ? { ok: false, error: MSG[error.message] ?? "Chưa mở lại được" } : { ok: true };
}

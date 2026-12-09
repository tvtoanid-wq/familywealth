"use server";
import { randomUUID } from "node:crypto";
import { getAppData } from "@/lib/data/app-data";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { previewRestore, RESTORE_PHRASE, type RestorePreview } from "@/lib/export/backup";

export type RestoreResult = { preview: RestorePreview; restored?: number; error?: string };

/** Kiểm tra (apply=false) hoặc khôi phục (apply=true, phải gõ đúng cụm xác nhận). Chỉ THÊM giao dịch còn thiếu, không ghi đè. */
export async function restoreBackupAction(json: string, apply: boolean, phrase: string): Promise<RestoreResult> {
  const { s, m, data } = await getAppData();
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { raw = null; }
  const accScope = new Map(data.input.accounts.filter((a) => !a.hidden).map((a) => [a.id, a]));
  // Dữ liệu Chung: chỉ ADMIN được khôi phục; Riêng: chỉ của chính mình (v_account_balances đã lọc)
  const allowed = new Set([...accScope.values()].filter((a) => a.scope === "PRIVATE" ? a.ownerId === s.userId : m.role === "ADMIN").map((a) => a.id));
  const catIds = new Set(data.categories.map((c) => c.key));
  const existing = new Set(data.input.txs.map((t) => t.clientId).filter((x): x is string => !!x));
  const { preview, backup } = previewRestore(raw, existing, allowed, catIds);
  if (!apply) return { preview };
  if (!backup || !preview.ok) return { preview, error: "Tệp chưa hợp lệ" };
  if (phrase.trim() !== RESTORE_PHRASE) return { preview, error: `Gõ đúng "${RESTORE_PHRASE}" để xác nhận` };
  const sb = await createSupabaseServerClient();
  let restored = 0;
  for (const t of backup.transactions) {
    if (existing.has(t.clientId)) continue;
    if (![t.fromAccountId, t.toAccountId].every((a) => a === null || allowed.has(a))) continue;
    if (!t.lines.every((l) => catIds.has(l.categoryId))) continue;
    const { error } = await sb.rpc("create_transaction", {
      p_family_id: m.familyId,
      p_tx: { client_id: t.clientId || randomUUID(), tx_type: t.type, occurred_on: t.occurredOn, amount: t.amount, from_account_id: t.fromAccountId, to_account_id: t.toAccountId, is_family_expense: t.isFamilyExpense, note: t.note, source: "SYSTEM" },
      p_lines: t.lines.map((l) => ({ category_id: l.categoryId, amount: l.amount })),
    });
    if (!error) restored++;
  }
  return { preview, restored };
}

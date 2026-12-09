"use server";
import { z } from "zod";
import { requireMember } from "@/lib/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GROUP_BY_KEY } from "@/lib/core/category-groups";
import { MAX_VND } from "@/lib/core/money";

const Schema = z.record(z.string(), z.number().int().min(0).max(MAX_VND).nullable());

/** Đặt ngân sách tháng cho từng nhóm (chỉ ADMIN). Ô trống (null) = bỏ ngân sách nhóm đó. */
export async function saveGroupBudgetsAction(raw: Record<string, number | null>): Promise<{ ok: boolean; error?: string }> {
  const s = await requireMember();
  if (s.membership.role !== "ADMIN") return { ok: false, error: "Chỉ người quản lý được đặt ngân sách" };
  const p = Schema.safeParse(raw);
  if (!p.success || Object.keys(p.data).some((k) => !GROUP_BY_KEY[k])) return { ok: false, error: "Dữ liệu chưa hợp lệ" };
  const sb = await createSupabaseServerClient();
  const f = s.membership.familyId;
  const set = Object.entries(p.data).filter(([, v]) => v !== null).map(([k, v]) => ({ family_id: f, group_key: k, amount: v as number, created_by: s.userId }));
  const clear = Object.entries(p.data).filter(([, v]) => v === null).map(([k]) => k);
  if (set.length) { const { error } = await sb.from("group_budgets").upsert(set, { onConflict: "family_id,group_key" }); if (error) return { ok: false, error: "Chưa lưu được, vui lòng thử lại" }; }
  if (clear.length) { const { error } = await sb.from("group_budgets").delete().eq("family_id", f).in("group_key", clear); if (error) return { ok: false, error: "Chưa lưu được, vui lòng thử lại" }; }
  return { ok: true };
}

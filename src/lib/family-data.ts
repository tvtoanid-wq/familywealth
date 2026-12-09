import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AccountType } from "@/lib/core/accounts";
import type { AddedAccount, AddedRecurring } from "@/app/onboarding/wizard/actions";

/** Các Account người dùng nhìn thấy kèm số dư (dùng cho wizard & cài đặt). */
export async function listVisibleAccounts(familyId: string): Promise<AddedAccount[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("v_account_balances")
    .select("account_id, name, account_type, visibility, balance")
    .eq("family_id", familyId)
    .order("name");
  return (data ?? []).map((r) => ({
    id: r.account_id as string,
    name: r.name as string,
    type: r.account_type as AccountType,
    visibility: r.visibility as "SHARED" | "PRIVATE",
    balance: Number(r.balance ?? 0),
  }));
}

export async function listRecurring(familyId: string): Promise<AddedRecurring[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("recurring_rules")
    .select("id, kind, name, amount, day_of_month, next_due_on")
    .eq("family_id", familyId).is("deleted_at", null).order("day_of_month");
  return (data ?? []).map((r) => ({
    id: r.id as string, kind: r.kind as "BILL" | "INCOME", name: r.name as string,
    amount: Number(r.amount), day: Number(r.day_of_month), nextDue: r.next_due_on as string,
  }));
}

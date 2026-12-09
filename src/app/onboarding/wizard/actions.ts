"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";
import { ACCOUNT_TYPES, buildAccountInput, signedOpening, type AccountType } from "@/lib/core/accounts";
import { parseVndInput } from "@/lib/core/money";
import { nextDueOn } from "@/lib/core/recurring";
import { todayInVietnam } from "@/lib/core/dates";

export type AddedAccount = { id: string; name: string; type: AccountType; balance: number; visibility: "SHARED" | "PRIVATE" };
export type AddAccountResult = { ok: true; account: AddedAccount } | { ok: false; errors: Record<string, string> };

export async function saveBudgetAction(input: { model: string; startDay: number }): Promise<{ error?: string }> {
  const s = await requireMember();
  const parsed = z.object({
    model: z.enum(["JARS", "RULE_50_30_20", "CUSTOM"]),
    startDay: z.number().int().min(1).max(28),
  }).safeParse(input);
  if (!parsed.success) return { error: "Lựa chọn không hợp lệ" };
  if (s.membership.role !== "ADMIN") return { error: "Chỉ người quản lý được đổi mô hình ngân sách" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("families")
    .update({ budget_model: parsed.data.model, budget_start_day: parsed.data.startDay })
    .eq("id", s.membership.familyId);
  return error ? { error: "Chưa lưu được, vui lòng thử lại" } : {};
}

export async function addAccountAction(input: {
  type: string; raw: Record<string, string>; visibility: string; clientId: string;
}): Promise<AddAccountResult> {
  const s = await requireMember();
  const type = input.type as AccountType;
  if (!(type in ACCOUNT_TYPES)) return { ok: false, errors: { _: "Loại tài khoản không hợp lệ" } };
  const visibility = input.visibility === "PRIVATE" ? "PRIVATE" : "SHARED";
  const today = todayInVietnam();
  const built = buildAccountInput(type, input.raw ?? {}, { visibility, today });
  if (!built.ok) return built;

  const clientId = z.uuid().safeParse(input.clientId).success ? input.clientId : randomUUID();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_account_with_opening", {
    p_family_id: s.membership.familyId,
    p_account: built.value.account,
    p_opening_amount: built.value.openingAmount,
    p_opening_on: today,
    p_quantity: built.value.quantity,
    p_client_id: clientId,
  });
  if (error || !data) {
    if (error?.message.includes("transactions_client_uq")) return { ok: false, errors: { _: "Tài khoản này đã được lưu rồi." } };
    return { ok: false, errors: { _: "Chưa lưu được, vui lòng kiểm tra lại thông tin." } };
  }
  return {
    ok: true,
    account: {
      id: data as string,
      name: String(built.value.account.name),
      type,
      visibility,
      balance: signedOpening(type, built.value.openingAmount),
    },
  };
}

export type AddedRecurring = { id: string; kind: "BILL" | "INCOME"; name: string; amount: number; day: number; nextDue: string };

export async function addRecurringAction(input: {
  kind: string; name: string; amount: string; day: string; accountId?: string;
}): Promise<{ ok: true; item: AddedRecurring } | { ok: false; errors: Record<string, string> }> {
  const s = await requireMember();
  const errors: Record<string, string> = {};
  const kind = input.kind === "INCOME" ? "INCOME" : "BILL";
  const name = (input.name ?? "").trim();
  if (!name) errors.name = "Vui lòng nhập tên";
  else if (name.length > 60) errors.name = "Tối đa 60 ký tự";
  const amount = parseVndInput(input.amount ?? "");
  if (!amount) errors.amount = "Số tiền phải lớn hơn 0";
  const day = Number(input.day);
  if (!Number.isInteger(day) || day < 1 || day > 31) errors.day = "Ngày từ 1 đến 31";
  if (Object.keys(errors).length) return { ok: false, errors };

  const nextDue = nextDueOn(todayInVietnam(), day);
  const accountId = input.accountId && z.uuid().safeParse(input.accountId).success ? input.accountId : null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("recurring_rules").insert({
    family_id: s.membership.familyId, kind, name, amount, day_of_month: day, frequency: "MONTHLY",
    next_due_on: nextDue, account_id: accountId, created_by: s.userId,
  }).select("id").single();
  if (error || !data) return { ok: false, errors: { _: "Chưa lưu được, vui lòng thử lại." } };
  return { ok: true, item: { id: data.id as string, kind, name, amount: amount!, day, nextDue } };
}

export async function setDefaultAccountAction(accountId: string | null): Promise<{ error?: string }> {
  const s = await requireMember();
  if (accountId !== null && !z.uuid().safeParse(accountId).success) return { error: "Ví không hợp lệ" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("family_members").update({ default_account_id: accountId })
    .eq("family_id", s.membership.familyId).eq("user_id", s.userId).is("left_at", null);
  return error ? { error: "Chưa lưu được ví mặc định" } : {};
}

/** Đánh dấu đã xong wizard (bấm "Hoàn tất" hoặc "Bỏ qua tất cả"), rồi về Tổng quan. */
export async function finishOnboardingAction(): Promise<void> {
  const s = await requireMember();
  const supabase = await createSupabaseServerClient();
  await supabase.from("user_settings").upsert({
    user_id: s.userId,
    onboarding_done: { done: true, at: new Date().toISOString(), role: s.membership.role },
  });
  redirect("/");
}

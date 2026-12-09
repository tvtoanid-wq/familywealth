"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { isValidInviteCode, joinResultMessage, normalizeInviteCode } from "@/lib/core/invite-code";

export type FormState = { error?: string } | null;

const nameSchema = z.string().trim().min(1, "Vui lòng nhập tên").max(40, "Tối đa 40 ký tự");
const familySchema = z.string().trim().min(1, "Vui lòng nhập tên gia đình").max(60, "Tối đa 60 ký tự");

export async function createFamilyAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/login");
  const family = familySchema.safeParse(form.get("familyName"));
  const me = nameSchema.safeParse(form.get("displayName"));
  if (!family.success) return { error: family.error.issues[0].message };
  if (!me.success) return { error: me.error.issues[0].message };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("create_family", { p_name: family.data, p_display_name: me.data });
  if (error) {
    return { error: error.message.includes("ALREADY_IN_FAMILY") ? "Bạn đang ở trong một gia đình khác." : "Chưa tạo được gia đình, vui lòng thử lại." };
  }
  if (session.avatarUrl) {
    await supabase.from("family_members").update({ avatar_url: session.avatarUrl }).eq("user_id", session.userId).is("left_at", null);
  }
  redirect("/onboarding/wizard");
}

export async function joinFamilyAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/login");
  const rawCode = String(form.get("code") ?? "");
  const me = nameSchema.safeParse(form.get("displayName"));
  if (!me.success) return { error: me.error.issues[0].message };
  if (!isValidInviteCode(rawCode)) return { error: "Mã mời gồm 6 ký tự (chữ và số), không có 0, O, 1, I, L." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("join_family", { p_code: normalizeInviteCode(rawCode), p_display_name: me.data });
  if (error) return { error: "Có lỗi xảy ra, vui lòng thử lại." };
  if (data !== "OK") return { error: joinResultMessage(String(data)) };
  if (session.avatarUrl) {
    await supabase.from("family_members").update({ avatar_url: session.avatarUrl }).eq("user_id", session.userId).is("left_at", null);
  }
  redirect("/onboarding/member");
}

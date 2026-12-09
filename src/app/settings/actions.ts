"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";

export async function createInviteAction(): Promise<{ code?: string; error?: string }> {
  const s = await requireMember();
  if (s.membership.role !== "ADMIN") return { error: "Chỉ người quản lý tạo được mã mời" };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_invite", { p_family_id: s.membership.familyId });
  if (error || !data) return { error: "Chưa tạo được mã mời, vui lòng thử lại" };
  refresh();
  return { code: String(data) };
}

export async function revokeInviteAction(inviteId: string): Promise<{ error?: string }> {
  const s = await requireMember();
  if (!z.uuid().safeParse(inviteId).success) return { error: "Mã không hợp lệ" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("invites").update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId).eq("family_id", s.membership.familyId);
  if (error) return { error: "Chưa thu hồi được" };
  refresh();
  return {};
}

export async function leaveFamilyAction(confirmText: string): Promise<{ error?: string }> {
  const s = await requireMember();
  if (confirmText.trim().toUpperCase() !== "RỜI") return { error: "Gõ RỜI để xác nhận" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("leave_family", { p_family_id: s.membership.familyId });
  if (error) {
    return { error: error.message.includes("FAMILY_NEEDS_ADMIN")
      ? "Bạn là người quản lý duy nhất. Hãy chuyển quyền quản lý cho người khác trước khi rời."
      : "Chưa rời được, vui lòng thử lại" };
  }
  await supabase.from("user_settings").update({ onboarding_done: {} }).eq("user_id", s.userId);
  redirect("/onboarding");
}

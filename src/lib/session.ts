import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirectFor, type AppState } from "@/lib/core/auth-routing";
import { googleAvatar, vietnameseName } from "@/lib/core/profile";

export interface Membership {
  familyId: string;
  familyName: string;
  role: "ADMIN" | "MEMBER";
  displayName: string;
  defaultAccountId: string | null;
  avatarUrl: string | null;
  avatarCustom: boolean;
}

export interface SessionInfo {
  userId: string;
  email: string | null;
  googleName: string | null;
  avatarUrl: string | null;
  membership: Membership | null;
  onboarded: boolean;
}

/** Thông tin người đang đăng nhập + gia đình (1 lần mỗi request). null = chưa đăng nhập. */
export const getSession = cache(async (): Promise<SessionInfo | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const user = data.user;
  const meta = user.user_metadata ?? {};

  const [{ data: member }, { data: settings }] = await Promise.all([
    supabase
      .from("family_members")
      .select("family_id, role, display_name, default_account_id, avatar_url, avatar_custom, families(name)")
      .eq("user_id", user.id)
      .is("left_at", null)
      .maybeSingle(),
    supabase.from("user_settings").select("onboarding_done").eq("user_id", user.id).maybeSingle(),
  ]);

  const fam = member?.families as { name: string } | { name: string }[] | null | undefined;
  const familyName = Array.isArray(fam) ? fam[0]?.name : fam?.name;

  return {
    userId: user.id,
    email: user.email ?? null,
    googleName: vietnameseName(meta),
    avatarUrl: googleAvatar(meta, user.identities?.find((i) => i.provider === "google")?.identity_data ?? null),
    membership: member
      ? {
          familyId: member.family_id as string,
          familyName: familyName ?? "Gia đình",
          role: member.role as "ADMIN" | "MEMBER",
          displayName: member.display_name as string,
          defaultAccountId: (member.default_account_id as string | null) ?? null,
          avatarUrl: (member.avatar_url as string | null) || null,
          avatarCustom: Boolean(member.avatar_custom),
        }
      : null,
    onboarded: Boolean((settings?.onboarding_done as Record<string, unknown> | null)?.done),
  };
});

export function toAppState(s: SessionInfo | null): AppState {
  if (!s) return { signedIn: false };
  if (!s.membership) return { signedIn: true, family: null };
  return { signedIn: true, family: { role: s.membership.role, onboarded: s.onboarded } };
}

/** Gọi ở đầu mỗi trang: chuyển hướng nếu người dùng không nên ở trang này. */
export async function guardPage(path: string): Promise<SessionInfo | null> {
  const s = await getSession();
  const target = redirectFor(toAppState(s), path);
  if (target) redirect(target);
  return s;
}

/** Dùng trong Server Action: bắt buộc đăng nhập & có gia đình. */
export async function requireMember(): Promise<SessionInfo & { membership: Membership }> {
  const s = await getSession();
  if (!s) throw new Error("NOT_AUTHENTICATED");
  if (!s.membership) throw new Error("NO_FAMILY");
  return s as SessionInfo & { membership: Membership };
}

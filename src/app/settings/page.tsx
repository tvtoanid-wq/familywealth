import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, LogOut, ShieldAlert } from "lucide-react";
import { guardPage } from "@/lib/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Page } from "@/components/ui";
import { Avatar } from "@/components/ui/Avatar";
import { InvitePanel, LeaveFamily } from "./SettingsClient";
import { ProfileEditor } from "./ProfileEditor";
import { PinSettings } from "./PinSettings";
import { ExportPanel } from "./ExportPanel";
import { BackupPanel } from "./BackupPanel";
import { GroupBudgetsPanel } from "./GroupBudgetsPanel";
import { AppearanceSettings } from "./AppearanceSettings";

export const metadata: Metadata = { title: "Cài đặt" };

export default async function SettingsPage() {
  const s = (await guardPage("/settings"))!;
  const m = s.membership;
  const supabase = await createSupabaseServerClient();

  const [{ data: members }, { data: invites }] = m
    ? await Promise.all([
        supabase.from("family_members").select("user_id, display_name, role, joined_at, avatar_url")
          .eq("family_id", m.familyId).is("left_at", null).order("joined_at"),
        m.role === "ADMIN"
          ? supabase.from("invites").select("id, code, expires_at")
              .eq("family_id", m.familyId).is("revoked_at", null).is("used_at", null)
              .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })
          : Promise.resolve({ data: [] }),
      ])
    : [{ data: [] }, { data: [] }];

  return (
    <Page
      title="Cài đặt"
      back={<Link href="/" aria-label="Quay lại" className="-ml-2 p-2"><ChevronLeft className="size-6" /></Link>}
    >
      <ProfileEditor
        name={m?.displayName ?? s.googleName ?? "Bạn"}
        email={s.email}
        avatar={m?.avatarUrl || s.avatarUrl}
        custom={Boolean(m?.avatarCustom)}
        hasGooglePhoto={Boolean(s.avatarUrl)}
      />

      {m && (
        <section className="space-y-2">
          <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Gia đình · {m.familyName}</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {(members ?? []).map((x) => (
              <li key={x.user_id as string} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={x.display_name as string} src={(x.avatar_url as string | null) || (x.user_id === s.userId ? s.avatarUrl : null)} size={36} />
                  <span className="truncate font-medium">{x.display_name as string}{x.user_id === s.userId && " (bạn)"}</span>
                </span>
                <span className="text-sm text-muted">{x.role === "ADMIN" ? "Quản lý" : "Thành viên"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {m?.role === "ADMIN" && (
        <InvitePanel invites={(invites ?? []).map((i) => ({ id: i.id as string, code: i.code as string, expiresAt: i.expires_at as string }))} />
      )}

      <section className="space-y-2">
        <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Đăng xuất</h2>
        <form action="/auth/signout" method="post">
          <input type="hidden" name="scope" value="local" />
          <button className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 text-left">
            <LogOut className="size-5 text-muted" /> Đăng xuất khỏi máy này
          </button>
        </form>
        <form action="/auth/signout" method="post">
          <input type="hidden" name="scope" value="global" />
          <button className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-expense/40 bg-card px-4 text-left text-expense">
            <ShieldAlert className="size-5" /> Đăng xuất khỏi TẤT CẢ thiết bị
          </button>
        </form>
        <p className="px-1 text-xs text-muted">Dùng khi mất điện thoại. Mọi máy đang đăng nhập tài khoản này sẽ phải đăng nhập lại (có thể mất tới 1 giờ với máy đang mở app).</p>
      </section>

      {m?.role === "ADMIN" && <GroupBudgetsPanel initial={Object.fromEntries(((await supabase.from("group_budgets").select("group_key, amount").eq("family_id", m.familyId)).data ?? []).map((r) => [r.group_key as string, Number(r.amount)]))} />}
      {m && <Link href="/chot-so" className="flex min-h-14 items-center justify-between rounded-2xl border border-border bg-card px-4 font-medium">Chốt sổ cuối tháng<span className="text-muted">›</span></Link>}
      {m && <ExportPanel />}
      {m && <BackupPanel />}
      <AppearanceSettings />
      <PinSettings />
      {m && <LeaveFamily isAdmin={m.role === "ADMIN"} />}
      <p className="pb-6 text-center text-xs text-muted">Phiên bản {process.env.NEXT_PUBLIC_APP_VERSION ?? "0.2.0"}</p>
    </Page>
  );
}

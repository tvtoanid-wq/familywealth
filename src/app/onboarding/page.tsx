import type { Metadata } from "next";
import { guardPage } from "@/lib/session";
import { Page } from "@/components/ui";
import { OnboardingChoice } from "./OnboardingChoice";

export const metadata: Metadata = { title: "Bắt đầu" };

export default async function OnboardingPage() {
  const s = await guardPage("/onboarding");
  const name = s?.googleName?.split(" ").at(-1) ?? "";
  return (
    <Page>
      <div className="space-y-1 pt-8">
        <h1 className="text-2xl font-semibold">Chào {name || "bạn"} 👋</h1>
        <p className="text-muted">Tạo gia đình mới, hoặc nhập mã mời mà người nhà gửi cho bạn.</p>
      </div>
      <OnboardingChoice defaultName={s?.googleName ?? ""} />
      <form action="/auth/signout" method="post" className="mt-auto pb-4 text-center">
        <input type="hidden" name="scope" value="local" />
        <button className="text-sm text-muted underline">Đăng xuất ({s?.email})</button>
      </form>
    </Page>
  );
}

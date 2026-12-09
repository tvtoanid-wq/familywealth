import type { Metadata } from "next";
import { guardPage } from "@/lib/session";
import { listVisibleAccounts } from "@/lib/family-data";
import { ACCOUNT_TYPES } from "@/lib/core/accounts";
import { MemberWizard } from "./MemberWizard";

export const metadata: Metadata = { title: "Chào mừng" };

export default async function MemberOnboardingPage() {
  const s = (await guardPage("/onboarding/member"))!;
  const accounts = await listVisibleAccounts(s.membership!.familyId);
  return (
    <MemberWizard
      familyName={s.membership!.familyName}
      displayName={s.membership!.displayName}
      wallets={accounts.filter((a) => ACCOUNT_TYPES[a.type].group === "WALLET" || a.type === "CREDIT_CARD")}
    />
  );
}

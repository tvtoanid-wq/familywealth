import type { Metadata } from "next";
import { guardPage } from "@/lib/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { listRecurring, listVisibleAccounts } from "@/lib/family-data";
import { Wizard } from "./Wizard";

export const metadata: Metadata = { title: "Khởi tạo" };

export default async function WizardPage() {
  const s = (await guardPage("/onboarding/wizard"))!;
  const familyId = s.membership!.familyId;
  const supabase = await createSupabaseServerClient();
  const [{ data: fam }, accounts, recurring] = await Promise.all([
    supabase.from("families").select("budget_model, budget_start_day").eq("id", familyId).single(),
    listVisibleAccounts(familyId),
    listRecurring(familyId),
  ]);
  return (
    <Wizard
      familyName={s.membership!.familyName}
      initialModel={(fam?.budget_model as string) ?? "JARS"}
      initialStartDay={Number(fam?.budget_start_day ?? 1)}
      initialAccounts={accounts}
      initialRecurring={recurring}
    />
  );
}

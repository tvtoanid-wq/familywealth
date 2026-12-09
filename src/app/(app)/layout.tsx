import { guardPage } from "@/lib/session";
import { Shell } from "@/components/app/Shell";
import { getAppData } from "@/lib/data/app-data";
import { remindersFor } from "@/lib/data/reminders";
import { saveTransactionAction } from "@/app/tx-actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await guardPage("/");
  const { s, m, data } = await getAppData();
  const priv = data.input.accounts.filter((a) => a.scope === "PRIVATE" && a.ownerId === s.userId && !a.hidden).map((a) => a.id);
  return (
    <Shell name={m.displayName} avatar={m.avatarUrl || s.avatarUrl || null} today={data.today} accounts={data.quickAccounts} base="" demo={false} familyId={m.familyId} reminderKeys={remindersFor(data, m.role === "ADMIN").map((r) => r.key)}
      quickAdd={{ categories: data.categories, memory: data.memory, defaultAccountId: data.defaultAccountId, privateAccountIds: priv, members: data.members, userId: s.userId, save: saveTransactionAction }}>
      {children}
    </Shell>
  );
}

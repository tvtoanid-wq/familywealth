import Link from "next/link";
import { guardPage } from "@/lib/session";
import { listVisibleAccounts } from "@/lib/family-data";
import { formatVnd } from "@/lib/core/money";
import { Card, Page } from "@/components/ui";
import { Avatar } from "@/components/ui/Avatar";
import { AccountList } from "@/components/onboarding/AccountList";

/** Trang chủ tạm (Phase 2). Màn Tổng quan thật làm ở Phase 4a. */
export default async function Home() {
  const s = (await guardPage("/"))!;
  const m = s.membership!;
  const accounts = await listVisibleAccounts(m.familyId);
  const netWorth = accounts.reduce((t, a) => t + a.balance, 0);

  return (
    <Page>
      <header className="flex items-center justify-between pt-4">
        <div className="min-w-0">
          <p className="text-sm text-muted">{m.familyName}</p>
          <h1 className="text-xl font-semibold">Chào {m.displayName}</h1>
        </div>
        <Link href="/settings" aria-label="Cài đặt" className="rounded-full active:opacity-80">
          <Avatar name={m.displayName} src={m.avatarUrl ?? s.avatarUrl} size={44} />
        </Link>
      </header>
      <Card className="text-center">
        <p className="text-sm text-muted">Tài sản ròng (bạn nhìn thấy)</p>
        <p className={`money mt-1 text-3xl font-semibold ${netWorth < 0 ? "text-expense" : ""}`}>{formatVnd(netWorth)}</p>
      </Card>
      <AccountList items={accounts} />
      <p className="text-center text-xs text-muted">Bản thử nghiệm Phase 2 · Màn Tổng quan đầy đủ có ở Phase 4.</p>
    </Page>
  );
}

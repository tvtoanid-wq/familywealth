import { getAppData } from "@/lib/data/app-data";
import { nextMonthToClose } from "@/lib/core/closing";
import { buildClosingSnapshot } from "@/lib/core/snapshot";
import { ChotSoClient } from "./ChotSoClient";

export const metadata = { title: "Chốt sổ" };
export default async function ChotSo({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const sp = await searchParams;
  const scope = sp.scope === "private" ? "PRIVATE" : "SHARED";
  const { s, m, data } = await getAppData();
  const closed = new Set(data.closings.filter((c) => c.status === "CLOSED" && (scope === "SHARED" ? c.scope === "SHARED" : c.scope === "PRIVATE" && c.mine)).map((c) => c.month));
  const month = nextMonthToClose(data.today, closed, data.firstMonth);
  const snap = month ? buildClosingSnapshot({ month, scope, viewerId: s.userId, today: data.today, accounts: data.input.accounts, balancesNow: data.input.balances, txs: data.input.txs, valuations: data.input.valuations }) : null;
  const canAct = scope === "PRIVATE" || m.role === "ADMIN";
  return <ChotSoClient scope={scope} month={month} snapshot={snap} closedList={[...closed].sort().reverse()} canAct={canAct} isAdmin={m.role === "ADMIN"} />;
}

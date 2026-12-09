import { TransactionsList } from "@/components/app/views/TransactionsList";
import { getAppData } from "@/lib/data/app-data";
import { deleteTransactionAction, updateTransactionAction } from "@/app/tx-actions";

export default async function Transactions({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const mine = (await searchParams).m === "mine";
  const { data } = await getAppData();
  const v = data.viewFor(mine ? "MINE" : "FAMILY");
  const ids = new Set(v.visible.map((a) => a.id));
  const txs = v.recent.filter((t) => (t.fromAccountId && ids.has(t.fromAccountId)) || (t.toAccountId && ids.has(t.toAccountId)) || (!mine && t.isFamilyExpense));
  return <TransactionsList txs={txs} names={data.names} today={data.today} editable onDelete={deleteTransactionAction} onEdit={updateTransactionAction} />;
}

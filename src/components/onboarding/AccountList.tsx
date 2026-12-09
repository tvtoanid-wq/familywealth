import { ACCOUNT_TYPES } from "@/lib/core/accounts";
import { formatVnd } from "@/lib/core/money";
import type { AddedAccount } from "@/app/onboarding/wizard/actions";
import { Lock } from "lucide-react";

export function AccountList({ items }: { items: AddedAccount[] }) {
  if (items.length === 0) return <p className="text-sm text-muted">Chưa có mục nào.</p>;
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {items.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1 truncate font-medium">
              {a.name} {a.visibility === "PRIVATE" && <Lock className="size-3.5 text-muted" aria-label="Riêng" />}
            </p>
            <p className="text-xs text-muted">{ACCOUNT_TYPES[a.type].label}</p>
          </div>
          <p className={`money shrink-0 font-medium ${a.balance < 0 ? "text-expense" : ""}`}>{formatVnd(a.balance)}</p>
        </li>
      ))}
    </ul>
  );
}

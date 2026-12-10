"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { X } from "lucide-react";
import { parseQuickAdd, type QuickAddAccount, type QuickAddKind } from "@/lib/core/quickadd/parser";
import type { CategoryDef } from "@/lib/core/quickadd/keywords";
import { formatVnd } from "@/lib/core/money";
import { lunarLabel } from "@/lib/core/lunar";
import { enqueue } from "@/lib/offline-queue";
import type { SaveTxInput, TxResult } from "@/app/tx-actions";
import { addAccountAction } from "@/app/onboarding/wizard/actions";
import { Button } from "@/components/ui";

/** Thứ Shell truyền xuống khi dùng dữ liệu thật. Không có = bản mẫu (/preview), không lưu. */
export interface QuickAddHandlers {
  categories: CategoryDef[];
  memory: Record<string, { accountId: string }>;
  defaultAccountId: string | null;
  privateAccountIds: string[];
  members: { id: string; name: string }[];
  userId: string;
  save: (i: SaveTxInput) => Promise<TxResult>;
  onSaved?: () => void;
}

const KIND: Record<QuickAddKind, string> = { INCOME: "Thu nhập", EXPENSE: "Chi tiêu", TRANSFER: "Chuyển khoản", REIMBURSEMENT: "Chi hộ (phải thu)", REFUND: "Hoàn tiền" };
const EXAMPLES = ["đi chợ 250k", "điện nước 1tr25", "hôm qua ăn phở 50k", "lương tháng 12 25tr", "chuyển vcb sang momo 2tr"];
const sel = "min-h-11 w-full rounded-xl border border-border bg-card px-2 text-[15px] outline-none focus:border-brand";

export function QuickAddSheet({ onClose, today, accounts: given, handlers }: { onClose: () => void; today: string; accounts: QuickAddAccount[]; handlers?: QuickAddHandlers }) {
  // Ví vừa tạo ngay trong sheet: hiện liền, không chờ trang nạp lại
  const [created, setCreated] = useState<QuickAddAccount[]>([]);
  const accounts = useMemo(() => [...given, ...created.filter((c) => !given.some((g) => g.id === c.id))], [given, created]);
  const accIds = useMemo(() => new Set(accounts.map((a) => a.id)), [accounts]);
  const [cash, setCash] = useState("");
  const [creating, startCreate] = useTransition();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "warn" | "err"; text: string } | null>(null);
  const [ov, setOv] = useState<{ kind?: QuickAddKind; account?: string; from?: string; to?: string; category?: string; date?: string; family?: boolean; payer?: string }>({});
  const [confirmed, setConfirmed] = useState(false);
  const [clientId, setClientId] = useState(() => crypto.randomUUID());
  const [pending, start] = useTransition();
  const cats = handlers?.categories;
  const r = useMemo(() => (text.trim() ? parseQuickAdd(text, { today, accounts, categories: cats, memory: handlers?.memory }) : null), [text, today, accounts, cats, handlers?.memory]);

  const kind = ov.kind ?? r?.kind ?? "EXPENSE";
  // Chỉ nhận gợi ý trỏ tới ví còn trong danh sách (ví mặc định/ghi nhớ có thể đã bị xóa hoặc là ví riêng của người khác)
  const known = (id: string | null | undefined) => (id && accIds.has(id) ? id : undefined);
  const onlyOne = accounts.length === 1 ? accounts[0].id : undefined;
  const account = ov.account ?? known(r?.accountId) ?? known(r?.suggestedAccountId) ?? known(handlers?.defaultAccountId) ?? onlyOne ?? "";
  const from = ov.from ?? known(r?.fromAccountId) ?? "";
  const to = ov.to ?? known(r?.toAccountId) ?? "";
  const category = ov.category ?? r?.categoryKey ?? "";
  const date = ov.date ?? r?.date ?? today;
  const isPrivate = !!handlers && handlers.privateAccountIds.includes(account);
  const family = ov.family ?? false;
  // Chi từ TK Riêng của mình → người chi là mình, khóa lại
  const payer = isPrivate && kind === "EXPENSE" ? handlers!.userId : ov.payer ?? handlers?.userId ?? "";
  const catOptions = (cats ?? []).filter((c) => (kind === "INCOME" ? c.type === "INCOME" : c.type === "EXPENSE"));
  const needCategory = kind === "EXPENSE" || kind === "INCOME" || kind === "REFUND";
  const needSmallConfirm = !!r?.needsConfirm && !confirmed;
  // Thiếu ví/danh mục: báo ngay trên máy, không đợi máy chủ trả lỗi
  const missing = !r || r.amount === null ? null
    : kind === "TRANSFER" ? (!from || !to ? "Chọn ví chuyển đi và ví nhận" : from === to ? "Hai ví phải khác nhau" : null)
    : !account ? (kind === "INCOME" || kind === "REFUND" ? "Chọn ví nhận tiền" : "Chọn ví chi tiền")
    : handlers && needCategory && !category ? "Chọn danh mục"
    : null;

  function createCashWallet() {
    const opening = cash.trim();
    startCreate(async () => {
      try {
        const res = await addAccountAction({ type: "CASH", raw: { name: "Tiền mặt", location: "Ở nhà", opening }, visibility: "SHARED", clientId: crypto.randomUUID() });
        if (!res.ok) { setMsg({ tone: "err", text: Object.values(res.errors)[0] ?? "Chưa tạo được ví" }); return; }
        setCreated((c) => [...c, { id: res.account.id, name: res.account.name, type: res.account.type }]);
        setOv((o) => ({ ...o, account: res.account.id, from: o.from ?? res.account.id }));
        setMsg({ tone: "ok", text: "Đã tạo ví Tiền mặt. Giờ có thể lưu giao dịch." });
        handlers?.onSaved?.();
      } catch {
        setMsg({ tone: "err", text: "Chưa có mạng — chưa tạo được ví." });
      }
    });
  }

  const reset = () => { setText(""); setOv({}); setConfirmed(false); setClientId(crypto.randomUUID()); };

  function submit() {
    if (!r || r.amount === null) return;
    if (!handlers) { setMsg({ tone: "warn", text: "Bản mẫu: giao dịch chưa được lưu. Đăng nhập ở trang chính để lưu thật." }); return; }
    if (missing) { setMsg({ tone: "err", text: missing }); return; }
    if (needSmallConfirm) { setConfirmed(true); return; }
    const payload: SaveTxInput = {
      clientId, kind, amount: r.amount, date, accountId: account || null, fromAccountId: from || null, toAccountId: to || null,
      categoryId: needCategory ? category || null : null, counterparty: r.counterparty, familyExpense: isPrivate && family,
      paidBy: kind === "EXPENSE" || kind === "REIMBURSEMENT" ? payer || null : null,
      note: null, keyword: r.categoryKey ? text.trim().toLowerCase().replace(/[\d.,]+\s*(k|tr|nghin|ngàn|nghìn|triệu|củ|cu)?\d*/g, "").trim().slice(0, 60) || null : null,
    };
    start(async () => {
      try {
        const res = await handlers.save(payload);
        if (res.ok) { setMsg({ tone: "ok", text: `Đã lưu ${formatVnd(r.amount!)}.` }); reset(); handlers.onSaved?.(); }
        else setMsg({ tone: "err", text: res.error });
      } catch {
        // Mất mạng: giữ trên máy, tự gửi lại khi có mạng
        enqueue(localStorage, { ...payload, offline: true });
        setMsg({ tone: "warn", text: "Chưa có mạng — đã lưu tạm trên máy, sẽ tự đồng bộ khi có mạng." });
        reset(); window.dispatchEvent(new Event("fw-queue"));
      }
    });
  }

  const accSelect = (value: string, onChange: (v: string) => void, label: string) => (
    <label className="block text-sm text-muted">{label}
      <select className={sel} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{accounts.length === 0 ? "Chưa có ví — tạo ví ở phía trên" : "Chọn ví…"}</option>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" role="dialog" aria-modal="true" aria-label="Nhập nhanh" onClick={onClose}>
      <div className="mx-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-bg p-4 pb-safe" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Nhập nhanh</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-11 place-items-center rounded-full active:bg-card"><X size={22} /></button>
        </div>
        <input autoFocus autoComplete="off" autoCorrect="off" name="quick-add-demo" enterKeyHint="done" value={text}
          onChange={(e) => { setText(e.target.value); setMsg(null); setConfirmed(false); setOv({}); }} placeholder="VD: đi chợ 250k"
          className="min-h-12 w-full rounded-xl border border-border bg-card px-3 outline-none focus:border-brand" aria-label="Câu nhập nhanh" />
        {accounts.length === 0 && (
          <div role="alert" className="mt-3 rounded-xl border border-warning/50 bg-warning/15 p-3 text-sm">
            <p className="font-medium">Gia đình chưa có ví nào để ghi giao dịch.</p>
            {handlers ? (<>
              <p className="mt-1 text-muted">Tạo nhanh ví Tiền mặt ngay tại đây (có thể đổi tên, thêm ví ngân hàng sau).</p>
              <label className="mt-2 block text-muted">Tiền mặt đang có (không bắt buộc)
                <input inputMode="numeric" autoComplete="off" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="VD: 2tr" className={sel} aria-label="Tiền mặt đang có" />
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" disabled={creating} onClick={createCashWallet} className="min-h-11 rounded-lg bg-brand px-4 font-medium text-white disabled:opacity-60">{creating ? "Đang tạo…" : "Tạo ví Tiền mặt"}</button>
                <Link href="/tai-khoan/them" onClick={onClose} className="inline-grid min-h-11 place-items-center rounded-lg border border-border bg-card px-4 font-medium">Thêm ví khác</Link>
              </div>
            </>) : (
              <Link href="/tai-khoan/them" onClick={onClose} className="mt-2 inline-grid min-h-11 place-items-center rounded-lg bg-brand px-4 font-medium text-white">Thêm ví đầu tiên</Link>
            )}
          </div>
        )}
        {!r && (
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" onClick={() => setText(ex)} className="min-h-9 rounded-full border border-border bg-card px-3 text-sm text-muted active:bg-bg">{ex}</button>
            ))}
          </div>
        )}
        {r && (
          <div className="mt-3 space-y-2">
            <div className="rounded-2xl border border-border bg-card px-3 py-2 text-[15px]">
              <div className="flex justify-between"><span className="text-muted">Số tiền</span><span className="money font-semibold">{r.amount === null ? "Chưa nhập" : formatVnd(r.amount)}</span></div>
            </div>
            <label className="block text-sm text-muted">Loại
              <select className={sel} value={kind} onChange={(e) => setOv((o) => ({ ...o, kind: e.target.value as QuickAddKind, category: undefined }))}>
                {(Object.keys(KIND) as QuickAddKind[]).map((k) => <option key={k} value={k}>{KIND[k]}</option>)}
              </select>
            </label>
            {kind === "TRANSFER" ? (<>{accSelect(from, (v) => setOv((o) => ({ ...o, from: v })), "Từ ví")}{accSelect(to, (v) => setOv((o) => ({ ...o, to: v })), "Đến ví")}</>)
              : accSelect(account, (v) => setOv((o) => ({ ...o, account: v })), kind === "INCOME" || kind === "REFUND" ? "Ví nhận" : "Ví")}
            {needCategory && handlers && (
              <label className="block text-sm text-muted">Danh mục
                <select className={sel} value={category} onChange={(e) => setOv((o) => ({ ...o, category: e.target.value }))}>
                  <option value="">Chọn danh mục…</option>
                  {catOptions.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
                </select>
              </label>
            )}
            {handlers && handlers.members.length > 1 && (kind === "EXPENSE" || kind === "REIMBURSEMENT") && (
              <div role="group" aria-label="Người chi">
                <span className="block text-sm text-muted">Người chi{isPrivate ? " (ví riêng)" : ""}</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {handlers.members.map((m) => (
                    <button key={m.id} type="button" aria-pressed={payer === m.id} disabled={isPrivate && m.id !== payer}
                      onClick={() => setOv((o) => ({ ...o, payer: m.id }))}
                      className={`min-h-11 rounded-full border px-4 text-[15px] disabled:opacity-40 ${payer === m.id ? "border-brand bg-brand/10 font-medium text-brand" : "border-border bg-card text-muted"}`}>{m.name}</button>
                  ))}
                </div>
              </div>
            )}
            <label className="block text-sm text-muted">Ngày
              <input type="date" className={sel} value={date} max={today} onChange={(e) => setOv((o) => ({ ...o, date: e.target.value }))} />
              {date && <span className="mt-1 block text-xs">Âm lịch: {lunarLabel(date)}</span>}
            </label>
            {kind === "REIMBURSEMENT" && <p className="text-sm text-muted">Người nợ: <b className="text-fg">{r.counterparty ?? "chưa rõ — thêm “cho <tên> mượn”"}</b></p>}
            {kind === "EXPENSE" && isPrivate && (
              <label className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" className="size-5" checked={family} onChange={(e) => setOv((o) => ({ ...o, family: e.target.checked }))} />Chi này cho cả nhà (tính vào ngân sách chung)</label>
            )}
          </div>
        )}
        {r?.needsConfirm && r.amount !== null && <p className="mt-2 text-sm text-warning" role="status">Số nhỏ hơn 1.000 — em hiểu là {formatVnd(r.amount)}. Đúng không ạ?</p>}
        {r?.openForm && <p className="mt-2 text-sm text-muted">Chưa thấy số tiền. Nhập thêm, ví dụ “{text.trim()} 50k”.</p>}
        {missing && !msg && <p className="mt-2 text-sm text-muted" role="status">Còn thiếu: {missing.replace(/^Chọn/, "chọn").replace(/^Hai/, "hai")}.</p>}
        {msg && <p className={`mt-2 text-sm ${msg.tone === "ok" ? "text-income" : msg.tone === "err" ? "text-expense" : "text-warning"}`} role="status">{msg.text}</p>}
        <Button className="mt-3 w-full" disabled={!r || r.amount === null || pending} onClick={submit}>
          {pending ? "Đang lưu…" : needSmallConfirm ? `Đúng, lưu ${formatVnd(r!.amount!)}` : "Lưu giao dịch"}
        </Button>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Copy, Share2, X } from "lucide-react";
import { Button, Card, ErrorText, Input } from "@/components/ui";
import { APP_NAME } from "@/lib/app-config";
import { createInviteAction, leaveFamilyAction, revokeInviteAction } from "./actions";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit" });
}

export function InvitePanel({ invites }: { invites: { id: string; code: string; expiresAt: string }[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState<string>();

  async function share(code: string) {
    const url = window.location.origin;
    const text = `Mời bạn vào gia đình trên app ${APP_NAME}.\n1) Mở ${url} và đăng nhập Google\n2) Chọn "Tôi có mã mời", nhập mã: ${code}\n(Mã hết hạn sau 7 ngày)`;
    if (navigator.share) {
      try { await navigator.share({ title: APP_NAME, text }); return; } catch { /* người dùng hủy */ }
    }
    await navigator.clipboard.writeText(text);
    setCopied(code);
  }

  return (
    <section className="space-y-2">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Mời người nhà</h2>
      <Card className="flex flex-col gap-3">
        <p className="text-sm text-muted">Tạo mã 6 ký tự rồi gửi qua Zalo/Messenger. Mã dùng 1 lần, hết hạn sau 7 ngày.</p>
        {invites.map((i) => (
          <div key={i.id} className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2">
            <div>
              <p className="font-mono text-xl tracking-[0.3em]">{i.code}</p>
              <p className="text-xs text-muted">Hết hạn {fmtDate(i.expiresAt)}{copied === i.code && " · Đã chép lời mời"}</p>
            </div>
            <div className="flex gap-1">
              <button aria-label="Chia sẻ mã" className="p-2 text-brand" onClick={() => share(i.code)}>
                {typeof navigator !== "undefined" && "share" in navigator ? <Share2 className="size-5" /> : <Copy className="size-5" />}
              </button>
              <button aria-label="Thu hồi mã" className="p-2 text-expense" disabled={pending}
                onClick={() => start(async () => { const r = await revokeInviteAction(i.id); setError(r.error); })}>
                <X className="size-5" />
              </button>
            </div>
          </div>
        ))}
        <ErrorText>{error}</ErrorText>
        <Button variant="secondary" disabled={pending}
          onClick={() => start(async () => { const r = await createInviteAction(); setError(r.error); })}>
          {pending ? "Đang tạo…" : "Tạo mã mời mới"}
        </Button>
      </Card>
    </section>
  );
}

export function LeaveFamily({ isAdmin }: { isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <section className="space-y-2">
      {!open ? (
        <button className="w-full py-2 text-sm text-expense underline" onClick={() => setOpen(true)}>Rời gia đình…</button>
      ) : (
        <Card className="flex flex-col gap-3 border-expense/40">
          <p className="font-semibold text-expense">Rời gia đình</p>
          <p className="text-sm text-muted">
            Tài khoản <b>Riêng</b> của bạn đi theo bạn; tài khoản <b>Chung</b> ở lại gia đình. Bạn sẽ không xem được dữ liệu chung nữa.
            {isAdmin && " Bạn đang là người quản lý: gia đình phải còn ít nhất 1 người quản lý khác."}
          </p>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Gõ RỜI để xác nhận" />
          <ErrorText>{error}</ErrorText>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Hủy</Button>
            <Button variant="danger" className="flex-1" disabled={pending || text.trim().toUpperCase() !== "RỜI"}
              onClick={() => start(async () => { const r = await leaveFamilyAction(text); setError(r?.error); })}>
              Rời gia đình
            </Button>
          </div>
        </Card>
      )}
    </section>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Eye, Lock, Plus, Sparkles, Users } from "lucide-react";
import { Button, Card, ErrorText, Page } from "@/components/ui";
import { AccountForm } from "@/components/onboarding/AccountForm";
import { AccountList } from "@/components/onboarding/AccountList";
import { finishOnboardingAction, setDefaultAccountAction, type AddedAccount } from "../wizard/actions";

const TIPS = [
  { icon: Plus, title: "Bấm [+] để ghi nhanh", desc: "Gõ “đi chợ 250k” là xong. Không cần chọn nhiều." },
  { icon: Users, title: "Gia đình / Của tôi", desc: "Công tắc trên cùng chuyển giữa số liệu cả nhà và của riêng bạn." },
  { icon: Lock, title: "Tài khoản Riêng", desc: "Chỉ bạn thấy số dư. Khi chi cho cả nhà, người nhà chỉ thấy số tiền và danh mục." },
  { icon: Eye, title: "Nút con mắt", desc: "Ẩn mọi con số khi đưa điện thoại cho người khác xem." },
];

export function MemberWizard({ familyName, displayName, wallets: initial }: {
  familyName: string; displayName: string; wallets: AddedAccount[];
}) {
  const [step, setStep] = useState(0);
  const [wallets, setWallets] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const next = () => start(async () => {
    const r = await setDefaultAccountAction(selected);
    if (r.error) setError(r.error); else { setError(undefined); setStep(1); }
  });
  const finish = () => start(() => finishOnboardingAction());

  return (
    <Page>
      <div className="space-y-1 pt-6">
        <p className="text-sm text-muted">Bước {step + 1}/2</p>
        <h1 className="text-xl font-semibold">
          {step === 0 ? `Chào ${displayName}, mừng đến với ${familyName}` : "4 mẹo dùng app"}
        </h1>
      </div>

      {step === 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">Chọn ví bạn hay dùng nhất. Khi ghi chi tiêu, app sẽ chọn sẵn ví này.</p>
          {wallets.length > 0 ? (
            <div className="flex flex-col gap-2">
              {wallets.map((w) => (
                <label key={w.id} className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 ${selected === w.id ? "border-brand bg-brand/5" : "border-border bg-card"}`}>
                  <input type="radio" name="wallet" className="sr-only" checked={selected === w.id} onChange={() => setSelected(w.id)} />
                  <span className="font-medium">{w.name}</span>
                  {w.visibility === "PRIVATE" && <Lock className="size-4 text-muted" aria-label="Riêng" />}
                </label>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">Gia đình chưa có ví nào.</p>
          )}
          <p className="pt-2 text-sm font-medium">Thêm ví/tài khoản Riêng của bạn (tùy chọn)</p>
          {formOpen ? (
            <Card>
              <AccountForm
                group="WALLET"
                defaultVisibility="PRIVATE"
                onAdded={(a) => { setWallets((s) => [...s, a]); setSelected(a.id); setFormOpen(false); }}
                onCancel={() => setFormOpen(false)}
              />
            </Card>
          ) : (
            <Button variant="secondary" onClick={() => setFormOpen(true)}><Plus className="size-4" /> Thêm ví</Button>
          )}
          {wallets.some((w) => !initial.includes(w)) && <AccountList items={wallets.filter((w) => !initial.includes(w))} />}
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-3">
          {TIPS.map((t) => (
            <Card key={t.title} className="flex gap-3">
              <t.icon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
              <div><p className="font-semibold">{t.title}</p><p className="text-sm text-muted">{t.desc}</p></div>
            </Card>
          ))}
          <p className="flex items-center gap-2 text-sm text-muted"><Sparkles className="size-4" /> Xem lại mẹo bất cứ lúc nào trong Cài đặt.</p>
        </div>
      )}

      <ErrorText>{error}</ErrorText>
      <div className="sticky bottom-0 mt-auto flex gap-2 bg-bg py-3 pb-safe">
        {step === 0 ? (
          <>
            <Button variant="ghost" onClick={() => setStep(1)} disabled={pending}>Bỏ qua</Button>
            <Button onClick={next} disabled={pending} className="flex-1">{pending ? "Đang lưu…" : "Tiếp"}</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setStep(0)} disabled={pending}>Quay lại</Button>
            <Button onClick={finish} disabled={pending} className="flex-1">{pending ? "Đang vào…" : "Bắt đầu dùng"}</Button>
          </>
        )}
      </div>
    </Page>
  );
}

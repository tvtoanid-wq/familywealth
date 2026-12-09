"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button, Card, ErrorText, Field, Input, Page, Select } from "@/components/ui";
import { AccountForm } from "@/components/onboarding/AccountForm";
import { AccountList } from "@/components/onboarding/AccountList";
import { ACCOUNT_TYPES, type WizardGroup } from "@/lib/core/accounts";
import { formatVnd, formatVndTyping } from "@/lib/core/money";
import {
  addRecurringAction, finishOnboardingAction, saveBudgetAction, type AddedAccount, type AddedRecurring,
} from "./actions";

const STEPS = ["Mô hình ngân sách", "Ví & tài khoản", "Tài sản", "Khoản nợ", "Định kỳ", "Hoàn tất"] as const;

const MODELS = [
  { value: "JARS", title: "6 Lọ (khuyên dùng)", desc: "Thiết yếu 55% · Tự do tài chính 10% · Tiết kiệm dài hạn 10% · Giáo dục 10% · Hưởng thụ 10% · Cho đi 5%. Đổi tỷ lệ sau trong Cài đặt." },
  { value: "RULE_50_30_20", title: "50 / 30 / 20", desc: "50% nhu cầu thiết yếu · 30% mong muốn · 20% tiết kiệm & trả nợ." },
  { value: "CUSTOM", title: "Tự đặt", desc: "Tự đặt hạn mức từng nhóm chi sau." },
];

const GROUP_OF_STEP: Record<number, WizardGroup> = { 1: "WALLET", 2: "ASSET", 3: "DEBT" };
const STEP_INTRO: Record<number, string> = {
  1: "Khai báo tiền mặt, tài khoản ngân hàng, ví điện tử và số dư hiện có. App ghi một giao dịch “Số dư đầu kỳ” cho mỗi ví.",
  2: "Sổ tiết kiệm, vàng, ngoại tệ, chứng khoán, nhà, xe, tiền người khác nợ mình… để Tài sản ròng đúng ngay từ đầu.",
  3: "Thẻ tín dụng và khoản vay. Dư nợ được ghi là số âm.",
};

export function Wizard(props: {
  familyName: string; initialModel: string; initialStartDay: number;
  initialAccounts: AddedAccount[]; initialRecurring: AddedRecurring[];
}) {
  const [step, setStep] = useState(0);
  const [model, setModel] = useState(props.initialModel);
  const [startDay, setStartDay] = useState(props.initialStartDay);
  const [accounts, setAccounts] = useState(props.initialAccounts);
  const [recurring, setRecurring] = useState(props.initialRecurring);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const go = (n: number) => { setFormOpen(false); setError(undefined); setStep(n); window.scrollTo(0, 0); };

  function next() {
    if (step === 0) {
      start(async () => {
        const r = await saveBudgetAction({ model, startDay });
        if (r.error) setError(r.error); else go(1);
      });
    } else go(step + 1);
  }

  const finish = () => start(() => finishOnboardingAction());

  const netWorth = accounts.reduce((s, a) => s + a.balance, 0);
  const assets = accounts.filter((a) => a.balance > 0).reduce((s, a) => s + a.balance, 0);
  const debts = accounts.filter((a) => a.balance < 0).reduce((s, a) => s + a.balance, 0);

  return (
    <Page>
      <div className="space-y-2 pt-4">
        <div className="flex items-center justify-between text-sm text-muted">
          <span>Bước {Math.min(step + 1, 5)}/5{step === 5 && " · Xong"}</span>
          {step < 5 && <button className="underline" onClick={finish} disabled={pending}>Bỏ qua tất cả</button>}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-border" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(Math.min(step, 5) / 5) * 100}%` }} />
        </div>
        <h1 className="text-xl font-semibold">{STEPS[step]}</h1>
      </div>

      {step === 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">Gia đình <b>{props.familyName}</b> sẽ chia ngân sách theo mô hình nào?</p>
          {MODELS.map((m) => (
            <label key={m.value} className={`cursor-pointer rounded-2xl border p-4 ${model === m.value ? "border-brand bg-brand/5" : "border-border bg-card"}`}>
              <input type="radio" name="model" value={m.value} checked={model === m.value} onChange={() => setModel(m.value)} className="sr-only" />
              <p className="font-semibold">{m.title}</p>
              <p className="mt-1 text-sm text-muted">{m.desc}</p>
            </label>
          ))}
          <Field label="Kỳ ngân sách bắt đầu từ ngày" hint="VD: chọn 5 nếu lương về ngày 5 hằng tháng.">
            <Select value={startDay} onChange={(e) => setStartDay(Number(e.target.value))}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>Ngày {d}</option>)}
            </Select>
          </Field>
        </div>
      )}

      {step >= 1 && step <= 3 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{STEP_INTRO[step]}</p>
          <AccountList items={accounts.filter((a) => ACCOUNT_TYPES[a.type].group === GROUP_OF_STEP[step])} />
          {formOpen ? (
            <Card>
              <AccountForm
                key={step}
                group={GROUP_OF_STEP[step]}
                onAdded={(a) => { setAccounts((s) => [...s, a]); setFormOpen(false); }}
                onCancel={() => setFormOpen(false)}
              />
            </Card>
          ) : (
            <Button variant="secondary" onClick={() => setFormOpen(true)}><Plus className="size-4" /> Thêm</Button>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">Hóa đơn hằng tháng (điện, nước, internet, học phí…) và thu nhập định kỳ (lương…). App sẽ nhắc trước hạn.</p>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {recurring.length === 0 && <li className="px-4 py-3 text-sm text-muted">Chưa có mục nào.</li>}
            {recurring.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted">Ngày {r.day} hằng tháng · {r.kind === "INCOME" ? "Thu" : "Chi"}</p>
                </div>
                <p className={`money font-medium ${r.kind === "INCOME" ? "text-income" : "text-expense"}`}>{formatVnd(r.amount)}</p>
              </li>
            ))}
          </ul>
          {formOpen ? (
            <Card><RecurringForm accounts={accounts} onAdded={(r) => { setRecurring((s) => [...s, r]); setFormOpen(false); }} onCancel={() => setFormOpen(false)} /></Card>
          ) : (
            <Button variant="secondary" onClick={() => setFormOpen(true)}><Plus className="size-4" /> Thêm</Button>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="flex flex-col gap-3">
          <Card className="text-center">
            <p className="text-sm text-muted">Tài sản ròng ban đầu</p>
            <p className={`money mt-1 text-3xl font-semibold ${netWorth < 0 ? "text-expense" : ""}`}>{formatVnd(netWorth)}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div><p className="text-muted">Tài sản</p><p className="money font-medium">{formatVnd(assets)}</p></div>
              <div><p className="text-muted">Nợ</p><p className="money font-medium text-expense">{formatVnd(debts)}</p></div>
            </div>
          </Card>
          <p className="text-sm text-muted">
            Đã khai báo {accounts.length} tài khoản/tài sản và {recurring.length} khoản định kỳ. Có thể thêm hoặc sửa bất cứ lúc nào.
          </p>
          <p className="text-sm text-muted">Bước tiếp theo: vào <b>Cài đặt → Mời người nhà</b> để tạo mã mời.</p>
        </div>
      )}

      <ErrorText>{error}</ErrorText>

      <div className="sticky bottom-0 mt-auto flex gap-2 bg-bg py-3 pb-safe">
        {step > 0 && <Button variant="secondary" onClick={() => go(step - 1)} disabled={pending}>Quay lại</Button>}
        {step < 5 ? (
          <>
            {step > 0 && <Button variant="ghost" onClick={() => go(step + 1)} disabled={pending}>Bỏ qua</Button>}
            <Button onClick={next} disabled={pending} className="flex-1">{pending ? "Đang lưu…" : "Tiếp"}</Button>
          </>
        ) : (
          <Button onClick={finish} disabled={pending} className="flex-1">{pending ? "Đang hoàn tất…" : "Vào app"}</Button>
        )}
      </div>
    </Page>
  );
}

function RecurringForm({ accounts, onAdded, onCancel }: {
  accounts: AddedAccount[]; onAdded: (r: AddedRecurring) => void; onCancel: () => void;
}) {
  const [v, setV] = useState({ kind: "BILL", name: "", amount: "", day: "", accountId: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const wallets = accounts.filter((a) => ACCOUNT_TYPES[a.type].group === "WALLET" || a.type === "CREDIT_CARD");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await addRecurringAction(v);
      if (r.ok) onAdded(r.item); else setErrors(r.errors);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <Field label="Loại">
        <Select value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })}>
          <option value="BILL">Hóa đơn / khoản chi</option>
          <option value="INCOME">Thu nhập (lương…)</option>
        </Select>
      </Field>
      <Field label="Tên" error={errors.name}>
        <Input value={v.name} placeholder={v.kind === "INCOME" ? "VD: Lương chồng" : "VD: Tiền điện"} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label="Số tiền (₫)" error={errors.amount} hint="Hóa đơn thay đổi theo tháng thì nhập số trung bình.">
        <Input value={v.amount} inputMode="numeric" className="money" onChange={(e) => setV({ ...v, amount: formatVndTyping(e.target.value) })} />
      </Field>
      <Field label="Ngày hằng tháng" error={errors.day}>
        <Input value={v.day} inputMode="numeric" placeholder="VD: 10" onChange={(e) => setV({ ...v, day: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
      </Field>
      {wallets.length > 0 && (
        <Field label={v.kind === "INCOME" ? "Tiền về ví (tùy chọn)" : "Trả từ ví (tùy chọn)"}>
          <Select value={v.accountId} onChange={(e) => setV({ ...v, accountId: e.target.value })}>
            <option value="">— Chưa chọn —</option>
            {wallets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
      )}
      <ErrorText>{errors._}</ErrorText>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Đóng</Button>
        <Button type="submit" disabled={pending} className="flex-1">{pending ? "Đang lưu…" : "Lưu"}</Button>
      </div>
    </form>
  );
}

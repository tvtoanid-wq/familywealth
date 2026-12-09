"use client";

import { useState, useTransition } from "react";
import { ACCOUNT_TYPES, type AccountType, type WizardGroup, typesInGroup } from "@/lib/core/accounts";
import { formatVndTyping } from "@/lib/core/money";
import { Button, ErrorText, Field, Input, Select } from "@/components/ui";
import { addAccountAction, type AddedAccount } from "@/app/onboarding/wizard/actions";

/** Form khai báo 1 tài khoản (dựng tự động theo loại — src/lib/core/accounts.ts). */
export function AccountForm({
  group, onAdded, onCancel, allowPrivate = true, defaultVisibility = "SHARED", only,
}: {
  group: WizardGroup;
  onAdded: (a: AddedAccount) => void;
  onCancel: () => void;
  allowPrivate?: boolean;
  defaultVisibility?: "SHARED" | "PRIVATE";
  only?: AccountType[];
}) {
  const types = typesInGroup(group).filter((t) => !only || only.includes(t.type));
  const [type, setType] = useState<AccountType>(types[0].type);
  const spec = ACCOUNT_TYPES[type];
  const initial = () => Object.fromEntries(spec.fields.filter((f) => f.defaultValue).map((f) => [f.key, f.defaultValue!]));
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [visibility, setVisibility] = useState<"SHARED" | "PRIVATE">(defaultVisibility);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [clientId, setClientId] = useState(() => crypto.randomUUID());
  const [pending, start] = useTransition();

  function changeType(t: AccountType) {
    setType(t);
    setValues(Object.fromEntries(ACCOUNT_TYPES[t].fields.filter((f) => f.defaultValue).map((f) => [f.key, f.defaultValue!])));
    setErrors({});
  }

  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await addAccountAction({ type, raw: values, visibility, clientId });
      if (res.ok) {
        onAdded(res.account);
        setValues(initial());
        setErrors({});
        setClientId(crypto.randomUUID());
      } else {
        setErrors(res.errors);
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      {types.length > 1 && (
        <Field label="Loại">
          <Select value={type} onChange={(e) => changeType(e.target.value as AccountType)}>
            {types.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
          </Select>
        </Field>
      )}
      {spec.fields.map((f) => (
        <Field key={f.key} label={f.label} error={errors[f.key]} hint={f.hint}>
          {f.kind === "select" ? (
            <Select value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)}>
              {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          ) : f.kind === "boolean" ? (
            <Select value={values[f.key] ?? "false"} onChange={(e) => set(f.key, e.target.value)}>
              <option value="true">Có</option>
              <option value="false">Không</option>
            </Select>
          ) : (
            <Input
              value={values[f.key] ?? ""}
              aria-invalid={Boolean(errors[f.key])}
              placeholder={f.placeholder}
              type={f.kind === "date" ? "date" : "text"}
              inputMode={f.kind === "money" || f.kind === "day" ? "numeric" : f.kind === "number" || f.kind === "percent" ? "decimal" : undefined}
              onChange={(e) => set(f.key, f.kind === "money" ? formatVndTyping(e.target.value) : e.target.value)}
            />
          )}
        </Field>
      ))}
      <Field label={`${spec.openingLabel} (₫)`} error={errors.opening} hint="Bỏ trống nếu bằng 0.">
        <Input
          value={values.opening ?? ""}
          inputMode="numeric"
          placeholder="0"
          aria-invalid={Boolean(errors.opening)}
          className="money"
          onChange={(e) => set("opening", formatVndTyping(e.target.value))}
        />
      </Field>
      {allowPrivate && (
        <Field label="Ai được xem" hint={visibility === "PRIVATE" ? "Chỉ mình bạn thấy số dư và giao dịch." : "Cả nhà cùng thấy."}>
          <Select value={visibility} onChange={(e) => setVisibility(e.target.value as "SHARED" | "PRIVATE")}>
            <option value="SHARED">Chung — cả nhà</option>
            <option value="PRIVATE">Riêng — chỉ mình tôi</option>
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

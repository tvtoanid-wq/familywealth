"use client";

import { useActionState, useState } from "react";
import { Home, KeyRound } from "lucide-react";
import { Button, Card, ErrorText, Field, Input } from "@/components/ui";
import { createFamilyAction, joinFamilyAction } from "./actions";
import { normalizeInviteCode } from "@/lib/core/invite-code";

export function OnboardingChoice({ defaultName }: { defaultName: string }) {
  const [mode, setMode] = useState<"create" | "join" | null>(null);
  const [createState, createAction, creating] = useActionState(createFamilyAction, null);
  const [joinState, joinAction, joining] = useActionState(joinFamilyAction, null);
  const [code, setCode] = useState("");

  if (mode === null) {
    return (
      <div className="grid gap-3">
        <button onClick={() => setMode("create")} className="text-left">
          <Card className="flex items-center gap-4 active:bg-bg">
            <Home className="size-8 text-brand" aria-hidden />
            <div>
              <p className="font-semibold">Tạo gia đình mới</p>
              <p className="text-sm text-muted">Bạn sẽ là người quản lý (ADMIN), mời người nhà sau.</p>
            </div>
          </Card>
        </button>
        <button onClick={() => setMode("join")} className="text-left">
          <Card className="flex items-center gap-4 active:bg-bg">
            <KeyRound className="size-8 text-brand" aria-hidden />
            <div>
              <p className="font-semibold">Tôi có mã mời</p>
              <p className="text-sm text-muted">Nhập mã 6 ký tự người nhà gửi cho bạn.</p>
            </div>
          </Card>
        </button>
      </div>
    );
  }

  if (mode === "create") {
    return (
      <Card>
        <form action={createAction} className="flex flex-col gap-4">
          <h2 className="font-semibold">Tạo gia đình mới</h2>
          <Field label="Tên gia đình">
            <Input name="familyName" required maxLength={60} defaultValue="Nhà mình" autoFocus />
          </Field>
          <Field label="Tên của bạn (hiện cho người nhà)">
            <Input name="displayName" required maxLength={40} defaultValue={defaultName} placeholder="VD: Bố Toàn" />
          </Field>
          <ErrorText>{createState?.error}</ErrorText>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setMode(null)}>Quay lại</Button>
            <Button type="submit" disabled={creating} className="flex-1">{creating ? "Đang tạo…" : "Tạo gia đình"}</Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <Card>
      <form action={joinAction} className="flex flex-col gap-4">
        <h2 className="font-semibold">Nhập mã mời</h2>
        <Field label="Mã mời (6 ký tự)" hint="Không phân biệt chữ hoa/thường.">
          <Input
            name="code"
            required
            value={code}
            onChange={(e) => setCode(normalizeInviteCode(e.target.value).slice(0, 6))}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="one-time-code"
            className="text-center font-mono text-2xl tracking-[0.4em]"
            placeholder="ABC234"
            autoFocus
          />
        </Field>
        <Field label="Tên của bạn (hiện cho người nhà)">
          <Input name="displayName" required maxLength={40} defaultValue={defaultName} placeholder="VD: Mẹ Lan" />
        </Field>
        <ErrorText>{joinState?.error}</ErrorText>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => setMode(null)}>Quay lại</Button>
          <Button type="submit" disabled={joining || code.length !== 6} className="flex-1">{joining ? "Đang kiểm tra…" : "Tham gia"}</Button>
        </div>
      </form>
    </Card>
  );
}

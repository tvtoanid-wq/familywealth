"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui";
import { AccountForm } from "@/components/onboarding/AccountForm";
import type { WizardGroup } from "@/lib/core/accounts";

const GROUPS: { g: WizardGroup; label: string }[] = [{ g: "WALLET", label: "Ví & tài khoản" }, { g: "ASSET", label: "Tài sản" }, { g: "DEBT", label: "Khoản nợ" }];

export function AddAccountClient() {
  const router = useRouter();
  const [g, setG] = useState<WizardGroup>("WALLET");
  return (
    <>
      <h1 className="text-xl font-semibold">Thêm tài khoản</h1>
      <div role="group" aria-label="Nhóm" className="flex gap-2">
        {GROUPS.map((x) => <button key={x.g} type="button" aria-pressed={g === x.g} onClick={() => setG(x.g)}
          className={`min-h-9 rounded-full border px-3 text-sm ${g === x.g ? "border-brand bg-brand/10 text-brand" : "border-border bg-card text-muted"}`}>{x.label}</button>)}
      </div>
      <Card><AccountForm key={g} group={g} onAdded={() => { router.push("/tai-san"); router.refresh(); }} onCancel={() => router.back()} /></Card>
    </>
  );
}

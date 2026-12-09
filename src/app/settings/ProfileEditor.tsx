"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, Pencil } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button, Card, ErrorText, Input } from "@/components/ui";
import { updateAvatarAction, updateDisplayNameAction } from "./actions";

const SIZE = 192;

/** Đọc ảnh, cắt vuông ở giữa, thu nhỏ còn 192×192, nén JPEG (≈ 15–30 KB). */
async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();
  for (const q of [0.85, 0.7, 0.55]) {
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length <= 55_000) return url;
  }
  throw new Error("too_big");
}

export function ProfileEditor({ name, email, avatar, custom, hasGooglePhoto }: {
  name: string; email: string | null; avatar: string | null; custom: boolean; hasGooglePhoto: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    start(async () => {
      try {
        const url = await shrinkImage(file);
        const r = await updateAvatarAction(url);
        setError(r.error);
      } catch {
        setError("Không đọc được ảnh này. Thử ảnh khác (JPG/PNG).");
      }
    });
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => fileRef.current?.click()} disabled={pending}
          className="relative shrink-0 rounded-full" aria-label="Đổi ảnh đại diện">
          <Avatar name={name} src={avatar} size={64} />
          <span className="absolute -right-1 -bottom-1 rounded-full border-2 border-card bg-brand p-1 text-white">
            <Camera className="size-3.5" />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        <div className="min-w-0 flex-1">
          {editing ? (
            <form className="flex gap-2" onSubmit={(e) => {
              e.preventDefault();
              start(async () => { const r = await updateDisplayNameAction(draft); setError(r.error); if (!r.error) setEditing(false); });
            }}>
              <Input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={40} autoFocus />
              <Button type="submit" disabled={pending}>Lưu</Button>
            </form>
          ) : (
            <button type="button" className="flex max-w-full items-center gap-2 text-left" onClick={() => { setDraft(name); setEditing(true); }}>
              <span className="truncate font-medium">{name}</span>
              <Pencil className="size-4 shrink-0 text-muted" aria-label="Sửa tên" />
            </button>
          )}
          <p className="truncate text-sm text-muted">{email}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <button type="button" className="text-brand" onClick={() => fileRef.current?.click()} disabled={pending}>
          {pending ? "Đang lưu…" : "Chọn ảnh từ điện thoại"}
        </button>
        {custom && hasGooglePhoto && (
          <button type="button" className="text-muted underline" disabled={pending}
            onClick={() => start(async () => { const r = await updateAvatarAction(null); setError(r.error); })}>
            Dùng lại ảnh Google
          </button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

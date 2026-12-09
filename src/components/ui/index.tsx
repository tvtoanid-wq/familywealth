import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white active:opacity-90 disabled:opacity-50",
  secondary: "border border-border bg-card text-fg active:bg-bg disabled:opacity-50",
  ghost: "text-brand active:opacity-70 disabled:opacity-50",
  danger: "border border-expense/40 bg-card text-expense active:bg-expense/5 disabled:opacity-50",
};

export function Button({ variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-medium transition ${variants[variant]} ${className}`}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-border bg-card p-4 ${className}`}>{children}</div>;
}

export function Page({ title, children, back }: { title?: string; children: ReactNode; back?: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 pt-safe pb-safe">
      {(title || back) && (
        <header className="flex items-center gap-2 pt-4">
          {back}
          {title && <h1 className="text-xl font-semibold">{title}</h1>}
        </header>
      )}
      {children}
    </main>
  );
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs text-expense" role="alert">{error}</span>}
    </label>
  );
}

const inputCls =
  "min-h-11 w-full rounded-xl border border-border bg-card px-3 text-fg outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-expense";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="rounded-xl bg-expense/10 px-3 py-2 text-sm text-expense" role="alert">{children}</p>;
}

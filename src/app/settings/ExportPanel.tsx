import { Card } from "@/components/ui";

/** Xuất Excel theo chế độ xem; tải trực tiếp từ /api/export. */
export function ExportPanel() {
  const btn = "inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-card px-3 text-[15px] font-medium text-brand active:bg-bg";
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Xuất Excel</h2>
      <Card className="flex flex-col gap-3">
        <p className="text-sm text-muted">File .xlsx 7 sheet, số tiền có định dạng ₫ và dòng tổng là công thức. Chỉ gồm dữ liệu bạn được phép xem.</p>
        <div className="flex gap-2">
          <a className={btn} href="/api/export" download>Cả gia đình</a>
          <a className={btn} href="/api/export?m=mine" download>Của tôi</a>
        </div>
      </Card>
    </section>
  );
}

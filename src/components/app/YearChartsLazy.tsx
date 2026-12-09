"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentProps } from "react";

const Real = dynamic(() => import("@/components/app/YearCharts").then((m) => m.YearCharts), {
  ssr: false,
  loading: () => <Placeholder />,
});
type Props = ComponentProps<typeof Real>;
function Placeholder() { return <div className="min-h-64 animate-pulse rounded-2xl bg-card" aria-hidden />; }

/** Biểu đồ năm nằm dưới màn hình đầu: chỉ nạp khi cuộn tới gần (giảm JS lúc mở app). */
export function YearCharts(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref}>{near ? <Real {...props} /> : <Placeholder />}</div>;
}

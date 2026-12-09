/* eslint-disable @next/next/no-img-element -- ảnh Google nhỏ, không cần tối ưu qua next/image */

const COLORS = ["#4F46E5", "#059669", "#D97706", "#DB2777", "#0891B2", "#7C3AED"];

/** Chữ cái đầu của tên cuối (kiểu Việt: "Trần Văn Toàn" → "T"). */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts[parts.length - 1][0]!.toUpperCase();
}

function colorOf(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return COLORS[h % COLORS.length];
}

/** Ảnh đại diện tròn: ảnh Google nếu có, không thì chữ cái đầu trên nền màu. */
export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  if (src && (src.startsWith("https://") || src.startsWith("data:image/"))) {
    return (
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="shrink-0 rounded-full border border-border object-cover"
        style={style}
      />
    );
  }
  return (
    <span
      aria-label={name}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ ...style, backgroundColor: colorOf(name) }}
    >
      {initialsOf(name)}
    </span>
  );
}

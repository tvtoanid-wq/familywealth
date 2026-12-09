/** Hồ sơ người dùng từ Google (thuần, test độc lập). */

type Meta = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/**
 * Tên theo thứ tự Việt Nam "Họ Đệm Tên". Google trả full_name theo kiểu phương Tây ("Toàn Trần Văn")
 * nhưng có sẵn family_name ("Trần Văn") và given_name ("Toàn").
 */
export function vietnameseName(meta: Meta): string | null {
  const family = str(meta.family_name);
  const given = str(meta.given_name);
  if (family && given) return `${family} ${given}`;
  return str(meta.full_name) ?? str(meta.name);
}

/** Link ảnh Google (chỉ nhận https). */
export function googleAvatar(meta: Meta, identityData?: Meta | null): string | null {
  for (const v of [meta.avatar_url, meta.picture, identityData?.avatar_url, identityData?.picture]) {
    const s = str(v);
    if (s && s.startsWith("https://")) return s;
  }
  return null;
}

export const MAX_AVATAR_DATA_URL = 60_000;

/** Ảnh tự chọn hợp lệ: data URL JPEG/PNG/WebP base64, ≤ 60 KB (khớp ràng buộc DB). */
export function isValidAvatarDataUrl(s: string): boolean {
  return s.length <= MAX_AVATAR_DATA_URL && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
}

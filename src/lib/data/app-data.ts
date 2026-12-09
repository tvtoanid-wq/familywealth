import "server-only";
import { cache } from "react";
import { requireMember } from "@/lib/session";
import { loadFamilyData } from "./load-view";

/** Nạp 1 lần mỗi request, dùng chung cho layout và trang. */
export const getAppData = cache(async () => {
  const s = await requireMember();
  const m = s.membership;
  const data = await loadFamilyData({ familyId: m.familyId, userId: s.userId, defaultAccountId: m.defaultAccountId });
  return { s, m, data };
});

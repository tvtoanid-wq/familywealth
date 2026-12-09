import "server-only";
import { computeReminders } from "@/lib/core/reminders";
import type { LoadedData } from "./load-view";

export const remindersFor = (d: LoadedData, isAdmin = false) => computeReminders({
  today: d.today, view: d.viewFor("FAMILY"), closedMonths: new Set(d.closedMonths), firstMonth: d.firstMonth,
  staleWallets: d.staleWallets, weekExpense: d.weekExpense, digest: true, isAdmin,
});

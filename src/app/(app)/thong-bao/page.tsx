import { getAppData } from "@/lib/data/app-data";
import { remindersFor } from "@/lib/data/reminders";
import { NotificationList } from "@/components/app/NotificationList";

export const metadata = { title: "Thông báo" };
export default async function Notifications() {
  const { data, m } = await getAppData();
  return <NotificationList items={remindersFor(data, m.role === "ADMIN")} />;
}

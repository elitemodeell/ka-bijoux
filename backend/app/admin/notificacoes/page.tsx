import Header from "@/components/admin/Header";
import { NotificationBell } from "@/components/admin/AdminNotifications";
import { adminPageSession } from "@/lib/admin-page-session";

export const dynamic = "force-dynamic";
export default async function NotificationsPage() {
  await adminPageSession("notifications.view");
  return <div className="max-w-3xl"><Header title="Notificações" subtitle="Atualizações da operação e suas preferências de alertas" /><NotificationBell inline /></div>;
}

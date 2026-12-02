"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import { AdminNotificationProvider, NotificationBell, useAdminNotifications } from "./AdminNotifications";
import Link from "./AdminLink";
import AdminIcon from "./AdminIcon";

function DesktopHeader() {
  const admin = useAdminNotifications()?.admin;
  return <header className="admin-desktop-header hidden items-center justify-between border-b border-gray-100 bg-white px-7 py-3 lg:flex"><p className="text-sm font-medium text-gray-500">KA Bijoux <span className="mx-2 text-gray-300">/</span> Espaço de trabalho</p><div className="flex items-center gap-4"><NotificationBell /><Link href="/admin/minha-conta" className="flex items-center gap-2 text-sm font-semibold"><span className="admin-avatar"><AdminIcon name="account" /></span>{admin?.name || "Minha conta"}</Link></div></header>;
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return <main className="admin-shell">{children}</main>;
  }
  return (
    <AdminNotificationProvider><div className="admin-shell min-h-dvh bg-gray-50 lg:flex">
      <Sidebar />
      <main id="admin-content" className="min-w-0 flex-1">
        <DesktopHeader />
        <div className="admin-content-inner mx-auto p-4 pb-8 sm:p-6 lg:p-7">{children}</div>
      </main>
    </div></AdminNotificationProvider>
  );
}

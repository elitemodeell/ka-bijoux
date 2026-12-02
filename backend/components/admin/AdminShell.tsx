"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import { AdminNotificationProvider, NotificationBell, LiveOrderCounters } from "./AdminNotifications";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/") || pathname === "/admin/minha-conta") {
    return <main className="admin-shell">{children}</main>;
  }
  return (
    <AdminNotificationProvider><div className="admin-shell min-h-dvh bg-gray-50 lg:flex">
      <Sidebar />
      <main id="admin-content" className="min-w-0 flex-1">
        <header className="hidden items-center justify-end border-b border-gray-100 bg-white px-8 py-2 lg:flex"><NotificationBell /></header>
        <div className="admin-content-inner mx-auto max-w-7xl p-4 pb-8 sm:p-6 lg:p-8">{["/admin/dashboard", "/admin/pedidos"].includes(pathname) && <LiveOrderCounters />}{children}</div>
      </main>
    </div></AdminNotificationProvider>
  );
}

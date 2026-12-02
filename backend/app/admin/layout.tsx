export const dynamic = 'force-dynamic';
import AdminShell from "@/components/admin/AdminShell";
import "./admin.css";
export const metadata = { manifest: "/admin/manifest.webmanifest", icons: { apple: "/images/brand/ka-bijoux-logo-story-icon.png" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>{children}</AdminShell>
  );
}

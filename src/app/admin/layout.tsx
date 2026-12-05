import { requireAdmin } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAdmin();

  return (
    <div className="min-h-screen bg-background flex">
      <AdminSidebar
        userName={profile.name || profile.email}
        userEmail={profile.email}
        avatarUrl={profile.avatarUrl}
        isSuperAdmin={profile.role === "SUPER_ADMIN"}
      />
      <main className="flex-1 p-6 lg:p-8 ml-0 lg:ml-64">{children}</main>
    </div>
  );
}

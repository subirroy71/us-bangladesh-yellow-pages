import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { UsersTable } from "@/components/admin/users-table";

export default async function AdminUsersPage() {
  const { profile: adminProfile } = await requireAdmin();

  const users = await prisma.userProfile.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      accessGrants: {
        where: {
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        take: 1,
      },
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">
        User Access Management
      </h1>
      <UsersTable users={users} adminId={adminProfile.id} isSuperAdmin={adminProfile.role === "SUPER_ADMIN"} />
    </div>
  );
}

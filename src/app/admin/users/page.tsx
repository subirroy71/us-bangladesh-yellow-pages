import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { UsersTable } from "@/components/admin/users-table";

export default async function AdminUsersPage() {
  await requireAdmin();

  const grants = await prisma.accessGrant.findMany({
    include: {
      grantedTo: true,
      grantedBy: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        User Access Management
      </h1>
      <UsersTable grants={grants} />
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { CategoriesManager } from "@/components/admin/categories-manager";

export default async function AdminCategoriesPage() {
  await requireAdmin();

  const groups = await prisma.categoryGroup.findMany({
    include: {
      categories: {
        include: {
          _count: { select: { listings: true } },
        },
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">
        Category Management
      </h1>
      <CategoriesManager groups={groups} />
    </div>
  );
}

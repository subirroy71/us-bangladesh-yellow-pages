export interface CategoryOption {
  id: string;
  name: string;
  groupName: string;
}

export interface CategoryGroup {
  name: string;
  categories: CategoryOption[];
}

import { prisma } from "@/lib/prisma";

export async function getGroupedCategories(): Promise<CategoryGroup[]> {
  const groups = await prisma.categoryGroup.findMany({
    include: {
      categories: {
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: { sortOrder: "asc" },
  });

  return groups.map((group) => ({
    name: group.name,
    categories: group.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      groupName: group.name,
    })),
  }));
}

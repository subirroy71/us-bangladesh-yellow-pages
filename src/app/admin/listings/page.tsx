import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ListingsTable } from "@/components/admin/listings-table";
import { ListingStatus } from "@prisma/client";

interface Props {
  searchParams: { status?: string; page?: string };
}

export default async function AdminListingsPage({ searchParams }: Props) {
  await requireAdmin();

  const status = (searchParams.status as ListingStatus) || undefined;
  const page = parseInt(searchParams.page || "1", 10);
  const pageSize = 20;

  const where = status ? { status } : {};

  const [listings, total, categories] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: { category: { include: { group: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.listing.count({ where }),
    prisma.category.findMany({
      where: { isActive: true },
      include: { group: true },
      orderBy: [{ group: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">
        Manage Listings
      </h1>
      <ListingsTable
        listings={listings}
        total={total}
        page={page}
        pageSize={pageSize}
        currentStatus={status || "ALL"}
        categories={categories}
      />
    </div>
  );
}

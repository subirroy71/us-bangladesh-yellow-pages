import { prisma } from "@/lib/prisma";
import { getUserProfile } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { DirectoryList } from "@/components/directory/directory-list";
import { DirectorySearch } from "@/components/directory/directory-search";
import { DirectoryHeader } from "@/components/directory/directory-header";
import { Watermark } from "@/components/directory/watermark";
import { Prisma } from "@prisma/client";

interface Props {
  searchParams: {
    query?: string;
    categoryId?: string;
    city?: string;
    state?: string;
    page?: string;
  };
}

export default async function DirectoryPage({ searchParams }: Props) {
  const profile = await getUserProfile();

  const query = searchParams.query || "";
  const categoryId = searchParams.categoryId || "";
  const city = searchParams.city || "";
  const state = searchParams.state || "";
  const page = parseInt(searchParams.page || "1", 10);
  const pageSize = 20;

  // Build where clause
  const where: Prisma.ListingWhereInput = {
    status: "APPROVED",
  };

  if (query) {
    where.OR = [
      { businessName: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
      { contactName: { contains: query, mode: "insensitive" } },
    ];
  }
  if (categoryId) where.categoryId = categoryId;
  if (city) where.city = { contains: city, mode: "insensitive" };
  if (state) where.state = { contains: state, mode: "insensitive" };

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: { category: { include: { group: true } } },
      orderBy: { businessName: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.listing.count({ where }),
  ]);

  // Fetch categories and unique cities/states for search filters
  const [categories, cities, states] = await Promise.all([
    prisma.category.findMany({
      include: { group: true },
      orderBy: [{ group: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    }),
    prisma.listing.findMany({
      where: { status: "APPROVED" },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    }),
    prisma.listing.findMany({
      where: { status: "APPROVED" },
      select: { state: true },
      distinct: ["state"],
      orderBy: { state: "asc" },
    }),
  ]);

  // Audit log only for authenticated users
  if (profile) {
    const auditAction = query || categoryId || city || state ? "SEARCH" : "VIEW_DIRECTORY";
    await logAudit({
      action: auditAction,
      actorId: profile.supabaseId,
      actorEmail: profile.email,
      resource: "directory",
      metadata: {
        query: query || null,
        categoryId: categoryId || null,
        city: city || null,
        state: state || null,
        page,
        resultsCount: total,
      },
    });
  }

  return (
    <div className="min-h-screen bg-background relative">
      {profile && <Watermark name={profile.name || ""} email={profile.email} />}
      {profile ? (
        <DirectoryHeader userName={profile.name || profile.email} />
      ) : (
        <DirectoryHeader />
      )}

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-primary">
            Business Directory
          </h1>
          <p className="text-muted-foreground mt-1">
            US-Bangladesh Yellow Pages 2026
          </p>
        </div>

        <DirectorySearch
          currentQuery={query}
          currentCategoryId={categoryId}
          currentCity={city}
          currentState={state}
          categories={categories.map((c) => ({
            id: c.id,
            name: c.name,
            groupName: c.group.name,
          }))}
          cities={cities.map((c) => c.city)}
          states={states.map((s) => s.state)}
        />

        <DirectoryList
          listings={listings}
          total={total}
          page={page}
          pageSize={pageSize}
          searchParams={searchParams}
          isAuthenticated={!!profile}
        />
      </div>

      {/* Footer watermark bar */}
      {profile && (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900/80 text-white text-xs text-center py-1 z-50 pointer-events-none print:hidden">
          Viewed by: {profile.name || profile.email} ({profile.email})
        </div>
      )}
    </div>
  );
}

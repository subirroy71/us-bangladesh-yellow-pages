import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, CheckCircle, XCircle, Archive } from "lucide-react";

export default async function AdminDashboardPage() {
  const { user, profile } = await requireAdmin();

  await logAudit({
    action: "VIEW_ADMIN_DASHBOARD",
    actorId: user.id,
    actorEmail: profile.email,
    resource: "admin_dashboard",
  });

  const [pendingCount, approvedCount, rejectedCount, archivedCount, recentListings] =
    await Promise.all([
      prisma.listing.count({ where: { status: "PENDING" } }),
      prisma.listing.count({ where: { status: "APPROVED" } }),
      prisma.listing.count({ where: { status: "REJECTED" } }),
      prisma.listing.count({ where: { status: "ARCHIVED" } }),
      prisma.listing.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { category: { include: { group: true } } },
      }),
    ]);

  const stats = [
    {
      label: "Pending",
      value: pendingCount,
      icon: Clock,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
    },
    {
      label: "Approved",
      value: approvedCount,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Rejected",
      value: rejectedCount,
      icon: XCircle,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      label: "Archived",
      value: archivedCount,
      icon: Archive,
      color: "text-muted-foreground",
      bg: "bg-muted",
    },
  ];

  const statusBadge = (status: string) => {
    const variants: Record<string, string> = {
      PENDING: "bg-yellow-100 text-yellow-800",
      APPROVED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
      ARCHIVED: "bg-gray-100 text-gray-800",
    };
    return (
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-medium ${variants[status] || ""}`}
      >
        {status}
      </span>
    );
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.bg}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Submissions</CardTitle>
        </CardHeader>
        <CardContent>
          {recentListings.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No submissions yet.
            </p>
          ) : (
            <div className="space-y-3">
              {recentListings.map((listing) => (
                <div
                  key={listing.id}
                  className="flex items-center justify-between border-b pb-3 last:border-0"
                >
                  <div>
                    <p className="font-medium">{listing.businessName}</p>
                    <p className="text-sm text-muted-foreground">
                      {listing.category.name} &middot; {listing.city},{" "}
                      {listing.state}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {statusBadge(listing.status)}
                    <span className="text-xs text-muted-foreground">
                      {new Date(listing.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

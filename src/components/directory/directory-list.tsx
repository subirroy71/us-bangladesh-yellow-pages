"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, Globe, Building2, Lock } from "lucide-react";
import Image from "next/image";
import type { ListingWithCategory } from "@/types";

interface Props {
  listings: ListingWithCategory[];
  total: number;
  page: number;
  pageSize: number;
  searchParams: Record<string, string | undefined>;
  isAuthenticated: boolean;
}

export function DirectoryList({
  listings,
  total,
  page,
  pageSize,
  searchParams,
  isAuthenticated,
}: Props) {
  const router = useRouter();
  const totalPages = Math.ceil(total / pageSize);

  const buildPageUrl = (newPage: number) => {
    const params = new URLSearchParams();
    if (searchParams.query) params.set("query", searchParams.query);
    if (searchParams.categoryId) params.set("categoryId", searchParams.categoryId);
    if (searchParams.city) params.set("city", searchParams.city);
    if (searchParams.state) params.set("state", searchParams.state);
    params.set("page", String(newPage));
    return `/directory?${params.toString()}`;
  };

  if (listings.length === 0) {
    return (
      <div className="text-center py-12">
        <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground text-lg">No businesses found.</p>
        <p className="text-muted-foreground text-sm mt-1">
          Try adjusting your search filters.
        </p>
      </div>
    );
  }

  return (
    <div className="select-none">
      {!isAuthenticated && (
        <div className="mb-4 px-4 py-3 bg-brand-muted border border-primary/20 rounded-lg text-sm text-foreground">
          Sign in to see full contact details, address, website and more.
        </div>
      )}

      <p className="text-sm text-muted-foreground mb-4">
        Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}{" "}
        of {total} businesses
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {listings.map((listing) =>
          isAuthenticated ? (
            <Link
              key={listing.id}
              href={`/directory/${listing.id}`}
              className="block"
            >
              <Card className="hover:shadow-md transition-shadow h-full">
                <CardContent className="pt-4">
                  <div className="flex gap-4">
                    {listing.logoUrl ? (
                      <Image
                        src={listing.logoUrl}
                        alt=""
                        width={64}
                        height={64}
                        className="w-16 h-16 object-contain border rounded flex-shrink-0"
                        draggable={false}
                      />
                    ) : (
                      <div className="w-16 h-16 bg-brand-muted border rounded flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-8 h-8 text-brand-icon-muted" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground truncate">
                        {listing.businessName}
                      </h3>
                      <p className="text-sm text-primary">
                        {listing.category.name}
                      </p>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">
                          {listing.city}, {listing.state}
                        </span>
                      </div>
                      {listing.contactPhone && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Phone className="w-3 h-3 flex-shrink-0" />
                          <span>{listing.contactPhone}</span>
                        </div>
                      )}
                      {listing.website && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Globe className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{listing.website}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ) : (
            <div key={listing.id}>
              <Card className="h-full">
                <CardContent className="pt-4">
                  <div className="flex gap-4">
                    {listing.logoUrl ? (
                      <Image
                        src={listing.logoUrl}
                        alt=""
                        width={64}
                        height={64}
                        className="w-16 h-16 object-contain border rounded flex-shrink-0"
                        draggable={false}
                      />
                    ) : (
                      <div className="w-16 h-16 bg-brand-muted border rounded flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-8 h-8 text-brand-icon-muted" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground truncate">
                        {listing.businessName}
                      </h3>
                      <p className="text-sm text-primary">
                        {listing.category.name}
                      </p>
                      {listing.contactPhone && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                          <Phone className="w-3 h-3 flex-shrink-0" />
                          <span>{listing.contactPhone}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                        <Lock className="w-3 h-3 flex-shrink-0" />
                        <span>Sign in to see more</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => router.push(buildPageUrl(page - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => router.push(buildPageUrl(page + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, Archive, Eye, Building2 } from "lucide-react";
import type { ListingWithCategory } from "@/types";

interface Props {
  listings: ListingWithCategory[];
  total: number;
  page: number;
  pageSize: number;
  currentStatus: string;
}

const statusFilters = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Archived", value: "ARCHIVED" },
];

export function ListingsTable({
  listings,
  total,
  page,
  pageSize,
  currentStatus,
}: Props) {
  const router = useRouter();
  const [actionDialog, setActionDialog] = useState<{
    id: string;
    action: string;
    businessName: string;
  } | null>(null);
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);
  const [detailDialog, setDetailDialog] = useState<ListingWithCategory | null>(
    null
  );

  const totalPages = Math.ceil(total / pageSize);

  const handleFilter = (status: string) => {
    const params = new URLSearchParams();
    if (status !== "ALL") params.set("status", status);
    router.push(`/admin/listings?${params.toString()}`);
  };

  const handleAction = async () => {
    if (!actionDialog) return;
    setProcessing(true);

    try {
      const res = await fetch("/api/admin/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: actionDialog.id,
          action: actionDialog.action,
          notes,
        }),
      });

      if (res.ok) {
        router.refresh();
      }
    } finally {
      setProcessing(false);
      setActionDialog(null);
      setNotes("");
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING: "bg-yellow-100 text-yellow-800",
      APPROVED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
      ARCHIVED: "bg-gray-100 text-gray-800",
    };
    return (
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || ""}`}
      >
        {status}
      </span>
    );
  };

  return (
    <div>
      {/* Filters */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {statusFilters.map((filter) => (
          <Button
            key={filter.value}
            variant={currentStatus === filter.value ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilter(filter.value)}
            className={
              currentStatus === filter.value
                ? "bg-amber-600 hover:bg-amber-700"
                : ""
            }
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Business</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listings.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  No listings found.
                </TableCell>
              </TableRow>
            ) : (
              listings.map((listing) => (
                <TableRow key={listing.id}>
                  <TableCell className="font-medium">
                    {listing.businessName}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {listing.category.name}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {listing.city}, {listing.state}
                  </TableCell>
                  <TableCell>{statusBadge(listing.status)}</TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {new Date(listing.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDetailDialog(listing)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {listing.status !== "APPROVED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-600"
                          onClick={() =>
                            setActionDialog({
                              id: listing.id,
                              action: "APPROVE",
                              businessName: listing.businessName,
                            })
                          }
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                      )}
                      {listing.status !== "REJECTED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          onClick={() =>
                            setActionDialog({
                              id: listing.id,
                              action: "REJECT",
                              businessName: listing.businessName,
                            })
                          }
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      )}
                      {listing.status !== "ARCHIVED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-gray-600"
                          onClick={() =>
                            setActionDialog({
                              id: listing.id,
                              action: "ARCHIVE",
                              businessName: listing.businessName,
                            })
                          }
                        >
                          <Archive className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-4">
          <p className="text-sm text-gray-500">
            Showing {(page - 1) * pageSize + 1}-
            {Math.min(page * pageSize, total)} of {total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => {
                const params = new URLSearchParams();
                if (currentStatus !== "ALL")
                  params.set("status", currentStatus);
                params.set("page", String(page - 1));
                router.push(`/admin/listings?${params.toString()}`);
              }}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => {
                const params = new URLSearchParams();
                if (currentStatus !== "ALL")
                  params.set("status", currentStatus);
                params.set("page", String(page + 1));
                router.push(`/admin/listings?${params.toString()}`);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Action Dialog */}
      <Dialog
        open={!!actionDialog}
        onOpenChange={() => {
          setActionDialog(null);
          setNotes("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.action} &quot;{actionDialog?.businessName}&quot;?
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes for this action..."
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              disabled={processing}
              className={
                actionDialog?.action === "APPROVE"
                  ? "bg-green-600 hover:bg-green-700"
                  : actionDialog?.action === "REJECT"
                    ? "bg-red-600 hover:bg-red-700"
                    : ""
              }
            >
              {processing ? "Processing..." : `Confirm ${actionDialog?.action}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog
        open={!!detailDialog}
        onOpenChange={() => setDetailDialog(null)}
      >
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3">
              {detailDialog?.logoUrl ? (
                <img
                  src={detailDialog.logoUrl}
                  alt=""
                  className="w-14 h-14 object-contain border rounded shrink-0"
                />
              ) : (
                <div className="w-14 h-14 bg-amber-50 border rounded flex items-center justify-center shrink-0">
                  <Building2 className="w-7 h-7 text-amber-300" />
                </div>
              )}
              <DialogTitle>{detailDialog?.businessName}</DialogTitle>
            </div>
          </DialogHeader>
          {detailDialog && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">Status</span>
                {statusBadge(detailDialog.status)}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">Category</span>
                <span>
                  {detailDialog.category.name} ({detailDialog.category.group.name})
                </span>
              </div>
              {detailDialog.description && (
                <div>
                  <span className="text-gray-500">Description</span>
                  <p className="mt-1">{detailDialog.description}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">Contact</span>
                <span>{detailDialog.contactName}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">Email</span>
                <span>{detailDialog.contactEmail}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">Phone</span>
                <span>{detailDialog.contactPhone}</span>
              </div>
              {detailDialog.contactWhatsApp && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-500">WhatsApp</span>
                  <span>{detailDialog.contactWhatsApp}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">Address</span>
                <span>
                  {detailDialog.streetAddress}, {detailDialog.city},{" "}
                  {detailDialog.state} {detailDialog.zipCode}
                </span>
              </div>
              {detailDialog.website && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-500">Website</span>
                  <span className="break-all">{detailDialog.website}</span>
                </div>
              )}
              {detailDialog.yearEstablished && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-500">Est.</span>
                  <span>{detailDialog.yearEstablished}</span>
                </div>
              )}
              {detailDialog.services && (
                <div>
                  <span className="text-gray-500">Services</span>
                  <p className="mt-1">{detailDialog.services}</p>
                </div>
              )}
              {detailDialog.languages && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-500">Languages</span>
                  <span>{detailDialog.languages}</span>
                </div>
              )}
              {detailDialog.businessHours && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-500">Hours</span>
                  <span>{detailDialog.businessHours}</span>
                </div>
              )}
              {(detailDialog.facebookUrl || detailDialog.instagramUrl || detailDialog.linkedInUrl || detailDialog.youtubeUrl) && (
                <div>
                  <span className="text-gray-500">Social Media</span>
                  <div className="mt-1 space-y-1">
                    {detailDialog.facebookUrl && <p className="break-all text-blue-600">{detailDialog.facebookUrl}</p>}
                    {detailDialog.instagramUrl && <p className="break-all text-pink-500">{detailDialog.instagramUrl}</p>}
                    {detailDialog.linkedInUrl && <p className="break-all text-blue-700">{detailDialog.linkedInUrl}</p>}
                    {detailDialog.youtubeUrl && <p className="break-all text-red-600">{detailDialog.youtubeUrl}</p>}
                  </div>
                </div>
              )}
              {detailDialog.adminNotes && (
                <div>
                  <span className="text-gray-500">Admin Notes</span>
                  <p className="mt-1 text-amber-700">{detailDialog.adminNotes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

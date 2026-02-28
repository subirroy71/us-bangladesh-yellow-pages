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
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, Archive, Eye, Building2, Pencil } from "lucide-react";
import Image from "next/image";
import type { ListingWithCategory } from "@/types";
import type { Category, CategoryGroup } from "@prisma/client";

type CategoryWithGroup = Category & { group: CategoryGroup };

interface Props {
  listings: ListingWithCategory[];
  total: number;
  page: number;
  pageSize: number;
  currentStatus: string;
  categories: CategoryWithGroup[];
}

const statusFilters = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Archived", value: "ARCHIVED" },
];

type EditForm = {
  businessName: string;
  categoryId: string;
  description: string;
  website: string;
  yearEstablished: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  contactWhatsApp: string;
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedInUrl: string;
  youtubeUrl: string;
  languages: string;
  services: string;
  businessHours: string;
};

function toEditForm(listing: ListingWithCategory): EditForm {
  return {
    businessName: listing.businessName,
    categoryId: listing.categoryId,
    description: listing.description || "",
    website: listing.website || "",
    yearEstablished: listing.yearEstablished?.toString() || "",
    contactName: listing.contactName,
    contactEmail: listing.contactEmail,
    contactPhone: listing.contactPhone,
    contactWhatsApp: listing.contactWhatsApp || "",
    streetAddress: listing.streetAddress,
    city: listing.city,
    state: listing.state,
    zipCode: listing.zipCode,
    country: listing.country,
    facebookUrl: listing.facebookUrl || "",
    instagramUrl: listing.instagramUrl || "",
    linkedInUrl: listing.linkedInUrl || "",
    youtubeUrl: listing.youtubeUrl || "",
    languages: listing.languages || "",
    services: listing.services || "",
    businessHours: listing.businessHours || "",
  };
}

export function ListingsTable({
  listings,
  total,
  page,
  pageSize,
  currentStatus,
  categories,
}: Props) {
  const router = useRouter();
  const [actionDialog, setActionDialog] = useState<{
    id: string;
    action: string;
    businessName: string;
  } | null>(null);
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);
  const [detailDialog, setDetailDialog] = useState<ListingWithCategory | null>(null);
  const [editDialog, setEditDialog] = useState<ListingWithCategory | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [saving, setSaving] = useState(false);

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
      if (res.ok) router.refresh();
    } finally {
      setProcessing(false);
      setActionDialog(null);
      setNotes("");
    }
  };

  const openEdit = (listing: ListingWithCategory) => {
    setEditForm(toEditForm(listing));
    setEditDialog(listing);
  };

  const handleSave = async () => {
    if (!editDialog || !editForm) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: editDialog.id, data: editForm }),
      });
      if (res.ok) {
        setEditDialog(null);
        setEditForm(null);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const set = (field: keyof EditForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setEditForm((prev) => prev ? { ...prev, [field]: e.target.value } : prev);

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING: "bg-yellow-100 text-yellow-800",
      APPROVED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
      ARCHIVED: "bg-gray-100 text-gray-800",
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || ""}`}>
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
            className={currentStatus === filter.value ? "bg-primary hover:bg-primary/90" : ""}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-card">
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
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No listings found.
                </TableCell>
              </TableRow>
            ) : (
              listings.map((listing) => (
                <TableRow key={listing.id}>
                  <TableCell className="font-medium">{listing.businessName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{listing.category.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{listing.city}, {listing.state}</TableCell>
                  <TableCell>{statusBadge(listing.status)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(listing.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setDetailDialog(listing)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(listing)} title="Edit listing">
                        <Pencil className="w-4 h-4 text-primary" />
                      </Button>
                      {listing.status !== "APPROVED" && (
                        <Button variant="ghost" size="sm" className="text-green-600"
                          onClick={() => setActionDialog({ id: listing.id, action: "APPROVE", businessName: listing.businessName })}>
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                      )}
                      {listing.status !== "REJECTED" && (
                        <Button variant="ghost" size="sm" className="text-red-600"
                          onClick={() => setActionDialog({ id: listing.id, action: "REJECT", businessName: listing.businessName })}>
                          <XCircle className="w-4 h-4" />
                        </Button>
                      )}
                      {listing.status !== "ARCHIVED" && (
                        <Button variant="ghost" size="sm" className="text-muted-foreground"
                          onClick={() => setActionDialog({ id: listing.id, action: "ARCHIVE", businessName: listing.businessName })}>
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
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)} of {total}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1}
              onClick={() => {
                const params = new URLSearchParams();
                if (currentStatus !== "ALL") params.set("status", currentStatus);
                params.set("page", String(page - 1));
                router.push(`/admin/listings?${params.toString()}`);
              }}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages}
              onClick={() => {
                const params = new URLSearchParams();
                if (currentStatus !== "ALL") params.set("status", currentStatus);
                params.set("page", String(page + 1));
                router.push(`/admin/listings?${params.toString()}`);
              }}>
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Action Dialog */}
      <Dialog open={!!actionDialog} onOpenChange={() => { setActionDialog(null); setNotes(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.action} &quot;{actionDialog?.businessName}&quot;?
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes for this action..." rows={3} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>Cancel</Button>
            <Button onClick={handleAction} disabled={processing}
              className={
                actionDialog?.action === "APPROVE" ? "bg-green-600 hover:bg-green-700" :
                actionDialog?.action === "REJECT" ? "bg-red-600 hover:bg-red-700" : ""
              }>
              {processing ? "Processing..." : `Confirm ${actionDialog?.action}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={!!detailDialog} onOpenChange={() => setDetailDialog(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3">
              {detailDialog?.logoUrl ? (
                <Image src={detailDialog.logoUrl} alt="" width={56} height={56} className="w-14 h-14 object-contain border rounded shrink-0" />
              ) : (
                <div className="w-14 h-14 bg-brand-muted border rounded flex items-center justify-center shrink-0">
                  <Building2 className="w-7 h-7 text-brand-icon-muted" />
                </div>
              )}
              <DialogTitle>{detailDialog?.businessName}</DialogTitle>
            </div>
          </DialogHeader>
          {detailDialog && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-muted-foreground">Status</span>
                {statusBadge(detailDialog.status)}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-muted-foreground">Category</span>
                <span>{detailDialog.category.name} ({detailDialog.category.group.name})</span>
              </div>
              {detailDialog.description && (
                <div>
                  <span className="text-muted-foreground">Description</span>
                  <p className="mt-1">{detailDialog.description}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <span className="text-muted-foreground">Contact</span>
                <span>{detailDialog.contactName}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-muted-foreground">Email</span>
                <span>{detailDialog.contactEmail}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-muted-foreground">Phone</span>
                <span>{detailDialog.contactPhone}</span>
              </div>
              {detailDialog.contactWhatsApp && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">WhatsApp</span>
                  <span>{detailDialog.contactWhatsApp}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <span className="text-muted-foreground">Address</span>
                <span>{detailDialog.streetAddress}, {detailDialog.city}, {detailDialog.state} {detailDialog.zipCode}</span>
              </div>
              {detailDialog.website && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Website</span>
                  <span className="break-all">{detailDialog.website}</span>
                </div>
              )}
              {detailDialog.yearEstablished && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Est.</span>
                  <span>{detailDialog.yearEstablished}</span>
                </div>
              )}
              {detailDialog.services && (
                <div>
                  <span className="text-muted-foreground">Services</span>
                  <p className="mt-1">{detailDialog.services}</p>
                </div>
              )}
              {detailDialog.languages && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Languages</span>
                  <span>{detailDialog.languages}</span>
                </div>
              )}
              {detailDialog.businessHours && (
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Hours</span>
                  <span>{detailDialog.businessHours}</span>
                </div>
              )}
              {(detailDialog.facebookUrl || detailDialog.instagramUrl || detailDialog.linkedInUrl || detailDialog.youtubeUrl) && (
                <div>
                  <span className="text-muted-foreground">Social Media</span>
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
                  <span className="text-muted-foreground">Admin Notes</span>
                  <p className="mt-1 text-primary">{detailDialog.adminNotes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editDialog} onOpenChange={() => { setEditDialog(null); setEditForm(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit: {editDialog?.businessName}</DialogTitle>
          </DialogHeader>
          {editForm && (
            <div className="space-y-5 py-2">
              {/* Business Info */}
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-3 border-b pb-1">Business Info</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Label>Business Name</Label>
                    <Input value={editForm.businessName} onChange={set("businessName")} />
                  </div>
                  <div className="col-span-2">
                    <Label>Category</Label>
                    <select
                      value={editForm.categoryId}
                      onChange={set("categoryId")}
                      className="w-full border rounded-md px-3 py-2 text-sm bg-background text-foreground"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.group.name} → {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <Label>Description</Label>
                    <Textarea value={editForm.description} onChange={set("description")} rows={3} />
                  </div>
                  <div>
                    <Label>Website</Label>
                    <Input value={editForm.website} onChange={set("website")} placeholder="https://" />
                  </div>
                  <div>
                    <Label>Year Established</Label>
                    <Input type="number" value={editForm.yearEstablished} onChange={set("yearEstablished")} placeholder="e.g. 2010" />
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-3 border-b pb-1">Contact</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Contact Name</Label>
                    <Input value={editForm.contactName} onChange={set("contactName")} />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input type="email" value={editForm.contactEmail} onChange={set("contactEmail")} />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input value={editForm.contactPhone} onChange={set("contactPhone")} />
                  </div>
                  <div>
                    <Label>WhatsApp</Label>
                    <Input value={editForm.contactWhatsApp} onChange={set("contactWhatsApp")} />
                  </div>
                </div>
              </div>

              {/* Address */}
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-3 border-b pb-1">Address</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Label>Street Address</Label>
                    <Input value={editForm.streetAddress} onChange={set("streetAddress")} />
                  </div>
                  <div>
                    <Label>City</Label>
                    <Input value={editForm.city} onChange={set("city")} />
                  </div>
                  <div>
                    <Label>State</Label>
                    <Input value={editForm.state} onChange={set("state")} />
                  </div>
                  <div>
                    <Label>Zip Code</Label>
                    <Input value={editForm.zipCode} onChange={set("zipCode")} />
                  </div>
                  <div>
                    <Label>Country</Label>
                    <Input value={editForm.country} onChange={set("country")} />
                  </div>
                </div>
              </div>

              {/* Additional */}
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-3 border-b pb-1">Additional Info</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Languages</Label>
                    <Input value={editForm.languages} onChange={set("languages")} placeholder="e.g. English, Bengali" />
                  </div>
                  <div>
                    <Label>Business Hours</Label>
                    <Input value={editForm.businessHours} onChange={set("businessHours")} placeholder="e.g. Mon–Fri 9am–6pm" />
                  </div>
                  <div className="col-span-2">
                    <Label>Services</Label>
                    <Textarea value={editForm.services} onChange={set("services")} rows={3} placeholder="List services or specialties..." />
                  </div>
                </div>
              </div>

              {/* Social Media */}
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-3 border-b pb-1">Social Media</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Facebook</Label>
                    <Input value={editForm.facebookUrl} onChange={set("facebookUrl")} placeholder="https://facebook.com/..." />
                  </div>
                  <div>
                    <Label>Instagram</Label>
                    <Input value={editForm.instagramUrl} onChange={set("instagramUrl")} placeholder="https://instagram.com/..." />
                  </div>
                  <div>
                    <Label>LinkedIn</Label>
                    <Input value={editForm.linkedInUrl} onChange={set("linkedInUrl")} placeholder="https://linkedin.com/..." />
                  </div>
                  <div>
                    <Label>YouTube</Label>
                    <Input value={editForm.youtubeUrl} onChange={set("youtubeUrl")} placeholder="https://youtube.com/..." />
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditDialog(null); setEditForm(null); }}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-primary hover:bg-primary/90">
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import {
  sendListingApprovedEmail,
  sendListingRejectedEmail,
} from "@/lib/email";

async function getAdminProfile() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null };
  const profile = await prisma.userProfile.findUnique({
    where: { supabaseId: user.id },
  });
  if (!profile || (profile.role !== "ADMIN" && profile.role !== "SUPER_ADMIN")) {
    return { user, profile: null };
  }
  return { user, profile };
}

export async function POST(request: Request) {
  // Re-verify admin auth (defense-in-depth)
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.userProfile.findUnique({
    where: { supabaseId: user.id },
  });

  if (!profile || (profile.role !== "ADMIN" && profile.role !== "SUPER_ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { listingId, action, notes } = await request.json();

    if (!listingId || !action) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      return NextResponse.json(
        { error: "Listing not found" },
        { status: 404 }
      );
    }

    let newStatus: "APPROVED" | "REJECTED" | "ARCHIVED";
    let auditAction: "APPROVE_LISTING" | "REJECT_LISTING" | "ARCHIVE_LISTING";

    switch (action) {
      case "APPROVE":
        newStatus = "APPROVED";
        auditAction = "APPROVE_LISTING";
        break;
      case "REJECT":
        newStatus = "REJECTED";
        auditAction = "REJECT_LISTING";
        break;
      case "ARCHIVE":
        newStatus = "ARCHIVED";
        auditAction = "ARCHIVE_LISTING";
        break;
      default:
        return NextResponse.json(
          { error: "Invalid action" },
          { status: 400 }
        );
    }

    await prisma.listing.update({
      where: { id: listingId },
      data: {
        status: newStatus,
        adminNotes: notes || null,
        reviewedBy: profile.id,
        reviewedAt: new Date(),
      },
    });

    await logAudit({
      action: auditAction,
      actorId: user.id,
      actorEmail: profile.email,
      resource: "listing",
      resourceId: listingId,
      metadata: {
        businessName: listing.businessName,
        previousStatus: listing.status,
        newStatus,
        notes,
      },
      request,
    });

    // Send email notifications
    if (newStatus === "APPROVED") {
      sendListingApprovedEmail(listing.contactEmail, listing.businessName);
    } else if (newStatus === "REJECTED") {
      sendListingRejectedEmail(listing.contactEmail, listing.businessName, notes);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin listing action error:", error);
    return NextResponse.json(
      { error: "Failed to process action" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { user, profile } = await getAdminProfile();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!profile) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { listingId, data } = await request.json();

    if (!listingId || !data) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const existing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!existing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const updated = await prisma.listing.update({
      where: { id: listingId },
      data: {
        businessName: data.businessName,
        categoryId: data.categoryId,
        description: data.description || null,
        website: data.website || null,
        yearEstablished: data.yearEstablished ? parseInt(data.yearEstablished) : null,
        contactName: data.contactName,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
        contactWhatsApp: data.contactWhatsApp || null,
        streetAddress: data.streetAddress,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        country: data.country || "United States",
        facebookUrl: data.facebookUrl || null,
        instagramUrl: data.instagramUrl || null,
        linkedInUrl: data.linkedInUrl || null,
        youtubeUrl: data.youtubeUrl || null,
        languages: data.languages || null,
        services: data.services || null,
        businessHours: data.businessHours || null,
      },
    });

    await logAudit({
      action: "EDIT_LISTING",
      actorId: user.id,
      actorEmail: profile.email,
      resource: "listing",
      resourceId: listingId,
      metadata: { businessName: updated.businessName },
      request,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin listing edit error:", error);
    return NextResponse.json({ error: "Failed to update listing" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fullListingSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function GET(
  request: Request,
  { params }: { params: { token: string } }
) {
  try {
    const listing = await prisma.listing.findUnique({
      where: { editToken: params.token },
      include: {
        category: {
          include: { group: true },
        },
      },
    });

    if (!listing) {
      return NextResponse.json(
        { error: "Invalid edit token" },
        { status: 404 }
      );
    }

    // Don't expose the edit token in the response
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { editToken: _token, ...safe } = listing;
    return NextResponse.json(safe);
  } catch (error) {
    console.error("Edit token lookup error:", error);
    return NextResponse.json(
      { error: "Failed to fetch listing" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { token: string } }
) {
  try {
    const existing = await prisma.listing.findUnique({
      where: { editToken: params.token },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Invalid edit token" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const result = fullListingSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const data = result.data;

    const updated = await prisma.listing.update({
      where: { editToken: params.token },
      data: {
        businessName: data.businessName,
        categoryId: data.categoryId,
        description: data.description || null,
        website: data.website || null,
        yearEstablished: data.yearEstablished ?? null,
        contactName: data.contactName,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
        contactWhatsApp: data.contactWhatsApp || null,
        streetAddress: data.streetAddress,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        country: data.country,
        logoUrl: data.logoUrl || null,
        facebookUrl: data.facebookUrl || null,
        instagramUrl: data.instagramUrl || null,
        linkedInUrl: data.linkedInUrl || null,
        youtubeUrl: data.youtubeUrl || null,
        languages: data.languages || null,
        services: data.services || null,
        businessHours: data.businessHours || null,
        status: "PENDING", // Reset to pending on edit
        editTokenUsedAt: new Date(),
        adminNotes: null,
        reviewedBy: null,
        reviewedAt: null,
      },
    });

    await logAudit({
      action: "EDIT_LISTING",
      actorEmail: data.contactEmail,
      resource: "listing",
      resourceId: updated.id,
      metadata: { businessName: data.businessName },
      request,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Edit listing error:", error);
    return NextResponse.json(
      { error: "Failed to update listing" },
      { status: 500 }
    );
  }
}

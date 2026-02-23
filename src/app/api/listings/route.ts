import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fullListingSchema } from "@/lib/validations";
import { nanoid } from "nanoid";
import { logAudit } from "@/lib/audit";
import { sendEditTokenEmail } from "@/lib/email";
import {
  getSubmissionRateLimiter,
  checkRateLimit,
} from "@/lib/rate-limit";

export async function POST(request: Request) {
  // Rate limiting
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const limiter = getSubmissionRateLimiter();
  const { success } = await checkRateLimit(limiter, ip);
  if (!success) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const result = fullListingSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const data = result.data;
    const editToken = nanoid(32);

    const listing = await prisma.listing.create({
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
        editToken,
        status: "PENDING",
      },
    });

    await logAudit({
      action: "SUBMIT_LISTING",
      actorEmail: data.contactEmail,
      resource: "listing",
      resourceId: listing.id,
      metadata: { businessName: data.businessName },
      request,
    });

    // Send edit token email (non-blocking)
    sendEditTokenEmail(data.contactEmail, data.businessName, editToken);

    return NextResponse.json({ success: true, id: listing.id }, { status: 201 });
  } catch (error) {
    console.error("Listing submission error:", error);
    return NextResponse.json(
      { error: "Failed to submit listing" },
      { status: 500 }
    );
  }
}

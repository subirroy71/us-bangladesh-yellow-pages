import { prisma } from "@/lib/prisma";
import { getUserProfile } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { notFound } from "next/navigation";
import { Watermark } from "@/components/directory/watermark";
import Image from "next/image";
import { DirectoryHeader } from "@/components/directory/directory-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Building2,
  ArrowLeft,
  MessageCircle,
  Calendar,
  Clock,
  Languages,
  Briefcase,
  Facebook,
  Instagram,
  Linkedin,
  Youtube,
  Lock,
} from "lucide-react";
import Link from "next/link";

interface Props {
  params: { id: string };
}

export default async function ListingDetailPage({ params }: Props) {
  const profile = await getUserProfile();

  const listing = await prisma.listing.findUnique({
    where: { id: params.id, status: "APPROVED" },
    include: { category: { include: { group: true } } },
  });

  if (!listing) {
    notFound();
  }

  if (profile) {
    await logAudit({
      action: "VIEW_LISTING_DETAIL",
      actorId: profile.supabaseId,
      actorEmail: profile.email,
      resource: "listing",
      resourceId: listing.id,
      metadata: { businessName: listing.businessName },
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

      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/directory">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Directory
          </Button>
        </Link>

        <Card className="select-none">
          <CardHeader>
            <div className="flex gap-4 items-start">
              {listing.logoUrl ? (
                <Image
                  src={listing.logoUrl}
                  alt=""
                  width={80}
                  height={80}
                  className="w-20 h-20 object-contain border rounded flex-shrink-0"
                  draggable={false}
                />
              ) : (
                <div className="w-20 h-20 bg-brand-muted border rounded flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-10 h-10 text-brand-icon-muted" />
                </div>
              )}
              <div>
                <CardTitle className="text-2xl">
                  {listing.businessName}
                </CardTitle>
                <p className="text-primary mt-1">
                  {listing.category.name} &middot;{" "}
                  {listing.category.group.name}
                </p>
                {listing.yearEstablished && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                    <Calendar className="w-3 h-3" />
                    <span>Est. {listing.yearEstablished}</span>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Phone is always visible */}
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <span>{listing.contactPhone}</span>
            </div>

            {profile ? (
              <>
                {listing.description && (
                  <div>
                    <h3 className="font-medium text-foreground mb-1">About</h3>
                    <p className="text-muted-foreground">{listing.description}</p>
                  </div>
                )}

                <div>
                  <h3 className="font-medium text-foreground mb-2">
                    Contact Information
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      <span>{listing.contactName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span>{listing.contactEmail}</span>
                    </div>
                    {listing.contactWhatsApp && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MessageCircle className="w-4 h-4 text-muted-foreground" />
                        <span>WhatsApp: {listing.contactWhatsApp}</span>
                      </div>
                    )}
                    {listing.website && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Globe className="w-4 h-4 text-muted-foreground" />
                        <span>{listing.website}</span>
                      </div>
                    )}
                  </div>
                </div>

                {listing.services && (
                  <div>
                    <h3 className="font-medium text-foreground mb-1 flex items-center gap-1">
                      <Briefcase className="w-4 h-4" /> Services
                    </h3>
                    <p className="text-muted-foreground">{listing.services}</p>
                  </div>
                )}

                {(listing.languages || listing.businessHours) && (
                  <div className="space-y-2">
                    {listing.languages && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Languages className="w-4 h-4 text-muted-foreground" />
                        <span>Languages: {listing.languages}</span>
                      </div>
                    )}
                    {listing.businessHours && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <span>{listing.businessHours}</span>
                      </div>
                    )}
                  </div>
                )}

                {(listing.facebookUrl || listing.instagramUrl || listing.linkedInUrl || listing.youtubeUrl) && (
                  <div>
                    <h3 className="font-medium text-foreground mb-2">Social Media</h3>
                    <div className="flex flex-wrap gap-3">
                      {listing.facebookUrl && (
                        <a href={listing.facebookUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
                          <Facebook className="w-4 h-4" /> Facebook
                        </a>
                      )}
                      {listing.instagramUrl && (
                        <a href={listing.instagramUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-sm text-pink-500 hover:underline">
                          <Instagram className="w-4 h-4" /> Instagram
                        </a>
                      )}
                      {listing.linkedInUrl && (
                        <a href={listing.linkedInUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-sm text-blue-700 hover:underline">
                          <Linkedin className="w-4 h-4" /> LinkedIn
                        </a>
                      )}
                      {listing.youtubeUrl && (
                        <a href={listing.youtubeUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-sm text-red-600 hover:underline">
                          <Youtube className="w-4 h-4" /> YouTube
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="font-medium text-foreground mb-2">Address</h3>
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
                    <div>
                      <p>{listing.streetAddress}</p>
                      <p>
                        {listing.city}, {listing.state} {listing.zipCode}
                      </p>
                      <p>{listing.country}</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg border bg-muted p-6 text-center space-y-3">
                <Lock className="w-8 h-8 text-muted-foreground mx-auto" />
                <div>
                  <p className="font-semibold text-foreground">Sign in to see full details</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Contact name · Email · Address · Website · Social media
                  </p>
                </div>
                <Link href={`/auth/login?redirect=/directory/${listing.id}`}>
                  <Button className="mt-2">Sign In with Google</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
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
